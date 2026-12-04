/* Handles both creating a new countdown (countdown = null) and viewing/editing/pinning/deleting an existing countdown (countdown = { ... }) */

import React, { useEffect, useState } from 'react';
import { Hourglass, Pin, Trash2, X } from 'lucide-react';
import { countdownService } from '../../services';
import { useSpace } from '../../context/SpaceContext';

const CATEGORIES = ['Meeting', 'Milestone', 'Anniversary'];
const SCOPES = ['Shared', 'Personal'];

function toDatetimeLocalValue(isoString) {
  if (!isoString) return '2026-12-20T18:00';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '2026-12-20T18:00';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function CountdownModal({ open, onClose, countdown = null }) {
  const { setCountdowns, notify } = useSpace();
  const isEditing = Boolean(countdown);

  const [title, setTitle] = useState('');
  const [targetLocal, setTargetLocal] = useState('2026-12-20T18:00');
  const [category, setCategory] = useState('Meeting');
  const [scope, setScope] = useState('Shared');
  const [repeatYearly, setRepeatYearly] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (countdown) {
      setTitle(countdown.title || '');
      setTargetLocal(toDatetimeLocalValue(countdown.targetDate));
      setCategory(countdown.category || 'Meeting');
      setScope(countdown.scope || 'Shared');
      setRepeatYearly(Boolean(countdown.repeatYearly));
      setPinned(Boolean(countdown.pinned));
    } else {
      setTitle('');
      setTargetLocal('2026-12-25T18:00');
      setCategory('Meeting');
      setScope('Shared');
      setRepeatYearly(false);
      setPinned(false);
    }
  }, [open, countdown]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !targetLocal) return;
    setSaving(true);
    try {
      const isoTarget = new Date(targetLocal).toISOString();
      const payload = {
        title: title.trim(),
        targetDate: isoTarget,
        category,
        scope,
        repeatYearly,
        pinned,
      };
      const updatedList = isEditing
        ? await countdownService.updateCountdown(countdown.id, payload)
        : await countdownService.createCountdown(payload);

      setCountdowns(updatedList);
      notify(isEditing ? 'Countdown updated' : 'Countdown added');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handlePinNow = async () => {
    if (!countdown) return;
    const updatedList = await countdownService.pinCountdown(countdown.id);
    setCountdowns(updatedList);
    notify('Pinned to top');
    onClose();
  };

  const handleDelete = async () => {
    if (!countdown) return;
    const updatedList = await countdownService.deleteCountdown(countdown.id);
    setCountdowns(updatedList);
    notify('Countdown deleted');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-black/10 p-5 sm:p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#FAF8F5] border border-black/10 flex items-center justify-center">
              <Hourglass className="w-4 h-4 text-[#0A0A0A]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0A0A0A]">
                {isEditing ? 'Countdown details' : 'Add countdown'}
              </h2>
              <p className="text-xs text-[#5C5852]">
                {isEditing ? 'Edit, pin to hero, or remove this event.' : 'Track a moment together or a personal milestone.'}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
              Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Airport pickup"
              className="w-full px-3.5 py-3 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
              Date &amp; time
            </label>
            <input
              type="datetime-local"
              required
              value={targetLocal}
              onChange={(e) => setTargetLocal(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm font-medium text-[#0A0A0A]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-xs sm:text-sm font-medium text-[#0A0A0A]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
                Visibility
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-xs sm:text-sm font-medium text-[#0A0A0A]"
              >
                {SCOPES.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF8F5] border border-black/10 rounded-2xl px-3.5 py-2.5">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0A0A0A] cursor-pointer">
              <input
                type="checkbox"
                checked={repeatYearly}
                onChange={(e) => setRepeatYearly(e.target.checked)}
                className="accent-[#0A0A0A] w-4 h-4"
              />
              <span>Repeat yearly</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0A0A0A] cursor-pointer">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="accent-[#0A0A0A] w-4 h-4"
              />
              <span>Pin to top</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] hover:bg-black/85 text-white text-sm font-semibold transition cursor-pointer"
          >
            {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Create countdown'}
          </button>
        </form>

        {isEditing ? (
          <div className="pt-3 border-t border-black/10 flex items-center gap-2.5">
            {!countdown.pinned ? (
              <button
                type="button"
                onClick={handlePinNow}
                className="flex-1 py-2.5 px-3 rounded-2xl bg-[#FAF8F5] hover:bg-[#F3EFE9] border border-black/12 text-xs font-semibold text-[#0A0A0A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Pin className="w-3.5 h-3.5 text-[#FF6B4A]" />
                <span>Pin to hero</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleDelete}
              className="flex-1 py-2.5 px-3 rounded-2xl bg-red-50 hover:bg-red-100 border border-red-200 text-xs font-semibold text-red-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}