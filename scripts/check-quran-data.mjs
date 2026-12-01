// Fails the build if the bundled Quran data is incomplete or damaged.
// Checks: 114 surahs, 6236 ayahs, the right ayah count for every surah, in every edition, and no empty ayah.
// scripts/quran-ayah-counts.json holds the 114 counts. It was cross-checked against the Quran.com API (api.quran.com/api/v4/chapters) and matches the Al Quran Cloud data.
// No dependencies: run with `node scripts/check-quran-data.mjs` (it also runs before every `npm run build`).
import { readFileSync, readdirSync } from "node:fs";
const dir = new URL("../src/data/quran/", import.meta.url).pathname;
const expected = JSON.parse(readFileSync(new URL("./quran-ayah-counts.json", import.meta.url), "utf8"));
const errors = [];
const fail = (m) => errors.push(m);
const read = (f) => JSON.parse(readFileSync(dir + f, "utf8"));

if (expected.length !== 114) fail(`expected list has ${expected.length} surahs, not 114`);
if (expected.reduce((a, b) => a + b, 0) !== 6236) fail("expected list does not add up to 6236");

// surah list
const surahs = read("surahs.json");
if (surahs.length !== 114) fail(`surahs.json has ${surahs.length} surahs, not 114`);
surahs.forEach((s, i) => {
  if (s.number !== i + 1) fail(`surahs.json: position ${i + 1} is surah ${s.number}`);
  if (s.numberOfAyahs !== expected[i]) fail(`surahs.json: surah ${i + 1} says ${s.numberOfAyahs} ayahs, expected ${expected[i]}`);
});

// text editions, saved as several part files each
for (const id of ["quran-uthmani", "quran-tajweed", "ar.muyassar", "en.sahih"]) {
  const parts = readdirSync(dir).filter((f) => f.startsWith(id + ".") && f.endsWith(".json")).sort().map(read);
  const text = [];
  parts.forEach((p, i) => {
    if (p.from !== text.length) fail(`${id}: part ${i} starts at surah ${p.from + 1} but ${text.length} surahs came before it`);
    text.push(...p.text);
  });
  if (text.length !== 114) fail(`${id}: ${text.length} surahs, not 114`);
  let total = 0;
  text.forEach((ayahs, i) => {
    total += ayahs.length;
    if (ayahs.length !== expected[i]) fail(`${id}: surah ${i + 1} has ${ayahs.length} ayahs, expected ${expected[i]}`);
    ayahs.forEach((a, j) => { if (typeof a !== "string" || !a.trim()) fail(`${id}: surah ${i + 1} ayah ${j + 1} is empty`); });
  });
  if (total !== 6236) fail(`${id}: ${total} ayahs in total, not 6236`);
}

// juz and page numbers for every ayah
const layout = read("layout.json");
for (const key of ["juz", "page"]) {
  if (layout[key].length !== 114) fail(`layout.json ${key}: ${layout[key].length} surahs, not 114`);
  layout[key].forEach((a, i) => { if (a.length !== expected[i]) fail(`layout.json ${key}: surah ${i + 1} has ${a.length} entries, expected ${expected[i]}`); });
}

if (errors.length) {
  console.error(`Quran data check FAILED (${errors.length} problems):\n- ` + errors.slice(0, 20).join("\n- "));
  process.exit(1);
}
console.log("Quran data check passed: 114 surahs, 6236 ayahs, every surah count correct in all 4 editions.");
