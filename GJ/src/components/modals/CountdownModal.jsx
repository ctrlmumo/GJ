/* Handles both creating a new countdown (countdown = null) and viewing/editing/pinning/deleting an existing countdown (countdown = { ... }) */

import { useEffect, useState } from 'react';
import { Pencil, Pin, Trash2 } from 'lucide-react';
import { countdownService } from '../../services';
import { useSpace } from '../../context/SpaceContext';

const CATEGORIES = ['Meeting', 'Milestone', 'Anniversary', 'Other'];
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

function getBreakdown(targetIso) {
  const diff = Math.max(0, new Date(targetIso).getTime() - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export function CountdownModal({ open, onClose, countdown = null }) {
  const { setCountdowns, notify } = useSpace();
  const isExisting = Boolean(countdown);
  const canEdit = !countdown || countdown.canEdit !== false;

  const [editingOpen, setEditingOpen] = useState(!countdown);
  const [title, setTitle] = useState('');
  const [targetLocal, setTargetLocal] = useState('2026-12-20T18:00');
  const [category, setCategory] = useState('Meeting');
  const [scope, setScope] = useState('Shared');
  const [isRevealed, setIsRevealed] = useState(false);
  const [repeatYearly, setRepeatYearly] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (countdown) {
      setEditingOpen(false);
      setTitle(countdown.title || '');
      setTargetLocal(toDatetimeLocalValue(countdown.targetDate));
      setCategory(countdown.category || 'Meeting');
      setScope(countdown.scope || 'Shared');
      setIsRevealed(Boolean(countdown.isRevealed));
      setRepeatYearly(Boolean(countdown.repeatYearly));
      setPinned(Boolean(countdown.pinned));
    } else {
      setEditingOpen(true);
      setTitle('');
      setTargetLocal('2026-12-25T18:00');
      setCategory('Meeting');
      setScope('Shared');
      setIsRevealed(false);
      setRepeatYearly(false);
      setPinned(false);
    }
  }, [open, countdown]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    if (!title.trim() || !targetLocal) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        targetDate: new Date(targetLocal).toISOString(),
        category,
        scope,
        isRevealed,
        repeatYearly,
        pinned,
      };
      const updatedList = isExisting
        ? await countdownService.updateCountdown(countdown.id, payload)
        : await countdownService.createCountdown(payload);

      setCountdowns(updatedList);
      notify(isExisting ? 'Countdown updated' : 'Countdown added');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handlePinNow = async () => {
    if (!countdown || !canEdit) return;
    const updatedList = await countdownService.pinCountdown(countdown.id);
    setCountdowns(updatedList);
    notify('Pinned to Home screen');
    onClose();
  };

  const handleDelete = async () => {
    if (!countdown || !canEdit) return;
    const updatedList = await countdownService.deleteCountdown(countdown.id);
    setCountdowns(updatedList);
    notify('Countdown deleted');
    onClose();
  };

  const parts = countdown ? getBreakdown(countdown.targetDate) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-lg rounded-t-[32px] sm:rounded-[32px] border border-black/10 p-5 sm:p-8 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-[#FAF8F5] border border-black/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0A0A0A] mb-1">
              {scope}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0A0A] truncate">
              {isExisting ? title : 'New countdown'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FAF8F5] text-[#5C5852] hover:bg-[#0A0A0A] hover:text-white transition cursor-pointer"
          >
            ✕
          </button>
        </div>

        {isExisting && countdown.isPrivate ? (
          <p className="text-xs text-[#5C5852]">
            {countdown.isRevealed ? 'Private countdown · revealed to your partner' : 'Private countdown'}
          </p>
        ) : null}

        {/* Prototype Dark Countdown Timer Block when viewing an existing event */}
        {isExisting && parts ? (
          <div className="rounded-[24px] bg-[#0A0A0A] p-5 sm:p-6 text-white space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-white/65">Target date</span>
              <span className="font-semibold">
                {new Date(countdown.targetDate).toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: 'Days', val: parts.days },
                { label: 'Hours', val: parts.hours },
                { label: 'Min', val: parts.minutes },
                { label: 'Sec', val: parts.seconds },
              ].map((u) => (
                <div key={u.label} className="rounded-2xl bg-white/10 border border-white/10 py-3 px-1">
                  <span className="font-display block text-xl sm:text-2xl font-bold tabular-nums">
                    {String(u.val).padStart(2, '0')}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-white/60">
                    {u.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {editingOpen && canEdit ? (
          <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-[#FAF8F5]/80 border border-black/10 p-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C5852] mb-1">
                Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Our anniversary"
                className="w-full rounded-2xl border border-black/15 bg-white px-4 py-3 text-sm text-[#0A0A0A]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C5852] mb-1">
                Date &amp; time
              </label>
              <input
                type="datetime-local"
                required
                value={targetLocal}
                onChange={(e) => setTargetLocal(e.target.value)}
                className="w-full rounded-2xl border border-black/15 bg-white px-4 py-3 text-sm text-[#0A0A0A]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C5852] mb-1">
                  Who is it for?
                </label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className="w-full rounded-2xl border border-black/15 bg-white px-3 py-2.5 text-sm text-[#0A0A0A]"
                >
                  {SCOPES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C5852] mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-2xl border border-black/15 bg-white px-3 py-2.5 text-sm text-[#0A0A0A]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {scope === 'Personal' ? (
              <label className="flex items-start gap-2.5 text-xs font-medium text-[#0A0A0A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRevealed}
                  onChange={(e) => setIsRevealed(e.target.checked)}
                  className="accent-[#0A0A0A] w-4 h-4 mt-0.5"
                />
                <span>
                  Reveal to my partner
                  <span className="block text-[11px] text-[#5C5852] mt-0.5">
                    This countdown stays private until you choose to reveal it.
                  </span>
                </span>
              </label>
            ) : null}

            <div className="flex items-center justify-between gap-3 pt-1 text-xs font-medium text-[#0A0A0A]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="accent-[#0A0A0A] w-4 h-4"
                />
                <span>Pin to home screen</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={repeatYearly}
                  onChange={(e) => setRepeatYearly(e.target.checked)}
                  className="accent-[#0A0A0A] w-4 h-4"
                />
                <span>Repeat every year</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-2xl bg-[#0A0A0A] py-3 text-sm font-semibold text-white hover:bg-black/85 transition cursor-pointer"
            >
              {saving ? 'Saving...' : isExisting ? 'Save changes' : 'Save countdown'}
            </button>
          </form>
        ) : null}

        {isExisting && canEdit ? (
          <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-black/8">
            <button
              type="button"
              onClick={() => setEditingOpen((prev) => !prev)}
              className="flex items-center justify-center gap-1.5 rounded-2xl border border-black/15 bg-white py-3 px-3 text-xs sm:text-sm font-semibold text-[#0A0A0A] hover:bg-[#FAF8F5] transition cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={handlePinNow}
              className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#0A0A0A] py-3 px-3 text-xs sm:text-sm font-semibold text-white hover:bg-black/85 transition cursor-pointer"
            >
              <Pin className="w-4 h-4" />
              <span>{countdown.pinned ? 'Pinned' : 'Pin'}</span>
            </button>

            <button
              type="button"
              onClick={handleDelete}
              className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#FF5A36]/30 bg-[#FF5A36]/10 py-3 px-3 text-xs sm:text-sm font-semibold text-[#FF5A36] hover:bg-[#FF5A36] hover:text-white transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete</span>
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}