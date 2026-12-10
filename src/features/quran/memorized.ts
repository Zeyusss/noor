import { useSyncExternalStore } from "react";
import { storageHealth } from "../../shared/lib/persist";

// Which ayahs the user marked as memorized. Stored on the phone only.
type Data = Record<string, number[]>; // surah number -> ayah numbers
const KEY = "qk.memorized";

/** Saved ayah marks, with anything that is not the shape this app writes dropped: one entry per surah, a list of whole ayah
 * numbers. A wrong shape used to reach the total as a string and make the count unreadable instead of starting empty. */
export function parseMemorized(raw: string | null): { value: Data; damaged: boolean } {
  if (raw === null) return { value: {}, damaged: false };
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return { value: {}, damaged: true }; }
  if (!v || typeof v !== "object" || Array.isArray(v)) return { value: {}, damaged: true };
  const out: Data = {};
  let damaged = false;
  for (const [k, list] of Object.entries(v as Record<string, unknown>)) {
    const n = Number(k);
    const ok = Number.isInteger(n) && n >= 1 && n <= 114 && Array.isArray(list) && list.every((a) => typeof a === "number" && Number.isInteger(a) && a >= 1);
    if (ok) out[k] = (list as number[]).slice();
    else damaged = true;
  }
  return { value: out, damaged };
}

let data: Data = (() => {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { storageHealth.note("corrupt"); return {}; }
  const r = parseMemorized(raw);
  if (r.damaged) storageHealth.note("corrupt");
  return r.value;
})();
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
