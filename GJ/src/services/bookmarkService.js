import { seedBookmarkFolders } from '../data/seedData';
import { readStore, writeStore } from './storageAdapter';
import { httpClient } from './httpClient';
import { normalizeExternalUrl } from './externalUrl';

const USE_MOCK = import.meta.env.VITE_USE_MOCK_API !== 'false';
const BOOKMARKS_KEY = 'gj_bookmark_folders_v1';

function extractDomain(rawUrl) {
  const normalizedUrl = normalizeExternalUrl(rawUrl);
  if (!normalizedUrl) return '';
  try {
    return new URL(normalizedUrl).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

const mockBookmarkService = {
  async listFolders() {
    const folders = readStore(BOOKMARKS_KEY, seedBookmarkFolders);
    return folders
      .filter((folder) => !folder.isPrivate || folder.createdBy === 'usr_g' || folder.isRevealed)
      .map((folder) => ({
        ...folder,
        createdBy: folder.createdBy || 'usr_g',
      }));
  },

  async createFolder({ name, icon = 'Folder', isPrivate = false }) {
    const folders = await this.listFolders();
    const created = {
      id: `fld_${Date.now()}`,
      name: (name || '').trim() || 'New folder',
      icon,
      isPrivate: Boolean(isPrivate),
      createdBy: 'usr_g',
      items: [],
    };
    const updated = [...folders, created];
    writeStore(BOOKMARKS_KEY, updated);
    return updated;
  },

  async updateFolder(folderId, payload) {
    const folders = await this.listFolders();
    const updated = folders.map((folder) =>
      folder.id === folderId
        ? {
            ...folder,
            name: (payload.name || '').trim() || folder.name,
            icon: payload.icon || folder.icon,
            isPrivate: payload.isPrivate !== undefined ? Boolean(payload.isPrivate) : folder.isPrivate,
          }
        : folder
    );
    writeStore(BOOKMARKS_KEY, updated);
    return updated;
  },

  async addIdea(folderId, payload) {
    const folders = await this.listFolders();
    const newItem = {
      id: `itm_${Date.now()}`,
      title: (payload.title || '').trim() || 'Untitled idea',
      url: normalizeExternalUrl(payload.link),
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

  async updateIdea(folderId, itemId, payload) {
    const folders = await this.listFolders();
    const updated = folders.map((folder) =>
      folder.id === folderId
        ? {
            ...folder,
            items: folder.items.map((item) =>
              item.id === itemId
                ? {
                    ...item,
                    title: (payload.title || '').trim() || item.title,
                    url: normalizeExternalUrl(payload.link),
                    domain: extractDomain(payload.link || ''),
                    note: (payload.note || '').trim(),
                    status: payload.status || item.status,
                    plannedDate: payload.plannedDate || '',
                    isIn: payload.isIn !== undefined ? Boolean(payload.isIn) : item.isIn,
                  }
                : item
            ),
          }
        : folder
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
  updateFolder: (folderId, payload) => httpClient.patch(`/api/bookmarks/folders/${folderId}/`, payload),
  revealFolder: (folderId) => httpClient.patch(`/api/bookmarks/folders/${folderId}/reveal/`, {}),
  addIdea: (folderId, payload) =>
    httpClient.post(`/api/bookmarks/folders/${folderId}/items/`, payload),
  updateIdea: (folderId, itemId, payload) =>
    httpClient.patch(`/api/bookmarks/items/${itemId}/`, { ...payload, folderId }),
  toggleIdeaIn: (folderId, itemId) =>
    httpClient.patch(`/api/bookmarks/items/${itemId}/toggle-in/`, { folderId }),
  updateIdeaStatus: (folderId, itemId, status, plannedDate = '') =>
    httpClient.patch(`/api/bookmarks/items/${itemId}/`, { folderId, status, plannedDate }),
};

export const bookmarkService = USE_MOCK ? mockBookmarkService : apiBookmarkService;