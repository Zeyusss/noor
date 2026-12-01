import asma from "../../../data/quran/asma.json";
export interface Asma { name: string; transliteration: string; number: number; en: { meaning: string } }
// The 99 names ship with the app (copied once from the AlAdhan API), so the screen works without internet.
export async function loadAsma(): Promise<Asma[]> { return asma as Asma[]; }
