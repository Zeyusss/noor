import { test } from "node:test";
import assert from "node:assert/strict";
import { ALIGNED_DEG, isAligned } from "../src/features/prayer/qiblaRule";

// The ring used to turn green within 3 degrees, which is a promise a phone compass without calibration cannot keep.
test("the ring turns green within ten degrees, either side, and not beyond", () => {
  assert.equal(ALIGNED_DEG, 10);
  assert.equal(isAligned(0), true);
  assert.equal(isAligned(10), true);
  assert.equal(isAligned(-10), true);
  assert.equal(isAligned(11), false);
  assert.equal(isAligned(-11), false);
  assert.equal(isAligned(null), false);
});
