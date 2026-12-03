import { dateKey, FIVE, type Five } from "../prayer/log";
import { makeStore } from "../../shared/lib/store";
import { toMinutes, type Day } from "../prayer/prayer";

// Text: Hisn al-Muslim, from the public API at hisnmuslim.com (/api/ar/<id>.json). The file in src/data was downloaded by
// a script (id, title, text and repeat count per dhikr), nothing was typed or edited by hand.
export interface Dhikr { t: string; n: number }
export interface Cat { id: number; title: string; items: Dhikr[] }

let loaded: Promise<Cat[]> | null = null;
// Repeat counts: the data file has one number per dhikr. Four of them are 1 although the dhikr's own text says how many times to say it
// (checked with a script over every text). These numbers are taken from that wording, nothing else is changed:
// [category id, index in the category, count, what the text says]
export const COUNT_FIX: [number, number, number, string][] = [
  [27, 8, 7, "حسبي الله لا إله إلا هو ... (سبع مرات)"],
  [37, 1, 3, "الله أكبر، الله أعز من خلقه جميعا ... (ثلاث مرات)"],
  [49, 1, 7, "أسأل الله العظيم رب العرش العظيم أن يشفيك (سبع مرات)"],
  [33, 0, 3, "سبحان الملك القدوس ثلاث مرات والثالثة يجهر بها"],
];
const withFixes = (cats: Cat[]): Cat[] => cats.map((c) => {
  const fx = COUNT_FIX.filter((f) => f[0] === c.id);
  return fx.length ? { ...c, items: c.items.map((it, i) => { const f = fx.find((x) => x[1] === i); return f ? { ...it, n: f[2] } : it; }) } : c;
});
export const loadHisn = (): Promise<Cat[]> => (loaded ??= import("../../data/hisn.json").then((m) => withFixes(m.default as Cat[])).catch((e) => { loaded = null; throw e; }));

export const MORNING_EVENING = 27, SLEEP = 28, WAKE = 1, AFTER_PRAYER = 25;
export type Kind = "morning" | "evening" | "sleep" | "after";
export interface Pick { kind: Kind; id: number; prayer?: Five; key: string }

// "done today" marks, so the reminder card goes away once he has read it
export const adhkarDone = makeStore<Record<string, true>>("qk.adhkardone", {});
export function markDone(key: string) {
  const d = dateKey();
  const cur = adhkarDone.get();
  const keep = Object.fromEntries(Object.entries(cur).filter(([k]) => k.startsWith(d)));
  adhkarDone.set({ ...keep, [`${d}|${key}`]: true });
}
export const isDone = (done: Record<string, true>, key: string) => !!done[`${dateKey()}|${key}`];

const FALLBACK: Record<Five, number> = { Fajr: 5 * 60, Dhuhr: 12 * 60, Asr: 15 * 60 + 30, Maghrib: 18 * 60, Isha: 19 * 60 + 30 };
const AFTER_WINDOW = 45; // minutes after a prayer time during which the after-prayer card is shown

/** Which adhkar fit this moment. `nowMin` is minutes since midnight in the prayer city's timezone. */
export function pickAdhkar(day: Day | undefined, nowMin: number): Pick | null {
  const at = (p: Five) => (day ? toMinutes(day.timings[p]) : FALLBACK[p]);
  for (const p of FIVE) {
    const s = at(p);
    if (nowMin >= s && nowMin < s + AFTER_WINDOW) return { kind: "after", id: AFTER_PRAYER, prayer: p, key: `after-${p}` };
  }
  if (nowMin >= at("Fajr") && nowMin < at("Dhuhr")) return { kind: "morning", id: MORNING_EVENING, key: "morning" };
  if (nowMin >= at("Asr") && nowMin < at("Isha")) return { kind: "evening", id: MORNING_EVENING, key: "evening" };
  if (nowMin >= at("Isha") || nowMin < at("Fajr")) return { kind: "sleep", id: SLEEP, key: "sleep" };
  return null; // between Dhuhr and Asr: nothing to remind
}
