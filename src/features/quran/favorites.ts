import { useSyncExternalStore } from "react";
import { storageHealth } from "../../shared/lib/persist";

export interface FavAyah { surah: number; ayah: number; name: string }
export interface FavSurah { surah: number; name: string; count: number }
interface Data { ayahs: FavAyah[]; surahs: FavSurah[]; audio: FavSurah[] }

const KEY = "qk.favorites";
const empty: Data = { ayahs: [], surahs: [], audio: [] };
let data: Data = (() => { try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { storageHealth.note("corrupt"); return empty; } })();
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
