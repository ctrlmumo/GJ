/*Adds a new bookmarked idea into the selected folder */

import React, { useEffect, useState } from 'react';
import { BookmarkPlus, X } from 'lucide-react';
import { bookmarkService } from '../../services';
import { useSpace } from '../../context/SpaceContext';

const STATUS_CHOICES = ['Idea', 'Planned', 'Done'];

export function IdeaModal({ open, onClose, folderId, folderName = 'Folder' }) {
  const { setFolders, notify } = useSpace();
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('Idea');
  const [plannedDate, setPlannedDate] = useState('');
  const [isIn, setIsIn] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setLink('');
    setNote('');
    setStatus('Idea');
    setPlannedDate('');
    setIsIn(true);
  }, [open]);

  if (!open || !folderId) return null;

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const updatedFolders = await bookmarkService.addIdea(folderId, {
        title: title.trim(),
        link: link.trim(),
        note: note.trim(),
        status,
        plannedDate: status === 'Planned' ? plannedDate : '',
        isIn,
      });
      setFolders(updatedFolders);
      notify('Idea saved');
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
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-black/10 p-5 sm:p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#FAF8F5] border border-black/10 flex items-center justify-center">
              <BookmarkPlus className="w-4 h-4 text-[#0A0A0A]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0A0A0A]">Add idea</h2>
              <p className="text-xs text-[#5C5852]">Saving to {folderName}</p>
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

        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
              Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Rooftop coffee at sunset"
              className="w-full px-3.5 py-3 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
              Link (optional)
            </label>
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
              Note (optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Why we want to try this"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {STATUS_CHOICES.map((st) => {
              const active = status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`py-2 px-2 rounded-2xl border text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                      : 'bg-[#FAF8F5] text-[#0A0A0A] border-black/12'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>

          {status === 'Planned' ? (
            <div>
              <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
                Planned date
              </label>
              <input
                type="date"
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A]"
              />
            </div>
          ) : null}

          <label className="flex items-center gap-2.5 text-xs font-semibold text-[#0A0A0A] cursor-pointer">
            <input
              type="checkbox"
              checked={isIn}
              onChange={(e) => setIsIn(e.target.checked)}
              className="accent-[#0A0A0A] w-4 h-4"
            />
            <span>Mark me as &ldquo;I&apos;m in&rdquo;</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] hover:bg-black/85 text-white text-sm font-semibold transition cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save idea'}
          </button>
        </form>
      </div>
    </div>
  );
}