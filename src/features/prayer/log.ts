import { makeStore } from "../../shared/lib/store";

export const FIVE = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type Five = (typeof FIVE)[number];

// prayer check-ins per local day: "YYYY-MM-DD" -> prayers prayed
export const prayerLog = makeStore<Record<string, Five[]>>("qk.prayerlog", {});
/** How many days the log has dropped because it only keeps 60. Shown next to the log so the limit is never silent. */
export const prayerLogTrimmed = makeStore<number>("qk.prayerlogtrimmed", 0);
/** Keeps the last 60 days and counts what it drops, so the screen can say it. */
function keepLast60(copy: Record<string, Five[]>) {
  const keys = Object.keys(copy).sort();
  const dropped = Math.max(0, keys.length - 60);
  if (dropped) prayerLogTrimmed.set(prayerLogTrimmed.get() + dropped);
  return Object.fromEntries(keys.slice(-60).map((x) => [x, copy[x]]));
}
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Marks a prayer as prayed on a given day (used for the "Prayed" button in the adhan notification). Does nothing if it is already marked. */
export function markPrayed(day: string, p: Five) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !FIVE.includes(p)) return;
  const log = prayerLog.get(), cur = log[day] ?? [];
  if (cur.includes(p)) return;
  const copy = { ...log, [day]: [...cur, p] };
  prayerLog.set(keepLast60(copy));
}
export function togglePrayed(p: Five) {
  const log = prayerLog.get(), k = dateKey(), cur = log[k] ?? [];
  const next = cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p];
  const copy = { ...log, [k]: next };
  prayerLog.set(keepLast60(copy)); // two months, and it says so on the screen
}

