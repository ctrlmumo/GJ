/* Creates a multi-day itinerary span (title, start date, end date) and persists it via calendarService */

import React, { useEffect, useState } from 'react';
import { CalendarRange, X } from 'lucide-react';
import { calendarService } from '../../services';
import { useSpace } from '../../context/SpaceContext';

export function ItineraryModal({ open, onClose, defaultStartDate = '2026-12-14' }) {
  const { setItineraries, notify } = useSpace();
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultStartDate);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setStartDate(defaultStartDate);
    setEndDate(defaultStartDate);
  }, [open, defaultStartDate]);

  if (!open) return null;

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim() || !startDate || !endDate) return;
    setSaving(true);
    try {
      await calendarService.createItinerary({
        title: title.trim(),
        startDate,
        endDate,
      });
      const updatedList = await calendarService.listItineraries();
      setItineraries(updatedList);
      notify('Itinerary added');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-black/10 p-5 sm:p-6 shadow-xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#FAF8F5] border border-black/10 flex items-center justify-center">
              <CalendarRange className="w-4 h-4 text-[#0A0A0A]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0A0A0A]">Add itinerary</h2>
              <p className="text-xs text-[#5C5852]">
                Highlight a visit or multi-day plan on your calendar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full bg-[#FAF8F5] hover:bg-[#F3EFE9] text-[#0A0A0A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
              Trip or itinerary name
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Weekend coast getaway"
              className="w-full px-3.5 py-3 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
                Start date
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) setEndDate(e.target.value);
                }}
                className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-xs sm:text-sm font-medium text-[#0A0A0A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
                End date
              </label>
              <input
                type="date"
                required
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-xs sm:text-sm font-medium text-[#0A0A0A]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] hover:bg-black/85 text-white text-sm font-semibold transition cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save itinerary'}
          </button>
        </form>
      </div>
    </div>
  );
}