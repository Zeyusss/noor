import { test } from "node:test";
import assert from "node:assert/strict";
import { daysAr, daysCountAr } from "../src/features/more/lib/khatma";

// Zero used to fall into the three-to-ten branch, so a fresh khatma said "٠ أيام متتالية". Arabic counts
// have five shapes, and the digit is only written in front of three or more.
test("a run of days reads correctly from zero to a hundred", () => {
  const run: [number, string][] = [[0, "٠ يوم متتالي"], [1, "يوم واحد متتالي"], [2, "يومان متتاليان"], [3, "٣ أيام متتالية"], [10, "١٠ أيام متتالية"], [11, "١١ يومًا متتاليًا"], [100, "١٠٠ يومًا متتاليًا"]];
  for (const [n, want] of run) assert.equal(daysAr(n), want, `streak ${n}`);
});

test("the best streak names the count without repeating that it was in a row", () => {
  const best: [number, string][] = [[0, "٠ يوم"], [1, "يوم واحد"], [2, "يومان"], [3, "٣ أيام"], [11, "١١ يومًا"]];
  for (const [n, want] of best) assert.equal(daysCountAr(n), want, `best ${n}`);
});
