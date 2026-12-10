import type { LastRead } from "./quranService";

/** A saved place in the Quran, or null when what is stored is not one. A value that parses but is not a place (a truncated
 * write, or a value from an older version) used to reach the home screen as it was, and the "متابعة القراءة" card crashed the
 * whole screen on last.ayah.toLocaleString. Anything that is not a surah and an ayah inside the Quran is not a place. */
export function parseLastRead(raw: string | null): { value: LastRead | null; damaged: boolean } {
  if (raw === null || raw === "null") return { value: null, damaged: false };
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return { value: null, damaged: true }; }
  if (v === null) return { value: null, damaged: false };
  if (typeof v !== "object" || Array.isArray(v)) return { value: null, damaged: true };
  const p = v as Partial<LastRead>;
  const ok = typeof p.surah === "number" && Number.isInteger(p.surah) && p.surah >= 1 && p.surah <= 114
    && typeof p.ayah === "number" && Number.isInteger(p.ayah) && p.ayah >= 1
    && typeof p.name === "string" && p.name.length > 0;
  return ok ? { value: { surah: p.surah!, ayah: p.ayah!, name: p.name! }, damaged: false } : { value: null, damaged: true };
}
