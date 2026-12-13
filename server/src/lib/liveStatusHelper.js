import { getSupabaseAdmin } from './supabase.js';

export async function getEffectiveLiveStatus(userId, supabase = getSupabaseAdmin()) {
  const { data: current, error } = await supabase
    .from('user_live_status')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (
    current?.duration_mode !== 'custom_time' ||
    !current.active_until ||
    new Date(current.active_until).getTime() > Date.now()
  ) {
    return current;
  }

  const { data: restored, error: restoreError } = await supabase
    .from('user_live_status')
    .update({
      status: current.previous_status || 'free',
      duration_mode: 'indefinite',
      custom_until_time: null,
      active_until: null,
      previous_status: null,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('duration_mode', 'custom_time')
    .eq('active_until', current.active_until)
    .select()
    .maybeSingle();

  if (restoreError) throw restoreError;
  if (restored) return restored;

  const { data: latest, error: latestError } = await supabase
    .from('user_live_status')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (latestError) throw latestError;
  return latest;
}
