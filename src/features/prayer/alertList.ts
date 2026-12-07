// Builds the list of upcoming phone alerts (adhan, pre-prayer reminder, Friday Al-Kahf). Pure functions: no Capacitor, no storage,
// so they can be tested. native.ts hands the result to the Android alarm code.
import type { Five } from "./log";
import { FIVE } from "./log";
import { prayerInstants, type Loc, type Tune } from "./prayer";

/** `dy` (yyyymmdd) and `md` (minute of day) are on the alerts that are a clock time on the phone: after the phone's
 * time zone changes, the native part moves them to the same local time in the new zone (prayer times are real instants
 * for the chosen city, so they are left alone). */
export interface Item { id: number; at: number; sound: string; title: string; body: string; kind?: "adhan" | "remind" | "kahf" | "dhikr" | "ask" | "pre" | "daily"; slot?: "am" | "pm"; p?: Five; clip?: number; ref?: number; file?: string; dy?: number; md?: number }
export type AlertSound = "muezzin1" | "muezzin2" | "muezzin3" | "haram" | "muezzin1-loud" | "muezzin3-loud" | "haram-loud" | "chime" | "system";
export const LEADS = [0, 5, 10, 15, 30] as const;
/** Periodic dhikr reminder: minutes between reminders, the sound, and the daily window (08:00 to 22:00 on the phone's clock). */
export const DHIKR_EVERY = [30, 60, 120, 180, 360] as const;
export type DhikrSound = "phone" | "chime" | "none" | "spoken";
/** Spoken dhikr: public/adhan/dhikr/d1.ogg to d6.ogg, one per entry of dhikrPool.json, in the same order. */
export const DHIKR_CLIPS = 6;
export const DHIKR_DAYS = 45;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
/** The reminders run from the first time to the second, inside one day (the rest of the day is quiet). The end must be at least 30 minutes after the start. */
export const windowOk = (from: string, to: string) => TIME.test(from) && TIME.test(to) && toMin(to) - toMin(from) >= 30;
export interface NativePrefs { on: boolean; per: Record<Five, boolean>; sound: AlertSound; fajr: boolean; alarm: boolean; remind: number; kahf: boolean; kahfTime: string; dhikr: boolean; dhikrEvery: number; dhikrSound: DhikrSound; dhikrFrom: string; dhikrTo: string; ask: boolean; pre: boolean; daily: boolean; v: number }
/** Saved choices older than this version (no `v`) get the spoken dhikr and the Makkah loud adhan once, as the new defaults. A choice made afterwards is kept. */
export const PREFS_V = 4;
/** Version that introduced the spoken-dhikr and Makkah-loud defaults (older saved choices are moved once). */
const DEFAULTS_V = 3;
export const DEFAULTS: NativePrefs = { on: true, per: { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true }, sound: "haram-loud", fajr: true, alarm: true, remind: 0, kahf: true, kahfTime: "09:00", dhikr: true, dhikrEvery: 60, dhikrSound: "spoken", dhikrFrom: "08:00", dhikrTo: "22:00", ask: true, pre: true, daily: true, v: PREFS_V };
/** Saved choices with defaults filled in. Earlier test builds saved "adhan" and "adhan2" as the sound name. */
export const normPrefs = (p: Omit<Partial<NativePrefs>, "sound"> & { sound?: string }): NativePrefs => {
  const legacy = p.sound === "adhan" || p.sound === "adhan2" ? "muezzin1" : p.sound;
  const ok = ADHAN_VOICES.concat(["chime", "system"]).includes(legacy ?? "");
  return { on: p.on ?? true, per: { ...DEFAULTS.per, ...(p.per ?? {}) }, sound: ((p.v ?? 0) < DEFAULTS_V && (!legacy || legacy === "muezzin1") ? "haram-loud" : ok ? legacy : "haram-loud") as AlertSound, fajr: p.fajr ?? true, alarm: p.alarm ?? true,
    remind: (LEADS as readonly number[]).includes(p.remind as number) ? (p.remind as number) : 0, kahf: p.kahf ?? true,
    kahfTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(p.kahfTime ?? "") ? (p.kahfTime as string) : "09:00",
    dhikr: p.dhikr ?? true, dhikrEvery: (DHIKR_EVERY as readonly number[]).includes(p.dhikrEvery as number) ? (p.dhikrEvery as number) : 60,
    dhikrSound: (p.v ?? 0) < DEFAULTS_V ? "spoken" : p.dhikrSound === "chime" || p.dhikrSound === "none" || p.dhikrSound === "spoken" || p.dhikrSound === "phone" ? p.dhikrSound : "spoken",
    ask: p.pre ?? true, pre: p.pre ?? true, daily: p.daily ?? (p.v ?? PREFS_V) >= 4, v: PREFS_V, // one switch: the 10-minutes-before notification and the 15-minutes-after question go together
    ...(windowOk(p.dhikrFrom ?? "", p.dhikrTo ?? "") ? { dhikrFrom: p.dhikrFrom as string, dhikrTo: p.dhikrTo as string } : { dhikrFrom: "08:00", dhikrTo: "22:00" }) };
};
/** The louder choices are the same recordings with the volume raised and the quiet parts evened out (see NOTICE.md). */
const ADHAN_VOICES: string[] = ["muezzin1", "muezzin2", "muezzin3", "haram", "muezzin1-loud", "muezzin3-loud", "haram-loud"];
export const isAdhanVoice = (s: AlertSound) => ADHAN_VOICES.includes(s);

// Alert ids, one block each, so a range check can never catch another kind by accident. All of them stay under 2^31-1,
// which is what the phone side stores them in:
//   1.0e9 adhan · 1.5e9 Al-Kahf · 1.6e9 dhikr · 1.7e9 after-adhan question · 1.8e9 pre-adhan · 1.9e9 the two daily messages
//   2.0e9 khatma reminder (the only kind that goes through the notification plugin, see khatmaReminder.ts)
export const DAYS = 60; // scheduled ahead each time the app opens; the phone keeps them after a restart. The native part warns when under 7 days are left.
const NAMES: Record<Five, [string, string]> = { Fajr: ["الفجر", "Fajr"], Dhuhr: ["الظهر", "Dhuhr"], Asr: ["العصر", "Asr"], Maghrib: ["المغرب", "Maghrib"], Isha: ["العشاء", "Isha"] };
const pad = (n: number) => String(n).padStart(2, "0");
export const idFor = (d: Date, i: number) => Number(`${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`) * 10 + i;

export function text(name: Five | null, city: string, at: Date, l: number) {
  const time = at.toLocaleTimeString(l ? "en" : "ar-EG", { hour: "numeric", minute: "2-digit" });
  const place = [city, time].filter(Boolean).join(" · ");
  return l
    ? { title: name ? `It is now time for the ${NAMES[name][1]} adhan` : "Noor adhan test", body: `${place} · May Allah accept from you` }
    : { title: name ? `حان الآن موعد أذان ${NAMES[name][0]}` : "تجربة أذان نور", body: `${place} · تقبل الله` };
}
export const soundFor = (p: NativePrefs, name: Five | null) => (name === "Fajr" && p.fajr && isAdhanVoice(p.sound) ? (p.sound.endsWith("-loud") ? "fajr-loud" : "fajr") : p.sound);

const kahfText = (l: number) => (l
  ? { title: "Friday: Surat Al-Kahf", body: "Jumu'ah mubarak. It is time to read Surat Al-Kahf." }
  : { title: "الجمعة: سورة الكهف", body: "جمعة مباركة. حان وقت قراءة سورة الكهف." });

/** Minutes after the adhan when the light "did you pray?" notification comes. */
export const ASK_MIN = 15;
/** Minutes before the adhan for the spoken "ten minutes left" notification. */
export const PRE_MIN = 10;
const preText = (n: Five, l: number) => (l ? { title: `${NAMES[n][1]} in ten minutes`, body: `Ten minutes left until ${NAMES[n][1]}.` } : { title: `باقي على صلاة ${NAMES[n][0]} عشر دقائق`, body: `باقي على صلاة ${NAMES[n][0]} عشر دقائق` });
const ymdOf = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() - 20000000;
/** The plain yyyymmdd of a day, for the alerts that follow the phone's clock (see `Item.dy`). */
const ymdInt = (d: Date) => ymdOf(d) + 20000000;
const askText = (n: Five, l: number) => (l ? { title: `Did you pray ${NAMES[n][1]}?`, body: "Tap Will pray to log it." } : { title: `هل صلّيت ${NAMES[n][0]}؟`, body: "هتصلي دلوقتي ولا لسه؟" });

const dhikrText = (l: number, body: string) => (l ? { title: "Dhikr reminder", body } : { title: "تذكير بالذكر", body });

export interface DailyText { t: string; src: string }
/** Daily notifications: 08:00 (hope) and 00:00 (calm and patience). The text for a date is fixed by the date, so re-scheduling never changes it. */
export const DAILY_AM = "08:00", DAILY_PM = "00:00";
const dailyText = (pool: DailyText[], dayNo: number, kind: 0 | 1, l: number) => {
  const x = pool[dayNo % pool.length];
  return { title: kind === 0 ? (l ? "A new morning" : "صباح جديد") : (l ? "A quiet night" : "ليلة هادئة"), body: `${x.t}\n— ${x.src}` };
};
export interface BuildInput {
  /** null: no adhan alerts wanted (only the Friday reminder can be built) */
  loc: Loc | null; method: number; school: 0 | 1; tune: Tune; prefs: NativePrefs;
  /** "now" in ms. Alerts at or before now + 5 seconds are dropped. */
  now: number; days: number; l: number; city: string;
  /** dhikr texts for the periodic reminder (from src/data/dhikrPool.json); empty or missing: no dhikr reminders */
  dhikr?: string[];
  /** texts for the two daily notifications (src/data/dailyPool.json); missing: none */
  daily?: { morning: DailyText[]; night: DailyText[] };
  /** first day to build (default: today according to `now`) */
  from?: Date;
}

/** The alerts for the next `days` days, in the order built (day by day). Prayer minutes set by the user are already inside the times. */
export function buildItems(o: BuildInput): Item[] {
  const { prefs: p, now, l } = o, items: Item[] = [];
  const start = o.from ?? new Date(now);
  let seq = 0; // running number of dhikr slots, so the texts rotate
  for (let d = 0; d < o.days; d++) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + d, 12);
    if (o.loc) {
      const inst = prayerInstants(o.loc, o.method, day, o.school, o.tune);
      for (let i = 0; i < FIVE.length; i++) {
        const name = FIVE[i], at = inst[name];
        if (!p.per[name]) continue;
        if (at.getTime() > now + 5000) items.push({ id: idFor(day, i), at: at.getTime(), sound: soundFor(p, name), kind: "adhan", p: name, ...text(name, o.city, at, l) });
        const pr = at.getTime() - PRE_MIN * 60000;
        if (p.pre && pr > now + 5000) items.push({ id: 1800000000 + ymdOf(day) * 10 + i, at: pr, sound: "spoken", kind: "pre", p: name, file: `pre/${name.toLowerCase()}.ogg`, ...preText(name, l) });
        const q = at.getTime() + ASK_MIN * 60000;
        if (p.ask && q > now + 5000) items.push({ id: 1700000000 + ymdOf(day) * 10 + i, at: q, sound: "", kind: "ask", p: name, ref: at.getTime(), ...askText(name, l) });
      }
    }
    if (p.dhikr && o.dhikr?.length && d < DHIKR_DAYS) {
      const ymd = day.getFullYear() * 10000 + (day.getMonth() + 1) * 100 + day.getDate() - 20000000;
      for (let t = toMin(p.dhikrFrom), k = 0; t <= toMin(p.dhikrTo); t += p.dhikrEvery, k++) {
        const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, t, 0, 0);
        if (at.getTime() <= now + 5000) { seq++; continue; }
        items.push({ id: 1600000000 + ymd * 100 + k, at: at.getTime(), dy: ymd + 20000000, md: t, sound: p.dhikrSound, kind: "dhikr", ...(p.dhikrSound === "spoken" && seq % o.dhikr.length < DHIKR_CLIPS ? { clip: (seq % o.dhikr.length) + 1 } : {}), ...dhikrText(l, o.dhikr[seq % o.dhikr.length]) });
        seq++;
      }
    }
    if (p.daily && o.daily) {
      const dayNo = Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86400000);
      ([[0, DAILY_AM, o.daily.morning, 0], [1, DAILY_PM, o.daily.night, 7]] as const).forEach(([k, hhmm, pool, shift]) => {
        if (!pool.length) return;
        const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Number(hhmm.slice(0, 2)), Number(hhmm.slice(3)), 0, 0);
        if (at.getTime() > now + 5000) items.push({ id: 1900000000 + ymdOf(day) * 10 + k, at: at.getTime(), dy: ymdInt(day), md: toMin(hhmm), sound: "", kind: "daily", slot: k === 0 ? "am" : "pm", ...dailyText(pool, dayNo + shift, k, l) });
      });
    }
    if (p.kahf && day.getDay() === 5) {
      const [hh, mm] = p.kahfTime.split(":").map(Number), at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hh, mm, 0, 0);
      if (at.getTime() > now + 5000) items.push({ id: 1500000000 + (day.getFullYear() * 10000 + (day.getMonth() + 1) * 100 + day.getDate() - 20000000), at: at.getTime(), dy: ymdInt(day), md: hh * 60 + mm, sound: "", kind: "kahf", ...kahfText(l) });
    }
  }
  return items;
}
