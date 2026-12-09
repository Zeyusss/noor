import { test } from "node:test";
import assert from "node:assert/strict";
import { ALIGNED_DEG, isAligned, northScreenAngle } from "../src/features/prayer/qiblaRule";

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

// The dial turns with the phone, so the north mark has to sit at -heading. At heading 0 north is at the top; at 90 it is
// on the left; at 270 on the right. This is the angle rule, not the text: the screen said 136 and the four labels measured
// 223/312/45/136, which is this rule plus the one-degree rounding of a label's box.
test("north sits at minus the heading, measured clockwise from the top of the dial", () => {
  assert.equal(northScreenAngle(0), 0);
  assert.equal(northScreenAngle(90), 270);
  assert.equal(northScreenAngle(136), 224);
  assert.equal(northScreenAngle(270), 90);
  assert.equal(northScreenAngle(360), 0);
  assert.equal(northScreenAngle(-45), 45);
  for (const h of [0, 1, 45, 136, 200, 359]) {
    const n = northScreenAngle(h);
    assert.ok(n >= 0 && n < 360, `north for ${h} is not a screen angle: ${n}`);
    // the four labels are a quarter turn apart, so no two of them can land on the same angle
    const angles = [n, (n + 90) % 360, (n + 180) % 360, (n + 270) % 360];
    assert.equal(new Set(angles).size, 4);
  }
});
