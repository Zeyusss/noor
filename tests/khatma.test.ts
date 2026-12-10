import { test } from "node:test";
import assert from "node:assert/strict";
import { portion, posOf, planToday, shouldTick, type Plan } from "../src/features/more/lib/khatma";

// A small stand-in for the surah list: three surahs of 7, 286 and 200 ayahs.
const COUNTS = [7, 286, 200];
const TOTAL = 493;

const planStartingIn = (days: number, dayOffset: number): Plan => {
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + dayOffset);
  return { days, start: d.toISOString(), done: [] };
};

test("planToday counts from the start date", () => {
  assert.equal(planToday(planStartingIn(30, 0)), 0);
  assert.equal(planToday(planStartingIn(30, -5)), 5);
});

test("planToday stays on the last day after the plan ends", () => {
  assert.equal(planToday(planStartingIn(30, -40)), 29);
});

test("planToday says the plan has not started yet: -1, not day 1", () => {
  assert.equal(planToday(planStartingIn(30, 4)), -1);
});

test("portion covers every ayah once, with no gap and no overlap", () => {
  const days = 5;
  let expected = 1;
  for (let di = 0; di < days; di++) {
    const p = portion(COUNTS, days, di);
    assert.equal(posOf(COUNTS, p.from.surah, p.from.ayah), expected, `day ${di + 1} must start where day ${di} ended`);
    expected = posOf(COUNTS, p.to.surah, p.to.ayah) + 1;
  }
  assert.equal(expected - 1, TOTAL, "the last day must end on the last ayah of the Quran");
});

test("portion hands out the ayahs evenly", () => {
  const first = portion(COUNTS, 5, 0).count;
  for (let di = 1; di < 5; di++) assert.ok(Math.abs(portion(COUNTS, 5, di).count - first) <= 1);
});

test("posOf counts the ayahs before the surah", () => {
  assert.equal(posOf(COUNTS, 1, 1), 1);
  assert.equal(posOf(COUNTS, 2, 1), 8);
  assert.equal(posOf(COUNTS, 3, 200), TOTAL);
});

test("shouldTick: reaching the last ayah of today's portion ticks the day", () => {
  const di = 1, pt = portion(COUNTS, 5, di);
  const end = posOf(COUNTS, pt.to.surah, pt.to.ayah);
  assert.equal(shouldTick(COUNTS, 5, di, end, 0), true);
});

test("shouldTick: reading on past the end of the portion ticks the day", () => {
  // The old rule wanted the reader to stop exactly on the last ayah, which almost never happens: reading carries on into the next
  // portion, and the day was never marked. Reaching or passing the end completes it.
  const di = 0, pt = portion(COUNTS, 5, di);
  const end = posOf(COUNTS, pt.to.surah, pt.to.ayah);
  assert.equal(shouldTick(COUNTS, 5, di, end + 1, 0), true, "one ayah past the end is still a finished reading");
  assert.equal(shouldTick(COUNTS, 5, di, end + 50, 0), true, "reading on into the next portion is not a reason to withhold the day");
  assert.equal(shouldTick(COUNTS, 5, di, TOTAL, 0), true, "the end of the Quran is past every portion");
});

test("shouldTick: the ayah before the end of the portion does not tick it", () => {
  const di = 0, pt = portion(COUNTS, 5, di);
  const end = posOf(COUNTS, pt.to.surah, pt.to.ayah);
  assert.equal(shouldTick(COUNTS, 5, di, end - 1, 0), false, "the portion is not finished yet");
});

test("shouldTick: a place inside today's portion but before its end does not tick", () => {
  const di = 1, pt = portion(COUNTS, 5, di);
  const from = posOf(COUNTS, pt.from.surah, pt.from.ayah);
  assert.equal(shouldTick(COUNTS, 5, di, from, 0), false);
});

test("shouldTick: the place the plan started from never ticks a day by itself", () => {
  const di = 1, pt = portion(COUNTS, 5, di);
  const end = posOf(COUNTS, pt.to.surah, pt.to.ayah);
  assert.equal(shouldTick(COUNTS, 5, di, end, end), false);
});

test("shouldTick: a plan that has not started cannot tick", () => {
  assert.equal(shouldTick(COUNTS, 5, -1, TOTAL, 0), false);
});
