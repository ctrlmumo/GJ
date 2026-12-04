

import React, { useState } from 'react';
import { Folder, FolderPlus, Gift, Lock, MapPin, Sparkles, Utensils } from 'lucide-react';
import { useSpace } from '../../context/SpaceContext';
import { FolderDetailView } from './FolderDetailView';
import { FolderModal } from '../../components/modals/FolderModal';

const ICON_MAP = {
  Sparkles,
  MapPin,
  Utensils,
  Gift,
  Folder,
};

export function BookmarksView() {
  const { folders, activeFolderId, setActiveFolderId } = useSpace();
  const [viewingFolder, setViewingFolder] = useState(false);
  const [folderModalOpen, setFolderModalOpen] = useState(false);

  const selectedFolder = folders.find((f) => f.id === activeFolderId) || null;

  if (viewingFolder && selectedFolder) {
    return (
      <FolderDetailView
        folder={selectedFolder}
        onBack={() => setViewingFolder(false)}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A]">
            Bookmark
          </h1>
          <p className="text-xs sm:text-sm text-[#5C5852]">
            Shared places, dates, and private surprise ideas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFolderModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0A0A0A] hover:bg-black/85 text-white text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0"
        >
          <FolderPlus className="w-4 h-4" />
          <span>New folder</span>
        </button>
      </div>

      {/* Folders Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {folders.map((folder) => {
          const IconComponent = ICON_MAP[folder.icon] || Folder;
          return (
            <button
              key={folder.id}
              type="button"
              onClick={() => {
                setActiveFolderId(folder.id);
                setViewingFolder(true);
              }}
              className="bg-white hover:bg-[#FAF8F5] rounded-3xl border border-black/10 p-5 text-left transition flex items-start justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-[#FAF8F5] border border-black/10 flex items-center justify-center shrink-0 text-[#0A0A0A]">
                  <IconComponent className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-bold text-[#0A0A0A] truncate">
                      {folder.name}
                    </h2>
                    {folder.isPrivate ? (
                      <Lock className="w-3.5 h-3.5 text-[#5C5852] shrink-0" />
                    ) : null}
                  </div>
                  <p className="text-xs text-[#5C5852] mt-0.5">
                    {folder.items.length}{' '}
                    {folder.items.length === 1 ? 'item' : 'items'}
                    {folder.isPrivate ? ' · Private to you' : ' · Shared'}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <FolderModal
        open={folderModalOpen}
        onClose={() => setFolderModalOpen(false)}
      />
    </div>
  );
}