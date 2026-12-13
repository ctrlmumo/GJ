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
    isPrivate: row.scope === 'Personal',
    isRevealed: Boolean(row.is_revealed),
    canEdit: row.scope !== 'Personal' || row.created_by === row.current_user_id,
    pinned: row.pinned,
    repeatYearly: row.repeat_yearly,
  };
}

async function listSpaceCountdowns(supabase, spaceId, currentUserId) {
  const { data, error } = await supabase
    .from('countdowns')
    .select('*')
    .eq('space_id', spaceId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || [])
    .filter((row) => row.scope !== 'Personal' || row.created_by === currentUserId || row.is_revealed)
    .map((row) => formatCountdown({ ...row, current_user_id: currentUserId }));
}

async function getCountdownForUser(supabase, id, spaceId, userId) {
  const { data, error } = await supabase
    .from('countdowns')
    .select('id, created_by, scope')
    .eq('id', id)
    .eq('space_id', spaceId)
    .maybeSingle();

  if (error) throw error;
  if (!data || (data.scope === 'Personal' && data.created_by !== userId)) return null;
  return data;
}

async function unpinCountdowns(supabase, spaceId, scope, userId) {
  let query = supabase
    .from('countdowns')
    .update({ pinned: false })
    .eq('space_id', spaceId)
    .eq('scope', scope);
  if (scope === 'Personal') query = query.eq('created_by', userId);
  const { error } = await query;
  if (error) throw error;
}

router.get('/', requireAuth, requireSpace, async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    return res.json(await listSpaceCountdowns(supabase, req.spaceId, req.user.id));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/', requireAuth, requireSpace, async (req, res) => {
  try {
    const { title, targetDate, category = 'Meeting', scope = 'Shared', isRevealed = false, pinned = false, repeatYearly = false } =
      req.body || {};
    const supabase = getSupabaseAdmin();

    if (pinned) {
      await unpinCountdowns(supabase, req.spaceId, scope, req.user.id);
    }

    const { error } = await supabase.from('countdowns').insert({
      space_id: req.spaceId,
      created_by: req.user.id,
      title: (title || '').trim() || 'Countdown',
      target_date: targetDate,
      category,
      scope,
      is_revealed: scope === 'Personal' && Boolean(isRevealed),
      pinned: Boolean(pinned),
      repeat_yearly: Boolean(repeatYearly),
    });

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.status(201).json(await listSpaceCountdowns(supabase, req.spaceId, req.user.id));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.patch('/:id', requireAuth, requireSpace, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, targetDate, category, scope, isRevealed, pinned, repeatYearly } = req.body || {};
    const supabase = getSupabaseAdmin();

    const existing = await getCountdownForUser(supabase, id, req.spaceId, req.user.id);
    if (!existing) return res.status(404).json({ detail: 'Countdown not found.' });
    if (pinned) {
      await unpinCountdowns(supabase, req.spaceId, scope || existing.scope, req.user.id);
    }

    const patch = {};
    if (title !== undefined) patch.title = String(title).trim();
    if (targetDate !== undefined) patch.target_date = targetDate;
    if (category !== undefined) patch.category = category;
    if (scope !== undefined) patch.scope = scope;
    if (isRevealed !== undefined) patch.is_revealed = scope === 'Personal' || (scope === undefined && existing.scope === 'Personal')
      ? Boolean(isRevealed)
      : false;
    if (pinned !== undefined) patch.pinned = Boolean(pinned);
    if (repeatYearly !== undefined) patch.repeat_yearly = Boolean(repeatYearly);

    const { error } = await supabase
      .from('countdowns')
      .update(patch)
      .eq('id', id)
      .eq('space_id', req.spaceId)
      .eq('created_by', existing.created_by);

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.json(await listSpaceCountdowns(supabase, req.spaceId, req.user.id));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/:id/pin', requireAuth, requireSpace, async (req, res) => {
  try {
    const { id } = req.params;
    const supabase = getSupabaseAdmin();

    const existing = await getCountdownForUser(supabase, id, req.spaceId, req.user.id);
    if (!existing) return res.status(404).json({ detail: 'Countdown not found.' });
    await unpinCountdowns(supabase, req.spaceId, existing.scope, req.user.id);
    const { error } = await supabase
      .from('countdowns')
      .update({ pinned: true })
      .eq('id', id)
      .eq('space_id', req.spaceId)
      .eq('created_by', existing.created_by);

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.json(await listSpaceCountdowns(supabase, req.spaceId, req.user.id));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.delete('/:id', requireAuth, requireSpace, async (req, res) => {
  try {
    const { id } = req.params;
    const supabase = getSupabaseAdmin();

    const existing = await getCountdownForUser(supabase, id, req.spaceId, req.user.id);
    if (!existing) return res.status(404).json({ detail: 'Countdown not found.' });
    const { error } = await supabase
      .from('countdowns')
      .delete()
      .eq('id', id)
      .eq('space_id', req.spaceId)
      .eq('created_by', existing.created_by);

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    const remaining = await listSpaceCountdowns(supabase, req.spaceId, req.user.id);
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
