import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

function assertSupabaseConfigured() {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey || env.supabaseUrl.includes('your-project-ref')) {
    throw new Error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env');
  }
}

let adminClient = null;
let publicClient = null;

export function getSupabaseAdmin() {
  assertSupabaseConfigured();
  if (!adminClient) {
    adminClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return adminClient;
}

export function getSupabasePublic() {
  assertSupabaseConfigured();
  if (!publicClient) {
    publicClient = createClient(env.supabaseUrl, env.supabaseAnonKey || env.supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return publicClient;
}
