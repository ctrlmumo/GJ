import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { requireAuth, requireSpace } from '../middleware/auth.js';

const router = Router();

function formatStatus(row) {
  return {
    status: row?.status || 'free',
    note: row?.note || '',
    durationMode: row?.duration_mode || 'indefinite',
    customUntilTime: row?.custom_until_time || '23:30',
    updatedAt: row?.updated_at || new Date().toISOString(),
  };
}

router.get('/me', requireAuth, async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('user_live_status')
      .select('*')
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.json(formatStatus(data));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.patch('/me', requireAuth, requireSpace, async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { status, note, durationMode, customUntilTime } = req.body || {};

    const payload = {
      user_id: req.user.id,
      space_id: req.spaceId,
      updated_at: new Date().toISOString(),
    };

    if (status !== undefined) payload.status = status;
    if (note !== undefined) payload.note = note;
    if (durationMode !== undefined) payload.duration_mode = durationMode;
    if (customUntilTime !== undefined) payload.custom_until_time = customUntilTime;

    const { data, error } = await supabase
      .from('user_live_status')
      .upsert(payload, { onConflict: 'user_id' })
      .select()
      .single();

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.json(formatStatus(data));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

export default router;
