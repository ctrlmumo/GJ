/* Selected date section w availability selector and overlap window */

import { useEffect, useState } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { calendarService } from '../../services';
import { useSpace } from '../../context/SpaceContext';

const AVAILABILITY_OPTIONS = [
  { id: 'free', label: 'Free' },
  { id: 'partly_free', label: 'Partly free' },
  { id: 'busy', label: 'Busy' },
];

function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function toPct(timeStr, fallbackPct) {
  if (!timeStr || !timeStr.includes(':')) return fallbackPct;
  const [h, min] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(min)) return fallbackPct;
  return Math.max(0, Math.min(100, ((h + min / 60) / 24) * 100));
}

export function DayScheduleView() {
  const {
    selectedDateKey,
    setSelectedDateKey,
    setCalendarSubView,
    availabilityMap,
    setAvailabilityMap,
    itineraries,
    setItineraries,
    session,
    notify,
  } = useSpace();

  const hasPartner = Boolean(session?.partner);
  const dayRecord = availabilityMap[selectedDateKey] || {
    myStatus: 'free',
    myFreeFrom: '16:00',
    myUntil: '22:00',
    partnerStatus: 'partly_free',
    partnerWindow: '17:00 to 22:00',
    overlapLabel: '17:00 – 22:00',
  };

  const [myStatus, setMyStatus] = useState(dayRecord.myStatus || 'free');
  const [myFreeFrom, setMyFreeFrom] = useState(dayRecord.myFreeFrom || '16:00');
  const [myUntil, setMyUntil] = useState(dayRecord.myUntil || '22:00');

  // Day itinerary plan inline editor state
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [planTime, setPlanTime] = useState('18:00');
  const [planTitle, setPlanTitle] = useState('');

  useEffect(() => {
    const rec = availabilityMap[selectedDateKey];
    setMyStatus(rec?.myStatus || 'free');
    setMyFreeFrom(rec?.myFreeFrom || '16:00');
    setMyUntil(rec?.myUntil || '22:00');
    setEditingPlanId(null);
    setPlanTitle('');
    setPlanTime('18:00');
  }, [selectedDateKey, availabilityMap]);

  const activeTrip = itineraries.find(
    (trip) => selectedDateKey >= trip.startDate && selectedDateKey <= trip.endDate
  );
  const dayPlans = activeTrip?.eventsByDay?.[selectedDateKey] || [];

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${selectedDateKey}T00:00:00`));

  // Compute 3-row timeline geometry (00 to 24h)
  const partnerStatus = dayRecord.partnerStatus || 'partly_free';
  const parsePartnerWindow = (windowText) => {
    const match = String(windowText || '').match(/(\d{1,2}:\d{2}).*?(\d{1,2}:\d{2})/);
    return match ? [match[1], match[2]] : ['17:00', '22:00'];
  };
  const [partnerFrom, partnerUntil] = parsePartnerWindow(dayRecord.partnerWindow);
  const jStartPct = partnerStatus === 'free'
    ? 0
    : partnerStatus === 'busy'
    ? 0
    : toPct(partnerFrom, (17 / 24) * 100);
  const jEndPct = partnerStatus === 'free'
    ? 100
    : partnerStatus === 'busy'
    ? 0
    : toPct(partnerUntil, (22 / 24) * 100);

  let youLeftPct = 0;
  let youWidthPct = 0;
  if (myStatus === 'free') {
    youLeftPct = 0;
    youWidthPct = 100;
  } else if (myStatus === 'partly_free') {
    const s = toPct(myFreeFrom, (16 / 24) * 100);
    const e = Math.max(s + 4, toPct(myUntil, (22 / 24) * 100));
    youLeftPct = s;
    youWidthPct = e - s;
  }

  const youEndPct = youLeftPct + youWidthPct;
  const ovStartPct = Math.max(youLeftPct, jStartPct);
  const ovEndPct = Math.min(youEndPct, jEndPct);
  const ovWidthPct = Math.max(0, ovEndPct - ovStartPct);

  const overlapText =
    ovWidthPct > 0
      ? `Overlap ${partnerStatus === 'free' ? 'all available hours' : `${partnerFrom || '17:00'} – ${partnerUntil || '22:00'}`}`
      : 'No direct overlap';

  const handleSaveAvailability = async (
    nextStatus = myStatus,
    nextFrom = myFreeFrom,
    nextUntil = myUntil
  ) => {
    const optimistic = {
      myStatus: nextStatus,
      myFreeFrom: nextStatus === 'partly_free' ? nextFrom : '',
      myUntil: nextStatus === 'partly_free' ? nextUntil : '',
      partnerStatus: dayRecord.partnerStatus,
      partnerWindow: dayRecord.partnerWindow,
      overlapLabel:
        nextStatus === 'partly_free'
          ? `${nextFrom} – ${nextUntil}`
          : nextStatus === 'free'
          ? '17:00 – 22:00'
          : 'No overlap',
    };
    setAvailabilityMap((prev) => ({ ...prev, [selectedDateKey]: optimistic }));
    const saved = await calendarService.saveDayAvailability(selectedDateKey, {
      myStatus: nextStatus,
      myFreeFrom: nextStatus === 'partly_free' ? nextFrom : '',
      myUntil: nextStatus === 'partly_free' ? nextUntil : '',
      overlapLabel:
        nextStatus === 'partly_free'
          ? `${nextFrom} – ${nextUntil}`
          : nextStatus === 'free'
          ? '17:00 – 22:00'
          : 'No overlap',
    });
    setAvailabilityMap((prev) => ({ ...prev, [selectedDateKey]: saved }));
    notify('Availability updated');
  };

  const handleStatusSelect = async (statusId) => {
    setMyStatus(statusId);
    await handleSaveAvailability(statusId, myFreeFrom, myUntil);
  };

  const handlePlanSubmit = async (e) => {
    e.preventDefault();
    if (!activeTrip || !planTitle.trim()) return;
    await calendarService.upsertDayPlan(activeTrip.id, selectedDateKey, {
      id: editingPlanId || undefined,
      time: planTime,
      title: planTitle.trim(),
    });
    const refreshed = await calendarService.listItineraries();
    setItineraries(refreshed);
    notify(editingPlanId ? 'Plan updated' : 'Plan added');
    setEditingPlanId(null);
    setPlanTitle('');
    setPlanTime('18:00');
  };

  const startEditPlan = (plan) => {
    setEditingPlanId(plan.id);
    setPlanTime(plan.time || '18:00');
    setPlanTitle(plan.title || '');
  };

  const handleDeletePlan = async (planId) => {
    if (!activeTrip) return;
    await calendarService.deleteDayPlan(activeTrip.id, selectedDateKey, planId);
    const refreshed = await calendarService.listItineraries();
    setItineraries(refreshed);
    if (editingPlanId === planId) {
      setEditingPlanId(null);
      setPlanTitle('');
    }
    notify('Plan removed');
  };

  return (
    <div className="space-y-5">
      {/* Top Bar with Back + Prev/Next Day Arrows */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setCalendarSubView('month')}
          className="inline-flex items-center gap-2 rounded-full bg-white border border-black/10 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0A0A0A] hover:bg-[#FAF8F5] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-1.5 bg-white border border-black/10 rounded-full p-1">
          <button
            type="button"
            onClick={() => setSelectedDateKey(shiftDateKey(selectedDateKey, -1))}
            aria-label="Previous day"
            className="p-2 rounded-full hover:bg-[#FAF8F5] text-[#0A0A0A] transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold px-2 text-[#0A0A0A] tabular-nums">
            {selectedDateKey}
          </span>
          <button
            type="button"
            onClick={() => setSelectedDateKey(shiftDateKey(selectedDateKey, 1))}
            aria-label="Next day"
            className="p-2 rounded-full hover:bg-[#FAF8F5] text-[#0A0A0A] transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Availability & 3-Row Timeline Card */}
      <section className="bg-white rounded-[28px] border border-black/10 p-5 sm:p-8 space-y-6">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FF6B4A]">
            Day schedule
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0A0A] mt-1">
            {formattedDate}
          </h1>
        </div>

        {/* Your Day Status Segmented Pills */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C5852] mb-2">
            Your day
          </label>
          <div className="grid grid-cols-3 gap-2">
            {AVAILABILITY_OPTIONS.map((opt) => {
              const active = myStatus === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleStatusSelect(opt.id)}
                  className={`py-2.5 sm:py-3 px-2 rounded-2xl border text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                      : 'bg-white text-[#0A0A0A] border-black/15 hover:bg-[#FAF8F5]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Free from / Until Inputs ONLY when Partly free is selected */}
        {myStatus === 'partly_free' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C5852] mb-1.5">
                Free from
              </label>
              <input
                type="time"
                value={myFreeFrom}
                onChange={(e) => setMyFreeFrom(e.target.value)}
                onBlur={() => handleSaveAvailability('partly_free', myFreeFrom, myUntil)}
                className="w-full px-4 py-3 rounded-2xl bg-white border border-black/15 font-display text-lg font-semibold text-[#0A0A0A]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C5852] mb-1.5">
                Until
              </label>
              <input
                type="time"
                value={myUntil}
                onChange={(e) => setMyUntil(e.target.value)}
                onBlur={() => handleSaveAvailability('partly_free', myFreeFrom, myUntil)}
                className="w-full px-4 py-3 rounded-2xl bg-white border border-black/15 font-display text-lg font-semibold text-[#0A0A0A]"
              />
            </div>
          </div>
        ) : null}

        {/* Empty state */}
        {!hasPartner ? (
          <div className="rounded-2xl bg-[#FAF8F5]/80 border border-dashed border-black/15 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs sm:text-sm font-medium text-[#0A0A0A]">
                <strong>Partner:</strong> not joined yet
              </p>
              <span className="rounded-full bg-white border border-black/10 px-3 py-1 text-[11px] font-semibold text-[#5C5852]">
                Pending &middot; 1 of 2
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="w-11 shrink-0 text-xs font-semibold text-[#5C5852]">You</span>
              <div className="relative h-3 flex-1 rounded-full bg-neutral-200/80 overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 rounded-full bg-neutral-700 transition-all duration-300"
                  style={{ left: `${youLeftPct}%`, width: `${youWidthPct}%` }}
                />
              </div>
            </div>

            <p className="text-xs text-[#5C5852] pt-1">
              Your availability is saved. Once your partner joins with your invite code, their schedule and mutual overlap appear here.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#FAF8F5] border border-black/8 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-[#0A0A0A]">
                <strong>{session.partner.name}:</strong>{' '}
                {partnerStatus === 'free' ? 'free' : partnerStatus === 'busy' ? 'busy' : 'partly free'}{' '}
                <span className="text-xs text-[#5C5852]">
                  {dayRecord.partnerWindow || '17:00 to 22:00'} your time
                </span>
              </p>
              <span className="rounded-full bg-[#0A0A0A] px-3 py-1 text-xs font-semibold text-white">
                {overlapText}
              </span>
            </div>

            <div className="space-y-3 pt-1">
              {/* Row 1: You */}
              <div className="flex items-center gap-3">
                <span className="w-11 shrink-0 text-xs font-semibold text-[#5C5852]">You</span>
                <div className="relative h-3 flex-1 rounded-full bg-neutral-200/80 overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 rounded-full bg-neutral-700 transition-all duration-300"
                    style={{ left: `${youLeftPct}%`, width: `${youWidthPct}%` }}
                  />
                </div>
              </div>

              {/* Row 2: J */}
              <div className="flex items-center gap-3">
                <span className="w-11 shrink-0 text-xs font-semibold text-[#5C5852]">
                  {session.partner.name}
                </span>
                <div className="relative h-3 flex-1 rounded-full bg-neutral-200/80 overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 rounded-full bg-neutral-400 transition-all duration-300"
                    style={{ left: `${jStartPct}%`, width: `${jEndPct - jStartPct}%` }}
                  />
                </div>
              </div>

              {/* Row 3: Both */}
              <div className="flex items-center gap-3">
                <span className="w-11 shrink-0 text-xs font-bold text-[#0A0A0A]">Both</span>
                <div className="relative h-3.5 flex-1 rounded-full bg-neutral-200/80 overflow-hidden">
                  <div
                    className="absolute top-0 bottom-0 rounded-full bg-[#0A0A0A] transition-all duration-300"
                    style={{ left: `${ovStartPct}%`, width: `${ovWidthPct}%` }}
                  />
                </div>
              </div>

              {/* Hour Ruler */}
              <div className="flex items-center gap-3">
                <span className="w-11 shrink-0" />
                <div className="flex-1 flex justify-between text-[10px] font-medium text-[#5C5852] tabular-nums">
                  <span>00</span>
                  <span>06</span>
                  <span>12</span>
                  <span>18</span>
                  <span>24</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Save / Cancel Footer */}
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => setCalendarSubView('month')}
            className="w-full sm:w-auto rounded-2xl border border-black/15 bg-white px-6 py-3 text-sm font-semibold text-[#0A0A0A] hover:bg-[#FAF8F5] transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => handleSaveAvailability(myStatus, myFreeFrom, myUntil)}
            className="w-full sm:w-auto rounded-2xl bg-[#0A0A0A] px-8 py-3 text-sm font-semibold text-white hover:bg-black/85 transition cursor-pointer"
          >
            Save
          </button>
        </div>
      </section>

      {/* Itinerary Plans for This Day */}
      {activeTrip ? (
        <section className="bg-[#0A0A0A] text-white rounded-[28px] p-5 sm:p-6 space-y-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
              {activeTrip.title}
            </span>
            <h2 className="font-display text-xl font-bold text-white">Day plans</h2>
          </div>

          {dayPlans.length === 0 ? (
            <p className="text-xs text-white/65">No plans added for this day yet.</p>
          ) : (
            <div className="divide-y divide-white/10">
              {dayPlans.map((plan) => (
                <div key={plan.id} className="py-3 first:pt-0 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white/15 text-white tabular-nums shrink-0">
                      {plan.time}
                    </span>
                    <p className="text-sm font-medium text-white truncate">{plan.title}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditPlan(plan)}
                      aria-label="Edit plan"
                      className="p-1.5 rounded-lg text-white/75 hover:bg-white/15 hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(plan.id)}
                      aria-label="Delete plan"
                      className="p-1.5 rounded-lg text-white/75 hover:bg-red-500/25 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handlePlanSubmit} className="pt-3 border-t border-white/10 flex flex-col sm:flex-row gap-2">
            <input
              type="time"
              value={planTime}
              onChange={(e) => setPlanTime(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white sm:w-32"
            />
            <input
              type="text"
              value={planTitle}
              onChange={(e) => setPlanTitle(e.target.value)}
              placeholder={editingPlanId ? 'Update plan...' : 'Add a plan for this day...'}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/50"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-white text-[#0A0A0A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#FAF8F5] cursor-pointer shrink-0"
            >
              {editingPlanId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{editingPlanId ? 'Update' : 'Add plan'}</span>
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
