// Builds src/data/dailyPool.json: the texts of the two daily notifications (morning 08:00, night 00:00).
// Nothing is typed by hand: Quran verses are copied from src/data/quran/quran-uthmani.*.json (Tanzil) by surah:ayah,
// dhikr from src/data/hisn.json (Hisn al-Muslim) by category id and item index. Only the choice of references is mine.
// Run: node scripts/make-daily-pool.mjs
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const dir = resolve(root, "src/data/quran");
const surahs = JSON.parse(readFileSync(resolve(dir, "surahs.json"), "utf8"));
const quran = readdirSync(dir).filter((f) => /^quran-uthmani\.\d\d\.json$/.test(f)).sort().flatMap((f) => JSON.parse(readFileSync(resolve(dir, f), "utf8")).text);
const hisn = JSON.parse(readFileSync(resolve(root, "src/data/hisn.json"), "utf8"));
const ar = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const clean = (t) => t.trim().replace(/^\(+\s*/, "").replace(/\s*\)+\s*\.?$/, "").trim();
const strip = (t) => t.replace(/^\uFEFF/, "");
// [surah, first ayah, last ayah]
const ayat = ([s, a, b = a]) => {
  const txt = quran[s - 1].slice(a - 1, b).map(strip).join(" ");
  if (!txt) throw new Error(`missing ${s}:${a}`);
  return { t: `﴿${txt}﴾`, src: `سورة ${surahs[s - 1].name.replace(/^سُورَةُ\s*/, "")} ${ar(a)}${b > a ? "-" + ar(b) : ""}` };
};
const dhikr = ([c, i]) => { const cat = hisn.find((x) => x.id === c); if (!cat?.items[i]) throw new Error(`missing ${c}/${i}`); return { t: clean(cat.items[i].t), src: "حصن المسلم" }; };
const MORNING = [ayat([21, 87]), ayat([94, 5, 6]), ayat([65, 3]), ayat([9, 129]), ayat([39, 53]), ayat([12, 87]), ayat([93, 3, 5]), ayat([13, 28]), ayat([2, 186]), ayat([9, 51]), ayat([10, 107]), ayat([27, 62]), ayat([20, 46]), ayat([64, 11]), ayat([2, 201]), ayat([14, 7]), ayat([39, 36]), ayat([33, 3]), dhikr([35, 1]), dhikr([35, 3])];
const NIGHT = [ayat([2, 153]), ayat([2, 286]), ayat([39, 10]), ayat([76, 12]), ayat([20, 130]), ayat([12, 83]), ayat([3, 200]), ayat([11, 115]), ayat([16, 127]), ayat([3, 139]), ayat([73, 10]), ayat([52, 48]), ayat([2, 45]), ayat([7, 128]), ayat([42, 43]), ayat([70, 5]), ayat([2, 155, 156]), dhikr([35, 0]), dhikr([46, 0]), dhikr([34, 1])];
writeFileSync(resolve(root, "src/data/dailyPool.json"), JSON.stringify({ morning: MORNING, night: NIGHT }, null, 1) + "\n");
console.log([...MORNING, ...NIGHT].map((x) => x.src + " | " + x.t.slice(0, 60)).join("\n"));
