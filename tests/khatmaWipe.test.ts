import { test } from "node:test";
import assert from "node:assert/strict";
import { warnBeforeWipe, type Plan } from "../src/features/more/lib/khatma";

// Cancelling a khatma or starting a new one over it throws the plan away. A plan the user has worked on must ask first;
// a plan with nothing in it may go in one tap. Before this rule the screen wiped a plan with three marked days on one tap.

const day = (offset: number) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + offset); return d.toISOString(); };
const plan = (p: Partial<Plan>): Plan => ({ days: 30, start: day(0), done: [], ...p });

test("no plan has nothing to lose", () => {
  assert.equal(warnBeforeWipe(null), false);
});

test("a plan with a marked day asks first", () => {
  assert.equal(warnBeforeWipe(plan({ done: [0, 1, 2] })), true);
});

test("a plan that has already started asks first, even with nothing marked", () => {
  assert.equal(warnBeforeWipe(plan({ start: day(-3), done: [] })), true);
});

test("a plan made for the future with nothing marked may be replaced in one tap", () => {
  assert.equal(warnBeforeWipe(plan({ start: day(4), done: [] })), false);
});
