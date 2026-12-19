/** Node 25 exposes a broken empty localStorage; Next SSR expects Web Storage APIs. */
(() => {
  const storage = globalThis.localStorage;
  if (storage && typeof storage.getItem === 'function') return;

  const map = new Map();
  const polyfill = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    key(index) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key) {
      map.delete(key);
    },
    setItem(key, value) {
      map.set(String(key), String(value));
    },
  };

  Object.defineProperty(globalThis, 'localStorage', {
    value: polyfill,
    configurable: true,
    enumerable: true,
    writable: true,
  });
})();
