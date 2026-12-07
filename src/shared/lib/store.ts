import { useSyncExternalStore } from "react";
import { storageHealth } from "./persist";

// Tiny localStorage-backed store. Everything stays on the phone.
export function makeStore<T>(key: string, init: T) {
  let data: T = (() => {
    try {
      const v = localStorage.getItem(key);
      if (!v) return init;
      return JSON.parse(v) as T;
    } catch {
      // what was saved cannot be read: the app opens on the default, and Settings says so instead of pretending nothing happened
      storageHealth.note("corrupt");
      return init;
    }
  })();
  const subs = new Set<() => void>();
  return {
    get: () => data,
    set(v: T) { data = v; try { localStorage.setItem(key, JSON.stringify(v)); } catch { storageHealth.note("write"); } subs.forEach((f) => f()); },
    use: () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => data),
  };
}

