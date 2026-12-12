import { test } from "node:test";
import assert from "node:assert/strict";
import { adhkarAr, alertsAr, daysGenAr, groupNum, minutesAr, pagesAr, timesAr } from "../src/shared/lib/arCount";
import { ayahCount } from "../src/shared/lib/plural";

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

test("days after a verb: يوم واحد، يومين، ٣ أيام، ١٥ يوم", () => {
  assert.equal(daysGenAr(1), "يوم واحد");
  assert.equal(daysGenAr(2), "يومين");
  assert.equal(daysGenAr(5), "٥ أيام");
  assert.equal(daysGenAr(30), "٣٠ يوم");
});

test("how many times: مرة واحدة، مرتين، ٣ مرات", () => {
  assert.equal(timesAr(1), "مرة واحدة");
  assert.equal(timesAr(2), "مرتين");
  assert.equal(timesAr(3), "٣ مرات");
  assert.equal(timesAr(20), "٢٠ مرة");
});

test("a count of adhkar: ذكر واحد، ذكران، ٨ أذكار", () => {
  assert.equal(adhkarAr(1), "ذكر واحد");
  assert.equal(adhkarAr(2), "ذكران");
  assert.equal(adhkarAr(8), "٨ أذكار");
  assert.equal(adhkarAr(25), "٢٥ ذكرًا");
});

test("minutes late: دقيقة واحدة، دقيقتين، ٣ دقائق", () => {
  assert.equal(minutesAr(1), "دقيقة واحدة");
  assert.equal(minutesAr(2), "دقيقتين");
  assert.equal(minutesAr(3), "٣ دقائق");
  assert.equal(minutesAr(40), "٤٠ دقيقة");
});

// What this file protects: the formatters themselves - groupNum and ayahCount never put a separator inside an Arabic
// number. What it cannot protect: a screen. A screen that formats a number some other way (n.toString(), a fresh
// toLocaleString, a template string) passes every test here and still shows "١٬٢٨٧" to a reader. The screen rule is
// guarded by scripts/check-grouping.mjs, which walks the built screens in a browser and exits 1 on any separator
// between two digits - proved by mutating one screen and watching it fail.
test("Arabic money carries no thousands separator, English keeps its grouping", () => {
  assert.equal(groupNum(485714, "ar"), "٤٨٥٧١٤");
  assert.equal(groupNum(15000, "ar"), "١٥٠٠٠");
  assert.equal(groupNum(7, "ar"), "٧");
  assert.equal(groupNum(485714, "en"), "485,714");
});

test("a count of four digits is not grouped in Arabic either", () => {
  assert.equal(ayahCount(6236, "ar"), "٦٢٣٦ آية");
  assert.equal(ayahCount(6236, "en"), "6,236 verses");
  assert.ok(!/\u066C/.test(ayahCount(6236, "ar")), "no Arabic thousands separator anywhere in an Arabic count");
});
