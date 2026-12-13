/* Handles session state, Sign Up / Login / Google OAuth stubs, Space pairing (GJ-XXXX), and Profile updates */

import { seedSession } from '../data/seedData';
import { readStore, writeStore } from './storageAdapter';
import { getAuthToken, httpClient, setAuthToken } from './httpClient';

const USE_MOCK = import.meta.env.VITE_USE_MOCK_API !== 'false';
const SESSION_KEY = 'gj_session_v1';

function generateSpaceCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `GJ-${suffix}`;
}

const mockAuthService = {
  async getSession() {
    return readStore(SESSION_KEY, seedSession);
  },

  async saveSession(nextSession) {
    writeStore(SESSION_KEY, nextSession);
    return nextSession;
  },

  async requestMagicLink(email, mode = 'login') {
    const current = await this.getSession();
    const updated = {
      ...current,
      isAuthenticated: true,
      onboardingStep: mode === 'signup' ? 'space' : 'app',
      user: {
        ...current.user,
        email: email.trim() || current.user.email,
      },
    };
    return this.saveSession(updated);
  },

  async signUpWithEmail({ email, name }) {
    const current = await this.getSession();
    const cleanedEmail = (email || '').trim();
    const derivedName = (name || '').trim() || (cleanedEmail ? cleanedEmail.split('@')[0] : current.user.name);
    const updated = {
      ...current,
      isAuthenticated: true,
      onboardingStep: 'space',
      user: {
        ...current.user,
        email: cleanedEmail || current.user.email,
        name: derivedName,
      },
    };
    return this.saveSession(updated);
  },

  async continueWithGoogle(mode = 'login') {
    const current = await this.getSession();
    const updated = {
      ...current,
      isAuthenticated: true,
      onboardingStep: mode === 'signup' ? 'space' : 'app',
      user: {
        ...current.user,
        email: current.user.email || 'g.google@example.com',
      },
    };
    return this.saveSession(updated);
  },

  async createSpace() {
    const current = await this.getSession();
    const updated = {
      ...current,
      onboardingStep: 'profile',
      space: {
        id: `spc_${Date.now()}`,
        code: generateSpaceCode(),
        createdAt: new Date().toISOString(),
        memberCount: 1,
      },
    };
    return this.saveSession(updated);
  },

  async joinSpace(code) {
    const normalized = (code || '').trim().toUpperCase();
    const current = await this.getSession();
    const updated = {
      ...current,
      onboardingStep: 'profile',
      space: {
        ...current.space,
        code: normalized || current.space.code,
        memberCount: 2,
      },
    };
    return this.saveSession(updated);
  },

  async updateProfile(profilePatch) {
    const current = await this.getSession();
    const updated = {
      ...current,
      user: {
        ...current.user,
        ...profilePatch,
        customStatusAvatars: {
          ...current.user.customStatusAvatars,
          ...(profilePatch.customStatusAvatars || {}),
        },
      },
    };
    return this.saveSession(updated);
  },

  async setOnboardingStep(step) {
    const current = await this.getSession();
    return this.saveSession({ ...current, onboardingStep: step });
  },

  async handleAuthCallback() {
    return null;
  },

  async logout() {
    setAuthToken('');
    const current = await this.getSession();
    return this.saveSession({
      ...current,
      isAuthenticated: false,
      onboardingStep: 'login',
    });
  },
};

const UNAUTHENTICATED_SESSION = {
  isAuthenticated: false,
  onboardingStep: 'login',
  user: null,
  partner: null,
  space: null,
};

const apiAuthService = {
  getSession: async () => {
    if (!getAuthToken()) {
      return UNAUTHENTICATED_SESSION;
    }
    try {
      return await httpClient.get('/api/auth/session/');
    } catch (err) {
      if (err?.status === 401) {
        setAuthToken('');
        return UNAUTHENTICATED_SESSION;
      }
      throw err;
    }
  },
  saveSession: async (nextSession) => {
    writeStore(SESSION_KEY, nextSession);
    return nextSession;
  },
  requestMagicLink: (email, mode = 'login') =>
    httpClient.post('/api/auth/magic-link/', { email, mode }),
  signUpWithEmail: (payload) => httpClient.post('/api/auth/signup/', payload),
  continueWithGoogle: async (mode = 'login') => {
    const res = await httpClient.post('/api/auth/google/', { mode });
    if (res?.url) {
      window.location.href = res.url;
      return { redirecting: true };
    }
    if (res?.token) {
      setAuthToken(res.token);
      return res.session;
    }
    return res;
  },
  handleAuthCallback: async () => {
    const url = new URL(window.location.href);
    const tokenHash = url.searchParams.get('token_hash');
    const type = url.searchParams.get('type') || 'magiclink';

    if (tokenHash) {
      const res = await httpClient.post('/api/auth/magic-link/verify/', {
        token_hash: tokenHash,
        type,
      });
      if (res?.token) {
        setAuthToken(res.token);
      }
      window.history.replaceState({}, '', '/');
      return res?.session || null;
    }

    if (url.hash && url.hash.includes('access_token=')) {
      const hashParams = new URLSearchParams(url.hash.slice(1));
      const accessToken = hashParams.get('access_token');
      if (accessToken) {
        setAuthToken(accessToken);
        window.history.replaceState({}, '', '/');
        return httpClient.get('/api/auth/session/');
      }
    }

    return null;
  },
  createSpace: () => httpClient.post('/api/spaces/', {}),
  joinSpace: (code) => httpClient.post('/api/spaces/join/', { code }),
  updateProfile: (profilePatch) => httpClient.patch('/api/profile/', profilePatch),
  setOnboardingStep: async (step) => {
    const current = readStore(SESSION_KEY, UNAUTHENTICATED_SESSION);
    const next = { ...current, onboardingStep: step };
    writeStore(SESSION_KEY, next);
    return next;
  },
  logout: async () => {
    try {
      await httpClient.post('/api/auth/logout/', {});
    } finally {
      setAuthToken('');
    }
    return UNAUTHENTICATED_SESSION;
  },
};

export const authService = USE_MOCK ? mockAuthService : apiAuthService;