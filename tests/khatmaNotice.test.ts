import test from "node:test";
import assert from "node:assert/strict";
import { khatmaNotice } from "../src/features/more/lib/khatmaReminder";

test("nothing is said when the reminder is off or this is not the Android app", () => {
  assert.equal(khatmaNotice("no-list", false, true, "granted"), null);
  assert.equal(khatmaNotice("no-list", true, false, "granted"), null);
});

test("the surah list missing is the notice, even when notifications are allowed", () => {
  assert.equal(khatmaNotice("no-list", true, true, "granted"), "no-list");
});

test("a closed notification permission is the notice once the list is there", () => {
  assert.equal(khatmaNotice("ok", true, true, "denied"), "no-permission");
  assert.equal(khatmaNotice("no-list", true, true, "denied"), "no-list");
});

test("nothing is said when the reminder went through", () => {
  assert.equal(khatmaNotice("ok", true, true, "granted"), null);
  assert.equal(khatmaNotice("off", true, true, "granted"), null);
});
