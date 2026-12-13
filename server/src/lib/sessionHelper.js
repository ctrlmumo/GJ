import { getSupabaseAdmin } from './supabase.js';
import { getEffectiveLiveStatus } from './liveStatusHelper.js';

export async function ensureProfile(user) {
  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (existing) return existing;

  const fallbackName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    (user.email ? user.email.split('@')[0] : 'User');

  const { data: created, error } = await supabase
    .from('profiles')
    .insert({
      id: user.id,
      email: user.email,
      name: fallbackName,
      timezone: 'UTC',
      avatar_style: 'classic_smile',
      profile_completed: false,
    })
    .select()
    .single();

  if (error) throw error;
  return created;
}

export async function buildSessionPayload(authUser) {
  const supabase = getSupabaseAdmin();
  const profile = await ensureProfile(authUser);

  const { data: avatarRows } = await supabase
    .from('user_status_avatars')
    .select('style_id, status_id, image_url')
    .eq('user_id', authUser.id);

  const customStatusAvatars = {
    classic_smile: {},
    warm_editorial: {},
    soft_studio: {},
  };

  for (const row of avatarRows || []) {
    if (!customStatusAvatars[row.style_id]) {
      customStatusAvatars[row.style_id] = {};
    }
    customStatusAvatars[row.style_id][row.status_id] = row.image_url;
  }

  const { data: myMembership } = await supabase
    .from('space_members')
    .select('space_id, role')
    .eq('user_id', authUser.id)
    .maybeSingle();

  let space = null;
  let partner = null;

  if (myMembership?.space_id) {
    const [{ data: spaceRow }, { data: members }] = await Promise.all([
      supabase.from('spaces').select('*').eq('id', myMembership.space_id).single(),
      supabase.from('space_members').select('user_id').eq('space_id', myMembership.space_id),
    ]);

    if (spaceRow) {
      space = {
        id: spaceRow.id,
        code: spaceRow.invite_code,
        createdAt: spaceRow.created_at,
        memberCount: members ? members.length : 1,
      };

      const partnerMember = (members || []).find((m) => m.user_id !== authUser.id);
      if (partnerMember) {
        const [{ data: partnerProfile }, partnerStatus, { data: partnerAvatarRows }] =
          await Promise.all([
            supabase.from('profiles').select('*').eq('id', partnerMember.user_id).single(),
            getEffectiveLiveStatus(partnerMember.user_id, supabase),
            supabase
              .from('user_status_avatars')
              .select('style_id, status_id, image_url')
              .eq('user_id', partnerMember.user_id),
          ]);

        if (partnerProfile) {
          const partnerCustomAvatars = {
            classic_smile: {},
            warm_editorial: {},
            soft_studio: {},
          };
          for (const row of partnerAvatarRows || []) {
            if (!partnerCustomAvatars[row.style_id]) {
              partnerCustomAvatars[row.style_id] = {};
            }
            partnerCustomAvatars[row.style_id][row.status_id] = row.image_url;
          }

          partner = {
            id: partnerProfile.id,
            name: partnerProfile.name,
            timezone: partnerProfile.timezone,
            avatarStyle: partnerProfile.avatar_style,
            customStatusAvatars: partnerCustomAvatars,
            status: partnerStatus?.status || 'free',
            note: partnerStatus?.note || '',
            activeUntil: partnerStatus?.active_until || null,
            updatedAt: partnerStatus?.updated_at || partnerProfile.created_at,
          };
        }
      }
    }
  }

  let onboardingStep = 'app';
  if (!profile.profile_completed) {
    onboardingStep = 'profile';
  } else if (!space) {
    onboardingStep = 'space';
  }

  return {
    isAuthenticated: true,
    onboardingStep,
    user: {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      timezone: profile.timezone,
      avatarStyle: profile.avatar_style,
      customStatusAvatars,
    },
    partner,
    space,
  };
}
