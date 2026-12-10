import { test } from "node:test";
import assert from "node:assert/strict";
import { reminderDays } from "../src/features/more/lib/khatmaReminder";
import type { Plan } from "../src/features/more/lib/khatma";

// A plan that starts `dayOffset` days from today, at noon so the local calendar day is unambiguous.
const planFrom = (days: number, dayOffset: number, done: number[] = []): Plan => {
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + dayOffset);
  return { days, start: d.toISOString(), done, remind: { on: true, t: "20:00" } };
};

test("the reminder covers the whole plan, not the first thirty days", () => {
  assert.equal(reminderDays(planFrom(30, 0)).length, 30);
  assert.equal(reminderDays(planFrom(60, 0)).length, 60, "a 60 day plan used to lose day 31 onwards");
  assert.equal(reminderDays(planFrom(365, 0)).length, 365, "a custom plan can be a year long");
});

test("only the days still ahead are scheduled", () => {
  const days = reminderDays(planFrom(30, -5, [0, 1, 2, 3, 4]));
  assert.equal(days.length, 25);
  assert.deepEqual(days[0], { k: 0, di: 5 }, "today is plan day 5 and it has not been read yet");
});

test("a day already read today gets no reminder today", () => {
  const days = reminderDays(planFrom(30, 0, [0]));
  assert.equal(days.length, 29);
  assert.deepEqual(days[0], { k: 1, di: 1 }, "tomorrow is the first day still to come");
});

test("a plan that has already ended schedules nothing", () => {
  assert.deepEqual(reminderDays(planFrom(30, -40)), []);
});

test("a plan that has not started yet starts on its first day", () => {
  const days = reminderDays(planFrom(30, 4));
  assert.deepEqual(days[0], { k: 4, di: 0 }, "nothing rings before the plan begins");
  assert.equal(days.length, 30);
});
