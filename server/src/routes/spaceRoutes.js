import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { buildSessionPayload } from '../lib/sessionHelper.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

function generateSpaceCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `GJ-${suffix}`;
}

router.post('/spaces', requireAuth, async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();

    const { data: existing } = await supabase
      .from('space_members')
      .select('space_id')
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (existing?.space_id) {
      const session = await buildSessionPayload(req.user);
      return res.json(session);
    }

    let createdSpace = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = generateSpaceCode();
      const { data, error } = await supabase
        .from('spaces')
        .insert({ invite_code: code, status: 'pending' })
        .select()
        .single();

      if (!error && data) {
        createdSpace = data;
        break;
      }
    }

    if (!createdSpace) {
      return res.status(500).json({ detail: 'Could not generate a unique space code.' });
    }

    const { error: memberError } = await supabase.from('space_members').insert({
      space_id: createdSpace.id,
      user_id: req.user.id,
      role: 'creator',
    });

    if (memberError) {
      return res.status(400).json({ detail: memberError.message });
    }

    await supabase.from('user_live_status').upsert({
      user_id: req.user.id,
      space_id: createdSpace.id,
      status: 'free',
      note: '',
      duration_mode: 'indefinite',
    });

    const session = await buildSessionPayload(req.user);
    return res.status(201).json(session);
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/spaces/join', requireAuth, async (req, res) => {
  try {
    const code = (req.body?.code || '').trim().toUpperCase();
    if (!code) {
      return res.status(400).json({ detail: 'Invite code is required.' });
    }

    const supabase = getSupabaseAdmin();

    const { data: spaceRow, error: findErr } = await supabase
      .from('spaces')
      .select('*')
      .eq('invite_code', code)
      .maybeSingle();

    if (findErr || !spaceRow) {
      return res.status(404).json({ detail: 'Invalid invite code.' });
    }

    const { count } = await supabase
      .from('space_members')
      .select('*', { count: 'exact', head: true })
      .eq('space_id', spaceRow.id);

    if ((count || 0) >= 2) {
      return res.status(409).json({ detail: 'This space already has 2 members.' });
    }

    // If the user has an unused solo pending space (auto-created on the pairing screen), remove it before joining
    const { data: existingMembership } = await supabase
      .from('space_members')
      .select('space_id')
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (existingMembership?.space_id) {
      if (existingMembership.space_id === spaceRow.id) {
        const session = await buildSessionPayload(req.user);
        return res.json(session);
      }

      const { count: currentSpaceCount } = await supabase
        .from('space_members')
        .select('*', { count: 'exact', head: true })
        .eq('space_id', existingMembership.space_id);

      if ((currentSpaceCount || 0) <= 1) {
        await supabase.from('user_live_status').delete().eq('user_id', req.user.id);
        await supabase.from('space_members').delete().eq('user_id', req.user.id);
        await supabase.from('spaces').delete().eq('id', existingMembership.space_id);
      } else {
        return res.status(409).json({ detail: 'You are already paired in another space.' });
      }
    }

    const { error: joinErr } = await supabase.from('space_members').insert({
      space_id: spaceRow.id,
      user_id: req.user.id,
      role: 'member',
    });

    if (joinErr) {
      return res.status(400).json({ detail: joinErr.message });
    }

    await supabase.from('spaces').update({ status: 'active' }).eq('id', spaceRow.id);
    await supabase.from('user_live_status').upsert({
      user_id: req.user.id,
      space_id: spaceRow.id,
      status: 'free',
      note: '',
      duration_mode: 'indefinite',
    });

    const session = await buildSessionPayload(req.user);
    return res.json(session);
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.patch('/profile', requireAuth, async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { name, timezone, avatarStyle, customStatusAvatars } = req.body || {};

    const profilePatch = { profile_completed: true };
    if (name !== undefined) profilePatch.name = String(name).trim();
    if (timezone !== undefined) profilePatch.timezone = String(timezone).trim();
    if (avatarStyle !== undefined) profilePatch.avatar_style = String(avatarStyle).trim();

    const { error: updateErr } = await supabase
      .from('profiles')
      .update(profilePatch)
      .eq('id', req.user.id);

    if (updateErr) {
      return res.status(400).json({ detail: updateErr.message });
    }

    if (customStatusAvatars && typeof customStatusAvatars === 'object') {
      for (const [styleId, statusMap] of Object.entries(customStatusAvatars)) {
        if (!statusMap || typeof statusMap !== 'object') continue;
        for (const [statusId, value] of Object.entries(statusMap)) {
          if (!value || typeof value !== 'string') continue;

          let imageUrl = value;
          if (value.startsWith('data:image/png;base64,')) {
            const base64 = value.replace(/^data:image\/png;base64,/, '');
            const buffer = Buffer.from(base64, 'base64');
            const filePath = `${req.user.id}/${styleId}/${statusId}.png`;

            const { error: uploadErr } = await supabase.storage
              .from('status-avatars')
              .upload(filePath, buffer, { contentType: 'image/png', upsert: true });

            if (!uploadErr) {
              const { data: pub } = supabase.storage.from('status-avatars').getPublicUrl(filePath);
              imageUrl = pub.publicUrl;
            }
          }

          await supabase.from('user_status_avatars').upsert(
            {
              user_id: req.user.id,
              style_id: styleId,
              status_id: statusId,
              image_url: imageUrl,
            },
            { onConflict: 'user_id,style_id,status_id' }
          );
        }
      }
    }

    const session = await buildSessionPayload(req.user);
    return res.json(session);
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

export default router;
