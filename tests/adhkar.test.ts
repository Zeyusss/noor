import { test } from "node:test";
import assert from "node:assert/strict";
import hisn from "../src/data/hisn.json";
import { COUNT_FIX, STAGES, splitStages, stageNow } from "../src/features/adhkar/adhkar";

const strip = (s: string) => s.replace(/[\u064B-\u065F\u0670\u0640]/g, "");
const WORDS: Record<string, number> = { "ثلاث مرات": 3, "سبع مرات": 7 };

test("every count fix points at a real dhikr whose own text says that number of times", () => {
  for (const [cat, idx, n] of COUNT_FIX) {
    const it = (hisn as { id: number; items: { t: string; n: number }[] }[]).find((c) => c.id === cat)!.items[idx];
    assert.ok(it, `${cat}/${idx} exists`);
    assert.equal(it.n, 1, `${cat}/${idx} was 1 in the data file`);
    const words = Object.keys(WORDS).filter((w) => strip(it.t).includes(w));
    assert.ok(words.some((w) => WORDS[w] === n), `${cat}/${idx}: the text says ${words.join(", ")}`);
  }
});

test("known repeat counts in the data file stay right (morning and evening list)", () => {
  const c = (hisn as { id: number; items: { t: string; n: number }[] }[]).find((x) => x.id === 27)!;
  assert.equal(c.items[16].n, 100); assert.equal(c.items[21].n, 100); assert.equal(c.items[23].n, 10);
});

test("multi-part adhkar: each part has the count its own text gives, labels are cut from the text, the parts add up", () => {
  const cats = hisn as { id: number; items: { t: string; n: number }[] }[];
  const sums: Record<string, number> = {};
  for (const [cat, idx, counts, mode] of STAGES) {
    const it = cats.find((c) => c.id === cat)!.items[idx];
    const st = splitStages(it.t, counts, mode);
    assert.ok(st, `${cat}/${idx} splits`);
    assert.ok(st.every((x) => x.t.length > 2 && it.t.includes(x.t)), `${cat}/${idx} labels come from the text`);
    sums[`${cat}/${idx}`] = st.reduce((a, b) => a + b.n, 0);
  }
  assert.equal(sums["124/0"], 10); assert.equal(sums["31/0"], 6); assert.equal(sums["42/0"], 4);
  assert.equal(sums["28/7"], 100); assert.equal(sums["25/3"], 100); assert.equal(sums["25/0"], 4); assert.equal(sums["25/1"], 4);
  // the counts really are in the wording of the text
  const strip = (s: string) => s.replace(/[\u064B-\u065F\u0670\u0640]/g, "");
  assert.ok(/ثلاثا وثلاثين[^]*ثلاثا وثلاثين[^]*أربعا وثلاثين/.test(strip(cats.find((c) => c.id === 28)!.items[7].t)));
  assert.ok(strip(cats.find((c) => c.id === 25)!.items[3].t).includes("ثلاثا وثلاثين"));
});

test("stageNow follows the taps through the parts", () => {
  const it = { t: "", n: 100, st: [{ t: "a", n: 33 }, { t: "b", n: 33 }, { t: "c", n: 34 }] };
  assert.deepEqual(stageNow(it, 0), { i: 0, left: 33, of: 3 });
  assert.deepEqual(stageNow(it, 32), { i: 0, left: 1, of: 3 });
  assert.deepEqual(stageNow(it, 33), { i: 1, left: 33, of: 3 });
  assert.deepEqual(stageNow(it, 99), { i: 2, left: 1, of: 3 });
  assert.equal(stageNow({ t: "", n: 3 }, 1), null);
});
