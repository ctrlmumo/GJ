/* Creates a new shared or private folder inside Bookmarks */

import React, { useEffect, useState } from 'react';
import { FolderPlus, Lock, X } from 'lucide-react';
import { bookmarkService } from '../../services';
import { useSpace } from '../../context/SpaceContext';

const ICON_CHOICES = ['Sparkles', 'MapPin', 'Utensils', 'Gift', 'Folder'];

export function FolderModal({ open, onClose }) {
  const { setFolders, setActiveFolderId, notify } = useSpace();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Sparkles');
  const [isPrivate, setIsPrivate] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName('');
    setIcon('Sparkles');
    setIsPrivate(false);
  }, [open]);

  if (!open) return null;

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const updatedFolders = await bookmarkService.createFolder({
        name: name.trim(),
        icon,
        isPrivate,
      });
      setFolders(updatedFolders);
      const newest = updatedFolders[updatedFolders.length - 1];
      if (newest) setActiveFolderId(newest.id);
      notify('Folder created');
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
              <FolderPlus className="w-4 h-4 text-[#0A0A0A]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0A0A0A]">New folder</h2>
              <p className="text-xs text-[#5C5852]">
                Organize shared plans or keep a private surprise list.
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
              Folder name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Weekend ideas"
              className="w-full px-3.5 py-3 rounded-2xl bg-[#FAF8F5] border border-black/15 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C5852] mb-1.5">
              Category style
            </label>
            <div className="flex flex-wrap gap-2">
              {ICON_CHOICES.map((choice) => {
                const active = icon === choice;
                return (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => setIcon(choice)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                        : 'bg-[#FAF8F5] text-[#0A0A0A] border-black/12 hover:bg-[#F3EFE9]'
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 bg-[#FAF8F5] border border-black/10 rounded-2xl px-3.5 py-3 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-[#0A0A0A]" />
              <div>
                <p className="text-xs font-semibold text-[#0A0A0A]">Private to me</p>
                <p className="text-[11px] text-[#5C5852]">
                  Hidden from your partner until you reveal it
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="accent-[#0A0A0A] w-4 h-4"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#0A0A0A] hover:bg-black/85 text-white text-sm font-semibold transition cursor-pointer"
          >
            {saving ? 'Creating...' : 'Create folder'}
          </button>
        </form>
      </div>
    </div>
  );
}