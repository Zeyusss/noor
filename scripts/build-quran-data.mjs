// Builds the offline Quran data from the full-Quran endpoints of the public API (api.alquran.cloud).
// Text is copied exactly as the API returns it. Nothing is typed or edited by hand. Run: node scripts/build-quran-data.mjs <dir with downloaded json>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const src = process.argv[2] ?? "/tmp/d", out = new URL("../src/data/quran/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const load = (f) => JSON.parse(readFileSync(`${src}/${f}.json`, "utf8")).data;
const base = load("quran-uthmani");
// shared structure: surah list, plus juz and page for every ayah (same in every edition)
writeFileSync(out + "surahs.json", JSON.stringify(load("surah")));
writeFileSync(out + "layout.json", JSON.stringify({ juz: base.surahs.map((s) => s.ayahs.map((a) => a.juz)), page: base.surahs.map((s) => s.ayahs.map((a) => a.page)) }));
// Each edition is saved as several small files (a group of whole surahs each, under 230 KB), so every file stays small enough to review and to commit.
const LIMIT = 230 * 1024;
const NOTICE = "Tanzil Quran Text. Copyright (C) 2007-2021 Tanzil Project. License: Creative Commons Attribution 3.0. Source: https://tanzil.net . Permission is granted to copy and distribute verbatim copies of this text, but CHANGING IT IS NOT ALLOWED. The source (Tanzil Project) must be clearly indicated with a link to tanzil.net, and this notice shall be reproduced in all files containing a substantial portion of the text. Full notice: NOTICE.txt";
for (const id of ["quran-uthmani", "quran-tajweed", "ar.muyassar", "en.sahih"]) {
  const d = load(id), e = d.edition;
  const parts = []; let cur = { from: 0, text: [] }, size = 0;
  d.surahs.forEach((sur, i) => {
    const text = sur.ayahs.map((a) => a.text), n = Buffer.byteLength(JSON.stringify(text));
    if (cur.text.length && size + n > LIMIT) { parts.push(cur); cur = { from: i, text: [] }; size = 0; }
    cur.text.push(text); size += n;
  });
  parts.push(cur);
  parts.forEach((p, i) => writeFileSync(out + `${id}.${String(i).padStart(2, "0")}.json`, JSON.stringify(i === 0 ? { edition: { identifier: e.identifier, name: e.name, englishName: e.englishName }, ...(id.startsWith("quran-") ? { notice: NOTICE } : {}), ...p } : p)));
}
writeFileSync(out + "asma.json", JSON.stringify(load("asma")));
