const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// AuthContext registers a callback here so that any 401 coming back from
// *any* authenticated request (not just the login form) triggers a clean
// logout instead of leaving the app stuck showing stale "logged in" UI
// against a token the server has already rejected.
let unauthorizedHandler = null;
export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  // 204 No Content has no body to parse.
  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (res.status === 401 && token && unauthorizedHandler) {
    // Only auto-logout if this request *was* authenticated -- a 401 on a
    // public endpoint (there aren't any today, but if one existed) shouldn't
    // log anyone out.
    unauthorizedHandler();
  }

  if (!res.ok) {
    throw new ApiError(data?.error || 'Something went wrong.', res.status);
  }
  return data;
}

export const api = {
  get: (path, token) => request(path, { token }),
  post: (path, body, token) => request(path, { method: 'POST', body, token }),
  put: (path, body, token) => request(path, { method: 'PUT', body, token }),
  del: (path, token) => request(path, { method: 'DELETE', token }),
};

export { ApiError };
