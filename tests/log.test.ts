import { test } from "node:test";
import assert from "node:assert/strict";
import { markPrayed, prayerLog } from "../src/features/prayer/log";

test("markPrayed adds a prayer once, ignores repeats and bad input, and keeps only the last 60 days", () => {
  prayerLog.set({});
  markPrayed("2026-12-03", "Fajr"); markPrayed("2026-12-03", "Fajr"); markPrayed("2026-12-03", "Asr");
  assert.deepEqual(prayerLog.get()["2026-12-03"], ["Fajr", "Asr"]);
  markPrayed("03-12-2026", "Fajr"); markPrayed("2026-12-04", "Sunrise" as never);
  assert.deepEqual(Object.keys(prayerLog.get()), ["2026-12-03"]);
  for (let d = 1; d <= 70; d++) markPrayed(`2027-01-${String(d % 28 + 1).padStart(2, "0")}`, "Isha");
  markPrayed("2027-03-01", "Isha");
  assert.ok(Object.keys(prayerLog.get()).length <= 60);
});
