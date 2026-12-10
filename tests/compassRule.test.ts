import { test } from "node:test";
import assert from "node:assert/strict";
import { confident, spread, trustOf, COARSE_DEG, SHAKY_DEG } from "../src/features/prayer/compassRule";

// A phone that reports no accuracy and a steady heading still cannot be called accurate, and a phone whose heading
// jumps cannot be believed whatever accuracy it claims. The needle is only drawn for "good".
test("the needle is drawn only when the phone backs the reading", () => {
  assert.equal(confident("good"), true);
  for (const t of ["coarse", "unstable", "unverified", "relative"] as const) assert.equal(confident(t), false, t);
});

test("a reported accuracy decides between good and coarse, at the threshold", () => {
  assert.equal(trustOf({ accuracy: 5, spreadDeg: 2, relativeOnly: false }), "good");
  assert.equal(trustOf({ accuracy: COARSE_DEG, spreadDeg: 2, relativeOnly: false }), "good");
  assert.equal(trustOf({ accuracy: COARSE_DEG + 1, spreadDeg: 2, relativeOnly: false }), "coarse");
});

test("no reported accuracy is never called good, and a jumping heading outranks everything but a relative one", () => {
  assert.equal(trustOf({ accuracy: null, spreadDeg: 3, relativeOnly: false }), "unverified");
  assert.equal(trustOf({ accuracy: 5, spreadDeg: SHAKY_DEG + 1, relativeOnly: false }), "unstable");
  assert.equal(trustOf({ accuracy: null, spreadDeg: 300, relativeOnly: true }), "relative");
});

test("the spread is the smallest arc that holds every reading", () => {
  assert.equal(spread([10, 12, 11]), 2);
  assert.equal(spread([350, 355, 5]), 15); // across north, not 350
  assert.equal(spread([0, 120, 240]), 240);
  assert.equal(spread([10, 20]), null); // not enough readings to judge
});
