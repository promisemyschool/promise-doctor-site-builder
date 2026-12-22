import { getApiBaseUrl } from './api-base';
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from './auth-storage';

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  const res = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!res.ok) {
    clearTokens();
    return null;
  }

  const data = (await res.json()) as {
    accessToken: string;
    refreshToken: string;
  };
  setTokens(data.accessToken, data.refreshToken);
  return data.accessToken;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (
    !headers.has('Content-Type') &&
    options.body &&
    !(options.body instanceof FormData)
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const isAuthHandshake =
    path === '/auth/login' ||
    path.startsWith('/auth/register') ||
    path.startsWith('/auth/otp/') ||
    path === '/auth/reset-password' ||
    path === '/auth/refresh';
  const token = getAccessToken();
  if (token && !isAuthHandshake) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && retry && !isAuthHandshake) {
    const next = await refreshAccessToken();
    if (next) {
      return apiFetch<T>(path, options, false);
    }
  }

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message =
      (data && (data.message as string | string[])) ||
      res.statusText ||
      'Request failed';
    throw new ApiError(
      res.status,
      Array.isArray(message) ? message.join(', ') : String(message),
      data,
    );
  }

  return data as T;
}
