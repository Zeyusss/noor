import { test } from "node:test";
import assert from "node:assert/strict";
import asma from "../src/data/quran/asma.json";

test("all ninety-nine names ship in order with both meanings", () => {
  assert.equal(asma.length, 99);
  assert.deepEqual(asma.map((n) => n.number), Array.from({ length: 99 }, (_, i) => i + 1));
  for (const n of asma) {
    assert.ok(n.name.trim().length > 0, `${n.number} has a name`);
    assert.ok(n.ar.trim().length > 10, `${n.number} has an Arabic meaning`);
    assert.ok(n.en.meaning.trim().length > 0, `${n.number} has an English label`);
  }
});

test("the delayed name reads as one clause, without the fragment the source repeated", () => {
  const delayed = asma.find((n) => n.number === 72)!;
  assert.equal(delayed.ar, "الذي يؤخّر من يشاء من الأشياء بحكمته وعدله");
  for (const n of asma) assert.ok(!n.ar.includes("من يشاء ومن يشاء"), `${n.number} still repeats the fragment`);
});
