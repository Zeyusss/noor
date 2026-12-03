import test from "node:test";
import assert from "node:assert/strict";
import hisn from "../src/data/hisn.json";
import { viewOf, MORNING_ONLY, EVENING_ONLY, type Cat } from "../src/features/adhkar/adhkar.ts";

const cats = hisn as unknown as Cat[];
test("morning and evening pages: the other time's items are left out, no text is changed", () => {
  const src = cats.find((c) => c.id === 27)!, m = viewOf(cats, "morning")!, e = viewOf(cats, "evening")!;
  assert.equal(m.items.length, src.items.length - EVENING_ONLY.length);
  assert.equal(e.items.length, src.items.length - MORNING_ONLY.length);
  for (const i of EVENING_ONLY) assert.ok(!m.items.some((x) => x.t === src.items[i].t));
  for (const i of MORNING_ONLY) assert.ok(!e.items.some((x) => x.t === src.items[i].t));
  assert.ok(m.items.every((x) => src.items.some((y) => y.t === x.t)) && e.items.every((x) => src.items.some((y) => y.t === x.t)));
  assert.equal(m.title, "أذكار الصباح"); assert.equal(e.title, "أذكار المساء");
  assert.equal(viewOf(cats, "25")!.id, 25);
});
test("the items left out say, in their own text, that they are for the other time", () => {
  const src = cats.find((c) => c.id === 27)!, bare = (t: string) => t.replace(/[\u064B-\u065F\u0670\u0640]/g, "");
  for (const i of MORNING_ONLY) assert.match(bare(src.items[i].t), /إذا أصبح/);
  for (const i of EVENING_ONLY) assert.match(bare(src.items[i].t), /إذا أمسى/);
});
