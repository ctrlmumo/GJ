import { getSupabaseAdmin } from '../lib/supabase.js';

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return res.status(401).json({ detail: 'Missing authorization token.' });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ detail: 'Invalid or expired session token.' });
    }

    req.user = data.user;
    req.token = token;

    const { data: membership } = await supabase
      .from('space_members')
      .select('space_id, role')
      .eq('user_id', data.user.id)
      .maybeSingle();

    req.spaceId = membership?.space_id || null;
    req.spaceRole = membership?.role || null;
    return next();
  } catch (err) {
    return res.status(500).json({ detail: err.message || 'Authentication error.' });
  }
}

export function requireSpace(req, res, next) {
  if (!req.spaceId) {
    return res.status(400).json({ detail: 'User is not paired in a space yet.' });
  }
  return next();
}
