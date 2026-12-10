import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePlan } from "../src/features/more/lib/khatma";

// A saved khatma plan is read field by field on the khatma screen, the home card and the reminder.
// A plan whose start is not a date used to crash the khatma screen on an invalid time value.

test("no saved plan is not damage", () => {
  assert.deepEqual(parsePlan(null), { value: null, damaged: false });
  assert.deepEqual(parsePlan("null"), { value: null, damaged: false });
});

test("a plan whose start is not a date is damage, and there is no plan", () => {
  assert.deepEqual(parsePlan('{"days":30,"start":"not-a-date","done":[]}'), { value: null, damaged: true });
});

test("a plan whose done list is not a list is damage", () => {
  assert.deepEqual(parsePlan('{"days":30,"start":"2026-12-01","done":"nope"}'), { value: null, damaged: true });
});

test("a day count that is not a day count is damage", () => {
  assert.equal(parsePlan('{"days":0,"start":"2026-12-01","done":[]}').damaged, true);
  assert.equal(parsePlan('{"days":"30","start":"2026-12-01","done":[]}').damaged, true);
});

test("a whole plan comes back as it was saved", () => {
  const p = { days: 30, start: "2026-12-01T10:00:00.000Z", done: [0, 1, 2], kind: "days", base: { surah: 1, ayah: 3 }, remind: { on: true, t: "21:30" } };
  assert.deepEqual(parsePlan(JSON.stringify(p)), { value: p, damaged: false });
});

test("a plan with a broken reminder keeps the plan and drops the reminder", () => {
  const r = parsePlan('{"days":30,"start":"2026-12-01","done":[],"remind":{"on":true,"t":"nine"},"base":"x"}');
  assert.equal(r.damaged, false);
  assert.deepEqual(r.value, { days: 30, start: "2026-12-01", done: [] });
});
