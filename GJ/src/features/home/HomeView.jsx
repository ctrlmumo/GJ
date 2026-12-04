/* Home page */

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Calendar, Clock, Hourglass, Pin } from 'lucide-react';
import { STATUS_OPTIONS } from '../../data/seedData';
import { useSpace } from '../../context/SpaceContext';
import { StatusModal } from '../../components/modals/StatusModal';

function formatLocalClock(timeZone) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone,
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date());
  }
}

function getCountdownParts(targetIso) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export function HomeView() {
  const {
    session,
    myStatus,
    availabilityMap,
    countdowns,
    openDaySchedule,
    navigateTab,
  } = useSpace();

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const partner = session?.partner || {
    name: 'J',
    timezone: 'Europe/Oslo',
    status: 'free',
    note: '',
  };

  const partnerStatusObj =
    STATUS_OPTIONS.find((s) => s.id === partner.status) || STATUS_OPTIONS[0];
  const myStatusObj =
    STATUS_OPTIONS.find((s) => s.id === myStatus?.status) || STATUS_OPTIONS[0];

  const activeStyle = session?.user?.avatarStyle || 'classic_smile';
  const myAvatarPng =
    session?.user?.customStatusAvatars?.[activeStyle]?.[myStatusObj.id] || '';

  const todayKey = useMemo(() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }, []);

  const todayInfo = availabilityMap[todayKey] || {
    overlapLabel: 'Tap to set today’s free window',
  };

  const pinnedCountdown =
    countdowns.find((c) => c.pinned) || countdowns[0] || null;
  const cdParts = pinnedCountdown
    ? getCountdownParts(pinnedCountdown.targetDate)
    : null;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Greeting */}
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A]">
            Hi {session?.user?.name || 'G'}
          </h1>
          <p className="text-xs sm:text-sm text-[#5C5852]">
            {new Intl.DateTimeFormat('en-US', {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            }).format(new Date())}
          </p>
        </div>
        <span className="text-xs font-medium px-3 py-1 rounded-full bg-white border border-black/10 text-[#0A0A0A]">
          {session?.space?.code || 'GJ-8429'}
        </span>
      </div>

      {/* Partner Status Hero Card */}
      <section className="bg-white rounded-3xl border border-black/10 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FAF8F5] border border-black/10 flex items-center justify-center shrink-0 text-3xl sm:text-4xl">
            {partnerStatusObj.emoji}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#0A0A0A] text-white">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B4A]" />
                {partner.name} is {partnerStatusObj.label.toLowerCase()}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0A0A0A] mt-1.5 truncate">
              {partner.note || `${partnerStatusObj.label} right now`}
            </h2>
            <p className="text-xs text-[#5C5852] mt-0.5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>
                {formatLocalClock(partner.timezone)} &middot; {partner.timezone}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Today Card -> Opens Today's Day Schedule */}
      <button
        type="button"
        onClick={() => openDaySchedule(todayKey)}
        className="w-full text-left bg-white hover:bg-[#FAF8F5] rounded-3xl border border-black/10 p-5 transition flex items-center justify-between gap-4 cursor-pointer group"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#FAF8F5] border border-black/10 flex items-center justify-center shrink-0 text-[#0A0A0A]">
            <Calendar className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5C5852]">
              Today
            </p>
            <p className="text-base sm:text-lg font-bold text-[#0A0A0A] truncate">
              {todayInfo.overlapLabel}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A0A0A] shrink-0 group-hover:translate-x-0.5 transition">
          Day schedule
          <ArrowUpRight className="w-4 h-4" />
        </span>
      </button>

      {/* Vertically Stacked: Your Status (top) + Pinned Countdown (bottom) */}
      <div className="flex flex-col gap-4">
        {/* Your Status Card */}
        <section className="bg-white rounded-3xl border border-black/10 p-5 sm:p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl bg-[#FAF8F5] border border-black/10 overflow-hidden flex items-center justify-center shrink-0">
              {myAvatarPng ? (
                <img
                  src={myAvatarPng}
                  alt={myStatusObj.label}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-3xl" aria-hidden="true">
                  {myStatusObj.emoji}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C5852]">
                Your status
              </p>
              <p className="text-lg sm:text-xl font-bold text-[#0A0A0A] truncate">
                {myStatusObj.label}
              </p>
              <p className="text-xs text-[#5C5852] truncate">
                {myStatus?.note ? `${myStatus.note} · ` : ''}
                {myStatus?.durationMode === 'custom_time' && myStatus?.customUntilTime
                  ? `Until ${myStatus.customUntilTime}`
                  : 'Until changed'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStatusModalOpen(true)}
            className="px-4 py-2.5 rounded-2xl bg-[#0A0A0A] hover:bg-black/85 text-white text-xs sm:text-sm font-semibold shrink-0 transition cursor-pointer"
          >
            Update
          </button>
        </section>

        {/* Pinned Countdown Card */}
        {pinnedCountdown && cdParts ? (
          <section
            onClick={() => navigateTab('countdowns')}
            className="bg-white hover:bg-[#FAF8F5] rounded-3xl border border-black/10 p-5 sm:p-6 transition cursor-pointer"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#5C5852]">
                  <Pin className="w-3 h-3 text-[#FF6B4A]" />
                  Pinned countdown &middot; {pinnedCountdown.scope}
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-[#0A0A0A] mt-1 truncate">
                  {pinnedCountdown.title}
                </h3>
              </div>
              <Hourglass className="w-5 h-5 text-[#0A0A0A]/70 shrink-0" />
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2 text-center">
              {[
                { label: 'Days', value: cdParts.days },
                { label: 'Hours', value: cdParts.hours },
                { label: 'Min', value: cdParts.minutes },
                { label: 'Sec', value: cdParts.seconds },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-2xl bg-[#FAF8F5] border border-black/8 py-2.5 px-1"
                >
                  <p className="text-xl sm:text-2xl font-bold text-[#0A0A0A] tabular-nums">
                    {String(unit.value).padStart(2, '0')}
                  </p>
                  <p className="text-[11px] text-[#5C5852]">{unit.label}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <StatusModal
        open={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
      />
    </div>
  );
}