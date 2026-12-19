export async function register() {
  if (process.env.NEXT_RUNTIME === 'edge') return;

  const storage = globalThis.localStorage as Storage | undefined;
  if (storage && typeof storage.getItem === 'function') return;

  const map = new Map<string, string>();
  const polyfill: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };

  Object.defineProperty(globalThis, 'localStorage', {
    value: polyfill,
    configurable: true,
    enumerable: true,
    writable: true,
  });
}
