/* Creates a new shared or private folder inside Bookmarks */

import { useEffect, useState } from 'react';
import { CalendarHeart, Folder, Gift, MapPin, X } from 'lucide-react';
import { bookmarkService } from '../../services';
import { useSpace } from '../../context/SpaceContext';

const FOLDER_ICONS = [
  { id: 'folder', label: 'Folder', Icon: Folder },
  { id: 'places', label: 'Places', Icon: MapPin },
  { id: 'dates', label: 'Dates', Icon: CalendarHeart },
  { id: 'gifts', label: 'Gifts', Icon: Gift },
];

export function FolderModal({ open, onClose, folder = null }) {
  const { folders, setFolders, notify } = useSpace();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('folder');
  const [isPrivate, setIsPrivate] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(folder?.name || '');
      setIcon(folder?.icon || 'folder');
      setIsPrivate(Boolean(folder?.isPrivate));
    }
  }, [open, folder]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = { name: name.trim(), icon, isPrivate };
      if (folder) {
        setFolders(folders.map((entry) => entry.id === folder.id
          ? { ...entry, name: payload.name, icon: payload.icon, isPrivate: payload.isPrivate }
          : entry));
      } else {
        setFolders([...folders, {
          id: `fld_${Date.now()}`,
          name: payload.name,
          icon: payload.icon,
          isPrivate: payload.isPrivate,
          items: [],
        }]);
      }
      notify(folder ? 'Folder updated' : 'Folder created');
      onClose();
      const updated = folder
        ? await bookmarkService.updateFolder(folder.id, payload)
        : await bookmarkService.createFolder(payload);
      setFolders(updated);
    } catch (error) {
      setFolders(folders);
      notify(error?.message || 'Could not save folder');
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
        className="bg-white w-full sm:max-w-md rounded-t-[32px] sm:rounded-[32px] border border-black/10 p-5 sm:p-7 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-[#0A0A0A]">{folder ? 'Edit folder' : 'New folder'}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close folder modal"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF8F5] text-[#5C5852] hover:bg-[#0A0A0A] hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C5852] mb-1.5">
              Folder name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Weekend ideas"
              className="w-full rounded-2xl border border-black/15 bg-[#FAF8F5] px-4 py-3 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5C5852] mb-1.5">
              Icon
            </label>
            <div className="grid grid-cols-4 gap-2">
              {FOLDER_ICONS.map(({ id, label, Icon }) => {
                const active = icon === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setIcon(id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-2xl border py-3 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                        : 'bg-[#FAF8F5] text-[#0A0A0A] border-black/10 hover:bg-[#F3EFE9]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-start justify-between gap-3 rounded-2xl bg-[#FAF8F5] border border-black/10 p-3.5 cursor-pointer">
            <div>
              <p className="text-xs font-semibold text-[#0A0A0A]">Private / surprise folder</p>
              <p className="text-[11px] text-[#5C5852] mt-0.5">
                Hide items from your partner until revealed.
              </p>
            </div>
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#0A0A0A]"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-[#0A0A0A] py-3 text-sm font-semibold text-white hover:bg-black/85 transition cursor-pointer"
          >
            {saving ? 'Saving...' : folder ? 'Save folder' : 'Create folder'}
          </button>
        </form>
      </div>
    </div>
  );
}