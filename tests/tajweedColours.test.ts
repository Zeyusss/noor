import { test } from "node:test";
import assert from "node:assert/strict";
import { CONVENTION, RULE_CODES, isColour, legendRows, overridesCss, resolve } from "../src/features/quran/tajweedColours";

// The colours the reader can change, one per rule family in src/features/quran/tajweed.tsx. If a rule is added there and
// not here, its colour has no default and the reader cannot set it, so the two lists are compared here.
const READER_CODES = ["n", "p", "o", "m", "g", "q", "f", "c", "i", "a", "u", "w", "d", "s"];

test("every rule the reader colours has a printed default in both themes", () => {
  assert.deepEqual([...RULE_CODES].sort(), [...READER_CODES].sort());
  for (const code of RULE_CODES) for (const theme of ["light", "dark"] as const) assert.ok(isColour(CONVENTION[code][theme]), `${code} ${theme}`);
});

test("the defaults group rules the way the printed key does", () => {
  const light = resolve({}, "light");
  assert.equal(light.g, light.f, "ghunnah and ikhfa share the ghunnah green");
  assert.equal(light.f, light.c, "ikhfa shafawi is the same green");
  assert.equal(light.i, light.s, "iqlab and the silent letters share the grey");
  assert.equal(new Set([light.n, light.p, light.o, light.m]).size, 4, "the four madds keep four shades");
});

test("a colour the reader picked applies to the theme it was saved for and leaves the other alone", () => {
  const overrides = { g: { dark: "#00FF00" } };
  assert.equal(resolve(overrides, "dark").g, "#00ff00");
  assert.equal(resolve(overrides, "light").g, CONVENTION.g.light);
  assert.equal(resolve({ g: { dark: "green" } }, "dark").g, CONVENTION.g.dark, "a value that is not a colour is ignored");
});

test("only saved colours reach the page", () => {
  assert.equal(overridesCss({}), "");
  const css = overridesCss({ g: { light: "#00ff00", dark: "#00AA00" } });
  assert.equal(css, ':root{--tj-g:#00ff00}:root[data-theme="dark"]{--tj-g:#00aa00}');
});

test("the guide shows one row per colour in use, naming every rule that shares it", () => {
  const rows = legendRows(resolve({}, "light"), RULE_CODES);
  assert.equal(rows.length, 7);
  assert.deepEqual(rows.find((r) => r.codes.includes("i"))!.codes, ["i", "a", "u", "w", "d", "s"]);
  assert.deepEqual(rows.find((r) => r.codes.includes("g"))!.codes, ["g", "f", "c"]);
});

test("a colour the reader set for one rule splits the guide row", () => {
  const rows = legendRows(resolve({ f: { light: "#123456" } }, "light"), RULE_CODES);
  assert.equal(rows.length, 8);
  assert.deepEqual(rows.find((r) => r.hex === "#123456")!.codes, ["f"]);
});
