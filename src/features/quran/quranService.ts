// All Quran text and surah names come from the public API. Nothing is written here by hand.
import { idb } from "../../shared/lib/idb";
const BASE = "https://api.alquran.cloud/v1";
const PREFIX = "qk.cache.";

export interface SurahMeta {
  number: number; name: string; englishName: string; englishNameTranslation: string;
  numberOfAyahs: number; revelationType: "Meccan" | "Medinan";
}
export interface EditionMeta { identifier: string; language: string; name: string; englishName: string; direction: "ltr" | "rtl" | null }
export interface SearchHit { number: number; text: string; numberInSurah: number; surah: SurahMeta }
export interface Ayah { number: number; numberInSurah: number; text: string; juz: number; page: number; audio?: string }
export interface SurahContent extends SurahMeta { ayahs: Ayah[]; edition: { identifier: string; name: string; englishName: string } }

// Quran text, surah names and edition lists never change, so a saved copy is used straight away and the network is only asked
// when there is no copy. Lookup order: this session's memory, the saved copy, the offline download, then the network.
// Two screens asking for the same thing at once share one request.
const inflight = new Map<string, Promise<unknown>>();

async function fromNetwork<T>(path: string): Promise<T> {
  const key = PREFIX + path;
  const res = await fetch(BASE + path, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.code !== 200) throw new Error(String(json.status ?? "API error"));
  const body = JSON.stringify(json.data);
  try { localStorage.setItem(key, body); }
  catch { // storage full: drop the older saved surahs (they reload from the network or from downloads) and try once more
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX) && k !== PREFIX + "/surah").forEach((k) => localStorage.removeItem(k));
    try { localStorage.setItem(key, body); } catch { /* still full: keep going online */ }
  }
  return json.data as T;
}

function cached<T>(path: string): Promise<T> {
  const key = PREFIX + path;
  try { const hit = localStorage.getItem(key); if (hit) return Promise.resolve(JSON.parse(hit) as T); } catch { /* unreadable copy: ask again */ }
  const running = inflight.get(path);
  if (running) return running as Promise<T>;
  const p = (async () => {
    try { const saved = await idb.getApi<T>(path); if (saved) return saved; } catch { /* no IndexedDB */ } // downloaded for offline use
    return fromNetwork<T>(path);
  })().finally(() => inflight.delete(path));
  inflight.set(path, p);
  return p;
}

export const quranService = {
  listSurahs: () => cached<SurahMeta[]>("/surah"),
  // Tajweed edition: the same surah with rule markers. Only used to colour the default text, never shown by itself.
  getTajweed: (n: number) => cached<SurahContent>(`/surah/${n}/quran-tajweed`),
  getArabic: (n: number) => cached<SurahContent>(`/surah/${n}/quran-uthmani`),
  // per-ayah audio: every ayah carries its own `audio` URL from the API
  getAudio: (n: number, edition = "ar.alafasy") => cached<SurahContent>(`/surah/${n}/${edition}`),
  // Tafsir al-Muyassar (Arabic), one entry per ayah, from the same API
  getTafsir: (n: number) => cached<SurahContent>(`/surah/${n}/ar.muyassar`),
  getTranslation: (n: number, edition = "en.sahih") => cached<SurahContent>(`/surah/${n}/${edition}`),
  // choices for the pickers
  listTranslations: () => cached<EditionMeta[]>("/edition?format=text&type=translation"),
  listReciters: () => cached<EditionMeta[]>("/edition?format=audio&type=versebyverse"),
  // search: Arabic words go against the plain (no marks) text, anything else against the chosen translation
  async search(word: string, edition: string, signal?: AbortSignal): Promise<SearchHit[]> {
    const res = await fetch(`${BASE}/search/${encodeURIComponent(word)}/all/${edition}`, { signal });
    if (res.status === 404) return []; // the API answers 404 when nothing matches
    const json = await res.json();
    if (!res.ok || json.code !== 200) throw new Error("search");
    return json.data.matches as SearchHit[];
  },
};

export interface AyahWithSurah extends Ayah { surah: SurahMeta }
export const ayahService = {
  getAyah: (global: number) => cached<AyahWithSurah>(`/ayah/${global}/quran-uthmani`),
  getAyahIn: (global: number, edition: string) => cached<AyahWithSurah>(`/ayah/${global}/${edition}`),
  getAyahRef: (surah: number, ayah: number) => cached<AyahWithSurah>(`/ayah/${surah}:${ayah}/quran-uthmani`),
};

const LAST = "qk.lastRead";
export interface LastRead { surah: number; ayah: number; name: string }
export const lastRead = {
  get(): LastRead | null { try { return JSON.parse(localStorage.getItem(LAST) ?? "null"); } catch { return null; } },
  set(v: LastRead) { localStorage.setItem(LAST, JSON.stringify(v)); },
};

// Qibla: bearing from the Aladhan API; city name from a free keyless reverse-geocoder.
export const qiblaService = {
  async bearing(lat: number, lon: number): Promise<number> {
    try {
      const res = await fetch(`https://api.aladhan.com/v1/qibla/${lat}/${lon}`, { signal: AbortSignal.timeout(8000) });
      const json = await res.json();
      if (!res.ok || json.code !== 200) throw new Error("qibla");
      return json.data.direction as number;
    } catch {
      // offline: standard great-circle bearing to the Kaaba (21.4225 N, 39.8262 E)
      const r = Math.PI / 180, dl = (39.8262 - lon) * r, f1 = lat * r, f2 = 21.4225 * r;
      return ((Math.atan2(Math.sin(dl), Math.cos(f1) * Math.tan(f2) - Math.sin(f1) * Math.cos(dl)) / r) + 360) % 360;
    }
  },
  async city(lat: number, lon: number, lang: string): Promise<string | null> {
    try {
      const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&localityLanguage=${lang}`);
      const j = await res.json();
      return [j.city || j.locality, j.countryName].filter(Boolean).join("، ") || null;
    } catch { return null; }
  },
};
