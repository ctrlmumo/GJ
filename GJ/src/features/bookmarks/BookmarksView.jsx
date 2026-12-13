/* Bookmarks page */

import { useState } from 'react';
import { CalendarHeart, Folder, Gift, Lock, MapPin, Plus, Pencil } from 'lucide-react';
import { useSpace } from '../../context/SpaceContext';
import { FolderModal } from '../../components/modals/FolderModal';
import { FolderDetailView } from './FolderDetailView';

function renderFolderIcon(iconId) {
  switch (iconId) {
    case 'places':
      return <MapPin className="w-5 h-5" />;
    case 'dates':
      return <CalendarHeart className="w-5 h-5" />;
    case 'gifts':
      return <Gift className="w-5 h-5" />;
    default:
      return <Folder className="w-5 h-5" />;
  }
}

export function BookmarksView() {
  const { folders, activeFolderId, setActiveFolderId } = useSpace();
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState(null);

  const selectedFolder = folders.find((f) => f.id === activeFolderId) || null;

  if (selectedFolder) {
    return (
      <FolderDetailView
        folder={selectedFolder}
        onBack={() => setActiveFolderId(null)}
        onEditFolder={() => {
          setEditingFolder(selectedFolder);
          setFolderModalOpen(true);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0A0A0A] mt-0.5">
            Bookmarks
          </h1>
        </div>
      </div>

      {folders.length === 0 ? (
        <div className="bg-white rounded-[28px] border border-dashed border-black/15 p-8 sm:p-10 text-center space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C5852]">
            Bookmarks empty
          </p>
          <h2 className="font-display text-2xl font-bold text-[#0A0A0A]">
            Create your first folder
          </h2>
          <p className="text-xs sm:text-sm text-[#5C5852] max-w-md mx-auto">
            Save places to visit, date ideas, links, or surprise notes in one shared space.
          </p>
          <button
            type="button"
            onClick={() => setFolderModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#0A0A0A] hover:bg-black/85 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New folder</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {folders.map((folder) => {
            const itemCount = folder.items?.length ?? folder.count ?? 0;
            return (
              <div
                key={folder.id}
                className="group text-left bg-white rounded-[28px] border border-black/10 p-5 sm:p-6 hover:border-black/25 hover:shadow-md transition flex flex-col justify-between min-h-[160px]"
              >
                <div className="flex items-start justify-between gap-2">
                  <button type="button" onClick={() => setActiveFolderId(folder.id)} className="w-11 h-11 rounded-2xl bg-[#FAF8F5] border border-black/8 flex items-center justify-center text-[#0A0A0A] cursor-pointer">
                    {renderFolderIcon(folder.icon)}
                  </button>
                  <div className="flex items-center gap-1">
                    {folder.isPrivate ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F5] border border-black/10 px-2.5 py-1 text-[11px] font-semibold text-[#5C5852]">
                        <Lock className="w-3 h-3" />
                        <span>Private</span>
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFolder(folder);
                        setFolderModalOpen(true);
                      }}
                      aria-label={`Edit ${folder.name}`}
                      className="w-8 h-8 rounded-full bg-[#FAF8F5] border border-black/10 flex items-center justify-center text-[#5C5852] hover:text-[#0A0A0A] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <button type="button" onClick={() => setActiveFolderId(folder.id)} className="mt-6 text-left cursor-pointer">
                  <h2 className="font-display text-xl font-bold text-[#0A0A0A] group-hover:translate-x-0.5 transition">
                    {folder.name}
                  </h2>
                  <p className="text-xs text-[#5C5852] mt-1">
                    {itemCount} {itemCount === 1 ? 'idea' : 'ideas'}
                  </p>
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => setFolderModalOpen(true)}
            className="rounded-[28px] border border-dashed border-black/20 bg-[#FAF8F5]/60 hover:bg-white hover:border-black/35 p-6 flex flex-col items-center justify-center gap-2 text-[#5C5852] hover:text-[#0A0A0A] min-h-[160px] transition cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-white border border-black/10 flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold">Add folder</span>
          </button>
        </div>
      )}

      <FolderModal
        open={folderModalOpen}
        onClose={() => {
          setFolderModalOpen(false);
          setEditingFolder(null);
        }}
        folder={editingFolder}
      />
    </div>
  );
}