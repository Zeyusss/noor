import { useEffect, useState } from "react";
import { storageHealth } from "../../shared/lib/persist";
import { CalculationMethod, CalculationParameters, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from "adhan";

// Prayer times are calculated on the device with adhan-js (MIT, github.com/batoulapps/adhan-js): no request, works offline,
// and the location never leaves the phone. Times can differ from other sources by a minute or two; check with the local mosque.
export const METHODS = [
  { id: 5, ar: "الهيئة المصرية العامة للمساحة", en: "Egyptian General Authority of Survey" },
  { id: 4, ar: "جامعة أم القرى، مكة المكرمة", en: "Umm Al-Qura University, Makkah" },
  { id: 3, ar: "رابطة العالم الإسلامي", en: "Muslim World League" },
  { id: 8, ar: "منطقة الخليج", en: "Gulf Region" },
  { id: 1, ar: "جامعة العلوم الإسلامية، كراتشي", en: "University of Islamic Sciences, Karachi" },
  { id: 2, ar: "الجمعية الإسلامية لأمريكا الشمالية", en: "Islamic Society of North America" },
  { id: 13, ar: "رئاسة الشؤون الدينية، تركيا", en: "Diyanet, Turkey" },
] as const;
export const PRAYERS = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type PrayerName = (typeof PRAYERS)[number];
export interface Day { timings: Record<PrayerName, string>; hijri: { day: string; month: { ar: string; en: string }; year: string }; tz: string }
export interface Loc { lat: number; lon: number; city?: string | null; tz?: string }
export type Tune = Record<"Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha", number>;
export const NO_TUNE: Tune = { Fajr: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 };
export const TUNE_MAX = 10; // minutes, either direction, per prayer
/** Saved adjustments with every value forced to a whole number between -10 and +10. */
export const normTune = (t: Partial<Record<string, unknown>> | null | undefined): Tune => {
  const o = { ...NO_TUNE };
  for (const k of Object.keys(o) as (keyof Tune)[]) { const v = Math.round(Number(t?.[k])); o[k] = Number.isFinite(v) ? Math.max(-TUNE_MAX, Math.min(TUNE_MAX, v)) : 0; }
  return o;
};
interface Store { loc: Loc | null; method: number; school: 0 | 1; adj: -1 | 0 | 1; tune: Tune; days: Record<string, Day> } // days keyed "lat,lon,method,DD-MM-YYYY"

const KEY = "qk.prayer";
export const defaultMethod = () => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return tz === "Africa/Cairo" ? 5 : tz.startsWith("Asia/Riyadh") || tz === "Asia/Qatar" || tz === "Asia/Kuwait" ? 4 : tz === "Europe/Istanbul" ? 13 : tz.startsWith("America/") ? 2 : 3;
};
function read(): Store {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (s) return { loc: s.loc ?? null, method: s.method ?? defaultMethod(), school: s.school ?? 0, adj: s.adj ?? 0, tune: normTune(s.tune), days: s.days ?? {} }; } catch { storageHealth.note("corrupt"); /* start fresh */ }
  return { loc: null, method: defaultMethod(), school: 0, adj: 0, tune: { ...NO_TUNE }, days: {} };
}
let store = read();
const subs = new Set<() => void>();
const save = (s: Store) => { store = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { storageHealth.note(); } subs.forEach((f) => f()); };
export const prayerStore = {
  get: () => store,
  setLoc: (loc: Loc) => save({ ...store, loc }),
  setMethod: (method: number) => save({ ...store, method }),
  setSchool: (school: 0 | 1) => save({ ...store, school }),
  setAdj: (adj: -1 | 0 | 1) => save({ ...store, adj }),
  setTune: (name: keyof Tune, minutes: number) => save({ ...store, tune: normTune({ ...store.tune, [name]: minutes }) }),
  resetTune: () => save({ ...store, tune: { ...NO_TUNE } }),
  putDay: (k: string, d: Day) => {
    const days = { ...store.days, [k]: d };
    const keys = Object.keys(days).sort(); while (keys.length > 6) delete days[keys.shift()!]; // keep a few days only
    save({ ...store, days });
  },
};
export function usePrayerStore() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return store;
}

const r2 = (n: number) => n.toFixed(2);
// the Asr school and the Hijri adjustment are part of the key, so changing them never shows stale times
export const dayKey = (loc: Loc, method: number, ddmmyyyy: string) => `L${r2(loc.lat)},${r2(loc.lon)},${method}${store.school ? ",s1" : ""}${store.adj ? `,a${store.adj}` : ""}${Object.values(store.tune).some(Boolean) ? `,t${Object.values(store.tune).join("_")}` : ""},${ddmmyyyy}`;
export function ddmmyyyy(offsetDays = 0): string {
  const d = new Date(); d.setDate(d.getDate() + offsetDays);
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
}

// The same method numbers as before (Aladhan ids), mapped to the adhan-js calculation parameters
function params(method: number): CalculationParameters {
  switch (method) {
    case 4: return CalculationMethod.UmmAlQura();
    case 3: return CalculationMethod.MuslimWorldLeague();
    case 1: return CalculationMethod.Karachi();
    case 2: return CalculationMethod.NorthAmerica();
    case 13: return CalculationMethod.Turkey();
    case 8: { const p = CalculationMethod.Other(); p.fajrAngle = 19.5; p.ishaInterval = 90; return p; } // Gulf region
    default: return CalculationMethod.Egyptian();
  }
}
const hhmm = (d: Date, tz: string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(d).replace(/^24/, "00");
const deviceTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** All six moments of one calendar day as real instants. The user's per-prayer minutes (`tune`) are added to the five prayers; sunrise is never moved. */
export function computeInstants(loc: Loc, method: number, school: 0 | 1, day: Date, tune: Tune = NO_TUNE): Record<PrayerName, Date> {
  const coords = new Coordinates(loc.lat, loc.lon);
  const p = params(method);
  p.madhab = school ? Madhab.Hanafi : Madhab.Shafi;
  if (Math.abs(loc.lat) > 48) p.highLatitudeRule = HighLatitudeRule.recommended(coords);
  const t = new PrayerTimes(coords, new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12), p);
  const shift = (d: Date, n: keyof Tune) => new Date(d.getTime() + (tune[n] ?? 0) * 60000);
  return { Fajr: shift(t.fajr, "Fajr"), Sunrise: t.sunrise, Dhuhr: shift(t.dhuhr, "Dhuhr"), Asr: shift(t.asr, "Asr"), Maghrib: shift(t.maghrib, "Maghrib"), Isha: shift(t.isha, "Isha") };
}

/** Compute one day on the device. `date` is DD-MM-YYYY. */
export function computeDay(loc: Loc, method: number, date: string, school: 0 | 1 = store.school, adj: number = store.adj, tune: Tune = store.tune): Day {
  const [dd, mm, yy] = date.split("-").map(Number);
  const tz = loc.tz || deviceTz();
  const at = computeInstants(loc, method, school, new Date(yy, mm - 1, dd, 12), tune);
  const timings = Object.fromEntries(PRAYERS.map((n) => [n, hhmm(at[n], tz)])) as Record<PrayerName, string>;
  const h = (lang: string) => new Intl.DateTimeFormat(`${lang}-u-ca-islamic-umalqura-nu-latn`, { day: "numeric", month: "long", year: "numeric" });
  const when = new Date(yy, mm - 1, dd + adj, 12);
  const part = (lang: string, k: string) => h(lang).formatToParts(when).find((x) => x.type === k)?.value ?? "";
  const hd = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", year: "numeric" }).formatToParts(when);
  const hijri = { day: hd.find((x) => x.type === "day")!.value, month: { ar: part("ar", "month"), en: part("en", "month") }, year: (hd.find((x) => x.type === "year")?.value ?? "").replace(/\D/g, "") };
  return { timings, hijri, tz };
}

// Kept async so every screen that waited for the old network call works unchanged. It never touches the network now.
export async function fetchDay(loc: Loc, method: number, date: string, _signal?: AbortSignal): Promise<Day> {
  const day = computeDay(loc, method, date);
  prayerStore.putDay(dayKey(loc, method, date), day);
  return day;
}

/** Fetch today and tomorrow for the saved city when they are not saved yet (Home uses this, so it never needs the Prayer screen first). */
export async function ensureDays(signal?: AbortSignal) {
  const s = store; if (!s.loc) return;
  await Promise.all([0, 1].map((o) => { const d = ddmmyyyy(o); return store.days[dayKey(s.loc!, s.method, d)] ? null : fetchDay(s.loc!, s.method, d, signal); }));
}

/** Minutes since midnight, in the time zone the prayer times are for. */
export function minutesNow(tz: string): number {
  try {
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    return (Number(p.find((x) => x.type === "hour")!.value) % 24) * 60 + Number(p.find((x) => x.type === "minute")!.value);
  } catch { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
}
const mins = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

/** The next prayer (sunrise is shown in the list but is not a prayer) and how long until it. */
export function nextPrayer(today: Day, tomorrow: Day | undefined, now = minutesNow(today.tz)) {
  const list = (["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const).map((p) => ({ name: p, at: mins(today.timings[p]) }));
  const hit = list.find((p) => p.at > now);
  if (hit) return { name: hit.name as PrayerName, time: today.timings[hit.name], left: hit.at - now, tomorrow: false };
  const f = tomorrow?.timings.Fajr ?? today.timings.Fajr; // after Isha: tomorrow's Fajr (today's time is a close stand-in if tomorrow is not saved)
  return { name: "Fajr" as PrayerName, time: f, left: 24 * 60 - now + mins(f), tomorrow: true };
}

/** Seconds since midnight in the prayer time zone. */
export function secondsNow(tz: string): number {
  try {
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(new Date());
    const g = (t: string) => Number(p.find((x) => x.type === t)!.value);
    return (g("hour") % 24) * 3600 + g("minute") * 60 + g("second");
  } catch { const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); }
}
export const toMinutes = mins;
export function fmtClock(sec: number, lang: string): string {
  const s = Math.max(0, sec), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  const t = [h, m, x].map((v) => String(v).padStart(2, "0")).join(":");
  return lang === "ar" ? t.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : t;
}

export function fmtTime(hhmm: string, lang: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const h12 = h % 12 || 12;
  const s = `${h12}:${String(m).padStart(2, "0")}`;
  const mark = lang === "ar" ? (h < 12 ? "ص" : "م") : h < 12 ? "AM" : "PM";
  return `${lang === "ar" ? s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : s} ${mark}`;
}
export function fmtLeft(min: number, lang: string): string {
  const h = Math.floor(min / 60), m = min % 60;
  const n = (x: number) => (lang === "ar" ? String(x).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : String(x));
  return lang === "ar" ? (h ? `${n(h)} س ${n(m)} د` : `${n(m)} د`) : h ? `${h}h ${m}m` : `${m}m`;
}

/** The five prayer moments of one calendar day as real instants (used to schedule phone notifications). Includes the user's minute adjustments. */
export function prayerInstants(loc: Loc, method: number, day: Date, school: 0 | 1 = store.school, tune: Tune = store.tune): Record<"Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha", Date> {
  const { Fajr, Dhuhr, Asr, Maghrib, Isha } = computeInstants(loc, method, school, day, tune);
  return { Fajr, Dhuhr, Asr, Maghrib, Isha };
}
