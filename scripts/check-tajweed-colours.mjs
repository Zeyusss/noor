#!/usr/bin/env node
// Fails the build when a tajweed colour cannot be read on the reading surface, or when two different colours are too
// close to tell apart.
//
// The palette is the printed tajweed mushaf's own key, so several rules share one colour on purpose and the four madds
// are four shades of red. "Distinct" therefore means distinct hexes, not distinct rules: the old rule of 25 CIELAB
// between every pair of rules cannot hold once convention decides, and the reader's own colour in Settings is the escape
// hatch when a shared colour does not suit them. What is still arithmetic, and what this checks:
//   - every colour keeps 4.5:1 against the card the ayat are read on;
//   - every two colours that differ differ by at least 25 in CIELAB;
//   - no colour sits within 20 CIELAB of the body text, so a coloured letter never reads as plain text.
// The palettes are read from src/styles/index.css, so the check cannot drift from what ships.
import { readFileSync } from "node:fs";

const MIN_CONTRAST = 4.5;
const MIN_DELTA = 25;
const MIN_INK_DELTA = 20;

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
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const NAMES = { n: "natural madd", p: "permissible madd", o: "obligatory madd", m: "necessary madd", g: "ghunnah", q: "qalqalah", f: "ikhfa", c: "ikhfa shafawi", i: "iqlab", a: "idgham with ghunnah", u: "idgham without ghunnah", w: "idgham shafawi", d: "idgham mutajanisayn", s: "not pronounced" };

// Both themes live in plain, non-nested :root blocks in the stylesheet.
const css = readFileSync(new URL("../src/styles/index.css", import.meta.url), "utf8");
const themes = { light: {}, dark: {} };
for (const m of css.matchAll(/:root(\[data-theme="dark"\])?\s*\{([^}]*)\}/g)) {
  const vars = themes[m[1] ? "dark" : "light"];
  for (const v of m[2].matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) vars[v[1]] = v[2].toLowerCase();
}

let failed = false;
for (const [theme, vars] of Object.entries(themes)) {
  const pal = Object.fromEntries(Object.entries(vars).filter(([k]) => k.startsWith("tj-")).map(([k, v]) => [k.slice(3), v]));
  const codes = Object.keys(pal).sort();
  if (codes.length !== 14) throw new Error(`${theme}: expected 14 colours, found ${codes.length}`);
  const card = vars.card;
  const ink = vars.text;
  if (!card || !ink) throw new Error(`${theme}: --card and --text are needed to check the colours against them`);

  const byHex = new Map();
  for (const c of codes) byHex.set(pal[c], [...(byHex.get(pal[c]) ?? []), c]);
  const shared = [...byHex.values()].filter((g) => g.length > 1);
  console.log(`${theme}: ${new Set(Object.values(pal)).size} colours for ${codes.length} rules; sharing: ${shared.map((g) => g.join("+")).join(" ") || "none"}`);

  const dimmest = codes.map((c) => [contrast(pal[c], card), c]).sort((a, b) => a[0] - b[0])[0];
  console.log(`  ${theme}: lowest contrast ${dimmest[1]} (${NAMES[dimmest[1]]}) = ${dimmest[0].toFixed(2)}:1 (minimum ${MIN_CONTRAST})`);
  if (dimmest[0] < MIN_CONTRAST) {
    console.log(`  too faint on the card: ${dimmest[1]} (${NAMES[dimmest[1]]}) = ${dimmest[0].toFixed(2)}:1`);
    failed = true;
  }

  const hues = [...new Set(Object.values(pal))];
  const pairs = [];
  for (let i = 0; i < hues.length; i++) for (let j = i + 1; j < hues.length; j++) pairs.push([deltaE(hues[i], hues[j]), hues[i], hues[j]]);
  pairs.sort((x, y) => x[0] - y[0]);
  if (pairs.length) console.log(`  ${theme}: closest two colours ${pairs[0][1]}/${pairs[0][2]} = ${pairs[0][0].toFixed(1)} (minimum ${MIN_DELTA})`);
  for (const [d, a, b] of pairs.filter((p) => p[0] < MIN_DELTA)) {
    console.log(`  too close: ${a} and ${b} = ${d.toFixed(1)}`);
    failed = true;
  }

  const onInk = codes.map((c) => [deltaE(pal[c], ink), c]).sort((a, b) => a[0] - b[0])[0];
  console.log(`  ${theme}: closest to the body text ${onInk[1]} (${NAMES[onInk[1]]}) = ${onInk[0].toFixed(1)} (minimum ${MIN_INK_DELTA})`);
  if (onInk[0] < MIN_INK_DELTA) {
    console.log(`  reads as plain text: ${onInk[1]} (${NAMES[onInk[1]]}) = ${onInk[0].toFixed(1)} from the body colour`);
    failed = true;
  }
}

if (failed) {
  console.error("Tajweed colours: a rule colour is unreadable or indistinguishable. Adjust src/styles/index.css.");
  process.exit(1);
}
console.log("Tajweed colours: every colour is legible on the page and no two are confusable.");
