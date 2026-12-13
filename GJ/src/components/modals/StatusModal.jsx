/* Status change form */

import { useEffect, useState } from 'react';
import { Clock, X } from 'lucide-react';
import { STATUS_OPTIONS } from '../../data/seedData';
import { statusService } from '../../services';
import { useSpace } from '../../context/SpaceContext';

export function StatusModal({ open, onClose }) {
  const { session, myStatus, setMyStatus, notify } = useSpace();
  const [selectedStatus, setSelectedStatus] = useState(myStatus?.status || 'free');
  const [note, setNote] = useState(myStatus?.note || '');
  const [durationMode, setDurationMode] = useState(myStatus?.durationMode || 'indefinite');
  const [customUntilTime, setCustomUntilTime] = useState(myStatus?.customUntilTime || '23:30');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !myStatus) return;
    setSelectedStatus(myStatus.status || 'free');
    setNote(myStatus.note || '');
    setDurationMode(myStatus.durationMode || 'indefinite');
    setCustomUntilTime(myStatus.customUntilTime || '23:30');
  }, [open, myStatus]);

  if (!open) return null;

  const activeStyle = session?.user?.avatarStyle || 'classic_smile';
  const customAvatars = session?.user?.customStatusAvatars?.[activeStyle] || {};

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const customUntilAt = durationMode === 'custom_time'
      ? (() => {
          const [hours, minutes] = customUntilTime.split(':').map(Number);
          const until = new Date();
          until.setHours(hours, minutes, 0, 0);
          if (until.getTime() <= Date.now()) until.setDate(until.getDate() + 1);
          return until.toISOString();
        })()
      : undefined;
    const optimistic = {
      ...myStatus,
      status: selectedStatus,
      note: note.trim(),
      durationMode,
      customUntilTime: durationMode === 'custom_time' ? customUntilTime : '',
    };
    setMyStatus(optimistic);
    notify('Status updated');
    onClose();
    try {
      const updated = await statusService.updateMyStatus({
        status: selectedStatus,
        note: note.trim(),
        durationMode,
        customUntilTime: durationMode === 'custom_time' ? customUntilTime : '',
        customUntilAt,
      });
      setMyStatus(updated);
    } catch (error) {
      setMyStatus(myStatus);
      notify(error?.message || 'Could not update status');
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
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-black/10 p-5 sm:p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#0A0A0A]">Set your status</h2>
            <p className="text-xs text-[#5C5852]">
              Visible immediately on {session?.partner?.name || 'J'}&apos;s home screen.
            </p>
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

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {STATUS_OPTIONS.map((option) => {
              const active = selectedStatus === option.id;
              const pngUrl = customAvatars[option.id];

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSelectedStatus(option.id)}
                  className={`p-3 rounded-2xl border text-left flex flex-col items-center text-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                      : 'bg-[#FAF8F5] text-[#0A0A0A] border-black/10 hover:bg-[#F3EFE9]'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-white/90 flex items-center justify-center border border-black/10">
                    {pngUrl ? (
                      <img
                        src={pngUrl}
                        alt={option.label}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xl" aria-hidden="true">
                        {option.emoji}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold leading-tight">{option.label}</span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
              Short note (optional)
            </label>
            <input
              type="text"
              maxLength={80}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Studying until 8, free after"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#5C5852]">
              Duration
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDurationMode('indefinite')}
                className={`py-2.5 px-3 rounded-2xl border text-xs font-semibold transition cursor-pointer ${
                  durationMode === 'indefinite'
                    ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                    : 'bg-[#FAF8F5] text-[#0A0A0A] border-black/12'
                }`}
              >
                Until I change it
              </button>
              <button
                type="button"
                onClick={() => setDurationMode('custom_time')}
                className={`py-2.5 px-3 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  durationMode === 'custom_time'
                    ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                    : 'bg-[#FAF8F5] text-[#0A0A0A] border-black/12'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Custom time</span>
              </button>
            </div>

            {durationMode === 'custom_time' ? (
              <div className="pt-1 flex items-center justify-between gap-3 bg-[#FAF8F5] border border-black/12 rounded-2xl px-3.5 py-2.5">
                <span className="text-xs font-medium text-[#5C5852]">Active until</span>
                <input
                  type="time"
                  required
                  value={customUntilTime}
                  onChange={(e) => setCustomUntilTime(e.target.value)}
                  className="bg-white border border-black/15 rounded-xl px-2.5 py-1 text-sm font-semibold text-[#0A0A0A]"
                />
              </div>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] hover:bg-black/85 text-white text-sm font-semibold transition cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save status'}
          </button>
        </form>
      </div>
    </div>
  );
}