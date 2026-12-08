import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { requireAuth, requireSpace } from '../middleware/auth.js';

const router = Router();

function computeOverlapLabel(myRow, partnerRow) {
  if (!partnerRow) return 'Waiting for partner';
  if (myRow?.status === 'busy' || partnerRow?.status === 'busy') return 'Limited overlap';
  if (myRow?.status === 'free' && partnerRow?.status === 'free') return 'Flexible most of the day';
  return 'Evening window available';
}

function buildDayEntry(myRow, partnerRow) {
  const partnerWindow = partnerRow
    ? partnerRow.status === 'partly_free' && partnerRow.free_from && partnerRow.until_time
      ? `${partnerRow.free_from} to ${partnerRow.until_time}`
      : partnerRow.status === 'free'
      ? 'All day overlap'
      : 'Busy'
    : '';

  return {
    myStatus: myRow?.status || 'free',
    myFreeFrom: myRow?.free_from || '',
    myUntil: myRow?.until_time || '',
    partnerStatus: partnerRow?.status || 'free',
    partnerWindow,
    overlapLabel: computeOverlapLabel(myRow, partnerRow),
  };
}

async function formatItinerary(supabase, tripRow) {
  const { data: plans } = await supabase
    .from('day_plans')
    .select('*')
    .eq('itinerary_id', tripRow.id)
    .order('time', { ascending: true });

  const eventsByDay = {};
  for (const plan of plans || []) {
    if (!eventsByDay[plan.date]) eventsByDay[plan.date] = [];
    eventsByDay[plan.date].push({
      id: plan.id,
      time: plan.time,
      title: plan.title,
    });
  }

  return {
    id: tripRow.id,
    title: tripRow.title,
    startDate: tripRow.start_date,
    endDate: tripRow.end_date,
    accent: tripRow.accent,
    eventsByDay,
  };
}

router.get('/calendar/availability', requireAuth, requireSpace, async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: rows, error } = await supabase
      .from('day_availability')
      .select('*')
      .eq('space_id', req.spaceId);

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    const byDate = {};
    for (const row of rows || []) {
      if (!byDate[row.date]) byDate[row.date] = {};
      if (row.user_id === req.user.id) {
        byDate[row.date].mine = row;
      } else {
        byDate[row.date].partner = row;
      }
    }

    const result = {};
    for (const [dateKey, pair] of Object.entries(byDate)) {
      result[dateKey] = buildDayEntry(pair.mine, pair.partner);
    }

    return res.json(result);
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.put('/calendar/availability/:dayKey', requireAuth, requireSpace, async (req, res) => {
  try {
    const { dayKey } = req.params;
    const { myStatus = 'free', myFreeFrom = '', myUntil = '' } = req.body || {};

    const cleanFrom = myStatus === 'partly_free' ? myFreeFrom : '';
    const cleanUntil = myStatus === 'partly_free' ? myUntil : '';

    const supabase = getSupabaseAdmin();
    const { data: savedRow, error } = await supabase
      .from('day_availability')
      .upsert(
        {
          space_id: req.spaceId,
          user_id: req.user.id,
          date: dayKey,
          status: myStatus,
          free_from: cleanFrom,
          until_time: cleanUntil,
        },
        { onConflict: 'space_id,user_id,date' }
      )
      .select()
      .single();

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    const { data: partnerRow } = await supabase
      .from('day_availability')
      .select('*')
      .eq('space_id', req.spaceId)
      .eq('date', dayKey)
      .neq('user_id', req.user.id)
      .maybeSingle();

    return res.json(buildDayEntry(savedRow, partnerRow));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.get('/itineraries', requireAuth, requireSpace, async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: trips, error } = await supabase
      .from('itineraries')
      .select('*')
      .eq('space_id', req.spaceId)
      .order('start_date', { ascending: true });

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    const formatted = await Promise.all((trips || []).map((t) => formatItinerary(supabase, t)));
    return res.json(formatted);
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/itineraries', requireAuth, requireSpace, async (req, res) => {
  try {
    const { title, startDate, endDate, accent = '#FF6B4A' } = req.body || {};
    const safeStart = startDate <= endDate ? startDate : endDate;
    const safeEnd = endDate >= startDate ? endDate : startDate;

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('itineraries')
      .insert({
        space_id: req.spaceId,
        title: (title || '').trim() || 'Visit together',
        start_date: safeStart,
        end_date: safeEnd,
        accent,
      })
      .select()
      .single();

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.status(201).json(await formatItinerary(supabase, data));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/itineraries/:tripId/days/:dayKey/plans', requireAuth, requireSpace, async (req, res) => {
  try {
    const { tripId, dayKey } = req.params;
    const { time = '12:00', title } = req.body || {};
    const supabase = getSupabaseAdmin();

    const { error } = await supabase.from('day_plans').insert({
      itinerary_id: tripId,
      space_id: req.spaceId,
      date: dayKey,
      time: String(time).trim() || '12:00',
      title: (title || '').trim() || 'Untitled plan',
    });

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    const { data: trip } = await supabase
      .from('itineraries')
      .select('*')
      .eq('id', tripId)
      .eq('space_id', req.spaceId)
      .single();

    return res.status(201).json(await formatItinerary(supabase, trip));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.patch('/itineraries/:tripId/days/:dayKey/plans/:planId', requireAuth, requireSpace, async (req, res) => {
  try {
    const { tripId, planId } = req.params;
    const { time, title } = req.body || {};
    const supabase = getSupabaseAdmin();

    const patch = {};
    if (time !== undefined) patch.time = String(time).trim();
    if (title !== undefined) patch.title = String(title).trim();

    const { error } = await supabase
      .from('day_plans')
      .update(patch)
      .eq('id', planId)
      .eq('itinerary_id', tripId)
      .eq('space_id', req.spaceId);

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    const { data: trip } = await supabase
      .from('itineraries')
      .select('*')
      .eq('id', tripId)
      .eq('space_id', req.spaceId)
      .single();

    return res.json(await formatItinerary(supabase, trip));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.delete('/itineraries/:tripId/days/:dayKey/plans/:planId', requireAuth, requireSpace, async (req, res) => {
  try {
    const { tripId, planId } = req.params;
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from('day_plans')
      .delete()
      .eq('id', planId)
      .eq('itinerary_id', tripId)
      .eq('space_id', req.spaceId);

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    const { data: trip } = await supabase
      .from('itineraries')
      .select('*')
      .eq('id', tripId)
      .eq('space_id', req.spaceId)
      .single();

    return res.json(await formatItinerary(supabase, trip));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

export default router;
