/* Manages your current status, optional note, custom time duration, and normalizing uploaded PNG files/gallery images to 421 × 421 PNG using a <canvas> */

import { AVATAR_SPEC, seedMyStatus } from '../data/seedData';
import { readStore, writeStore } from './storageAdapter';
import { httpClient } from './httpClient';

const USE_MOCK = import.meta.env.VITE_USE_MOCK_API !== 'false';
const STATUS_KEY = 'gj_my_status_v1';

/**
 * Reads an image file (File/Blob from file input or gallery) and normalizes it
 * onto a 421x421 PNG canvas, returning a PNG data URL.
 */
export function normalizeAvatarPng(file, targetSize = AVATAR_SPEC.width) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No image file selected.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }

        ctx.clearRect(0, 0, targetSize, targetSize);

        // Cover crop centered so the subject fills 421x421 cleanly without distortion
        const scale = Math.max(targetSize / img.width, targetSize / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const offsetX = (targetSize - drawW) / 2;
        const offsetY = (targetSize - drawH) / 2;

        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        const pngDataUrl = canvas.toDataURL('image/png');
        resolve({
          dataUrl: pngDataUrl,
          width: targetSize,
          height: targetSize,
          mimeType: 'image/png',
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const mockStatusService = {
  async getMyStatus() {
    return readStore(STATUS_KEY, seedMyStatus);
  },

  async updateMyStatus(patch) {
    const current = await this.getMyStatus();
    const updated = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    writeStore(STATUS_KEY, updated);
    return updated;
  },
};

const apiStatusService = {
  getMyStatus: () => httpClient.get('/api/status/me/'),
  updateMyStatus: (patch) => httpClient.patch('/api/status/me/', patch),
};

export const statusService = USE_MOCK ? mockStatusService : apiStatusService;