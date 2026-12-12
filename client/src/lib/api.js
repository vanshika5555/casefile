const BASE = import.meta.env.VITE_API_URL || '';

// access token lives in memory only; the refresh token is an httpOnly cookie
let accessToken = null;
let refreshing = null;
let onAuthLost = () => {};

export const getAccessToken = () => accessToken;
export const setAccessToken = (t) => {
  accessToken = t;
};
export const setOnAuthLost = (fn) => {
  onAuthLost = fn;
};

export class ApiError extends Error {
  constructor(status, data = {}) {
    super(data.error || `Request failed (${status})`);
    this.status = status;
    this.code = data.code;
    this.fields = data.fields || {};
  }
}

async function raw(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    credentials: 'include',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** one refresh at a time — concurrent callers share the same promise */
export function refreshSession() {
  if (!refreshing) {
    refreshing = (async () => {
      for (let attempt = 0; attempt < 2; attempt++) {
        const { res, data } = await raw('/auth/refresh', { method: 'POST', auth: false });
        if (res.ok) {
          accessToken = data.accessToken || null;
          if (!accessToken) throw new ApiError(401, { ok: false, error: 'Not signed in' });
          return data;
        }
        // another tab rotated the cookie a moment ago — the browser has the new one now
        if (data.code === 'ROTATED' && attempt === 0) {
          await sleep(350);
          continue;
        }
        accessToken = null;
        throw new ApiError(res.status, data);
      }
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

export async function api(path, opts = {}) {
  let { res, data } = await raw(path, opts);

  // access token expired → refresh once and retry
  if (res.status === 401 && opts.auth !== false && accessToken) {
    try {
      await refreshSession();
    } catch {
      onAuthLost();
      throw new ApiError(401, { error: 'Your session ended. Sign in again.' });
    }
    ({ res, data } = await raw(path, opts));
  }

  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}
