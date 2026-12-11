import { test } from "node:test";
import assert from "node:assert/strict";
import { ayahCount } from "../src/shared/lib/plural";

// A count printed inside an Arabic sentence has to be in Arabic-Indic digits. The formatter used to default to String(n),
// so every caller that did not pass one printed "7 آيات" under a line that said "٧".

test("Arabic counts print Arabic-Indic digits even with no formatter passed", () => {
  assert.equal(ayahCount(7, "ar"), "٧ آيات");
  assert.equal(ayahCount(286, "ar"), "٢٨٦ آية");
  assert.equal(ayahCount(3, "ar"), "٣ آيات");
});

test("the dual needs no digit at all", () => {
  assert.equal(ayahCount(2, "ar"), "آيتان");
});

test("English keeps Latin digits", () => {
  assert.equal(ayahCount(7, "en"), "7 verses");
  assert.equal(ayahCount(1, "en"), "1 verse");
});

test("a caller that passes its own formatter still wins", () => {
  assert.equal(ayahCount(7, "ar", (n) => `[${n}]`), "[7] آيات");
});
