import { test } from "node:test";
import assert from "node:assert/strict";
import { hijri, hijriLabel, upcoming } from "../src/features/more/lib/hijri";

// The adjustment comes from the phone, and only three values are a choice: -1, 0 or 1.
// Anything else used to be added to the day number as it was, the date went invalid, and the home screen and the calendar
// crashed on it. A value that is not one of the three means no adjustment.

const day = new Date(2026, 11, 10, 12, 0, 0, 0);

test("a real adjustment still moves the day", () => {
  const none = hijri(day, 0);
  const back = hijri(day, -1);
  const fwd = hijri(day, 1);
  assert.notDeepEqual(back, none);
  assert.notDeepEqual(fwd, none);
});

test("an adjustment that is not one of the three is no adjustment, not an invalid date", () => {
  const none = hijri(day, 0);
  for (const bad of ["x", NaN, 2, -5, 1.5, Infinity] as unknown as number[]) {
    assert.deepEqual(hijri(day, bad), none, `hijri with ${String(bad)}`);
    assert.equal(hijriLabel(day, "ar", bad), hijriLabel(day, "ar", 0), `hijriLabel with ${String(bad)}`);
  }
});

test("the calendar still lists every event with a bad adjustment", () => {
  assert.equal(upcoming(0).length, 10);
  assert.equal(upcoming("x" as unknown as number).length, 10);
});
