import asma from "../../../data/quran/asma.json";
export interface Asma { name: string; transliteration: string; number: number; en: { meaning: string }; ar: string }
// The 99 names ship with the app (copied once from the AlAdhan API), so the screen works without internet.
// The Arabic meaning of each name ships with them too (copied by script from husna.islamtab.com), because the English
// line is a label for the name, not an explanation of it.
export async function loadAsma(): Promise<Asma[]> { return asma as Asma[]; }
