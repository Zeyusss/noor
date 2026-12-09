import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Text the user reads: the adhkar, the dhikr pool and the tasbih phrases. The Quran files are left out on
// purpose: there U+0640 is part of the Uthmani spelling (يْـٔ), not printer's stretching, and removing it
// would change the rasm. That is why dailyPool.json, ruqyah.json and quran-uthmani.* are not in this list:
// they carry Quranic text, and there U+0640 belongs to the spelling. Guard the adhkar, never the Quran.
const FILES = ["src/data/hisn.json", "src/data/dhikrPool.json", "src/data/tasbih.json"];
const BAD: [string, RegExp][] = [
  ["U+0640 tatweel", /\u0640/],
  ["bidi marks U+200E/U+200F", /[\u200e\u200f]/],
  ["bidi embeddings U+202A-U+202E", /[\u202a-\u202e]/],
  ["bidi isolates U+2066-U+2069", /[\u2066-\u2069]/],
  ["byte order mark U+FEFF", /\ufeff/],
];

test("adhkar text carries no tatweel and no hidden bidi characters", () => {
  for (const file of FILES) {
    const text = readFileSync(file, "utf8");
    for (const [name, re] of BAD) {
      const hit = text.match(re);
      assert.equal(hit, null, `${file} contains ${name} at index ${hit?.index}`);
    }
  }
});
