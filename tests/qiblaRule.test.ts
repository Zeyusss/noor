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
  // every heading, not four samples: four values pass even when the first and fourth quarters are swapped
  for (let h = 0; h < 360; h++) {
    const n = northScreenAngle(h);
    assert.equal(n, (360 - h) % 360, `north for heading ${h}`);
    // and the dial cannot collapse two labels onto one angle, nor put east on the left of north
    assert.equal((n + 90) % 360, (360 - h + 90) % 360, `east for heading ${h}`);
    assert.equal((n + 180) % 360, (360 - h + 180) % 360, `south for heading ${h}`);
    assert.equal((n + 270) % 360, (360 - h + 270) % 360, `west for heading ${h}`);
    assert.equal(new Set([n, (n + 90) % 360, (n + 180) % 360, (n + 270) % 360]).size, 4);
  }
});
