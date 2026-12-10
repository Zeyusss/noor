import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFavorites } from "../src/features/quran/favorites";
import { parseMemorized } from "../src/features/quran/memorized";

// What is on the phone is not always what the app wrote: a write can be cut off, and an older version wrote other shapes.
// A favourites value of the wrong shape used to reach the screens as it was and crash four of them.

const AYAH = { surah: 2, ayah: 255, name: "البقرة" };
const SURAH = { surah: 36, count: 83, name: "يس" };

test("nothing saved is no favourites, and not damage", () => {
  assert.deepEqual(parseFavorites(null), { value: { ayahs: [], surahs: [], audio: [] }, damaged: false });
});

test("a value that is not JSON is damage, and the app starts empty", () => {
  const r = parseFavorites('{"ayahs":[');
  assert.deepEqual(r.value, { ayahs: [], surahs: [], audio: [] });
  assert.equal(r.damaged, true);
});

test("a value of the wrong shape is damage, and none of it is used", () => {
  const r = parseFavorites('{"ayahs":5,"surahs":"x"}');
  assert.deepEqual(r.value, { ayahs: [], surahs: [], audio: [] });
  assert.equal(r.damaged, true);
});

test("a whole favourite in a broken list is kept, the broken part is not", () => {
  const r = parseFavorites(JSON.stringify({ ayahs: [AYAH, { surah: 1 }], surahs: [SURAH], audio: [] }));
  assert.deepEqual(r.value.ayahs, [AYAH]);
  assert.deepEqual(r.value.surahs, [SURAH]);
  assert.equal(r.damaged, true);
});

test("what the app itself writes comes back unchanged, and is not damage", () => {
  const saved = { ayahs: [AYAH], surahs: [SURAH], audio: [SURAH] };
  assert.deepEqual(parseFavorites(JSON.stringify(saved)), { value: saved, damaged: false });
});

test("a memorised list of the wrong shape is damage, and the count starts at zero", () => {
  assert.deepEqual(parseMemorized('{"2":"1,2,3"}'), { value: {}, damaged: true });
  assert.deepEqual(parseMemorized('{"2":[1,2,3]}'), { value: { "2": [1, 2, 3] }, damaged: false });
  assert.deepEqual(parseMemorized('{"999":[1]}'), { value: {}, damaged: true });
});
