import { useSyncExternalStore } from "react";
import { storageHealth } from "../../shared/lib/persist";

// Reading and listening choices. Everything is kept on the phone.
export interface Edition { id: string; name: string; englishName: string; lang: string; dir: "ltr" | "rtl" }
export interface Settings { translation: Edition | null; reciter: Edition; fullReciter: Edition; fontStep: number }

export const DEFAULT_TRANSLATION: Edition = { id: "en.sahih", name: "Saheeh International", englishName: "Saheeh International", lang: "en", dir: "ltr" };
export const DEFAULT_RECITER: Edition = { id: "ar.alafasy", name: "مشاري العفاسي", englishName: "Alafasy", lang: "ar", dir: "rtl" };
/** Reciter for the Audio tab, which plays one file per surah. Chosen separately because the full-surah list is not the same as the verse-by-verse list. */
export const DEFAULT_FULL_RECITER: Edition = { id: "ar.alafasy", name: "مشاري العفاسي", englishName: "Alafasy", lang: "ar", dir: "rtl" };
export const FONT_STEPS = [22, 26, 30, 36, 44] as const; // px, five steps

const KEY = "qk.settings";
function initial(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved) return { translation: saved.translation ?? null, reciter: saved.reciter ?? DEFAULT_RECITER, fullReciter: saved.fullReciter ?? DEFAULT_FULL_RECITER, fontStep: saved.fontStep ?? 2 };
  } catch { storageHealth.note("corrupt"); /* fall through to migration */ }
  // Carry over the choices from the first version (on/off translation, 3 font sizes) so nothing resets.
  const get = (k: string) => { try { const v = localStorage.getItem(k); return v === null ? null : JSON.parse(v); } catch { storageHealth.note("corrupt"); return null; } };
  const old = get("qk.fontSize");
  return { translation: get("qk.showTranslation") === false ? null : DEFAULT_TRANSLATION, reciter: DEFAULT_RECITER, fullReciter: DEFAULT_FULL_RECITER, fontStep: typeof old === "number" ? Math.min(old + 1, 4) : 2 };
}
let data: Settings = initial();
const subs = new Set<() => void>();
export const settings = {
  get: () => data,
  set(p: Partial<Settings>) {
    data = { ...data, ...p };
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { storageHealth.note(); }
    subs.forEach((f) => f());
  },
};
export const useSettings = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, settings.get);
