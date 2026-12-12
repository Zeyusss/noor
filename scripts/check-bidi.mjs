// Finds Arabic prose that carries an interpolated value (a number, a sign, a range, a time, a coordinate) without isolating
// it, which is how "±5°" turns into "5°±" and "30.04, 31.24" turns into "31.24 ,30.04" in an RTL paragraph.
// Report only for now: `node scripts/check-bidi.mjs` lists them. Add --fail to exit 1 (for when the sweep is finished).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const FAIL = process.argv.includes("--fail");
const AR = /[\u0600-\u06FF]/;
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); const s = statSync(p); if (s.isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(f)) files.push(p); } };
walk("src");
const hits = [];
for (const p of files) {
  const lines = readFileSync(p, "utf8").split("\n");
  lines.forEach((line, i) => {
    // a template literal with Arabic and an interpolation
    for (const m of line.matchAll(/`[^`]*`/g)) {
      const t = m[0];
      if (!AR.test(t) || !/\$\{/.test(t)) continue;
      if (/\\u2066|ltr\(/.test(t)) continue;
      hits.push([p, i + 1, t.replace(/\s+/g, " ").slice(0, 100)]);
    }
  });
}
// The raw count is a review list, not a defect count: an Arabic-Indic numeral inside an Arabic sentence does not reorder, so a
// value that comes from one of the app's own number formatters needs nothing. What reorders is a Latin-script run (raw digits,
// English words) or bidi-significant punctuation, so each hit is classified by what it interpolates.
const SAFE_FORMATTERS = ["nf(", "arNum(", "arDigits(", "pagesAr(", "daysAr(", "daysGenAr(", "daysCountAr(", "timesAr(", "alertsAr(", "adhkarAr(", "minutesAr(", "ltr(", "toLocaleString(\"ar", "٠١٢٣٤٥٦٧٨٩"];
const classified = hits.map(([p, n, t]) => {
  const exprs = [...t.matchAll(/\$\{([^}]*)\}/g)].map((m) => m[1].trim());
  // A name, a phrase or an already-formatted date is not a digit: only a plain number-shaped expression is the hazard.
  const NUMERIC = /\b(n|i|j|k|v|x|days|count|ayah|page|pages|size|index|num|total|left|late|length|missed|done|step)\b|toFixed|Math\.|Number\(/;
  const kindOf = (e) => {
    if (SAFE_FORMATTERS.some((f) => e.includes(f)) || /^lang\b/.test(e) || e.startsWith("L(")) return "safe";
    return NUMERIC.test(e) ? "raw-number" : "look";
  };
  const kinds = exprs.map(kindOf);
  const kind = kinds.includes("raw-number") ? "raw-number" : kinds.includes("look") ? "look" : "safe";
  return { p, n, t, kind };
});
const counts = classified.reduce((a, h) => (a[h.kind] = (a[h.kind] || 0) + 1, a), {});
const byFile = new Map();
for (const h of classified) { if (!byFile.has(h.p)) byFile.set(h.p, []); byFile.get(h.p).push(h); }
console.log(`${hits.length} Arabic strings with an interpolated value and no isolation, in ${byFile.size} files`);
console.log(`  ${counts.safe || 0} carry only an Arabic numeral from one of the app's formatters (cannot reorder)`);
console.log(`  ${counts["raw-number"] || 0} carry a raw value that prints Latin digits or words (can reorder)`);
console.log(`  ${counts.look || 0} carry something else, a name or a phrase, and need a look each`);
for (const [p, rows] of [...byFile].sort((a, b) => b[1].length - a[1].length)) {
  const bad = rows.filter((r) => r.kind !== "safe");
  if (!bad.length) continue;
  console.log(`\n${p} (${bad.length} of ${rows.length} need attention)`);
  for (const r of bad.slice(0, 3)) console.log(`  ${r.n} [${r.kind}]: ${r.t}`);
}
process.exit(FAIL && (counts["raw-number"] || counts.look) ? 1 : 0);
