import { test } from "node:test";
import assert from "node:assert/strict";
import { NO_MISSED, mergeMissed } from "../src/features/prayer/missed";
import { FIRE_ROWS_SHOWN, parseFireLog, shownFireRows } from "../src/features/prayer/fireLog";

// The report of alerts that came due and never rang. It lives on the phone now, so a sync that finds nothing must not
// erase a count the user has not seen yet: that was the bug that made the report disappear when the app was closed.
test("a sync that finds nothing keeps the report the user has not seen", () => {
  const seen = { adhan: { n: 2, prayer: "Fajr" }, reminders: 3 };
  assert.deepEqual(mergeMissed(seen, {}), seen);
  assert.deepEqual(mergeMissed(seen, { missed: 0, missedReminders: 0 }), seen);
  assert.deepEqual(mergeMissed(NO_MISSED, {}), NO_MISSED);
});

test("a fresh count replaces the old one without wiping the other kind", () => {
  const before = { adhan: { n: 2, prayer: "Fajr" }, reminders: 3 };
  assert.deepEqual(mergeMissed(before, { missed: 1, missedPrayer: "Isha" }), { adhan: { n: 1, prayer: "Isha" }, reminders: 3 });
  assert.deepEqual(mergeMissed(before, { missedReminders: 5 }), { adhan: { n: 2, prayer: "Fajr" }, reminders: 5 });
  assert.deepEqual(mergeMissed(NO_MISSED, { missedReminders: 1 }), { adhan: null, reminders: 1 });
  // a prayer the phone did not name still counts: the number is the point, the name is a bonus
  assert.deepEqual(mergeMissed(NO_MISSED, { missed: 3 }), { adhan: { n: 3, prayer: "" }, reminders: 0 });
});

test("the fire log is read as the phone wrote it: newest first, and a malformed line is dropped", () => {
  const raw = [
    "1800000000000\t1800000060000\tdhikr\t\t1\t1",
    "junk line",
    "1799999940000\t1799999940000\tadhan\tFajr\t0\t1",
    "1800000000000\tnotanumber\tdhikr\t\t0\t0",
  ].join("\n");
  const rows = parseFireLog(raw);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { due: 1800000000000, fired: 1800000060000, kind: "dhikr", prayer: "", idle: true, screenOn: true });
  assert.deepEqual(rows[1], { due: 1799999940000, fired: 1799999940000, kind: "adhan", prayer: "Fajr", idle: false, screenOn: true });
  assert.deepEqual(parseFireLog(""), []);
});

test("the screen draws the newest rows only, and never more than it promises", () => {
  assert.equal(FIRE_ROWS_SHOWN, 60);
  const rows = Array.from({ length: 200 }, (_, i) => i);
  const shown = shownFireRows(rows);
  assert.equal(shown.length, FIRE_ROWS_SHOWN);
  assert.equal(shown[0], 0); // index 0 is the newest, as the phone writes it
  assert.equal(shown.at(-1), FIRE_ROWS_SHOWN - 1);
  assert.deepEqual(shownFireRows([1, 2, 3]), [1, 2, 3]);
});

// A value inside Arabic prose has to be isolated, or an RTL paragraph moves its neutral characters: "±5°" reads "5°±".
import { ltr } from "../src/shared/lib/bidi";
test("a value in Arabic prose is wrapped in an isolating pair", () => {
  assert.equal(ltr("±5°"), "\u2066±5°\u2069");
  assert.equal(ltr("30.04, 31.24"), "\u206630.04, 31.24\u2069");
  assert.equal(ltr(136), "\u2066136\u2069");
});
