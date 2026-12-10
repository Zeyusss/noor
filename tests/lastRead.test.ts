import { test } from "node:test";
import assert from "node:assert/strict";
import { parseLastRead } from "../src/features/quran/lastReadPlace";

// The home screen's "متابعة القراءة" card reads the saved place field by field, so the saved value has to be a place.
// A value that parsed but was not one used to crash the home screen on last.ayah.toLocaleString.

test("no saved place is not damage", () => {
  assert.deepEqual(parseLastRead(null), { value: null, damaged: false });
  assert.deepEqual(parseLastRead("null"), { value: null, damaged: false });
});

test("a place without an ayah is damage, not a place", () => {
  assert.deepEqual(parseLastRead('{"surah":1}'), { value: null, damaged: true });
});

test("a place out of the Quran is damage", () => {
  assert.equal(parseLastRead('{"surah":115,"ayah":1,"name":"x"}').damaged, true);
  assert.equal(parseLastRead('{"surah":1,"ayah":0,"name":"x"}').damaged, true);
  assert.equal(parseLastRead('{"surah":"1","ayah":"1","name":"x"}').damaged, true);
  assert.equal(parseLastRead('{"surah":1,"ayah":1}').damaged, true);
});

test("a whole place comes back as it was saved", () => {
  const p = { surah: 2, ayah: 255, name: "البقرة" };
  assert.deepEqual(parseLastRead(JSON.stringify(p)), { value: p, damaged: false });
});
