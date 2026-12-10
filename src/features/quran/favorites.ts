import { useSyncExternalStore } from "react";
import { storageHealth } from "../../shared/lib/persist";

export interface FavAyah { surah: number; ayah: number; name: string }
export interface FavSurah { surah: number; name: string; count: number }
interface Data { ayahs: FavAyah[]; surahs: FavSurah[]; audio: FavSurah[] }

const KEY = "qk.favorites";
const empty: Data = { ayahs: [], surahs: [], audio: [] };

/** Saved favourites, with anything that is not the shape this app writes dropped. A value that parses but holds the wrong shape
 * (a truncated write, or a value from an older version) used to reach the screens as it was and crash them: the surah list, the
 * reader, the favourites screen and the home card all died on "x.surahs.some is not a function". The three lists are arrays and
 * every entry is a whole favourite, or it is not a favourite. */
export function parseFavorites(raw: string | null): { value: Data; damaged: boolean } {
  if (raw === null) return { value: empty, damaged: false };
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return { value: empty, damaged: true }; }
  if (!v || typeof v !== "object" || Array.isArray(v)) return { value: empty, damaged: true };
  const o = v as Record<string, unknown>;
  const num = (x: unknown) => typeof x === "number" && Number.isFinite(x);
  const kept = <T,>(x: unknown, ok: (y: T) => boolean): T[] => (Array.isArray(x) ? x.filter((y): y is T => !!y && typeof y === "object" && ok(y as T)) : []);
  const ayahs = kept<FavAyah>(o.ayahs, (a) => num(a.surah) && num(a.ayah) && typeof a.name === "string");
  const surahs = kept<FavSurah>(o.surahs, (s) => num(s.surah) && num(s.count) && typeof s.name === "string");
  const audio = kept<FavSurah>(o.audio, (s) => num(s.surah) && num(s.count) && typeof s.name === "string");
  const damaged = !Array.isArray(o.ayahs) || !Array.isArray(o.surahs) || !Array.isArray(o.audio)
    || ayahs.length !== (o.ayahs as unknown[]).length || surahs.length !== (o.surahs as unknown[]).length || audio.length !== (o.audio as unknown[]).length;
  return { value: { ayahs, surahs, audio }, damaged };
}

let data: Data = (() => {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { storageHealth.note("corrupt"); return empty; }
  const r = parseFavorites(raw);
  if (r.damaged) storageHealth.note("corrupt");
  return r.value;
})();
const subs = new Set<() => void>();
const commit = (d: Data) => { data = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { storageHealth.note("write"); } subs.forEach((f) => f()); };

export const favorites = {
  toggleAyah(f: FavAyah) {
    const has = data.ayahs.some((x) => x.surah === f.surah && x.ayah === f.ayah);
    commit({ ...data, ayahs: has ? data.ayahs.filter((x) => !(x.surah === f.surah && x.ayah === f.ayah)) : [f, ...data.ayahs] });
  },
  toggleSurah(kind: "surahs" | "audio", f: FavSurah) {
    const list = data[kind]; const has = list.some((x) => x.surah === f.surah);
    commit({ ...data, [kind]: has ? list.filter((x) => x.surah !== f.surah) : [f, ...list] });
  },
};
export const useFavorites = () =>
  useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => data);
