/* Home page */

import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Pin } from 'lucide-react';
import { STATUS_OPTIONS } from '../../data/seedData';
import { useSpace } from '../../context/SpaceContext';
import { StatusModal } from '../../components/modals/StatusModal';
import { StatusFace } from '../../components/ui/StatusFace';

function formatLocalClock(timeZone) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    }).format(new Date());
  } catch {
    return '19:16';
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

function toMinutes(value) {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})$/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function getAvailabilityRange(status, from, until, windowText = '') {
  if (status === 'free') return [0, 24 * 60];
  if (status === 'busy') return [0, 0];

  const times = String(windowText).match(/\d{1,2}:\d{2}/g) || [];
  const start = toMinutes(from || times[0]);
  const end = toMinutes(until || times[1]);
  return start !== null && end !== null ? [start, end] : [18 * 60, 21 * 60 + 30];
}

function getOverlap(todayInfo) {
  const [myStart, myEnd] = getAvailabilityRange(
    todayInfo.myStatus,
    todayInfo.myFreeFrom,
    todayInfo.myUntil
  );
  const [partnerStart, partnerEnd] = getAvailabilityRange(
    todayInfo.partnerStatus,
    '',
    '',
    todayInfo.partnerWindow
  );
  const start = Math.max(myStart, partnerStart);
  const end = Math.min(myEnd, partnerEnd);
  return end > start ? [start, end] : [0, 0];
}

function formatTime(minutes) {
  if (minutes === 24 * 60) return '24:00';
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function HomeView() {
  const {
    session,
    myStatus,
    availabilityMap,
    countdowns,
    openDaySchedule,
    navigateTab,
    notify,
  } = useSpace();

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const partner = session?.partner || null;
  const hasPartner = Boolean(partner);
  const inviteCode = session?.space?.code || session?.space?.inviteCode || '';

  const todayKey = useMemo(() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }, []);

  const todayInfo = availabilityMap[todayKey] || {
    myStatus: 'partly_free',
    myFreeFrom: '18:00',
    myUntil: '21:30',
    partnerStatus: 'partly_free',
    partnerWindow: '18:00 to 21:30',
  };
  const [overlapStart, overlapEnd] = getOverlap(todayInfo);
  const overlapWindow = overlapEnd > overlapStart
    ? `${formatTime(overlapStart)} – ${formatTime(overlapEnd)}`
    : 'No overlap';
  const overlapLeft = `${(overlapStart / (24 * 60)) * 100}%`;
  const overlapWidth = `${((overlapEnd - overlapStart) / (24 * 60)) * 100}%`;

  const partnerStatusObj =
    STATUS_OPTIONS.find((s) => s.id === partner?.status) || STATUS_OPTIONS[0];
  const myStatusObj =
    STATUS_OPTIONS.find((s) => s.id === myStatus?.status) || STATUS_OPTIONS[0];

  const activeStyle = session?.user?.avatarStyle || 'classic_smile';
  const myAvatarPng =
    session?.user?.customStatusAvatars?.[activeStyle]?.[myStatusObj.id] || '';
  const partnerStyle = partner?.avatarStyle || 'classic_smile';
  const partnerAvatarPng =
    partner?.customStatusAvatars?.[partnerStyle]?.[partnerStatusObj.id] || '';

  const pinnedCountdown =
    countdowns.find((c) => c.pinned) || countdowns[0] || null;
  const cdParts = pinnedCountdown
    ? getCountdownParts(pinnedCountdown.targetDate)
    : null;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteCode);
      notify?.('Invite code copied');
    } catch {
      notify?.(`Code: ${inviteCode}`);
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Title Row */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0A0A0A]">
            Home
          </h1>
          <p className="text-sm text-[#5C5852] mt-1">
            {new Intl.DateTimeFormat('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            }).format(new Date())}{' '}
            &middot; {session?.user?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'}
            {partner?.timezone ? ` · ${partner.timezone}` : ''}
          </p>
        </div>
      </div>

      {/* Top Row: Partner Card + Today Timeline Card (2-Column Grid on Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Partner Card or Waiting State */}
        {!hasPartner ? (
          <section className="bg-[#FAF8F5]/85 rounded-[28px] border border-dashed border-black/15 p-6 sm:p-7 shadow-xs flex flex-col justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C5852]">
                Space pending &middot; 1 of 2 joined
              </p>
              <h2 className="font-display text-2xl font-bold text-[#0A0A0A]">
                Waiting for partner to join
              </h2>
              <p className="text-xs sm:text-sm text-[#5C5852]">
                Share your invite code so their live status, local time, and overlap appear here.
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="rounded-xl bg-white border border-black/10 px-3 py-2 font-mono text-xs font-semibold tracking-wider text-[#0A0A0A]">
                {inviteCode || 'Generating code...'}
              </span>
              <button
                type="button"
                disabled={!inviteCode}
                onClick={handleCopyInvite}
                className="rounded-xl bg-[#0A0A0A] hover:bg-black/85 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition cursor-pointer"
              >
                Copy
              </button>
            </div>
          </section>
        ) : (
          <section className="bg-white rounded-[28px] border border-black/6 p-6 sm:p-7 shadow-xs flex items-center gap-5">
            <StatusFace status={partnerStatusObj.id} pngUrl={partnerAvatarPng} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#5C5852]">Partner</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0A0A] mt-0.5 truncate">
                {partner.name} is {partnerStatusObj.label.toLowerCase()}
              </h2>
              <p className="text-sm text-[#5C5852] mt-1 truncate">
                {formatLocalClock(partner.timezone)} for {partner.name}
                {partner.note ? ` · ${partner.note}` : ''}
              </p>
            </div>
          </section>
        )}

        {/* Today Card with Visual Overlap Bar */}
        <section
          onClick={() => openDaySchedule(todayKey)}
          className="bg-white hover:bg-[#FFFDF9] rounded-[28px] border border-black/6 p-6 sm:p-7 shadow-xs flex flex-col justify-between gap-5 transition cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-[#0A0A0A]">Today</h2>
            <span className="text-xs font-medium px-3 py-1 rounded-full bg-[#FAF8F5] border border-black/8 text-[#5C5852] tabular-nums">
              {overlapWindow}
            </span>
          </div>

          {/* Horizontal Timeline Track */}
          <div className="space-y-2">
            <div className="h-2.5 w-full rounded-full bg-[#EFECE6] relative overflow-hidden">
              <div
                className="absolute top-0 bottom-0 rounded-full bg-[#0A0A0A]"
                style={{ left: overlapLeft, width: overlapWidth }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#5C5852] tabular-nums">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>24:00</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-sm">
            <p className="text-[#5C5852]">
              Overlap{' '}
              <strong className="font-semibold text-[#0A0A0A] tabular-nums">
                {overlapWindow}
              </strong>
            </p>
            <span className="inline-flex items-center gap-1 font-medium text-[#0A0A0A] underline underline-offset-4 group-hover:translate-x-0.5 transition">
              View day
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </section>
      </div>

      {/* Stacked Bottom Cards: Your Status (White) + Pinned Countdown (Dark Ink) */}
      <div className="flex flex-col gap-5">
        {/* Your Status Card */}
        <section className="bg-white rounded-[28px] border border-black/6 p-5 sm:p-6 shadow-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <StatusFace status={myStatusObj.id} pngUrl={myAvatarPng} size="md" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#5C5852]">Your status</p>
              <h3 className="font-display text-2xl font-bold text-[#0A0A0A] leading-tight truncate">
                {myStatusObj.label}
              </h3>
              <p className="text-xs text-[#5C5852] mt-0.5 truncate">
                {myStatus?.durationMode === 'custom_time' && myStatus?.customUntilTime
                  ? `Until ${myStatus.customUntilTime}`
                  : 'Until I change it'}
                {myStatus?.note ? ` · ${myStatus.note}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStatusModalOpen(true)}
            className="px-5 py-2.5 rounded-full bg-white hover:bg-[#FAF8F5] border border-black/15 text-sm font-medium text-[#0A0A0A] transition cursor-pointer shrink-0"
          >
            Change
          </button>
        </section>

        {/* Dark High-Contrast Pinned Countdown Card */}
        {pinnedCountdown && cdParts ? (
          <section
            onClick={() => navigateTab('countdowns')}
            className="bg-[#0A0A0A] hover:bg-[#141414] text-white rounded-[28px] p-6 sm:p-7 shadow-sm transition cursor-pointer"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/65">
                  <Pin className="w-3.5 h-3.5 text-[#FF6B4A]" />
                  Pinned countdown &middot; {pinnedCountdown.scope}
                </span>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                  {pinnedCountdown.title}
                </h3>
              </div>

              <div className="flex items-center gap-3 sm:gap-5 text-right tabular-nums">
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold">
                    {cdParts.days}
                  </p>
                  <p className="text-[11px] text-white/60">days</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold">
                    {String(cdParts.hours).padStart(2, '0')}
                  </p>
                  <p className="text-[11px] text-white/60">hrs</p>
                </div>
                <div>
                  <p className="font-display text-2xl sm:text-3xl font-bold">
                    {String(cdParts.minutes).padStart(2, '0')}
                  </p>
                  <p className="text-[11px] text-white/60">min</p>
                </div>
              </div>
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