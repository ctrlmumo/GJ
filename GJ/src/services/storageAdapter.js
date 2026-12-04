/* wraps localStorage safely (handling SSR/private-browsing or quota errors gracefully) with read, write, remove, and clear helpers */

const memoryFallback = new Map();

function hasLocalStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const testKey = '__gj_storage_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

const canUseLocalStorage = hasLocalStorage();

export function readStore(key, fallbackValue) {
  try {
    if (canUseLocalStorage) {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallbackValue;
      return JSON.parse(raw);
    }
    return memoryFallback.has(key) ? memoryFallback.get(key) : fallbackValue;
  } catch {
    return fallbackValue;
  }
}

export function writeStore(key, value) {
  try {
    if (canUseLocalStorage) {
      window.localStorage.setItem(key, JSON.stringify(value));
    } else {
      memoryFallback.set(key, value);
    }
    return true;
  } catch {
    return false;
  }
}

export function removeStore(key) {
  try {
    if (canUseLocalStorage) {
      window.localStorage.removeItem(key);
    } else {
      memoryFallback.delete(key);
    }
  } catch {
    // Ignore storage removal errors
  }
}

export function clearGjStore(prefix = 'gj_') {
  try {
    if (canUseLocalStorage) {
      const keysToRemove = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(prefix)) keysToRemove.push(k);
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } else {
      for (const k of memoryFallback.keys()) {
        if (k.startsWith(prefix)) memoryFallback.delete(k);
      }
    }
  } catch {
    // Ignore storage clear errors
  }
}