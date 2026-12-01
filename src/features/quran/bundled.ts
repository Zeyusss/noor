// Offline Quran data that ships inside the app. The text was copied by script from the public API (api.alquran.cloud,
// full-Quran endpoints) and is never edited: scripts/build-quran-data.mjs. Quran text: Tanzil Project (tanzil.net),
// Tafsir al-Muyassar: King Fahd Complex, English translation: Saheeh International. Credits live in the Sources screen.
import type { SurahMeta, SurahContent, AyahWithSurah } from "./quranService";

interface EditionFile { edition: { identifier: string; name: string; englishName: string }; text: string[][] }
interface Part { edition?: EditionFile["edition"]; from: number; text: string[][] }
interface Layout { juz: number[][]; page: number[][] }

// Each edition is a few small files of whole surahs (data/quran/<edition>.NN.json). They load lazily, only when a screen asks.
const PARTS = import.meta.glob<{ default: Part }>("../../data/quran/*.[0-9][0-9].json");
const partsOf = (id: string) => Object.keys(PARTS).filter((k) => k.includes(`/${id}.`)).sort();
export const BUNDLED_EDITIONS = ["quran-uthmani", "quran-tajweed", "ar.muyassar", "en.sahih"];

let surahsP: Promise<SurahMeta[]> | null = null;
let layoutP: Promise<Layout> | null = null;
const filesP = new Map<string, Promise<EditionFile>>();
export const bundledSurahs = () => (surahsP ??= import("../../data/quran/surahs.json").then((m) => m.default as unknown as SurahMeta[]));
const layout = () => (layoutP ??= import("../../data/quran/layout.json").then((m) => m.default as unknown as Layout));
export const bundledEdition = (id: string) => {
  if (!BUNDLED_EDITIONS.includes(id)) return null;
  if (!filesP.has(id)) filesP.set(id, Promise.all(partsOf(id).map((k) => PARTS[k]().then((m) => m.default))).then((parts) => ({ edition: parts[0].edition!, text: parts.flatMap((p) => p.text) })));
  return filesP.get(id)!;
};

export async function bundledSurah(n: number, ed: string): Promise<SurahContent | null> {
  const file = bundledEdition(ed); if (!file) return null;
  const [f, metas, lay] = await Promise.all([file, bundledSurahs(), layout()]);
  const meta = metas[n - 1]; if (!meta) return null;
  const before = metas.slice(0, n - 1).reduce((s, m) => s + m.numberOfAyahs, 0);
  return { ...meta, edition: f.edition, ayahs: f.text[n - 1].map((text, i) => ({ number: before + i + 1, numberInSurah: i + 1, text, juz: lay.juz[n - 1][i], page: lay.page[n - 1][i] })) };
}

/** `ref` is a global ayah number ("262") or "surah:ayah" ("2:255"). */
export async function bundledAyah(ref: string, ed: string): Promise<AyahWithSurah | null> {
  if (!BUNDLED_EDITIONS.includes(ed)) return null;
  const metas = await bundledSurahs();
  let s: number, i: number;
  if (ref.includes(":")) { [s, i] = ref.split(":").map(Number); }
  else {
    let g = Number(ref); s = 1;
    for (const m of metas) { if (g <= m.numberOfAyahs) { s = m.number; break; } g -= m.numberOfAyahs; }
    i = g;
  }
  const c = await bundledSurah(s, ed); const a = c?.ayahs[i - 1];
  if (!c || !a) return null;
  return { ...a, surah: metas[s - 1] };
}

const SKIP = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uFEFF]/g;
/** Arabic text without marks, with the letter variants merged, so a plain search word finds the marked text. */
export const plain = (s: string) => s.replace(SKIP, "").replace(/[ٱأإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();

/** Offline search over the bundled text. */
export async function bundledSearch(word: string, edition: string) {
  const arabic = /[\u0600-\u06FF]/.test(word);
  const ed = arabic ? (edition === "ar.muyassar" ? "ar.muyassar" : "quran-uthmani") : edition === "en.sahih" ? "en.sahih" : null;
  if (!ed) return null;
  const [f, metas] = await Promise.all([bundledEdition(ed)!, bundledSurahs()]);
  const q = arabic ? plain(word) : word.toLowerCase();
  const hits: { number: number; text: string; numberInSurah: number; surah: SurahMeta }[] = [];
  let g = 0;
  f.text.forEach((ayahs, si) => ayahs.forEach((text, ai) => {
    g++;
    if ((arabic ? plain(text) : text.toLowerCase()).includes(q)) hits.push({ number: g, text, numberInSurah: ai + 1, surah: metas[si] });
  }));
  return hits;
}
