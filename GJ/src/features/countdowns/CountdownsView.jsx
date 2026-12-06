/* Renders the pinned countdown and 'other events' cards */

import React, { useEffect, useState } from 'react';
import { ChevronRight, Pin, Plus, Repeat } from 'lucide-react';
import { countdownService } from '../../services';
import { useSpace } from '../../context/SpaceContext';
import { CountdownModal } from '../../components/modals/CountdownModal';

function computeParts(targetIso) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

function formatEventDate(targetIso) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(targetIso));
  } catch {
    return targetIso;
  }
}

export function CountdownsView() {
  const { countdowns, setCountdowns, notify } = useSpace();
  const [, setTick] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCountdown, setSelectedCountdown] = useState(null);

  useEffect(() => {
    const timer = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const heroCountdown = countdowns.find((c) => c.pinned) || null;
  const otherEvents = heroCountdown
    ? countdowns.filter((c) => c.id !== heroCountdown.id)
    : countdowns;

  const openCreate = () => {
    setSelectedCountdown(null);
    setModalOpen(true);
  };

  const openEdit = (cd) => {
    setSelectedCountdown(cd);
    setModalOpen(true);
  };

  const handleUnpin = async (e, id) => {
    e.stopPropagation();
    const updated = countdownService.unpinCountdown
      ? await countdownService.unpinCountdown(id)
      : countdowns.map((c) => (c.id === id ? { ...c, pinned: false } : c));
    setCountdowns(updated);
    notify?.('Unpinned');
  };

  const heroParts = heroCountdown ? computeParts(heroCountdown.targetDate) : null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A]">
            Countdowns
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0A0A0A] hover:bg-black/85 text-white text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </button>
      </div>

      {countdowns.length === 0 ? (
        <section className="bg-white rounded-3xl border border-dashed border-black/15 p-8 sm:p-10 text-center space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C5852]">
            No countdowns yet
          </p>
          <h2 className="font-display text-2xl font-bold text-[#0A0A0A]">
            Start tracking a date together
          </h2>
          <p className="text-xs sm:text-sm text-[#5C5852] max-w-md mx-auto">
            Add a visit, birthday, or milestone and pin your main one to Home.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] hover:bg-black/85 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add countdown</span>
          </button>
        </section>
      ) : (
        <>
          {/* Pinned Hero Countdown Card */}
          {heroCountdown && heroParts ? (
            <section
              onClick={() => openEdit(heroCountdown)}
              className="bg-[#0A0A0A] hover:bg-black/90 text-white rounded-3xl border border-black/10 p-5 sm:p-7 shadow-xs transition cursor-pointer relative"
            >
              {/* Top-right Unpin Button */}
              <button
                type="button"
                onClick={(e) => handleUnpin(e, heroCountdown.id)}
                title="Unpin countdown"
                aria-label="Unpin countdown"
                className="absolute top-5 right-5 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-[#FF6B4A] transition cursor-pointer"
              >
                <Pin className="w-4 h-4 fill-[#FF6B4A]" />
              </button>

              <div className="pr-12">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white text-[#0A0A0A]">
                    {heroCountdown.scope}
                  </span>
                  <span className="text-xs text-white/70">
                    {heroCountdown.category} &middot; {formatEventDate(heroCountdown.targetDate)}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
                  {heroCountdown.title}
                </h2>
              </div>

              <div className="mt-5 grid grid-cols-4 gap-2.5 sm:gap-3 text-center">
                {[
                  { label: 'Days', value: heroParts.days },
                  { label: 'Hours', value: heroParts.hours },
                  { label: 'Min', value: heroParts.minutes },
                  { label: 'Sec', value: heroParts.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-2xl bg-white/10 border border-white/10 py-3 sm:py-4 px-1"
                  >
                    <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
                      {String(unit.value).padStart(2, '0')}
                    </p>
                    <p className="text-[11px] sm:text-xs text-white/70 mt-0.5">
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Row-Formatted Other Events */}
          <section className="bg-white rounded-3xl border border-black/10 p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0A0A0A]">Other events</h2>
              <span className="text-xs text-[#5C5852]">
                {otherEvents.length} {otherEvents.length === 1 ? 'event' : 'events'}
              </span>
            </div>

            {otherEvents.length === 0 ? (
              <p className="text-xs text-[#5C5852]">
                No additional countdowns yet. Tap &ldquo;Add&rdquo; to track another date.
              </p>
            ) : (
              <div className="divide-y divide-black/10">
                {otherEvents.map((ev) => {
                  const parts = computeParts(ev.targetDate);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => openEdit(ev)}
                      className="w-full py-3.5 first:pt-1 last:pb-1 px-2 rounded-xl hover:bg-[#FAF8F5] flex items-center justify-between gap-3 text-left transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm sm:text-base font-bold text-[#0A0A0A] truncate">
                            {ev.title}
                          </p>
                          {ev.repeatYearly ? (
                            <Repeat className="w-3.5 h-3.5 text-[#5C5852] shrink-0" />
                          ) : null}
                        </div>
                        <p className="text-xs text-[#5C5852] mt-0.5">
                          {formatEventDate(ev.targetDate)} &middot; {ev.scope}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs sm:text-sm font-bold px-3 py-1 rounded-full bg-[#FAF8F5] border border-black/10 text-[#0A0A0A] tabular-nums">
                          {parts.days}d {parts.hours}h
                        </span>
                        <ChevronRight className="w-4 h-4 text-[#5C5852]" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      <CountdownModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        countdown={selectedCountdown}
      />
    </div>
  );
}