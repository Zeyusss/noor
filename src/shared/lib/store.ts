import { useSyncExternalStore } from "react";

// Tiny localStorage-backed store. Everything stays on the phone.
export function makeStore<T>(key: string, init: T) {
  let data: T = (() => { try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : init; } catch { return init; } })();
  const subs = new Set<() => void>();
  return {
    get: () => data,
    set(v: T) { data = v; try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage full */ } subs.forEach((f) => f()); },
    use: () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => data),
  };
}

