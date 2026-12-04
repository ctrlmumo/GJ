import { seedCountdowns } from '../data/seedData';
import { readStore, writeStore } from './storageAdapter';
import { httpClient } from './httpClient';

const USE_MOCK = import.meta.env.VITE_USE_MOCK_API !== 'false';
const COUNTDOWNS_KEY = 'gj_countdowns_v1';

function normalizePin(list, pinnedId) {
  return list.map((item) => ({
    ...item,
    pinned: item.id === pinnedId,
  }));
}

const mockCountdownService = {
  async listCountdowns() {
    const list = readStore(COUNTDOWNS_KEY, seedCountdowns);
    return list;
  },

  async createCountdown(payload) {
    const list = await this.listCountdowns();
    const created = {
      id: `cd_${Date.now()}`,
      title: (payload.title || '').trim() || 'Countdown',
      targetDate: payload.targetDate,
      category: payload.category || 'Meeting',
      scope: payload.scope || 'Shared',
      pinned: Boolean(payload.pinned),
      repeatYearly: Boolean(payload.repeatYearly),
    };
    const nextList = created.pinned ? normalizePin([...list, created], created.id) : [...list, created];
    writeStore(COUNTDOWNS_KEY, nextList);
    return nextList;
  },

  async updateCountdown(id, patch) {
    const list = await this.listCountdowns();
    let nextList = list.map((item) => (item.id === id ? { ...item, ...patch } : item));
    if (patch.pinned) {
      nextList = normalizePin(nextList, id);
    }
    writeStore(COUNTDOWNS_KEY, nextList);
    return nextList;
  },

  async pinCountdown(id) {
    const list = await this.listCountdowns();
    const nextList = normalizePin(list, id);
    writeStore(COUNTDOWNS_KEY, nextList);
    return nextList;
  },

  async deleteCountdown(id) {
    const list = await this.listCountdowns();
    const remaining = list.filter((item) => item.id !== id);
    if (remaining.length > 0 && !remaining.some((item) => item.pinned)) {
      remaining[0].pinned = true;
    }
    writeStore(COUNTDOWNS_KEY, remaining);
    return remaining;
  },
};

const apiCountdownService = {
  listCountdowns: () => httpClient.get('/api/countdowns/'),
  createCountdown: (payload) => httpClient.post('/api/countdowns/', payload),
  updateCountdown: (id, patch) => httpClient.patch(`/api/countdowns/${id}/`, patch),
  pinCountdown: (id) => httpClient.post(`/api/countdowns/${id}/pin/`, {}),
  deleteCountdown: (id) => httpClient.delete(`/api/countdowns/${id}/`),
};

export const countdownService = USE_MOCK ? mockCountdownService : apiCountdownService;