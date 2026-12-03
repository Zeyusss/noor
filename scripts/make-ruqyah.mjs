// Builds src/data/ruqyah.json for the Ruqyah page. Nothing is typed by hand: Quran text is copied from
// src/data/quran/quran-uthmani.*.json (Tanzil) by surah:ayah, the supplications from src/data/hisn.json (Hisn al-Muslim) by
// category id and item index. Only the choice of references and the order are mine. Run: node scripts/make-ruqyah.mjs
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const dir = resolve(root, "src/data/quran");
const surahs = JSON.parse(readFileSync(resolve(dir, "surahs.json"), "utf8"));
const quran = readdirSync(dir).filter((f) => /^quran-uthmani\.\d\d\.json$/.test(f)).sort().flatMap((f) => JSON.parse(readFileSync(resolve(dir, f), "utf8")).text);
const hisn = JSON.parse(readFileSync(resolve(root, "src/data/hisn.json"), "utf8"));
const ar = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const nm = (s) => surahs[s - 1].name.replace(/^سُورَةُ\s*/, "");
const clean = (t) => t.trim().replace(/^\(+\s*/, "").replace(/\s*\)+\s*\.?$/, "").trim();
const ayat = (title, s, a, b = a) => {
  const txt = quran[s - 1].slice(a - 1, b).map((x) => x.replace(/^\uFEFF/, "")).join(" ");
  if (!txt) throw new Error(`missing ${s}:${a}`);
  return { title, t: `﴿${txt}﴾`, src: `سورة ${nm(s)} ${ar(a)}${b > a ? "-" + ar(b) : ""}` };
};
const whole = (s) => ayat(`سورة ${nm(s)}`, s, 1, surahs[s - 1].numberOfAyahs);
const dua = (c, i) => { const cat = hisn.find((x) => x.id === c); if (!cat?.items[i]) throw new Error(`missing ${c}/${i}`); return { title: cat.title, t: clean(cat.items[i].t), src: "حصن المسلم" }; };
const out = [
  { title: "من القرآن", items: [whole(1), ayat("آية الكرسي", 2, 255), ayat("آخر سورة البقرة", 2, 285, 286), whole(112), whole(113), whole(114), ayat("", 7, 117, 122), ayat("", 10, 81, 82), ayat("", 20, 69), ayat("", 17, 82)] },
  { title: "من السنة", items: [dua(124, 0), dua(128, 0), dua(27, 11), dua(27, 22), dua(49, 0), dua(49, 1), dua(125, 0)] },
];
writeFileSync(resolve(root, "src/data/ruqyah.json"), JSON.stringify(out, null, 1) + "\n");
for (const s of out) for (const x of s.items) console.log(s.title, "|", x.title, "|", x.src, "|", x.t.slice(0, 50));
