import test from "node:test";
import assert from "node:assert/strict";
import { khatmaNotice, reminderSwitch } from "../src/features/more/lib/khatmaReminder";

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

test("reminderSwitch: on the web the switch is off and cannot be armed", () => {
  assert.deepEqual(reminderSwitch(false, true), { on: false, disabled: true }, "nothing is scheduled on the web, so it must not look armed");
  assert.deepEqual(reminderSwitch(false, false), { on: false, disabled: true });
  assert.deepEqual(reminderSwitch(true, true), { on: true, disabled: false }, "on the phone the switch is the user's");
  assert.deepEqual(reminderSwitch(true, false), { on: false, disabled: false });
});
