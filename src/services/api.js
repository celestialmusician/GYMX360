/**
 * The one place that talks to a backend.
 *
 * VITE_USE_MOCK=true  → requests are answered in the browser by services/mock/server.js
 * VITE_USE_MOCK=false → the same requests go to VITE_API_URL with fetch
 */
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const BASE = import.meta.env.VITE_API_URL ?? '';

export class ApiError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const listeners = new Set();
/** Called after anything changes, so open screens can refresh quietly. */
export const onDataChange = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const emit = () => listeners.forEach((fn) => fn());

let mock;
const loadMock = () => (mock ??= import('./mock/server.js').then((m) => {
  m.onServerEvent(emit);
  return m;
}));

export const getSession = () => {
  try {
    return JSON.parse(localStorage.getItem('gx.session'));
  } catch {
    return null;
  }
};

async function request(method, path, body) {
  let result;
  if (USE_MOCK) {
    const server = await loadMock();
    result = await server.handle(method, path, body, getSession());
  } else {
    const token = getSession()?.token;
    const res = await fetch(BASE + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(data?.detail ?? 'The server could not complete that. Try again.', res.status);
    result = data;
  }
  if (method !== 'GET') emit();
  return result;
}

const qs = (params) => {
  const p = Object.entries(params ?? {}).filter(([, v]) => v !== '' && v != null);
  return p.length ? `?${new URLSearchParams(p)}` : '';
};

export const api = {
  get: (path, params) => request('GET', path + qs(params)),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  del: (path) => request('DELETE', path),
};
