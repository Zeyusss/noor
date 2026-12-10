import { makeStore } from "../../../shared/lib/store";
import { restoreNumber } from "../../../shared/lib/restore";

// Hijri calendar from the device's Umm al-Qura calendar (no network). Egypt can differ by a day, so there is an adjustment.
const ADJUSTMENTS = [-1, 0, 1] as const;
/** Only the three real adjustments count. A saved value of another shape (a truncated write, an older version) is no adjustment
 * rather than an invalid date: it used to go straight into setDate, the date went invalid, and the home screen and the calendar
 * crashed on it. The calendar itself is read-only about this; the setting screen stays the only way to change it. */
const okAdj = (adj: number) => (ADJUSTMENTS.includes(adj as 0) ? adj : 0);
const store_adj = makeStore<number>("qk.hadj", 0, (raw) => restoreNumber(raw, ADJUSTMENTS, 0));
export const hadj = store_adj;
export function hijri(d: Date, adj = 0) {
  const x = new Date(d); x.setDate(x.getDate() + okAdj(adj));
  const p = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(x);
  const g = (t: string) => Number(p.find((v) => v.type === t)!.value);
  return { d: g("day"), m: g("month"), y: g("year") };
}
export const hijriLabel = (d: Date, lang: string, adj = 0) => {
  const x = new Date(d); x.setDate(x.getDate() + okAdj(adj));
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-ca-islamic-umalqura" : "en-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(x).replace(/ (?=\S+$)/, "\u00A0");
};
// [hijri month, hijri day, Arabic name, English name]
export const EVENTS: [number, number, string, string][] = [
  [1, 1, "رأس السنة الهجرية", "Islamic New Year"],
  [1, 10, "عاشوراء", "Ashura"],
  [3, 12, "المولد النبوي", "Mawlid (Prophet's birthday)"],
  [7, 27, "الإسراء والمعراج", "Isra and Mi'raj"],
  [8, 15, "ليلة النصف من شعبان", "Mid-Sha'ban night"],
  [9, 1, "أول رمضان", "First of Ramadan"],
  [9, 27, "ليلة القدر (الأرجح)", "Laylat al-Qadr (most likely)"],
  [10, 1, "عيد الفطر", "Eid al-Fitr"],
  [12, 9, "يوم عرفة", "Day of Arafah"],
  [12, 10, "عيد الأضحى", "Eid al-Adha"],
];
export function upcoming(adj = 0) {
  const base = new Date(); base.setHours(12, 0, 0, 0);
  const out: { ar: string; en: string; date: Date; days: number }[] = [];
  for (const [m, d, ar, en] of EVENTS) {
    for (let i = 0; i < 400; i++) {
      const x = new Date(base); x.setDate(x.getDate() + i);
      const h = hijri(x, adj);
      if (h.m === m && h.d === d) { out.push({ ar, en, date: x, days: i }); break; }
    }
  }
  return out.sort((a, b) => a.days - b.days);
}
