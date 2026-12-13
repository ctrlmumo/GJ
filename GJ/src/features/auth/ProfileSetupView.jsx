import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, LogOut, Search } from 'lucide-react';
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
  const [tzQuery, setTzQuery] = useState('');
  const [tzOpen, setTzOpen] = useState(false);
  const tzContainerRef = useRef(null);

  const [saving, setSaving] = useState(false);
  const [avatarStyle, setAvatarStyle] = useState(
    session?.user?.avatarStyle || AVATAR_STYLES[0].id
  );
  const [customAvatars, setCustomAvatars] = useState(
    session?.user?.customStatusAvatars || {}
  );

  const partnerName = session?.partner?.name || 'your partner';
  const hasSpace = Boolean(session?.space);

  const filteredTimezones = useMemo(() => {
    const q = tzQuery.trim().toLowerCase();
    if (!q) return allTimezones;
    return allTimezones.filter((tz) => tz.toLowerCase().includes(q));
  }, [allTimezones, tzQuery]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (tzContainerRef.current && !tzContainerRef.current.contains(e.target)) {
        setTzOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
        onboardingStep: nextSession?.space ? 'app' : 'space',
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
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {hasSpace ? (
            <button
              type="button"
              onClick={() => setSession((prev) => ({ ...prev, onboardingStep: 'app' }))}
              aria-label="Back to app"
              className="p-2 rounded-full border border-black/10 bg-[#FAF8F5] hover:bg-[#F3EFE9] text-[#0A0A0A] transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : null}
          <h2 className="font-display text-2xl font-bold text-[#0A0A0A] truncate">
            Your profile
          </h2>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-black/15 bg-[#FAF8F5] hover:bg-[#F3EFE9] text-xs font-medium text-[#0A0A0A] transition cursor-pointer shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Log out</span>
        </button>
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

      <div ref={tzContainerRef} className="relative">
        <label htmlFor="profile-timezone-search" className="block text-xs font-medium text-[#5C5852] mb-1.5">
          Timezone
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-[#5C5852] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="profile-timezone-search"
            type="text"
            value={tzOpen ? tzQuery : timezone}
            onFocus={() => {
              setTzQuery('');
              setTzOpen(true);
            }}
            onChange={(e) => {
              setTzQuery(e.target.value);
              if (!tzOpen) setTzOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setTzOpen(false);
              } else if (e.key === 'Enter' && tzOpen && filteredTimezones.length > 0) {
                e.preventDefault();
                setTimezone(filteredTimezones[0]);
                setTzQuery('');
                setTzOpen(false);
              }
            }}
            placeholder="Search timezone (e.g. Nairobi, Oslo, New_York)"
            className="w-full pl-10 pr-10 py-3 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
          />
          <button
            type="button"
            aria-label="Toggle timezone list"
            onClick={() => setTzOpen((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C5852] hover:text-[#0A0A0A] cursor-pointer"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${tzOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {tzOpen ? (
          <div className="absolute z-30 mt-1.5 w-full max-h-56 overflow-y-auto rounded-2xl bg-white border border-black/15 shadow-lg py-1">
            {filteredTimezones.length === 0 ? (
              <p className="px-4 py-3 text-xs text-[#5C5852]">
                No timezones matching &ldquo;{tzQuery}&rdquo;
              </p>
            ) : (
              filteredTimezones.map((tz) => {
                const selected = tz === timezone;
                return (
                  <button
                    key={tz}
                    type="button"
                    onClick={() => {
                      setTimezone(tz);
                      setTzQuery('');
                      setTzOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-xs sm:text-sm flex items-center justify-between gap-2 transition cursor-pointer ${
                      selected
                        ? 'bg-[#0A0A0A] text-white font-medium'
                        : 'text-[#0A0A0A] hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <span className="truncate">{tz}</span>
                    {selected ? <Check className="w-3.5 h-3.5 shrink-0" /> : null}
                  </button>
                );
              })
            )}
          </div>
        ) : null}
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
    </form>
  );
}
