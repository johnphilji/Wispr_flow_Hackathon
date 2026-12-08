/** Shared in-memory localStorage mock for Node-environment Vitest suites. */
export function installMockStorage(opts: { failWritesFor?: string[] } = {}) {
  const store = new Map<string, string>();
  const failing = new Set(opts.failWritesFor ?? []);
  const mock = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (failing.has(k)) throw new Error("QuotaExceededError");
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
  };
  Object.defineProperty(globalThis, "window", { value: { localStorage: mock }, configurable: true });
  Object.defineProperty(globalThis, "localStorage", { value: mock, configurable: true });
  return store;
}
