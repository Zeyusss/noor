import { test } from "node:test";
import assert from "node:assert/strict";
import { alertsAr, pagesAr } from "../src/shared/lib/arCount";

// Arabic counts the noun, not only the digit: صفحة واحدة, صفحتين, ٣ صفحات, ٢٠ صفحة.
// Before this, the khatma screen and its reminder said "حوالي ١ صفحة" and "حوالي ٢ صفحة", and the alert list said "٥ تنبيه".

test("one and two take their own word, not a digit and a plural", () => {
  assert.equal(pagesAr(1), "صفحة واحدة");
  assert.equal(pagesAr(2), "صفحتين");
  assert.equal(alertsAr(1), "تنبيه واحد");
  assert.equal(alertsAr(2), "تنبيهان");
});

test("three to ten take the plural", () => {
  assert.equal(pagesAr(3), "٣ صفحات");
  assert.equal(pagesAr(10), "١٠ صفحات");
  assert.equal(alertsAr(5), "٥ تنبيهات");
});

test("eleven and up go back to the singular", () => {
  assert.equal(pagesAr(11), "١١ صفحة");
  assert.equal(pagesAr(20), "٢٠ صفحة");
  assert.equal(pagesAr(604), "٦٠٤ صفحة");
  assert.equal(alertsAr(12), "١٢ تنبيهًا");
});
