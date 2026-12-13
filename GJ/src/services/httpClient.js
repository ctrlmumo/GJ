/* A clean fetch wrapper for future Django REST API integration, including auth token handling and normalized errors */

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL;
const isLocalhostUrl =
  typeof rawBaseUrl === 'string' && /^https?:\/\/localhost(?::\d+)?\/?$/i.test(rawBaseUrl.trim());
const BASE_URL = (
  !import.meta.env.DEV && (!rawBaseUrl || isLocalhostUrl)
    ? ''
    : (rawBaseUrl ?? (import.meta.env.DEV ? 'http://localhost:8000' : ''))
).replace(/\/+$/, '');
const TOKEN_KEY = 'gj_auth_token_v1';

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

async function request(method, path, body = null) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const headers = {
    Accept: 'application/json',
  };

  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const options = { method, headers };

  if (body instanceof FormData) {
    options.body = body;
  } else if (body !== null && body !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${BASE_URL}${normalizedPath}`, options);
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    const message =
      (data && (data.detail || data.message || data.error)) ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const httpClient = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
};