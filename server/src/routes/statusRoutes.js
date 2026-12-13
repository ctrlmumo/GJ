import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { getEffectiveLiveStatus } from '../lib/liveStatusHelper.js';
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
    const data = await getEffectiveLiveStatus(req.user.id, supabase);
    return res.json(formatStatus(data));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.patch('/me', requireAuth, requireSpace, async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { status, note, durationMode, customUntilTime, customUntilAt } = req.body || {};

    const payload = {
      user_id: req.user.id,
      space_id: req.spaceId,
      updated_at: new Date().toISOString(),
    };

    if (status !== undefined) payload.status = status;
    if (note !== undefined) payload.note = note;
    if (durationMode !== undefined) payload.duration_mode = durationMode;
    if (customUntilTime !== undefined) payload.custom_until_time = customUntilTime;

    if (durationMode === 'custom_time' && customUntilTime) {
      const current = await getEffectiveLiveStatus(req.user.id, supabase);
      payload.previous_status = current?.previous_status || current?.status || 'free';
      if (customUntilAt !== undefined) {
        const parsedUntil = new Date(customUntilAt);
        if (Number.isNaN(parsedUntil.getTime()) || parsedUntil.getTime() <= Date.now()) {
          return res.status(400).json({ detail: 'Custom status expiry must be a future date.' });
        }
        payload.active_until = parsedUntil.toISOString();
      } else {
        const [hours, minutes] = customUntilTime.split(':').map(Number);
        const until = new Date();
        until.setHours(hours, minutes, 0, 0);
        if (until.getTime() <= Date.now()) until.setDate(until.getDate() + 1);
        payload.active_until = until.toISOString();
      }
    } else if (durationMode === 'indefinite') {
      payload.previous_status = null;
      payload.active_until = null;
    }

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
