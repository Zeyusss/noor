import test from "node:test";
import assert from "node:assert/strict";
import { pushBackGuard, runBackGuard } from "../src/shared/lib/backGuard";

test("back does nothing when no sheet is open", () => {
  assert.equal(runBackGuard(), false);
});

test("back closes the open sheet instead of leaving the page", () => {
  let closed = 0;
  const off = pushBackGuard(() => { closed++; });
  assert.equal(runBackGuard(), true);
  assert.equal(closed, 1);
  off();
  assert.equal(runBackGuard(), false);
});

test("the sheet opened last closes first, and a closed sheet is forgotten", () => {
  const order: string[] = [];
  const offA = pushBackGuard(() => order.push("a"));
  const offB = pushBackGuard(() => order.push("b"));
  runBackGuard(); offB();
  runBackGuard(); offA();
  assert.deepEqual(order, ["b", "a"]);
  assert.equal(runBackGuard(), false);
});
