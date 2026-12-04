/* Selected date section w availability selector and overlap window */

import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { calendarService } from '../../services';
import { useSpace } from '../../context/SpaceContext';

const AVAILABILITY_OPTIONS = [
  { id: 'free', label: 'Free' },
  { id: 'partly_free', label: 'Partly free' },
  { id: 'busy', label: 'Busy' },
];

export function DayScheduleView() {
  const {
    selectedDateKey,
    setCalendarSubView,
    availabilityMap,
    setAvailabilityMap,
    itineraries,
    setItineraries,
    session,
    notify,
  } = useSpace();

  const dayRecord = availabilityMap[selectedDateKey] || {
    myStatus: 'free',
    myFreeFrom: '',
    myUntil: '',
    partnerStatus: 'partly_free',
    partnerWindow: '18:30 to 21:30',
    overlapLabel: 'Evening window open',
  };

  const [myStatus, setMyStatus] = useState(dayRecord.myStatus || 'free');
  const [myFreeFrom, setMyFreeFrom] = useState(dayRecord.myFreeFrom || '18:00');
  const [myUntil, setMyUntil] = useState(dayRecord.myUntil || '22:00');

  // Day itinerary plan inline editor state
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [planTime, setPlanTime] = useState('18:00');
  const [planTitle, setPlanTitle] = useState('');

  useEffect(() => {
    const rec = availabilityMap[selectedDateKey];
    setMyStatus(rec?.myStatus || 'free');
    setMyFreeFrom(rec?.myFreeFrom || '18:00');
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

  const handleSaveAvailability = async (nextStatus = myStatus, nextFrom = myFreeFrom, nextUntil = myUntil) => {
    const saved = await calendarService.saveDayAvailability(selectedDateKey, {
      myStatus: nextStatus,
      myFreeFrom: nextStatus === 'partly_free' ? nextFrom : '',
      myUntil: nextStatus === 'partly_free' ? nextUntil : '',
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
      {/* Top Back Bar */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setCalendarSubView('month')}
          className="p-2.5 rounded-full bg-white border border-black/10 hover:bg-[#FAF8F5] text-[#0A0A0A] cursor-pointer"
          aria-label="Back to month view"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0A0A0A]">
            {formattedDate}
          </h1>
          <p className="text-xs text-[#5C5852]">
            {activeTrip ? `Part of ${activeTrip.title}` : 'Daily availability & overlap'}
          </p>
        </div>
      </div>

      {/* Your Availability Selector */}
      <section className="bg-white rounded-3xl border border-black/10 p-5 sm:p-6 space-y-4">
        <h2 className="text-base sm:text-lg font-bold text-[#0A0A0A]">
          Your availability
        </h2>

        <div className="grid grid-cols-3 gap-2">
          {AVAILABILITY_OPTIONS.map((opt) => {
            const active = myStatus === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleStatusSelect(opt.id)}
                className={`py-2.5 px-3 rounded-2xl border text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                    : 'bg-[#FAF8F5] text-[#0A0A0A] border-black/12 hover:bg-[#F3EFE9]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Free from / Until displayed ONLY when Partly free is selected */}
        {myStatus === 'partly_free' ? (
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end bg-[#FAF8F5] border border-black/10 rounded-2xl p-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#5C5852] mb-1">
                Free from
              </label>
              <input
                type="time"
                value={myFreeFrom}
                onChange={(e) => setMyFreeFrom(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-black/15 text-sm font-semibold text-[#0A0A0A]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#5C5852] mb-1">
                Until
              </label>
              <input
                type="time"
                value={myUntil}
                onChange={(e) => setMyUntil(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-black/15 text-sm font-semibold text-[#0A0A0A]"
              />
            </div>
            <button
              type="button"
              onClick={() => handleSaveAvailability('partly_free', myFreeFrom, myUntil)}
              className="py-2.5 px-4 rounded-xl bg-[#0A0A0A] text-white text-xs font-semibold hover:bg-black/85 transition cursor-pointer"
            >
              Save window
            </button>
          </div>
        ) : null}
      </section>

      {/* Partner & Overlap Summary */}
      <section className="bg-white rounded-3xl border border-black/10 p-5 sm:p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#FAF8F5] border border-black/10 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-[#0A0A0A]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5C5852]">
              {session?.partner?.name || 'J'}&apos;s window &amp; overlap
            </p>
            <p className="text-sm sm:text-base font-bold text-[#0A0A0A] truncate">
              {dayRecord.partnerWindow}
            </p>
            <p className="text-xs text-[#5C5852] truncate">{dayRecord.overlapLabel}</p>
          </div>
        </div>
      </section>

      {/* Itinerary Plans for This Day (Editable & Deletable) */}
      {activeTrip ? (
        <section className="bg-white rounded-3xl border border-black/10 p-5 sm:p-6 space-y-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FF6B4A]">
              {activeTrip.title}
            </span>
            <h2 className="text-lg font-bold text-[#0A0A0A]">Day plans</h2>
          </div>

          {dayPlans.length === 0 ? (
            <p className="text-xs text-[#5C5852]">
              No specific plans added for this day yet.
            </p>
          ) : (
            <div className="divide-y divide-black/10">
              {dayPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="py-3 first:pt-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-[#FAF8F5] border border-black/10 text-[#0A0A0A] tabular-nums shrink-0">
                      {plan.time}
                    </span>
                    <p className="text-sm font-medium text-[#0A0A0A] truncate">
                      {plan.title}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditPlan(plan)}
                      aria-label="Edit plan"
                      className="p-2 rounded-xl bg-[#FAF8F5] hover:bg-[#F3EFE9] text-[#0A0A0A] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(plan.id)}
                      aria-label="Delete plan"
                      className="p-2 rounded-xl bg-[#FAF8F5] hover:bg-red-50 text-[#5C5852] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add / Edit Plan Form */}
          <form
            onSubmit={handlePlanSubmit}
            className="pt-3 border-t border-black/10 flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="time"
              value={planTime}
              onChange={(e) => setPlanTime(e.target.value)}
              className="px-3 py-2.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm font-semibold text-[#0A0A0A] sm:w-32"
            />
            <input
              type="text"
              value={planTitle}
              onChange={(e) => setPlanTitle(e.target.value)}
              placeholder={editingPlanId ? 'Update plan description' : 'Add a plan for this day...'}
              className="flex-1 px-3.5 py-2.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-2xl bg-[#0A0A0A] hover:bg-black/85 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              {editingPlanId ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Update</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Add plan</span>
                </>
              )}
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
}