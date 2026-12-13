import React from 'react';
import { Bookmark, Calendar, Clock, Home, LogOut, Settings, User } from 'lucide-react';
import { authService } from '../../services';
import { useSpace } from '../../context/SpaceContext';

const PRIMARY_NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'countdowns', label: 'Countdowns', icon: Clock },
  { id: 'bookmark', label: 'Bookmark', icon: Bookmark },
];

function getInitials(name, email) {
  const source = (name || '').trim() || (email ? email.split('@')[0] : '');
  if (!source) return 'U';
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function LiquidGlassNav() {
  const { activeTab, navigateTab, session, setSession, notify } = useSpace();
  const currentStep = session?.onboardingStep || 'app';
  const userName =
    (session?.user?.name || '').trim() ||
    (session?.user?.email ? session.user.email.split('@')[0] : '') ||
    'User';
  const initials = getInitials(session?.user?.name, session?.user?.email);
  const browserTz =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC';
  const timezone = session?.user?.timezone || browserTz || 'UTC';

  const isProfileActive = currentStep === 'profile' || activeTab === 'profile';

  const openProfileSettings = () => {
    if (!session) return;
    setSession({ ...session, onboardingStep: 'profile' });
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
    <>
      {/* Full-Height Desktop/Tablet Liquid Glass Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 shrink-0 p-4">
        <div className="gj-liquid-glass w-full min-h-[calc(100vh-2rem)] rounded-[28px] p-5 flex flex-col justify-between sticky top-4">
          <div className="space-y-7">
            {/* Brand Header with Black G&J Square */}
            <div className="flex items-center gap-3 px-1">
              <div className="w-11 h-11 rounded-2xl bg-[#0A0A0A] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                G&amp;J
              </div>
              <div>
                <p className="font-display text-lg font-bold leading-tight text-[#0A0A0A]">
                  G&amp;J
                </p>
                <p className="text-xs text-[#5C5852]">Private space</p>
              </div>
            </div>

            {/* Nav Items */}
            <nav aria-label="Primary navigation" className="flex flex-col gap-1.5">
              {PRIMARY_NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const isActive = !isProfileActive && activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => navigateTab(id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition cursor-pointer ${
                      isActive
                        ? 'bg-[#0A0A0A] text-white shadow-sm'
                        : 'text-[#5C5852] hover:bg-white/75 hover:text-[#0A0A0A]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom User Profile Pill */}
          <button
            type="button"
            onClick={openProfileSettings}
            title="Profile & 421×421 PNGs"
            className={`w-full text-left border rounded-2xl p-3 flex items-center justify-between gap-2.5 transition cursor-pointer ${
              isProfileActive
                ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                : 'bg-white/85 hover:bg-white border-black/8 text-[#0A0A0A]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                  isProfileActive
                    ? 'bg-white text-[#0A0A0A]'
                    : 'bg-[#0A0A0A] text-white'
                }`}
              >
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">
                  {userName}
                </p>
                <p
                  className={`text-[11px] truncate ${
                    isProfileActive ? 'text-white/70' : 'text-[#5C5852]'
                  }`}
                >
                  {timezone}
                </p>
              </div>
            </div>

            <span
              className={`p-2 rounded-xl shrink-0 ${
                isProfileActive ? 'text-white' : 'text-[#5C5852]'
              }`}
            >
              <Settings className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-xs font-medium text-[#5C5852] hover:text-[#0A0A0A] hover:bg-white/75 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Liquid Glass Floating Bottom Dock (All 5 Tabs) */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-40 px-2.5 gj-safe-bottom pointer-events-none">
        <nav
          aria-label="Mobile navigation"
          className="gj-liquid-glass pointer-events-auto mx-auto max-w-md rounded-full px-1.5 py-1.5 flex items-center justify-between gap-0.5"
        >
          {PRIMARY_NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = !isProfileActive && activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateTab(id)}
                className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full text-[10px] font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-[#0A0A0A] text-white'
                    : 'text-[#0A0A0A]/80 hover:bg-white/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full">{label}</span>
              </button>
            );
          })}

          {/* 5th Tab: Profile Settings */}
          <button
            type="button"
            onClick={openProfileSettings}
            className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full text-[10px] font-medium transition cursor-pointer ${
              isProfileActive
                ? 'bg-[#0A0A0A] text-white'
                : 'text-[#0A0A0A]/80 hover:bg-white/60'
            }`}
          >
            <User className="w-4 h-4 shrink-0" />
            <span className="truncate max-w-full">Profile</span>
          </button>
        </nav>
      </div>
    </>
  );
}