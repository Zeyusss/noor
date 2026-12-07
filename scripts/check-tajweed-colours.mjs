#!/usr/bin/env node
// Fails the build when two tajweed colours are close enough that a reader cannot tell them apart.
// Fourteen rules share one page, so "distinct" is arithmetic, not taste: every pair in both themes has to stay at or above
// MIN_DELTA in CIELAB. The palettes are read from src/styles/index.css, so the check cannot drift from what ships.
import { readFileSync } from "node:fs";

const MIN_DELTA = 25;

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function lab(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const X = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const Y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const Z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [fx, fy, fz] = [f(X), f(Y), f(Z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
const deltaE = (a, b) => {
  const [x, y] = [lab(a), lab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

const css = readFileSync(new URL("../src/styles/index.css", import.meta.url), "utf8");
const lines = css.split("\n");
const at = lines.findIndex((l) => l.includes("--tj-n:"));
if (at < 0) throw new Error("tajweed colours not found in src/styles/index.css");
// read one theme: from its first --tj line until the next theme starts, so the dark block can never overwrite the light one
const palette = (from) => {
  const out = {};
  for (let i = from; i < lines.length; i++) {
    if (i > from && lines[i].includes("--tj-n:")) break;
    if (lines[i].includes("}")) break;
    for (const m of lines[i].matchAll(/--tj-([a-z]):\s*(#[0-9a-fA-F]{6})/g)) out[m[1]] = m[2].toLowerCase();
  }
  return out;
};
const themes = { light: palette(at), dark: palette(lines.findIndex((l) => l.includes("--tj-n:") && l !== lines[at])) };
const NAMES = { n: "normal madd", p: "permissible madd", o: "obligatory madd", m: "necessary madd", g: "ghunnah", q: "qalqalah", f: "ikhfa", c: "ikhfa shafawi", i: "iqlab", a: "idgham with ghunnah", u: "idgham without ghunnah", w: "idgham shafawi", d: "idgham mutajanisayn", s: "not pronounced" };

let failed = false;
for (const [theme, pal] of Object.entries(themes)) {
  const codes = Object.keys(pal);
  if (codes.length !== 14) throw new Error(`${theme}: expected 14 colours, found ${codes.length}`);
  const pairs = [];
  for (let i = 0; i < codes.length; i++) for (let j = i + 1; j < codes.length; j++) pairs.push([deltaE(pal[codes[i]], pal[codes[j]]), codes[i], codes[j]]);
  pairs.sort((x, y) => x[0] - y[0]);
  const worst = pairs[0];
  const bad = pairs.filter((p) => p[0] < MIN_DELTA);
  console.log(`${theme}: closest pair ${worst[1]}/${worst[2]} = ${worst[0].toFixed(1)} (minimum ${MIN_DELTA})`);
  for (const [d, a, b] of bad) console.log(`  too close: ${a} (${NAMES[a]}) and ${b} (${NAMES[b]}) = ${d.toFixed(1)}`);
  if (bad.length) failed = true;
}
if (failed) {
  console.error("Tajweed colours: two rules are too close to tell apart. Adjust src/styles/index.css.");
  process.exit(1);
}
console.log("Tajweed colours: every pair is distinguishable.");
