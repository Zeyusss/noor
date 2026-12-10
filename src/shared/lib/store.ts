import { useSyncExternalStore } from "react";
import { storageHealth } from "./persist";

// Tiny localStorage-backed store. Everything stays on the phone.
// `parse` is for the stores whose value the screens read field by field: it decides whether what came back is the shape this
// app writes, so a value from a broken write cannot reach a screen and crash it. Without it the value is taken as it is.
export function makeStore<T>(key: string, init: T, parse?: (raw: string) => { value: T; damaged: boolean }) {
  let data: T = (() => {
    try {
      const v = localStorage.getItem(key);
      if (!v) return init;
      if (parse) {
        const r = parse(v);
        if (r.damaged) storageHealth.note("corrupt");
        return r.value;
      }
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

