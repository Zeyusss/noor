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
const byFile = new Map();
for (const [p, n, t] of hits) { if (!byFile.has(p)) byFile.set(p, []); byFile.get(p).push([n, t]); }
console.log(`${hits.length} Arabic strings with an interpolated value and no isolation, in ${byFile.size} files`);
for (const [p, rows] of [...byFile].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`\n${p} (${rows.length})`);
  for (const [n, t] of rows.slice(0, 3)) console.log(`  ${n}: ${t}`);
}
process.exit(FAIL && hits.length ? 1 : 0);
