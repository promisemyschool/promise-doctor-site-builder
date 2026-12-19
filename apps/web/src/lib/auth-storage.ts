const ACCESS_KEY = 'ds_access_token';
const REFRESH_KEY = 'ds_refresh_token';

function getBrowserStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    const storage = window.localStorage;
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
  document.cookie = `ds_auth=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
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
