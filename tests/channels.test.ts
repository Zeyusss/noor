import { test } from "node:test";
import assert from "node:assert/strict";
import { CHANNEL_NAMES, channelNames } from "../src/features/prayer/channelNames";

// The channel ids the native side creates. A channel can be turned off in the phone settings while the app's own
// notification permission stays granted, and then those alerts never appear.
const CREATED = [
  "noor_adhan_play_v2", "noor_adhan_done_v2", "noor_remind_v1", "noor_daily_am_v1",
  "noor_daily_pm_v1", "noor_dhikr_phone_v1", "noor_dhikr_chime_v1", "noor_dhikr_quiet_v1",
];

test("every channel the app creates has a name, and no name is left without a channel", () => {
  assert.equal(Object.keys(CHANNEL_NAMES).length, CREATED.length);
  for (const id of CREATED) assert.equal(channelNames([id], "ar").length, 1, id);
});

test("a blocked channel is named instead of shown as an id", () => {
  assert.deepEqual(channelNames(["noor_remind_v1"], "ar"), ["تذكيرات الصلاة والجمعة"]);
  assert.deepEqual(channelNames(["noor_remind_v1"], "en"), ["Prayer and Friday reminders"]);
});

test("the order given is kept", () => {
  assert.deepEqual(channelNames(["noor_dhikr_quiet_v1", "noor_adhan_play_v2"], "en"), ["Silent dhikr reminders", "Adhan playing"]);
});

test("an id this build does not know is dropped, never shown raw", () => {
  assert.deepEqual(channelNames(["noor_something_new"], "ar"), []);
  assert.deepEqual(channelNames(["noor_something_new", "noor_remind_v1"], "ar"), ["تذكيرات الصلاة والجمعة"]);
});

test("nothing blocked means nothing to say", () => {
  assert.deepEqual(channelNames([], "ar"), []);
});

test("a language this build does not know falls back to Arabic", () => {
  assert.deepEqual(channelNames(["noor_remind_v1"], "fr"), ["تذكيرات الصلاة والجمعة"]);
});
