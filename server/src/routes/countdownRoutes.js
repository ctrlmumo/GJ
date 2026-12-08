import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { requireAuth, requireSpace } from '../middleware/auth.js';

const router = Router();

function formatCountdown(row) {
  return {
    id: row.id,
    title: row.title,
    targetDate: row.target_date,
    category: row.category,
    scope: row.scope,
    pinned: row.pinned,
    repeatYearly: row.repeat_yearly,
  };
}

async function listSpaceCountdowns(supabase, spaceId) {
  const { data, error } = await supabase
    .from('countdowns')
    .select('*')
    .eq('space_id', spaceId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []).map(formatCountdown);
}

router.get('/', requireAuth, requireSpace, async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    return res.json(await listSpaceCountdowns(supabase, req.spaceId));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/', requireAuth, requireSpace, async (req, res) => {
  try {
    const { title, targetDate, category = 'Meeting', scope = 'Shared', pinned = false, repeatYearly = false } =
      req.body || {};
    const supabase = getSupabaseAdmin();

    if (pinned) {
      await supabase.from('countdowns').update({ pinned: false }).eq('space_id', req.spaceId);
    }

    const { error } = await supabase.from('countdowns').insert({
      space_id: req.spaceId,
      created_by: req.user.id,
      title: (title || '').trim() || 'Countdown',
      target_date: targetDate,
      category,
      scope,
      pinned: Boolean(pinned),
      repeat_yearly: Boolean(repeatYearly),
    });

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.status(201).json(await listSpaceCountdowns(supabase, req.spaceId));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.patch('/:id', requireAuth, requireSpace, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, targetDate, category, scope, pinned, repeatYearly } = req.body || {};
    const supabase = getSupabaseAdmin();

    if (pinned) {
      await supabase.from('countdowns').update({ pinned: false }).eq('space_id', req.spaceId);
    }

    const patch = {};
    if (title !== undefined) patch.title = String(title).trim();
    if (targetDate !== undefined) patch.target_date = targetDate;
    if (category !== undefined) patch.category = category;
    if (scope !== undefined) patch.scope = scope;
    if (pinned !== undefined) patch.pinned = Boolean(pinned);
    if (repeatYearly !== undefined) patch.repeat_yearly = Boolean(repeatYearly);

    const { error } = await supabase
      .from('countdowns')
      .update(patch)
      .eq('id', id)
      .eq('space_id', req.spaceId);

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.json(await listSpaceCountdowns(supabase, req.spaceId));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/:id/pin', requireAuth, requireSpace, async (req, res) => {
  try {
    const { id } = req.params;
    const supabase = getSupabaseAdmin();

    await supabase.from('countdowns').update({ pinned: false }).eq('space_id', req.spaceId);
    const { error } = await supabase
      .from('countdowns')
      .update({ pinned: true })
      .eq('id', id)
      .eq('space_id', req.spaceId);

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.json(await listSpaceCountdowns(supabase, req.spaceId));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.delete('/:id', requireAuth, requireSpace, async (req, res) => {
  try {
    const { id } = req.params;
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from('countdowns')
      .delete()
      .eq('id', id)
      .eq('space_id', req.spaceId);

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    const remaining = await listSpaceCountdowns(supabase, req.spaceId);
    if (remaining.length > 0 && !remaining.some((item) => item.pinned)) {
      await supabase.from('countdowns').update({ pinned: true }).eq('id', remaining[0].id);
      remaining[0].pinned = true;
    }

    return res.json(remaining);
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

export default router;
