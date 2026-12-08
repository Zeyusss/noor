import { test } from "node:test";
import assert from "node:assert/strict";
import { CACHE_SHARE, RESERVE_BYTES, cacheCap, canStart, freeBytes, planEvictions } from "../src/features/downloads/lib/storagePolicy";

const MB = 1024 * 1024;
const GB = 1024 * MB;
const item = (id: string, bytes: number, at: number) => ({ id, bytes, at });

test("the app keeps its downloads under its share of the space", () => {
  assert.equal(cacheCap({ quota: 10 * GB, usage: 0 }), Math.floor(Math.min(10 * GB * CACHE_SHARE, 10 * GB - RESERVE_BYTES)));
});

test("on a small phone the reserve wins, so the phone never fills up", () => {
  assert.equal(cacheCap({ quota: 200 * MB, usage: 0 }), 50 * MB);
});

test("an unreadable quota means no cap", () => {
  assert.equal(cacheCap({ quota: 0, usage: 0 }), 0);
});

test("free space is the quota minus what is already used", () => {
  assert.equal(freeBytes({ quota: 1 * GB, usage: 400 * MB }), 1024 * MB - 400 * MB);
  assert.equal(freeBytes({ quota: 100 * MB, usage: 400 * MB }), 0);
});

test("a download starts when there is room for it and the reserve", () => {
  const v = canStart(40 * MB, { quota: 1 * GB, usage: 300 * MB });
  assert.equal(v.ok, true);
});

test("a download does not start when the phone is nearly full", () => {
  const v = canStart(40 * MB, { quota: 1 * GB, usage: 900 * MB });
  assert.equal(v.ok, false, "150 MB free, 40 MB needed, the reserve must stay untouched");
});

test("an unreadable quota lets the download start instead of blocking it", () => {
  assert.equal(canStart(40 * MB, { quota: 0, usage: 0 }).ok, true);
});

test("nothing is removed while the downloads fit", () => {
  assert.deepEqual(planEvictions([item("a", 10 * MB, 1), item("b", 10 * MB, 2)], 5 * MB, 100 * MB), []);
});

test("the oldest downloads go first", () => {
  const items = [item("new", 40 * MB, 300), item("old", 40 * MB, 100), item("mid", 40 * MB, 200)];
  assert.deepEqual(planEvictions(items, 0, 100 * MB), ["old"], "80 MB left after the oldest goes, which fits under 100 MB");
});

test("only as many downloads as needed are removed", () => {
  const items = [item("old", 40 * MB, 100), item("mid", 40 * MB, 200), item("new", 40 * MB, 300)];
  assert.deepEqual(planEvictions(items, 0, 90 * MB), ["old"]);
  assert.deepEqual(planEvictions(items, 0, 50 * MB), ["old", "mid"]);
});

test("everything goes when even that is not enough", () => {
  const items = [item("a", 40 * MB, 100), item("b", 40 * MB, 200)];
  assert.deepEqual(planEvictions(items, 0, 10 * MB), ["a", "b"]);
});

test("no cap means nothing is removed", () => {
  assert.deepEqual(planEvictions([item("a", 900 * MB, 1)], 0, 0), []);
});
