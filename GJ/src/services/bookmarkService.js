import { seedBookmarkFolders } from '../data/seedData';
import { readStore, writeStore } from './storageAdapter';
import { httpClient } from './httpClient';

const USE_MOCK = import.meta.env.VITE_USE_MOCK_API !== 'false';
const BOOKMARKS_KEY = 'gj_bookmark_folders_v1';

function extractDomain(rawUrl) {
  if (!rawUrl || !rawUrl.trim()) return '';
  try {
    const candidate = rawUrl.trim().startsWith('http') ? rawUrl.trim() : `https://${rawUrl.trim()}`;
    return new URL(candidate).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl.trim();
  }
}

const mockBookmarkService = {
  async listFolders() {
    return readStore(BOOKMARKS_KEY, seedBookmarkFolders);
  },

  async createFolder({ name, icon = 'Folder', isPrivate = false }) {
    const folders = await this.listFolders();
    const created = {
      id: `fld_${Date.now()}`,
      name: (name || '').trim() || 'New folder',
      icon,
      isPrivate: Boolean(isPrivate),
      items: [],
    };
    const updated = [...folders, created];
    writeStore(BOOKMARKS_KEY, updated);
    return updated;
  },

  async addIdea(folderId, payload) {
    const folders = await this.listFolders();
    const newItem = {
      id: `itm_${Date.now()}`,
      title: (payload.title || '').trim() || 'Untitled idea',
      domain: extractDomain(payload.link || ''),
      note: (payload.note || '').trim(),
      addedBy: 'You',
      status: payload.status || 'Idea',
      plannedDate: payload.plannedDate || '',
      isIn: Boolean(payload.isIn),
    };

    const updated = folders.map((folder) =>
      folder.id === folderId ? { ...folder, items: [newItem, ...folder.items] } : folder
    );
    writeStore(BOOKMARKS_KEY, updated);
    return updated;
  },

  async revealFolder(folderId) {
    const folders = await this.listFolders();
    const updated = folders.map((folder) =>
      folder.id === folderId ? { ...folder, isRevealed: true } : folder
    );
    writeStore(BOOKMARKS_KEY, updated);
    return updated;
  },

  async toggleIdeaIn(folderId, itemId) {
    const folders = await this.listFolders();
    const updated = folders.map((folder) => {
      if (folder.id !== folderId) return folder;
      return {
        ...folder,
        items: folder.items.map((item) =>
          item.id === itemId ? { ...item, isIn: !item.isIn } : item
        ),
      };
    });
    writeStore(BOOKMARKS_KEY, updated);
    return updated;
  },

  async updateIdeaStatus(folderId, itemId, status, plannedDate = '') {
    const folders = await this.listFolders();
    const updated = folders.map((folder) => {
      if (folder.id !== folderId) return folder;
      return {
        ...folder,
        items: folder.items.map((item) =>
          item.id === itemId ? { ...item, status, plannedDate } : item
        ),
      };
    });
    writeStore(BOOKMARKS_KEY, updated);
    return updated;
  },
};

const apiBookmarkService = {
  listFolders: () => httpClient.get('/api/bookmarks/folders/'),
  createFolder: (payload) => httpClient.post('/api/bookmarks/folders/', payload),
  revealFolder: (folderId) => httpClient.patch(`/api/bookmarks/folders/${folderId}/reveal/`, {}),
  addIdea: (folderId, payload) =>
    httpClient.post(`/api/bookmarks/folders/${folderId}/items/`, payload),
  toggleIdeaIn: (folderId, itemId) =>
    httpClient.patch(`/api/bookmarks/items/${itemId}/toggle-in/`, { folderId }),
  updateIdeaStatus: (folderId, itemId, status, plannedDate = '') =>
    httpClient.patch(`/api/bookmarks/items/${itemId}/`, { folderId, status, plannedDate }),
};

export const bookmarkService = USE_MOCK ? mockBookmarkService : apiBookmarkService;