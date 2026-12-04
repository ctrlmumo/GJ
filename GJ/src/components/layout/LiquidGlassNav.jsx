/* Renders the liquid-glass navigation bar across desktop (lg:), tablet (md: compact rail), and mobile (floating bottom dock with gj-safe-bottom), using Bookmark (renamed from Together) and giving quick access to Profile/Settings */

import React from 'react';
import {
  Bookmark,
  Calendar,
  Home,
  Hourglass,
  Settings,
} from 'lucide-react';
import { useSpace } from '../../context/SpaceContext';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'countdowns', label: 'Countdowns', icon: Hourglass },
  { id: 'bookmark', label: 'Bookmark', icon: Bookmark },
];

export function LiquidGlassNav() {
  const { activeTab, navigateTab, session, setSession } = useSpace();
  const userName = session?.user?.name || 'You';
  const partnerName = session?.partner?.name || 'J';
  const timezone = session?.user?.timezone || 'Local time';

  const openProfileSettings = async () => {
    if (!session) return;
    const updated = { ...session, onboardingStep: 'profile' };
    setSession(updated);
  };

  return (
    <>
      {/* Desktop & Tablet Liquid Glass Sidebar */}
      <aside className="hidden md:flex md:w-56 lg:w-64 xl:w-72 shrink-0 flex-col justify-between p-4 lg:p-5">
        <div className="gj-liquid-glass rounded-3xl p-4 lg:p-5 flex flex-col gap-6 sticky top-5">
          <div className="flex items-center justify-between gap-2 px-1">
            <div>
              <p className="text-xl lg:text-2xl font-bold tracking-tight text-[#0A0A0A]">
                G&amp;J
              </p>
              <p className="text-xs text-[#5C5852] truncate">
                {userName} &amp; {partnerName} · {session?.space?.code || 'GJ-XXXX'}
              </p>
            </div>
            <button
              type="button"
              onClick={openProfileSettings}
              title="Profile & Avatar PNGs"
              className="p-2 rounded-full bg-white/70 hover:bg-white text-[#0A0A0A] border border-black/10 transition cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Primary navigation" className="flex flex-col gap-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigateTab(id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-[#0A0A0A] text-white shadow-sm'
                      : 'text-[#0A0A0A]/80 hover:bg-white/75 hover:text-[#0A0A0A]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-black/10 px-1">
            <p className="text-xs font-medium text-[#0A0A0A] truncate">{userName}</p>
            <p className="text-[11px] text-[#5C5852] truncate">{timezone}</p>
          </div>
        </div>
      </aside>

      {/* Mobile Liquid Glass Floating Bottom Dock */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-40 px-3 gj-safe-bottom pointer-events-none">
        <nav
          aria-label="Mobile navigation"
          className="gj-liquid-glass pointer-events-auto mx-auto max-w-md rounded-full px-2 py-1.5 flex items-center justify-between gap-1"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateTab(id)}
                className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-full text-[11px] font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-[#0A0A0A] text-white'
                    : 'text-[#0A0A0A]/80 hover:bg-white/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
}