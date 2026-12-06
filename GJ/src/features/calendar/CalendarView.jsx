/* Calendar page */

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useSpace } from '../../context/SpaceContext';
import { ItineraryModal } from '../../components/modals/ItineraryModal';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toDateKey(year, monthIndex, day) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getTodayKey() {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

function formatShortRange(startStr, endStr) {
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  const s = new Date(`${startStr}T00:00:00`);
  const e = new Date(`${endStr}T00:00:00`);
  return startStr === endStr ? fmt.format(s) : `${fmt.format(s)} – ${fmt.format(e)}`;
}

export function CalendarView() {
  const { availabilityMap, itineraries, openDaySchedule, selectedDateKey } = useSpace();
  const [cursorDate, setCursorDate] = useState(() => new Date(2026, 11, 1)); // Dec 2026 default
  const [itineraryModalOpen, setItineraryModalOpen] = useState(false);

  const year = cursorDate.getFullYear();
  const monthIndex = cursorDate.getMonth();
  const todayKey = useMemo(() => getTodayKey(), []);

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        month: 'long',
        year: 'numeric',
      }).format(cursorDate),
    [cursorDate]
  );

  const cells = useMemo(() => {
    const firstDay = new Date(year, monthIndex, 1);
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const grid = [];

    for (let i = 0; i < startOffset; i += 1) {
      grid.push({ empty: true, key: `empty_${i}` });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateKey = toDateKey(year, monthIndex, day);
      grid.push({ empty: false, day, dateKey });
    }
    return grid;
  }, [year, monthIndex]);

  const getItinerarySpanInfo = (dateKey) => {
    const match = itineraries.find(
      (trip) => dateKey >= trip.startDate && dateKey <= trip.endDate
    );
    if (!match) return null;
    return {
      trip: match,
      isStart: dateKey === match.startDate,
      isEnd: dateKey === match.endDate,
    };
  };

  const getAvailabilityDot = (status) => {
    if (status === 'free') return 'bg-emerald-500';
    if (status === 'partly_free') return 'bg-amber-500';
    if (status === 'busy') return 'bg-rose-500';
    return 'bg-black/20';
  };

  return (
    <div className="space-y-5">
      {/* Header & Month Controls */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A]">
            Calendar
          </h1>
          <p className="text-xs sm:text-sm text-[#5C5852]">
            Tap any day to set free times or edit visit plans.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white border border-black/10 rounded-full p-1">
          <button
            type="button"
            onClick={() => setCursorDate(new Date(year, monthIndex - 1, 1))}
            aria-label="Previous month"
            className="p-2 rounded-full hover:bg-[#FAF8F5] text-[#0A0A0A] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs sm:text-sm font-semibold px-2 text-[#0A0A0A] whitespace-nowrap">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => setCursorDate(new Date(year, monthIndex + 1, 1))}
            aria-label="Next month"
            className="p-2 rounded-full hover:bg-[#FAF8F5] text-[#0A0A0A] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Monthly Grid Card */}
      <section className="bg-white rounded-3xl border border-black/10 p-4 sm:p-6 shadow-xs space-y-3">
        <div className="grid grid-cols-7 text-center">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="text-[11px] font-semibold text-[#5C5852] py-1">
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1.5">
          {cells.map((cell) => {
            if (cell.empty) {
              return <div key={cell.key} className="h-12 sm:h-14" />;
            }

            const avail = availabilityMap[cell.dateKey];
            const span = getItinerarySpanInfo(cell.dateKey);
            const isToday = cell.dateKey === todayKey;

            const spanClasses = span
              ? `gj-itinerary-span ${span.isStart ? 'gj-itinerary-start' : ''} ${
                  span.isEnd ? 'gj-itinerary-end' : ''
                }`
              : 'rounded-2xl hover:bg-[#FAF8F5]';

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => openDaySchedule(cell.dateKey)}
                className={`h-12 sm:h-14 flex flex-col items-center justify-center gap-1 transition cursor-pointer relative ${spanClasses} ${
                  isToday ? 'border-2 border-[#0A0A0A] rounded-2xl font-bold' : ''
                }`}
              >
                <span className="text-xs sm:text-sm font-semibold text-[#0A0A0A]">
                  {cell.day}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${getAvailabilityDot(
                    avail?.myStatus
                  )}`}
                />
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="pt-3 border-t border-black/10 flex flex-wrap items-center gap-4 text-[11px] text-[#5C5852]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Free
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" /> Partly free
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500" /> Busy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-2 rounded-full bg-[#FF6B4A]/30 border border-[#FF6B4A]" />{' '}
            Itinerary span
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm border-2 border-[#0A0A0A] inline-block" />{' '}
            Today
          </span>
        </div>
      </section>

      {/* Scheduled Itineraries Section (+ Add itinerary beside header) */}
      <section className="bg-white rounded-3xl border border-black/10 p-5 sm:p-6 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-bold text-[#0A0A0A]">
            Scheduled itineraries
          </h2>
          <button
            type="button"
            onClick={() => setItineraryModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0A0A0A] hover:bg-black/85 text-white text-xs font-semibold transition cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add itinerary</span>
          </button>
        </div>

        {itineraries.length === 0 ? (
          <p className="text-xs text-[#5C5852]">
            No multi-day visits scheduled yet. Tap &ldquo;Add itinerary&rdquo; to highlight a trip.
          </p>
        ) : (
          <div className="divide-y divide-black/10">
            {itineraries.map((trip) => {
              const totalPlans = Object.values(trip.eventsByDay || {}).reduce(
                (acc, arr) => acc + arr.length,
                0
              );

              return (
                <button
                  key={trip.id}
                  type="button"
                  onClick={() => openDaySchedule(trip.startDate)}
                  className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F5] rounded-xl px-2 transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-bold text-[#0A0A0A] truncate">
                      {trip.title}
                    </p>
                    <p className="text-xs text-[#5C5852]">
                      {formatShortRange(trip.startDate, trip.endDate)}
                    </p>
                  </div>
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#FAF8F5] border border-black/10 text-[#0A0A0A] shrink-0">
                    {totalPlans} {totalPlans === 1 ? 'plan' : 'plans'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <ItineraryModal
        open={itineraryModalOpen}
        onClose={() => setItineraryModalOpen(false)}
        defaultStartDate={selectedDateKey}
      />
    </div>
  );
}