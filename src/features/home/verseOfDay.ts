// Which verses may be chosen as the verse of the day: at least 6 words, and not a verse made of (or opening with) the
// disconnected letters at the start of a surah (fawatih). These are positions only (surah:ayah numbers), no Quran text is typed here.
export const MIN_WORDS = 6;

/** Verses whose beginning is the opening letters of their surah: surah:ayah. (42 has two, 42:1 and 42:2.) */
const FAWATIH = new Set([
  "2:1", "3:1", "7:1", "10:1", "11:1", "12:1", "13:1", "14:1", "15:1", "19:1", "20:1", "26:1", "27:1", "28:1", "29:1", "30:1", "31:1", "32:1",
  "36:1", "38:1", "40:1", "41:1", "42:1", "42:2", "43:1", "44:1", "45:1", "46:1", "50:1", "68:1",
]);
export const isFawatih = (surah: number, ayah: number) => FAWATIH.has(`${surah}:${ayah}`);

const LETTER = /[\u0621-\u064A\u0671-\u06D3]/;
const BASMALA_WORDS = 4;
/** Number of real words. Stray waqf signs standing alone are not words. The text of ayah 1 may carry the basmala in front (the data does), which is not part of the verse. */
export function wordCount(text: string, surah: number, ayah: number): number {
  let w = text.split(/\s+/).filter((x) => LETTER.test(x));
  if (ayah === 1 && surah !== 1 && surah !== 9) w = w.slice(BASMALA_WORDS);
  return w.length;
}

export const isEligibleVerse = (text: string, surah: number, ayah: number) => !isFawatih(surah, ayah) && wordCount(text, surah, ayah) >= MIN_WORDS;
