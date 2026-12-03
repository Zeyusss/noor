import { dateKey, FIVE, type Five } from "../prayer/log";
import { makeStore } from "../../shared/lib/store";
import { toMinutes, type Day } from "../prayer/prayer";

// Text: Hisn al-Muslim, from the public API at hisnmuslim.com (/api/ar/<id>.json). The file in src/data was downloaded by
// a script (id, title, text and repeat count per dhikr), nothing was typed or edited by hand.
export interface Stage { t: string; n: number }
/** `st`: a dhikr said in several parts, each with its own count (for example 33, 33, 34). `n` is then the total. */
export interface Dhikr { t: string; n: number; st?: Stage[] }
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
// Dhikr said in parts with different counts. The counts are those in the dhikr's own text (the number in brackets after each part);
// each part's label is the text just before that number, cut by script. [category id, index, counts, how the text is cut]
//  paren-take: like paren, the first parts only (the text goes on with steps that have no count), pain: cut at the words "قل:", "ثلاثا" and "سبع مرات:"
//  paren: parts end at "(count)", bracket: parts end at "[count]", paren-comma: the first part lists three phrases (each said the first count) and the last part is the rest.
// 25/3 (after prayer): the text puts one "(33)" after the three phrases, which is read as 33 for each, then the tahlil once, as in the hadith.
export type Cut = "paren" | "bracket" | "paren-comma" | "paren-take" | "pain";
export const STAGES: [number, number, number[], Cut][] = [
  [28, 7, [33, 33, 34], "paren"],
  [25, 3, [33, 33, 33, 1], "paren-comma"],
  [25, 0, [3, 1], "paren"],
  [25, 1, [3, 1], "bracket"],
  [124, 0, [3, 7], "pain"], // hand on the pain: "بسم الله" three times, then the last part seven times
  [31, 0, [3, 3], "paren-take"], // after a bad dream: blow to the left three times, seek refuge three times (the other steps in the text are instructions)
  [42, 0, [1, 3], "paren-comma"], // against the whisper in prayer: seek refuge once, spit to the left three times
];
const tidy = (s: string) => s.replace(/^[\s()[\]،.\-]+|[\s()[\]،.\-]+$/g, "");
const MARKS = /[\u064B-\u065F\u0670\u0640]/;
/** Position-preserving search without the vowel marks: returns [start, end) in the original text of the first match of `re` run on the bare text. */
function findBare(t: string, re: RegExp, from = 0): [number, number] | null {
  const map: number[] = []; let bare = "";
  for (let i = 0; i < t.length; i++) if (!MARKS.test(t[i])) { map.push(i); bare += t[i]; }
  const start = map.findIndex((p) => p >= from);
  const m = re.exec(bare.slice(Math.max(0, start)));
  if (!m || start < 0) return null;
  const s0 = start + m.index, e0 = s0 + m[0].length;
  return [map[s0], e0 < map.length ? map[e0] : t.length];
}
/** Cuts a dhikr's text into its counted parts, or returns null when the text does not have the expected shape. */
export function splitStages(t: string, counts: number[], mode: Cut): Stage[] | null {
  let parts: string[];
  if (mode === "pain") {
    const a = findBare(t, /وقل:/), b = a && findBare(t, /ثلاثا\s*،/, a[1]), c = b && findBare(t, /سبع مرات:/, b[1]);
    if (!a || !b || !c) return null;
    parts = [tidy(t.slice(a[1], b[0])), tidy(t.slice(c[1]))];
  } else {
    const cut = t.split(mode === "bracket" ? /\[[^[\]]*\]/ : /\([^()]*\)/).map(tidy).filter(Boolean);
    parts = mode === "paren-comma" ? [...(cut[0] ?? "").split("،").map(tidy).filter(Boolean), ...cut.slice(1)] : mode === "paren-take" ? cut.slice(0, counts.length) : cut;
  }
  return parts.length === counts.length && parts.every((p) => p.length > 2) ? parts.map((p, i) => ({ t: p, n: counts[i] })) : null;
}
/** Which part the user is in, given how many taps were counted for the whole dhikr. */
export function stageNow(it: Dhikr, done: number): { i: number; left: number; of: number } | null {
  if (!it.st) return null;
  let rest = done;
  for (let i = 0; i < it.st.length; i++) { if (rest < it.st[i].n) return { i, left: it.st[i].n - rest, of: it.st.length }; rest -= it.st[i].n; }
  return { i: it.st.length - 1, left: 0, of: it.st.length };
}
const withStages = (c: Cat): Cat => {
  const fx = STAGES.filter((f) => f[0] === c.id);
  if (!fx.length) return c;
  return { ...c, items: c.items.map((it, i) => { const f = fx.find((x) => x[1] === i); const st = f ? splitStages(it.t, f[2], f[3]) : null; return st ? { ...it, st, n: st.reduce((a, b) => a + b.n, 0) } : it; }) };
};
const withFixes = (cats: Cat[]): Cat[] => cats.map(withStages).map((c) => {
  const fx = COUNT_FIX.filter((f) => f[0] === c.id);
  return fx.length ? { ...c, items: c.items.map((it, i) => { const f = fx.find((x) => x[1] === i); return f ? { ...it, n: f[2] } : it; }) } : c;
});
export const loadHisn = (): Promise<Cat[]> => (loaded ??= import("../../data/hisn.json").then((m) => withFixes(m.default as Cat[])).catch((e) => { loaded = null; throw e; }));

export const MORNING_EVENING = 27, SLEEP = 28, WAKE = 1, AFTER_PRAYER = 25;
export type Kind = "morning" | "evening" | "sleep" | "after";
export interface Pick { kind: Kind; id: number; prayer?: Five; key: string; route?: string }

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
  if (nowMin >= at("Fajr") && nowMin < at("Dhuhr")) return { kind: "morning", id: MORNING_EVENING, key: "morning", route: "morning" };
  if (nowMin >= at("Asr") && nowMin < at("Isha")) return { kind: "evening", id: MORNING_EVENING, key: "evening", route: "evening" };
  if (nowMin >= at("Isha") || nowMin < at("Fajr")) return { kind: "sleep", id: SLEEP, key: "sleep" };
  return null; // between Dhuhr and Asr: nothing to remind
}

// Morning and evening adhkar are one list in the source (category 27). Two pages are made from it by leaving out the items whose own text
// says they are for the other time: item 22 says "ثلاث مرات إذا أمسى" (evening only); items 18, 19 and 20 say "إذا أصبح" (morning only).
// No text is changed. Where an item is worded for the morning, the book gives the evening wording inside the same text or not at all.
export const MORNING_ONLY: readonly number[] = [18, 19, 20], EVENING_ONLY: readonly number[] = [22];
export type Slug = "morning" | "evening";
export const isSlug = (id: string | undefined): id is Slug => id === "morning" || id === "evening";
/** The category to show for a route id: a hisn category number, or "morning" / "evening" (the shared list without the other time's items). */
export function viewOf(cats: Cat[], id: string | undefined): Cat | undefined {
  if (isSlug(id)) {
    const c = cats.find((x) => x.id === MORNING_EVENING); if (!c) return undefined;
    const skip = id === "morning" ? EVENING_ONLY : MORNING_ONLY;
    return { ...c, title: id === "morning" ? "أذكار الصباح" : "أذكار المساء", items: c.items.filter((_, i) => !skip.includes(i)) };
  }
  return cats.find((x) => String(x.id) === id);
}
