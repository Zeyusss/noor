import { test } from "node:test";
import assert from "node:assert/strict";
import { computeDay, computeInstants, dayKey, normTune, NO_TUNE, prayerStore, PRAYERS } from "../src/features/prayer/prayer";

// Reference times: the AlAdhan API (api.aladhan.com, method 5 = Egyptian General Authority of Survey, standard Asr),
// Cairo 30.0444, 31.2357, time zone Africa/Cairo, read on 2 Dec 2026. AlAdhan is a separate implementation, so a one minute
// difference from adhan-js (rounding) is accepted; more than that fails the test.
const CAIRO = { lat: 30.0444, lon: 31.2357, tz: "Africa/Cairo" };
const REF: Record<string, [string, string, string, string, string, string]> = {
  //             Fajr     Sunrise  Dhuhr    Asr      Maghrib  Isha
  "15-01-2026": ["05:21", "06:52", "12:04", "14:57", "17:17", "18:39"],
  "21-06-2026": ["04:08", "05:54", "12:57", "16:32", "19:59", "21:33"],
  // Egypt summer time starts on Friday 24 April 2026 (clocks +1h) and ends on Thursday night 29 October 2026 (clocks -1h)
  "23-04-2026": ["03:47", "05:20", "11:53", "15:29", "18:27", "19:50"],
  "24-04-2026": ["04:46", "06:19", "12:53", "16:29", "19:28", "20:51"],
  "25-04-2026": ["04:45", "06:18", "12:53", "16:29", "19:29", "20:51"],
  "29-10-2026": ["05:39", "07:07", "12:39", "15:48", "18:11", "19:29"],
  "30-10-2026": ["04:40", "06:07", "11:39", "14:47", "17:10", "18:28"],
};
const mins = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

for (const [date, want] of Object.entries(REF)) {
  test(`Cairo ${date}: all six times within 1 minute of the reference`, () => {
    const got = computeDay(CAIRO, 5, date, 0, 0, NO_TUNE).timings;
    PRAYERS.forEach((p, i) => {
      const diff = Math.abs(mins(got[p]) - mins(want[i]));
      assert.ok(diff <= 1, `${date} ${p}: app ${got[p]}, reference ${want[i]}`);
    });
  });
}

test("DST start (24 April 2026): the clock time of every prayer moves one hour later, the real instant does not jump", () => {
  const before = computeInstants(CAIRO, 5, 0, new Date(2026, 3, 23, 12)), after = computeInstants(CAIRO, 5, 0, new Date(2026, 3, 24, 12));
  const a = computeDay(CAIRO, 5, "23-04-2026", 0, 0, NO_TUNE).timings, b = computeDay(CAIRO, 5, "24-04-2026", 0, 0, NO_TUNE).timings;
  for (const p of ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const) {
    const clock = mins(b[p]) - mins(a[p]);
    assert.ok(clock >= 58 && clock <= 62, `${p} clock moved ${clock} min`);
    const hours = (after[p].getTime() - before[p].getTime()) / 3600000; // about 24 h, whatever the clock does
    assert.ok(hours > 23.9 && hours < 24.1, `${p} instant moved ${hours} h`);
  }
  // Fajr 24 April is 04:46 Cairo summer time = 01:46 UTC
  assert.ok(Math.abs(after.Fajr.getTime() - Date.UTC(2026, 3, 24, 1, 46)) <= 60000);
});

test("DST end (night of 29 to 30 October 2026): the clock time of every prayer moves one hour earlier", () => {
  const a = computeDay(CAIRO, 5, "29-10-2026", 0, 0, NO_TUNE).timings, b = computeDay(CAIRO, 5, "30-10-2026", 0, 0, NO_TUNE).timings;
  for (const p of ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const) {
    const clock = mins(b[p]) - mins(a[p]);
    assert.ok(clock >= -62 && clock <= -58, `${p} clock moved ${clock} min`);
  }
  // Fajr 29 October is 05:39 summer time (UTC+3) = 02:39 UTC; Fajr 30 October is 04:40 winter time (UTC+2) = 02:40 UTC
  const i29 = computeInstants(CAIRO, 5, 0, new Date(2026, 9, 29, 12)), i30 = computeInstants(CAIRO, 5, 0, new Date(2026, 9, 30, 12));
  assert.ok(Math.abs(i29.Fajr.getTime() - Date.UTC(2026, 9, 29, 2, 39)) <= 60000);
  assert.ok(Math.abs(i30.Fajr.getTime() - Date.UTC(2026, 9, 30, 2, 40)) <= 60000);
});

test("minute adjustment moves only the chosen prayer, by exactly that many minutes", () => {
  const day = new Date(2026, 0, 15, 12), base = computeInstants(CAIRO, 5, 0, day);
  const tuned = computeInstants(CAIRO, 5, 0, day, { ...NO_TUNE, Fajr: 5, Isha: -7 });
  assert.equal(tuned.Fajr.getTime() - base.Fajr.getTime(), 5 * 60000);
  assert.equal(tuned.Isha.getTime() - base.Isha.getTime(), -7 * 60000);
  for (const p of ["Sunrise", "Dhuhr", "Asr", "Maghrib"] as const) assert.equal(tuned[p].getTime(), base[p].getTime());
  assert.equal(computeDay(CAIRO, 5, "15-01-2026", 0, 0, { ...NO_TUNE, Fajr: 5 }).timings.Fajr, "05:26"); // shown time follows the adjustment
});

test("saved adjustments are forced to whole minutes between -10 and +10", () => {
  assert.deepEqual(normTune({ Fajr: 99, Dhuhr: -50, Asr: 2.6, Maghrib: "abc", Isha: null }), { Fajr: 10, Dhuhr: -10, Asr: 3, Maghrib: 0, Isha: 0 });
  assert.deepEqual(normTune(undefined), NO_TUNE);
});

test("changing an adjustment changes the saved-day key, so stale times are never shown", () => {
  prayerStore.resetTune();
  const k0 = dayKey(CAIRO, 5, "15-01-2026");
  prayerStore.setTune("Dhuhr", 4);
  const k1 = dayKey(CAIRO, 5, "15-01-2026");
  prayerStore.setTune("Dhuhr", 100); // clamped to 10
  assert.equal(prayerStore.get().tune.Dhuhr, 10);
  prayerStore.resetTune();
  assert.notEqual(k0, k1);
  assert.equal(dayKey(CAIRO, 5, "15-01-2026"), k0);
});
