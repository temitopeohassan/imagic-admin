// Calls imagic-backend. The session is an httpOnly cookie, so every request
// includes credentials. /auth calls carry ?app=admin so the backend uses the
// admin session cookie and only accepts admin accounts.
const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export async function api(path, { method = 'GET', body } = {}) {
  const url = path.startsWith('/auth/')
    ? `${BASE}/api${path}${path.includes('?') ? '&' : '?'}app=admin`
    : `${BASE}/api${path}`;
  let res;
  try {
    res = await fetch(url, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/')) onUnauthorized();
    throw new ApiError(res.status, data.message || 'Something went wrong. Please try again.');
  }
  return data;
}

// Shorthands for the admin API.
export const get = (path) => api(`/admin${path}`);
export const post = (path, body) => api(`/admin${path}`, { method: 'POST', body: body ?? {} });
export const put = (path, body) => api(`/admin${path}`, { method: 'PUT', body });
export const patch = (path, body) => api(`/admin${path}`, { method: 'PATCH', body });
export const del = (path) => api(`/admin${path}`, { method: 'DELETE' });
