import { test } from "node:test";
import assert from "node:assert/strict";
import hisn from "../src/data/hisn.json";
import { COUNT_FIX } from "../src/features/adhkar/adhkar";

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
