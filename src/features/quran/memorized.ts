import { useSyncExternalStore } from "react";
import { storageHealth } from "../../shared/lib/persist";

// Which ayahs the user marked as memorized. Stored on the phone only.
type Data = Record<string, number[]>; // surah number -> ayah numbers
const KEY = "qk.memorized";
let data: Data = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { storageHealth.note("corrupt"); return {}; } })();
const subs = new Set<() => void>();
const commit = (d: Data) => { data = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { storageHealth.note(); } subs.forEach((f) => f()); };

export const memorized = {
  get: () => data,
  has: (surah: number, ayah: number) => !!data[String(surah)]?.includes(ayah),
  toggle(surah: number, ayah: number) {
    const cur = data[String(surah)] ?? [];
    const next = cur.includes(ayah) ? cur.filter((a) => a !== ayah) : [...cur, ayah].sort((a, b) => a - b);
    const d: Data = { ...data, [String(surah)]: next }; if (!next.length) delete d[String(surah)];
    commit(d);
  },
  total: () => Object.values(data).reduce((n, a) => n + a.length, 0),
};
export const useMemorized = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, memorized.get);
