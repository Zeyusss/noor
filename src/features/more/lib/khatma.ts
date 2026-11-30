import { makeStore } from "../../../shared/lib/store";

// khatma plan: read the whole Quran in N days
export interface Plan { days: number; start: string; done: number[] }
export const khatma = makeStore<Plan | null>("qk.khatma", null);
export function planToday(p: Plan) {
  const s = new Date(p.start); s.setHours(0, 0, 0, 0);
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const di = Math.min(p.days - 1, Math.max(0, Math.round((now.getTime() - s.getTime()) / 864e5)));
  return di;
}
/** Splits the Quran's ayahs evenly. Returns the first and last (surah, ayah) of day `di`, from the API's surah list. */
export function portion(counts: number[], days: number, di: number) {
  const total = counts.reduce((a, b) => a + b, 0);
  const at = (i: number) => { let s = 0, left = i; while (s < counts.length - 1 && left >= counts[s]) { left -= counts[s]; s++; } return { surah: s + 1, ayah: left + 1 }; };
  const a = Math.floor((di * total) / days), b = Math.max(a, Math.floor(((di + 1) * total) / days) - 1);
  return { from: at(a), to: at(b), count: b - a + 1 };
}

