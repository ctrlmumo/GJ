/* Displays the selected folder's items, status filter tabs (All, Idea, Planned, Done), status toggle pills, and interactive "I'm in" buttons */

import { useState } from 'react';
import { ArrowLeft, Check, ExternalLink, Lock, Plus, Pencil } from 'lucide-react';
import { bookmarkService } from '../../services';
import { useSpace } from '../../context/SpaceContext';
import { IdeaModal } from '../../components/modals/IdeaModal';
import { FolderModal } from '../../components/modals/FolderModal';
import { normalizeExternalUrl } from '../../services/externalUrl';

const FILTERS = ['All', 'Idea', 'Planned', 'Done'];

export function FolderDetailView({ folder, onBack }) {
  const { setFolders, notify } = useSpace();
  const [filter, setFilter] = useState('All');
  const [ideaModalOpen, setIdeaModalOpen] = useState(false);
  const [editingIdea, setEditingIdea] = useState(null);
  const [folderModalOpen, setFolderModalOpen] = useState(false);

  if (!folder) return null;

  const visibleItems =
    filter === 'All'
      ? folder.items
      : folder.items.filter((item) => item.status === filter);

  const handleToggleIn = async (itemId) => {
    const updatedFolders = await bookmarkService.toggleIdeaIn(folder.id, itemId);
    setFolders(updatedFolders);
  };

  const handleCycleStatus = async (item) => {
    const order = ['Idea', 'Planned', 'Done'];
    const nextStatus = order[(order.indexOf(item.status) + 1) % order.length];
    const updatedFolders = await bookmarkService.updateIdeaStatus(
      folder.id,
      item.id,
      nextStatus,
      item.plannedDate || ''
    );
    setFolders(updatedFolders);
    notify(`Marked as ${nextStatus}`);
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to folders"
            className="p-2.5 rounded-full bg-white border border-black/10 hover:bg-[#FAF8F5] text-[#0A0A0A] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[#0A0A0A] truncate">
                {folder.name}
              </h1>
              {folder.isPrivate ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#0A0A0A] text-white shrink-0">
                  <Lock className="w-3 h-3" /> Private
                </span>
              ) : null}
            </div>
            <p className="text-xs text-[#5C5852]">
              {folder.items.length} {folder.items.length === 1 ? 'saved idea' : 'saved ideas'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setFolderModalOpen(true)}
            aria-label="Edit folder"
            className="w-10 h-10 rounded-full bg-white border border-black/10 inline-flex items-center justify-center text-[#0A0A0A] hover:bg-[#FAF8F5] cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIdeaModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0A0A0A] hover:bg-black/85 text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add idea</span>
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
        {FILTERS.map((tab) => {
          const active = filter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                  : 'bg-white text-[#0A0A0A] border-black/10 hover:bg-[#FAF8F5]'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Ideas List */}
      {visibleItems.length === 0 ? (
        <div className="bg-white rounded-3xl border border-black/10 p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-[#0A0A0A]">Nothing in {filter} yet</p>
          <p className="text-xs text-[#5C5852]">
            Tap &ldquo;Add idea&rdquo; to save a place, link, or plan here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((item) => {
            const itemUrl = normalizeExternalUrl(item.url || item.domain);
            return (
            <article
              key={item.id}
              className="bg-white rounded-3xl border border-black/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleCycleStatus(item)}
                    title="Click to cycle status"
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border cursor-pointer ${
                      item.status === 'Done'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : item.status === 'Planned'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-[#FAF8F5] text-[#0A0A0A] border-black/12'
                    }`}
                  >
                    {item.status}
                  </button>
                  {item.plannedDate ? (
                    <span className="text-[11px] text-[#5C5852]">{item.plannedDate}</span>
                  ) : null}
                  <span className="text-[11px] text-[#5C5852]">
                    Added by {item.addedBy}
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-bold text-[#0A0A0A]">
                  {item.title}
                </h3>

                {item.note ? (
                  <p className="text-xs sm:text-sm text-[#5C5852]">{item.note}</p>
                ) : null}

                {item.domain ? (
                  itemUrl ? (
                    <a
                      href={itemUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0A0A0A]/80 pt-0.5 hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>{item.domain}</span>
                    </a>
                  ) : (
                    <p className="inline-flex items-center gap-1 text-xs font-medium text-[#0A0A0A]/80 pt-0.5">
                      <ExternalLink className="w-3 h-3" />
                      <span>{item.domain}</span>
                    </p>
                  )
                ) : null}
              </div>

              <div className="flex items-center gap-2 justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingIdea(item);
                    setIdeaModalOpen(true);
                  }}
                  aria-label={`Edit ${item.title}`}
                  className="w-9 h-9 rounded-full border border-black/10 bg-[#FAF8F5] text-[#5C5852] hover:text-[#0A0A0A] inline-flex items-center justify-center cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleIn(item.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 ${
                    item.isIn
                      ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                      : 'bg-[#FAF8F5] text-[#0A0A0A] border-black/15 hover:bg-[#F3EFE9]'
                  }`}
                >
                  {item.isIn ? <Check className="w-3.5 h-3.5" /> : null}
                  <span>{item.isIn ? "I'm in" : "Count me in"}</span>
                </button>
              </div>
            </article>
            );
          })}
        </div>
      )}

      <IdeaModal
        open={ideaModalOpen}
        onClose={() => {
          setIdeaModalOpen(false);
          setEditingIdea(null);
        }}
        folderId={folder.id}
        folderName={folder.name}
        item={editingIdea}
      />
      <FolderModal
        open={folderModalOpen}
        onClose={() => setFolderModalOpen(false)}
        folder={folder}
      />
    </div>
  );
}