// All Quran text and surah names come from the bundled data (copied by script from the public API); only editions that are not bundled use the network. Nothing is written here by hand.
import { idb } from "../../shared/lib/idb";
import { storageHealth } from "../../shared/lib/persist";
import { bundledAyah, bundledSearch, bundledSurah, bundledSurahs } from "./bundled";
import { parseLastRead } from "./lastReadPlace";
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

// Text that ships with the app (Quran, Muyassar, Saheeh, tajweed, surah list). Resolves to null for anything else.
async function fromBundle<T>(path: string): Promise<T | null> {
  if (path === "/surah") return (await bundledSurahs()) as unknown as T;
  let m = /^\/surah\/(\d+)\/([\w.-]+)$/.exec(path);
  if (m) return (await bundledSurah(Number(m[1]), m[2])) as T | null;
  m = /^\/ayah\/([\d:]+)\/([\w.-]+)$/.exec(path);
  if (m) return (await bundledAyah(m[1], m[2])) as T | null;
  return null;
}

/** A saved copy is only used when it still looks like what the caller expects. A copy with the wrong shape would crash the
 * screen, and the retry button would read the same copy again: the screen would stay broken until the user wiped their data. */
function usable(path: string, v: unknown): boolean {
  if (!v || typeof v !== "object") return false;
  if (path === "/surah") return Array.isArray(v);
  if (/^\/surah\/\d+\//.test(path)) return Array.isArray((v as { ayahs?: unknown }).ayahs);
  return true;
}

function cached<T>(path: string): Promise<T> {
  const key = PREFIX + path;
  const running = inflight.get(path);
  if (running) return running as Promise<T>;
  const p = (async () => {
    try { const b = await fromBundle<T>(path); if (b) return b; } catch { /* fall through to the other copies */ }
    try {
      const hit = localStorage.getItem(key);
      if (hit) { const v = JSON.parse(hit); if (usable(path, v)) return v as T; localStorage.removeItem(key); }
    } catch { try { localStorage.removeItem(key); } catch { /* storage blocked */ } }
    // downloaded for offline use
    try { const saved = await idb.getApi<T>(path); if (saved) { if (usable(path, saved)) return saved; await idb.delApi(path); } } catch { /* no IndexedDB */ }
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
  listFullReciters: () => cached<EditionMeta[]>("/edition?format=audio&language=ar"),
  listReciters: () => cached<EditionMeta[]>("/edition?format=audio&type=versebyverse"),
  // search: Arabic words go against the plain (no marks) text, anything else against the chosen translation
  async search(word: string, edition: string, signal?: AbortSignal): Promise<SearchHit[]> {
    try { const local = await bundledSearch(word, edition); if (local) return local; } catch { /* use the network */ }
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
  // losing the place in the Quran is worth saying out loud, so a damaged or refused value feeds the banner in Settings
  get(): LastRead | null {
    let raw: string | null = null;
    try { raw = localStorage.getItem(LAST); } catch { storageHealth.note("corrupt"); return null; }
    const r = parseLastRead(raw);
    if (r.damaged) storageHealth.note("corrupt");
    return r.value;
  },
  set(v: LastRead) { try { localStorage.setItem(LAST, JSON.stringify(v)); } catch { storageHealth.note("write"); } window.dispatchEvent(new Event("qk-lastread")); },
};

// Qibla: great-circle bearing to the Kaaba (21.4225 N, 39.8262 E), computed on the device. No request is made.
export const qiblaService = {
  async bearing(lat: number, lon: number): Promise<number> {
    const r = Math.PI / 180, dl = (39.8262 - lon) * r, f1 = lat * r, f2 = 21.4225 * r;
    return ((Math.atan2(Math.sin(dl), Math.cos(f1) * Math.tan(f2) - Math.sin(f1) * Math.cos(dl)) / r) + 360) % 360;
  },
};
