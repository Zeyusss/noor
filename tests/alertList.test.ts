import { test } from "node:test";
import assert from "node:assert/strict";
import { buildItems, DAYS, DEFAULTS, normPrefs, type BuildInput } from "../src/features/prayer/alertList";
import { NO_TUNE } from "../src/features/prayer/prayer";

const CAIRO = { lat: 30.0444, lon: 31.2357, tz: "Africa/Cairo" };
const NOW = Date.UTC(2026, 11, 1, 22, 0, 0); // 2 Dec 2026, 00:00 in Cairo (UTC+2)
const on = { ...DEFAULTS, on: true };
const base = (over: Partial<BuildInput> = {}): BuildInput => ({ loc: CAIRO, method: 5, school: 0, tune: NO_TUNE, prefs: on, now: NOW, days: DAYS, l: 0, city: "القاهرة", ...over });
const cairoClock = (ms: number) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hour12: false }).format(ms);

test("schedules 60 days ahead: 5 adhan alerts a day, all in the future, strictly increasing, unique ids", () => {
  assert.equal(DAYS, 60);
  const items = buildItems(base());
  assert.equal(items.length, 60 * 5);
  assert.ok(items.every((i) => i.kind === "adhan" && i.at > NOW + 5000));
  for (let k = 1; k < items.length; k++) assert.ok(items[k].at > items[k - 1].at, `item ${k} is not after item ${k - 1}`);
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  // the last alert is on day 60 (31 January 2027), still ahead of the 7-day warning limit that the phone checks when an alert rings
  assert.ok(items.at(-1)!.at - NOW > 59 * 86400000);
});

test("a prayer that already passed today is not scheduled", () => {
  const noon = Date.UTC(2026, 11, 2, 11, 0, 0); // 13:00 Cairo: Fajr and Dhuhr (about 11:50) are past
  const items = buildItems(base({ now: noon, days: 1 }));
  assert.deepEqual(items.map((i) => cairoClock(i.at) > "13:00"), [true, true, true]); // Asr, Maghrib, Isha
  assert.equal(items.length, 3);
});

test("a prayer switched off gets no alert", () => {
  const items = buildItems(base({ prefs: { ...on, per: { ...on.per, Asr: false, Isha: false } }, days: 10 }));
  assert.equal(items.length, 10 * 3);
});

test("pre-prayer reminder: one per alert, exactly N minutes before it, quiet (no sound), own ids", () => {
  const items = buildItems(base({ prefs: { ...on, remind: 10 }, days: 5 }));
  const adhan = items.filter((i) => i.kind === "adhan"), rem = items.filter((i) => i.kind === "remind");
  assert.equal(adhan.length, 25); assert.equal(rem.length, 25);
  assert.ok(rem.every((r) => r.sound === ""));
  for (const r of rem) assert.ok(adhan.some((a) => a.at - r.at === 10 * 60000), "reminder without its adhan");
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
});

test("sound: Fajr gets the special Fajr adhan only with an adhan voice, the others use the chosen sound", () => {
  const a = buildItems(base({ days: 1 }));
  assert.equal(a[0].sound, "fajr"); assert.ok(a.slice(1).every((i) => i.sound === "muezzin1"));
  const b = buildItems(base({ prefs: { ...on, sound: "chime" }, days: 1 }));
  assert.ok(b.every((i) => i.sound === "chime"));
  const c = buildItems(base({ prefs: { ...on, fajr: false }, days: 1 }));
  assert.equal(c[0].sound, "muezzin1");
});

test("Al-Kahf reminder: only on Fridays, at the chosen time, also when adhan alerts are off", () => {
  const items = buildItems(base({ loc: null, prefs: { ...DEFAULTS, kahf: true, kahfTime: "09:30" } }));
  const fridays = Array.from({ length: DAYS }, (_, d) => new Date(2026, 11, 2 + d, 12)).filter((d) => d.getDay() === 5).length;
  assert.equal(items.length, fridays);
  assert.ok(items.every((i) => i.kind === "kahf" && cairoClock(i.at) === "09:30" && new Date(i.at).getUTCDay() === 5));
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
});

test("the user's minute adjustment is inside the scheduled time", () => {
  const plain = buildItems(base({ days: 3 })), tuned = buildItems(base({ days: 3, tune: { ...NO_TUNE, Fajr: 4, Maghrib: -3 } }));
  assert.equal(plain.length, tuned.length);
  plain.forEach((p, k) => {
    const name = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"][k % 5];
    const want = name === "Fajr" ? 4 : name === "Maghrib" ? -3 : 0;
    assert.equal(tuned[k].at - p.at, want * 60000, `${name} day ${Math.floor(k / 5)}`);
  });
});

test("across the DST change of 24 April 2026 the alert clock times follow Cairo's clock", () => {
  const items = buildItems(base({ now: Date.UTC(2026, 3, 20, 0, 0, 0), days: 8, from: new Date(2026, 3, 20, 12) }));
  const dhuhr = items.filter((_, k) => k % 5 === 1).map((i) => cairoClock(i.at));
  // 20-23 April: about 11:53, from 24 April: about 12:53
  assert.ok(dhuhr.slice(0, 4).every((t) => t.startsWith("11:5")), dhuhr.join(" "));
  assert.ok(dhuhr.slice(4).every((t) => t.startsWith("12:5")), dhuhr.join(" "));
});

test("normPrefs fills defaults and rejects bad saved values", () => {
  const p = normPrefs({ on: true, sound: "adhan2", remind: 7, kahfTime: "25:99" });
  assert.equal(p.sound, "muezzin1"); assert.equal(p.remind, 0); assert.equal(p.kahfTime, "09:00"); assert.equal(p.per.Fajr, true);
});
