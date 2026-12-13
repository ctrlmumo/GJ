import React, { useMemo, useState } from 'react';
import { LogOut } from 'lucide-react';
import { AVATAR_STYLES } from '../../data/seedData';
import { authService } from '../../services';
import { useSpace } from '../../context/SpaceContext';
import { AvatarUploader } from '../../components/ui/AvatarUploader';

const FALLBACK_TIMEZONES = [
  'Africa/Nairobi',
  'Europe/Oslo',
  'Europe/London',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Asia/Tokyo',
  'UTC',
];

function getAllTimezones() {
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function') {
      return Intl.supportedValuesOf('timeZone');
    }
  } catch {
    // Fallback when Intl.supportedValuesOf is unavailable
  }
  return FALLBACK_TIMEZONES;
}

export function ProfileSetupView() {
  const { session, setSession, notify } = useSpace();
  const browserTz =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : '';
  const storedTz = session?.user?.timezone;
  const detectedTz =
    (storedTz && storedTz !== 'UTC' ? storedTz : '') ||
    browserTz ||
    storedTz ||
    'UTC';

  const allTimezones = useMemo(() => {
    const list = getAllTimezones();
    return list.includes(detectedTz) ? list : [detectedTz, ...list];
  }, [detectedTz]);

  const defaultName =
    session?.user?.name || session?.user?.email?.split('@')[0] || '';
  const [name, setName] = useState(defaultName);
  const [timezone, setTimezone] = useState(detectedTz);
  const [saving, setSaving] = useState(false);
  const [avatarStyle, setAvatarStyle] = useState(
    session?.user?.avatarStyle || AVATAR_STYLES[0].id
  );
  const [customAvatars, setCustomAvatars] = useState(
    session?.user?.customStatusAvatars || {}
  );

  const partnerName = session?.partner?.name || 'J';

  const handleChangeAvatar = (styleId, statusId, dataUrl) => {
    setCustomAvatars((prev) => ({
      ...prev,
      [styleId]: {
        ...(prev[styleId] || {}),
        [statusId]: dataUrl,
      },
    }));
    notify('421 × 421 PNG imported');
  };

  const handleRemoveAvatar = (styleId, statusId) => {
    setCustomAvatars((prev) => {
      const nextStyle = { ...(prev[styleId] || {}) };
      delete nextStyle[statusId];
      return { ...prev, [styleId]: nextStyle };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const nextSession = await authService.updateProfile({
        name: name.trim() || defaultName || 'User',
        timezone: timezone || detectedTz,
        avatarStyle,
        customStatusAvatars: customAvatars,
      });
      setSession({
        ...nextSession,
        onboardingStep: 'app',
      });
      notify('Profile saved');
    } catch (err) {
      notify(err?.message || 'Could not save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      const next = await authService.logout();
      setSession(next);
      notify('Signed out');
    } catch (err) {
      notify(err?.message || 'Could not sign out');
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-3xl border border-black/10 shadow-sm p-6 sm:p-8 w-full max-w-[460px] mx-auto space-y-5"
    >
      <div>
        <h2 className="font-display text-2xl font-bold text-[#0A0A0A]">Your profile</h2>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
          Name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`What should ${partnerName} call you?`}
          className="w-full px-4 py-3 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
        />
      </div>

      <div>
        <label htmlFor="profile-timezone-select" className="block text-xs font-medium text-[#5C5852] mb-1.5">
          Timezone
        </label>
        <select
          id="profile-timezone-select"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          className="w-full px-4 py-3 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
        >
          {allTimezones.map((tz) => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#5C5852] mb-2">
          Avatar style
        </label>
        <div className="grid grid-cols-3 gap-2.5">
          {AVATAR_STYLES.map((style) => {
            const active = avatarStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => setAvatarStyle(style.id)}
                className={`py-3 px-2 rounded-2xl border text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white'
                    : 'border-black/15 bg-[#FAF8F5] text-[#0A0A0A] hover:bg-[#F3EFE9]'
                }`}
              >
                {style.label}
              </button>
            );
          })}
        </div>
      </div>

      <AvatarUploader
        styleId={avatarStyle}
        avatarsForStyle={customAvatars[avatarStyle] || {}}
        onChangeAvatar={handleChangeAvatar}
        onRemoveAvatar={handleRemoveAvatar}
      />

      <button
        type="submit"
        disabled={saving}
        className="w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] hover:bg-black/85 text-white text-sm sm:text-base font-medium transition cursor-pointer"
      >
        {saving ? 'Saving...' : 'Continue'}
      </button>

      <button
        type="button"
        onClick={handleLogout}
        className="w-full py-3 px-4 rounded-2xl border border-black/15 bg-white hover:bg-[#F3EFE9] text-[#0A0A0A] text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>Log out</span>
      </button>
    </form>
  );
}