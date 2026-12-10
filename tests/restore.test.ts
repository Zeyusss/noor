import { test } from "node:test";
import assert from "node:assert/strict";
import { restoreNumber, restoreOneOf } from "../src/shared/lib/restore";

const LANGS = ["ar", "en"] as const;
const RATES = [0.75, 1, 1.25, 1.5] as const;

test("a setting the app never wrote counts as damaged, not as a choice", () => {
  assert.deepEqual(restoreOneOf("fr", LANGS, "ar"), { value: "ar", damaged: true });
  assert.deepEqual(restoreOneOf("AR", LANGS, "ar"), { value: "ar", damaged: true });
  assert.deepEqual(restoreOneOf("", LANGS, "ar"), { value: "ar", damaged: true }, "an empty slot is not a language");
  assert.deepEqual(restoreOneOf("a", LANGS, "ar"), { value: "ar", damaged: true }, "a cut-off write must not break the screen");
});

test("a setting the app did write comes back as itself", () => {
  assert.deepEqual(restoreOneOf("ar", LANGS, "ar"), { value: "ar", damaged: false });
  assert.deepEqual(restoreOneOf("en", LANGS, "ar"), { value: "en", damaged: false });
});

test("nothing saved yet is not damage", () => {
  assert.deepEqual(restoreOneOf(null, LANGS, "ar"), { value: "ar", damaged: false }, "first open must not show a banner");
  assert.deepEqual(restoreNumber(null, RATES, 1), { value: 1, damaged: false });
});

test("the listening speed comes back only if it is one the app offers", () => {
  assert.deepEqual(restoreNumber("1.25", RATES, 1), { value: 1.25, damaged: false });
  assert.deepEqual(restoreNumber("3", RATES, 1), { value: 1, damaged: true });
  assert.deepEqual(restoreNumber("fast", RATES, 1), { value: 1, damaged: true }, "NaN is damage, not speed 1");
  assert.deepEqual(restoreNumber("", RATES, 1), { value: 1, damaged: true }, "Number('') is 0, which the app never wrote");
});
