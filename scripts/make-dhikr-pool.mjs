// Builds src/data/dhikrPool.json: the short dhikr texts used by the periodic dhikr reminder (Android).
// Nothing is typed by hand: each text is taken from src/data/hisn.json (Hisn al-Muslim) by category id and item index,
// (plus the one wording the user gave, FROM_USER below) then only the outer brackets and the trailing "(مائة مرة)" style note are removed.
// Run: node scripts/make-dhikr-pool.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const hisn = JSON.parse(readFileSync(resolve(root, "src/data/hisn.json"), "utf8"));
// [category id, item index]: سبحان الله وبحمده / أستغفر الله وأتوب إليه / الصلاة على النبي / الباقيات الصالحات / رب اغفر لي
const PICKS = [[27, 16], [27, 21], [27, 23], [130, 11], [20, 0]];
const clean = (t) => { let x = t.trim(); const m = x.match(/^([^]*?\)\))\s*\([^()]*\)\s*\.?$/u); if (m) x = m[1]; return x.replace(/^\(+\s*/, "").replace(/\s*\)+\.?$/, "").trim(); };
// Wording given by the user himself in chat (3 Dec 2026): the second form of the salawat. It is not in the Hisn data file.
const FROM_USER = ["اللهم صلي وسلم وبارك على سيدنا محمد"];
const out = PICKS.map(([c, i]) => { const cat = hisn.find((x) => x.id === c); if (!cat?.items[i]) throw new Error(`missing ${c}/${i}`); return clean(cat.items[i].t); }).concat(FROM_USER);
writeFileSync(resolve(root, "src/data/dhikrPool.json"), JSON.stringify(out, null, 1) + "\n");
console.log(out.join("\n"));
