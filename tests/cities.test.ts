import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The city picker promises every Egyptian city behind a search, and says on screen that they work without internet. That promise
// only holds if the bundled list is the real one, so the data is checked here rather than trusted.
const rows: { ar: string; en: string; lat: number; lon: number; tz?: string; gov?: string }[] =
  JSON.parse(readFileSync("src/data/egypt-cities.json", "utf-8"));

test("the bundled list covers the country, not a handful of cities", () => {
  assert.ok(rows.length >= 200, `only ${rows.length} Egyptian places are stored in the app`);
});

test("every place has a name in both languages and a time zone", () => {
  for (const r of rows) {
    assert.ok(r.ar && r.ar.trim(), `no name: ${r.en}`);
    assert.ok(r.en && r.en.trim(), `no English name: ${r.ar}`);
    assert.equal(r.tz, "Africa/Cairo", `${r.en} is not on the Egyptian clock`);
  }
});

test("every place sits inside Egypt", () => {
  for (const r of rows) {
    assert.ok(r.lat >= 20 && r.lat <= 32.5, `${r.en} latitude ${r.lat} is outside Egypt`);
    assert.ok(r.lon >= 24 && r.lon <= 37.5, `${r.en} longitude ${r.lon} is outside Egypt`);
  }
});

test("no two places sit on top of each other", () => {
  const seen = new Set<string>();
  for (const r of rows) {
    const k = `${r.lat},${r.lon}`;
    assert.ok(!seen.has(k), `two places at ${k}`);
    seen.add(k);
  }
});

test("the four cities the picker shows before anything is typed are in the list", () => {
  const english = new Set(rows.map((r) => r.en));
  for (const name of ["Cairo", "Alexandria", "Giza", "Mansoura"]) assert.ok(english.has(name), `${name} is missing`);
});
