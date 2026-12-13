import { Router } from 'express';
import { env } from '../config/env.js';
import { getSupabaseAdmin, getSupabasePublic } from '../lib/supabase.js';
import { sendMagicLinkEmail } from '../lib/mailer.js';
import { buildSessionPayload, ensureProfile } from '../lib/sessionHelper.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

function getClientOrigin(req) {
  if (req.headers.origin && !/^https?:\/\/localhost(?::\d+)?$/i.test(req.headers.origin)) {
    return req.headers.origin.replace(/\/+$/, '');
  }
  const forwardedHost = req.headers['x-forwarded-host'] || req.headers.host;
  if (forwardedHost && !/^localhost(?::\d+)?$/i.test(forwardedHost)) {
    const proto = req.headers['x-forwarded-proto'] || 'https';
    return `${proto}://${forwardedHost}`.replace(/\/+$/, '');
  }
  return env.clientUrl;
}

router.get('/session', requireAuth, async (req, res) => {
  try {
    const payload = await buildSessionPayload(req.user);
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/magic-link', async (req, res) => {
  try {
    const email = (req.body?.email || '').trim().toLowerCase();
    const mode = req.body?.mode === 'signup' ? 'signup' : 'login';

    if (!email) {
      return res.status(400).json({ detail: 'Email is required.' });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email,
      options: {
        redirectTo: `${getClientOrigin(req)}/auth/callback`,
      },
    });

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    const magicLink = data?.properties?.action_link;
    if (!magicLink) {
      return res.status(500).json({ detail: 'Failed to generate magic link.' });
    }

    await sendMagicLinkEmail({ to: email, magicLink, mode });
    return res.json({ sent: true, email, mode });
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/magic-link/verify', async (req, res) => {
  try {
    const { token_hash: tokenHash, type = 'magiclink' } = req.body || {};
    if (!tokenHash) {
      return res.status(400).json({ detail: 'token_hash is required.' });
    }

    const supabase = getSupabasePublic();
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    if (error || !data?.session || !data?.user) {
      return res.status(401).json({ detail: error?.message || 'Invalid or expired link.' });
    }

    await ensureProfile(data.user);
    const session = await buildSessionPayload(data.user);
    return res.json({
      token: data.session.access_token,
      refreshToken: data.session.refresh_token,
      session,
    });
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/signup', async (req, res) => {
  try {
    const email = (req.body?.email || '').trim().toLowerCase();
    const name = (req.body?.name || '').trim();

    if (!email) {
      return res.status(400).json({ detail: 'Email is required.' });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email,
      options: {
        data: { full_name: name || email.split('@')[0] },
        redirectTo: `${getClientOrigin(req)}/auth/callback`,
      },
    });

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    const magicLink = data?.properties?.action_link;
    await sendMagicLinkEmail({ to: email, magicLink, mode: 'signup' });

    return res.json({ sent: true, email, mode: 'signup' });
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/google', async (req, res) => {
  try {
    const { idToken, mode = 'login' } = req.body || {};
    const supabase = getSupabasePublic();

    if (idToken) {
      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: idToken,
      });

      if (error || !data?.session || !data?.user) {
        return res.status(401).json({ detail: error?.message || 'Google authentication failed.' });
      }

      await ensureProfile(data.user);
      const session = await buildSessionPayload(data.user);
      return res.json({
        token: data.session.access_token,
        refreshToken: data.session.refresh_token,
        session,
      });
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${getClientOrigin(req)}/auth/callback?mode=${encodeURIComponent(mode)}`,
        skipBrowserRedirect: true,
      },
    });

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.json({ url: data.url });
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/logout', (_req, res) => {
  return res.json({ ok: true });
});

export default router;
