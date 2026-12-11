import { makeStore } from "../../../shared/lib/store";
import { hijri } from "./hijri";
import { arNum } from "../../../shared/lib/bidi";

// khatma plan: read the whole Quran in N days. Everything is stored on the phone.
export interface Plan {
  days: number; start: string; done: number[];
  /** where the reader was when the plan started: only reading after that counts towards auto-tracking */
  base?: { surah: number; ayah: number } | null;
  /** optional daily reminder, "HH:MM" */
  remind?: { on: boolean; t: string };
  kind?: "days" | "ramadan";
}
/** A saved plan, or null when what is stored is not one. A plan whose start is not a date (a truncated write, an older version)
 * used to reach the khatma screen as it was and crash it on an invalid time value. A plan the app could not have written is no
 * plan, and Settings says the saved data was damaged rather than the screen going blank. */
export function parsePlan(raw: string | null): { value: Plan | null; damaged: boolean } {
  if (raw === null || raw === "null") return { value: null, damaged: false };
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return { value: null, damaged: true }; }
  if (v === null) return { value: null, damaged: false };
  if (typeof v !== "object" || Array.isArray(v)) return { value: null, damaged: true };
  const p = v as Partial<Plan>;
  const start = typeof p.start === "string" ? new Date(p.start) : null;
  const days = p.days;
  const ok = typeof days === "number" && Number.isInteger(days) && days >= 1 && days <= 400
    && !!start && !Number.isNaN(start.getTime())
    && Array.isArray(p.done) && p.done.every((d) => typeof d === "number" && Number.isInteger(d) && d >= 0 && d < days);
  if (!ok) return { value: null, damaged: true };
  const plan: Plan = { days: days!, start: p.start!, done: (p.done as number[]).slice() };
  if (p.kind === "days" || p.kind === "ramadan") plan.kind = p.kind;
  const b = p.base;
  if (b && typeof b === "object" && Number.isInteger(b.surah) && Number.isInteger(b.ayah)) plan.base = { surah: b.surah, ayah: b.ayah };
  const r = p.remind;
  if (r && typeof r === "object" && typeof r.on === "boolean" && typeof r.t === "string" && /^\d{1,2}:\d{2}$/.test(r.t)) plan.remind = { on: r.on, t: r.t };
  return { value: plan, damaged: false };
}
export const khatma = makeStore<Plan | null>("qk.khatma", null, parsePlan);
/** Arabic wording for a run of days, so zero and one do not read as a plural ("٠ أيام" is wrong). */
export function daysAr(n: number) {
  if (n === 0) return "٠ يوم متتالي";
  if (n === 1) return "يوم واحد متتالي";
  if (n === 2) return "يومان متتاليان";
  if (n <= 10) return `${arNum(n)} أيام متتالية`;
  return `${arNum(n)} يومًا متتاليًا`;
}

/** The same count without "in a row", for the best streak, which already says it. */
export function daysCountAr(n: number) {
  if (n === 0) return "٠ يوم";
  if (n === 1) return "يوم واحد";
  if (n === 2) return "يومان";
  if (n <= 10) return `${arNum(n)} أيام`;
  return `${arNum(n)} يومًا`;
}

export const TOTAL_PAGES = 604, TOTAL_AYAHS = 6236; // Madani mushaf: used only to show an approximate page count

/** Which day of the plan today is, or -1 while the plan has not started (a Ramadan plan made before Ramadan). */
export function planToday(p: Plan) {
  const s = new Date(p.start); s.setHours(0, 0, 0, 0);
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const passed = Math.round((now.getTime() - s.getTime()) / 864e5);
  if (passed < 0) return -1;
  return Math.min(p.days - 1, passed);
}
/** Whether wiping this plan needs a warning first: a plan with a day marked done, or one that has already started, is work the
 * user did, and one tap must not throw it away. A plan with neither has nothing to lose, so the screen can replace it at once. */
export function warnBeforeWipe(p: Plan | null): boolean {
  if (!p) return false;
  return p.done.length > 0 || planToday(p) >= 0;
}
export const dayDate = (p: Plan, di: number) => { const d = new Date(p.start); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + di); return d; };
export const endDate = (p: Plan) => dayDate(p, p.days - 1);
/** Splits the Quran's ayahs evenly. Returns the first and last (surah, ayah) of day `di`, from the API's surah list. */
export function portion(counts: number[], days: number, di: number) {
  const total = counts.reduce((a, b) => a + b, 0);
  const at = (i: number) => { let s = 0, left = i; while (s < counts.length - 1 && left >= counts[s]) { left -= counts[s]; s++; } return { surah: s + 1, ayah: left + 1 }; };
  const a = Math.floor((di * total) / days), b = Math.max(a, Math.floor(((di + 1) * total) / days) - 1);
  return { from: at(a), to: at(b), count: b - a + 1 };
}
/** Approximate pages for a number of ayahs (the ayahs are split evenly, pages are not, so this is "about"). */
export const pagesOf = (ayahs: number) => Math.max(1, Math.round((ayahs * TOTAL_PAGES) / TOTAL_AYAHS));
/** Position of (surah, ayah) as a single number, to compare two places in the Quran. */
export const posOf = (counts: number[], surah: number, ayah: number) => counts.slice(0, surah - 1).reduce((a, b) => a + b, 0) + ayah;

/** Whether the reader's place means today's reading is finished. `here` and `base` are positions from posOf. */
export function shouldTick(counts: number[], days: number, di: number, here: number, base: number) {
  if (di < 0) return false;
  // Reaching the last ayah of today's portion completes it, and so does reading on past it: a reader who carries into the next
  // portion has plainly finished this one. The screen says "عندما تصل إلى آخر آية فيه يُعلَّم اليوم كمكتمل تلقائيًا", and asking for a
  // stop on that exact ayah is a condition almost no reading meets. A place the plan started from never counts by itself.
  const pt = portion(counts, days, di);
  const end = posOf(counts, pt.to.surah, pt.to.ayah);
  return here >= end && here !== base;
}

export interface Place { fromPos: number; endPos: number; here: number; inside: boolean; past: boolean; part: number }
/** Where the reader's saved place sits against one day's portion: before it, inside it, or at/past its last ayah. `part` is how
 * much of the portion is read, so a reader who went past the end shows a full bar instead of an empty one. Pure, so the screens
 * and the tests share one rule. */
export function placeInPortion(counts: number[], days: number, di: number, lr: { surah: number; ayah: number } | null): Place {
  if (di < 0 || !lr) return { fromPos: 0, endPos: 0, here: 0, inside: false, past: false, part: 0 };
  const pt = portion(counts, days, di);
  const fromPos = posOf(counts, pt.from.surah, pt.from.ayah), endPos = posOf(counts, pt.to.surah, pt.to.ayah);
  const here = posOf(counts, lr.surah, lr.ayah);
  const past = here >= endPos, inside = here >= fromPos && !past;
  const part = past ? 100 : inside ? Math.round(((here - fromPos + 1) / (endPos - fromPos + 1)) * 100) : 0;
  return { fromPos, endPos, here, inside, past, part };
}

/** Today's portion, or null while the plan has not started yet (a Ramadan plan made before Ramadan). The card on the home screen
 * must say the plan has not started instead of asking portion() for a day that does not exist. */
export function todayPortion(counts: number[], plan: Plan) {
  const di = planToday(plan);
  if (di < 0) return null;
  return { di, pt: portion(counts, plan.days, di) };
}

/** Current run of finished days ending today (or yesterday, if today is not done yet) and the longest run ever. */
export function streaks(p: Plan) {
  const set = new Set(p.done), di = planToday(p);
  let cur = 0, i = set.has(di) ? di : di - 1;
  while (i >= 0 && set.has(i)) { cur++; i--; }
  let best = 0, run = 0;
  for (let k = 0; k < p.days; k++) { if (set.has(k)) { run++; best = Math.max(best, run); } else run = 0; }
  return { cur, best };
}
export const missedDays = (p: Plan) => { const di = planToday(p), set = new Set(p.done); const m: number[] = []; for (let k = 0; k < di; k++) if (!set.has(k)) m.push(k); return m; };

/** Days from today to Eid al-Fitr when it is Ramadan now, otherwise 30 days from the next first of Ramadan. */
export function ramadanPlan(adj: number): { days: number; start: Date } {
  const today = new Date(); today.setHours(12, 0, 0, 0);
  if (hijri(today, adj).m === 9) { let n = 0; const d = new Date(today); while (hijri(d, adj).m === 9 && n < 31) { n++; d.setDate(d.getDate() + 1); } return { days: Math.max(1, n), start: new Date(today) }; }
  const d = new Date(today); for (let i = 0; i < 400; i++) { if (hijri(d, adj).m === 9) return { days: 30, start: d }; d.setDate(d.getDate() + 1); }
  return { days: 30, start: today };
}
