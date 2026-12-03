import { makeStore } from "../../shared/lib/store";

export const FIVE = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type Five = (typeof FIVE)[number];

// prayer check-ins per local day: "YYYY-MM-DD" -> prayers prayed
export const prayerLog = makeStore<Record<string, Five[]>>("qk.prayerlog", {});
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Marks a prayer as prayed on a given day (used for the "Prayed" button in the adhan notification). Does nothing if it is already marked. */
export function markPrayed(day: string, p: Five) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !FIVE.includes(p)) return;
  const log = prayerLog.get(), cur = log[day] ?? [];
  if (cur.includes(p)) return;
  const copy = { ...log, [day]: [...cur, p] };
  const keep = Object.keys(copy).sort().slice(-60);
  prayerLog.set(Object.fromEntries(keep.map((x) => [x, copy[x]])));
}
export function togglePrayed(p: Five) {
  const log = prayerLog.get(), k = dateKey(), cur = log[k] ?? [];
  const next = cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p];
  const copy = { ...log, [k]: next };
  const keep = Object.keys(copy).sort().slice(-60); // two months is plenty
  prayerLog.set(Object.fromEntries(keep.map((x) => [x, copy[x]])));
}

