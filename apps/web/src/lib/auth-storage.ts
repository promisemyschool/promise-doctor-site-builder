const ACCESS_KEY = 'ds_access_token';
const REFRESH_KEY = 'ds_refresh_token';
const SESSION_ONLY_KEY = 'ds_session_only';

export function setRememberMe(remember: boolean) {
  if (typeof window === 'undefined') return;
  clearTokens();
  if (remember) window.sessionStorage.removeItem(SESSION_ONLY_KEY);
  else window.sessionStorage.setItem(SESSION_ONLY_KEY, '1');
}

function getBrowserStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    // "Remember me" off keeps the sign-in only until the browser tab closes.
    const storage =
      window.sessionStorage?.getItem(SESSION_ONLY_KEY) === '1'
        ? window.sessionStorage
        : window.localStorage;
    if (!storage || typeof storage.getItem !== 'function') return null;
    return storage;
  } catch {
    return null;
  }
}

export function getAccessToken(): string | null {
  const storage = getBrowserStorage();
  if (!storage) return null;
  return storage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  const storage = getBrowserStorage();
  if (!storage) return null;
  return storage.getItem(REFRESH_KEY);
}

export function setTokens(accessToken: string, refreshToken: string) {
  const storage = getBrowserStorage();
  if (!storage) return;
  storage.setItem(ACCESS_KEY, accessToken);
  storage.setItem(REFRESH_KEY, refreshToken);
  const sessionOnly = window.sessionStorage?.getItem(SESSION_ONLY_KEY) === '1';
  document.cookie = `ds_auth=1; path=/;${sessionOnly ? '' : ` max-age=${60 * 60 * 24 * 7};`} SameSite=Lax`;
}

export function clearTokens() {
  const storage = getBrowserStorage();
  if (storage) {
    storage.removeItem(ACCESS_KEY);
    storage.removeItem(REFRESH_KEY);
  }
  if (typeof document !== 'undefined') {
    document.cookie = 'ds_auth=; path=/; max-age=0; SameSite=Lax';
  }
}
