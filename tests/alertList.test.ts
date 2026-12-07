import { test } from "node:test";
import assert from "node:assert/strict";
import { buildItems, DAYS, DEFAULTS, normPrefs, windowOk, type BuildInput } from "../src/features/prayer/alertList";
import { NO_TUNE } from "../src/features/prayer/prayer";

const CAIRO = { lat: 30.0444, lon: 31.2357, tz: "Africa/Cairo" };
const NOW = Date.UTC(2026, 11, 1, 22, 0, 0); // 2 Dec 2026, 00:00 in Cairo (UTC+2)
const on = { ...DEFAULTS, on: true, ask: false, pre: false, kahf: false, dhikr: false, daily: false };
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

test("old plain pre-prayer reminder is gone: a saved remind value schedules nothing", () => {
  const items = buildItems(base({ prefs: { ...on, remind: 10 }, days: 5 }));
  assert.equal(items.filter((i) => i.kind === "remind").length, 0);
})

test("sound: Fajr gets the special Fajr adhan only with an adhan voice, the others use the chosen sound", () => {
  const a = buildItems(base({ days: 1 }));
  assert.equal(a[0].sound, "fajr-loud"); assert.ok(a.slice(1).every((i) => i.sound === "haram-loud"));
  const b = buildItems(base({ prefs: { ...on, sound: "chime" }, days: 1 }));
  assert.ok(b.every((i) => i.sound === "chime"));
  const c = buildItems(base({ prefs: { ...on, fajr: false }, days: 1 }));
  assert.equal(c[0].sound, "haram-loud");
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
  const p = normPrefs({ on: true, sound: "adhan2", remind: 7, kahfTime: "25:99", v: 3 });
  assert.equal(p.sound, "muezzin1"); assert.equal(p.remind, 0); assert.equal(p.kahfTime, "09:00"); assert.equal(p.per.Fajr, true);
});

test("dhikr reminder: every N minutes from 08:00 to 22:00 for 45 days, own kind and ids, texts rotate, off by default", () => {
  assert.equal(DEFAULTS.dhikr, true);
  assert.equal(buildItems(base({ dhikr: ["a", "b"] })).some((i) => i.kind === "dhikr"), false);
  const pool = ["a", "b", "c"];
  const items = buildItems(base({ prefs: { ...on, dhikr: true, dhikrEvery: 180, dhikrSound: "chime" }, dhikr: pool })).filter((i) => i.kind === "dhikr");
  // 08:00, 11:00, 14:00, 17:00, 20:00 each day; the first day starts at 00:00 Cairo so all 5 are ahead
  assert.equal(items.length, 45 * 5);
  assert.deepEqual(items.slice(0, 5).map((i) => cairoClock(i.at)), ["08:00", "11:00", "14:00", "17:00", "20:00"]);
  assert.ok(items.every((i) => i.sound === "chime" && pool.includes(i.body)));
  assert.deepEqual(items.slice(0, 4).map((i) => i.body), ["a", "b", "c", "a"]);
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  assert.ok(items.at(-1)!.at - NOW < 46 * 86400000);
});

test("dhikr reminder: slots that already passed today are dropped, and it works with the adhan switched off (no location)", () => {
  const noon = Date.UTC(2026, 11, 2, 10, 0, 0); // 12:00 Cairo
  const items = buildItems(base({ loc: null, now: noon, days: 1, prefs: { ...on, dhikr: true, dhikrEvery: 60 }, dhikr: ["x"] }));
  assert.equal(items.length, 10); // 13:00 ... 22:00
  assert.equal(cairoClock(items[0].at), "13:00"); assert.equal(cairoClock(items.at(-1)!.at), "22:00");
});

test("normPrefs: bad dhikr values fall back to every 60 minutes with the default (spoken) sound", () => {
  const p = normPrefs({ dhikr: true, dhikrEvery: 7, dhikrSound: "x" as never });
  assert.equal(p.dhikrEvery, 60); assert.equal(p.dhikrSound, "spoken"); assert.equal(p.dhikr, true);
});

test("louder voices: valid choice, and the Fajr adhan follows the louder file", () => {
  assert.equal(normPrefs({ sound: "haram-loud" }).sound, "haram-loud");
  const items = buildItems(base({ prefs: { ...on, sound: "muezzin1-loud", fajr: true }, days: 1 }));
  assert.equal(items[0].sound, "fajr-loud"); assert.equal(items[1].sound, "muezzin1-loud");
  const plain = buildItems(base({ prefs: { ...on, sound: "muezzin3" }, days: 1 }));
  assert.equal(plain[0].sound, "fajr"); assert.equal(plain[1].sound, "muezzin3");
});

test("dhikr window: user chosen start and end, bad windows fall back, both salawat forms are in the pool", async () => {
  const items = buildItems(base({ prefs: { ...on, dhikr: true, dhikrEvery: 60, dhikrFrom: "09:30", dhikrTo: "11:30" }, days: 1, dhikr: ["x"] })).filter((i) => i.kind === "dhikr");
  assert.deepEqual(items.map((i) => cairoClock(i.at)), ["09:30", "10:30", "11:30"]);
  assert.deepEqual([windowOk("08:00", "22:00"), windowOk("22:00", "08:00"), windowOk("10:00", "10:20"), windowOk("8:00", "22:00")], [true, false, false, false]);
  const p = normPrefs({ dhikrFrom: "22:00", dhikrTo: "08:00" });
  assert.equal(p.dhikrFrom, "08:00"); assert.equal(p.dhikrTo, "22:00");
  const pool = (await import("../src/data/dhikrPool.json")).default as string[];
  const bare = pool.map((x) => x.replace(/[\u064B-\u065F\u0670]/g, ""));
  assert.ok(bare.some((x) => x.includes("على نبينا محمد")) && bare.some((x) => x.includes("وبارك على سيدنا محمد")));
});

test("adhan alerts carry the prayer name (used by the Prayed button); other alerts do not", () => {
  const items = buildItems(base({ prefs: { ...on, remind: 10, kahf: true, dhikr: true }, days: 7, dhikr: ["x"] }));
  assert.deepEqual(items.filter((i) => i.kind === "adhan").slice(0, 5).map((i) => i.p), ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]);
  assert.ok(items.filter((i) => i.kind !== "adhan").every((i) => i.p === undefined));
});

test("spoken dhikr: each reminder carries the clip number of its own text; other sounds carry none", () => {
  const pool = ["a", "b", "c"];
  const sp = buildItems(base({ prefs: { ...on, dhikr: true, dhikrSound: "spoken" }, days: 1, dhikr: pool })).filter((i) => i.kind === "dhikr");
  assert.ok(sp.length >= 3);
  sp.forEach((it, n) => assert.equal(it.clip, (n % 3) + 1));
  assert.ok(sp.every((it) => it.body === pool[(it.clip as number) - 1]));
  const other = buildItems(base({ prefs: { ...on, dhikr: true, dhikrSound: "chime" }, days: 1, dhikr: pool })).filter((i) => i.kind === "dhikr");
  assert.ok(other.every((it) => it.clip === undefined));
  assert.equal(normPrefs({ dhikrSound: "spoken" }).dhikrSound, "spoken");
});

test("did-you-pray check: one 'ask' item 15 minutes after each adhan, none when off, and spoken dhikr is the default", () => {
  const on1 = buildItems(base({ prefs: { ...on, ask: true }, days: 1 }));
  const adhan = on1.filter((i) => i.kind === "adhan"), ask = on1.filter((i) => i.kind === "ask");
  assert.equal(ask.length, adhan.length);
  ask.forEach((a) => { const ad = adhan.find((x) => x.p === a.p)!; assert.equal(a.at, ad.at + 15 * 60000); assert.equal(a.ref, ad.at); });
  assert.equal(new Set(on1.map((i) => i.id)).size, on1.length);
  assert.equal(buildItems(base({ prefs: { ...on, ask: false }, days: 1 })).filter((i) => i.kind === "ask").length, 0);
  assert.equal(normPrefs({}).dhikrSound, "spoken");
  assert.equal(normPrefs({}).ask, true);
});

test("spoken heads-up: one 'pre' item 10 minutes before each adhan, with its own clip file; off when switched off", () => {
  const it = buildItems(base({ prefs: { ...on, pre: true }, days: 1 }));
  const adhan = it.filter((i) => i.kind === "adhan"), pre = it.filter((i) => i.kind === "pre");
  assert.equal(pre.length, adhan.length);
  pre.forEach((a) => { const ad = adhan.find((x) => x.p === a.p)!; assert.equal(a.at, ad.at - 10 * 60000); assert.equal(a.file, `pre/${(a.p as string).toLowerCase()}.ogg`); assert.equal(a.sound, "spoken"); });
  assert.equal(new Set(it.map((i) => i.id)).size, it.length);
  assert.equal(buildItems(base({ prefs: { ...on, pre: false }, days: 1 })).filter((i) => i.kind === "pre").length, 0);
});

test("defaults: Makkah loud adhan and spoken dhikr, also for saved choices from before (no version), a choice made later is kept", () => {
  assert.equal(DEFAULTS.sound, "haram-loud"); assert.equal(DEFAULTS.dhikrSound, "spoken");
  const old = normPrefs({ on: true, sound: "muezzin1", dhikrSound: "none" });
  assert.equal(old.sound, "haram-loud"); assert.equal(old.dhikrSound, "spoken");
  assert.equal(normPrefs({ sound: "muezzin1" }).sound, "haram-loud"); assert.equal(normPrefs({}).dhikrSound, "spoken");
  const mine = normPrefs({ v: 3, sound: "muezzin1", dhikrSound: "none" });
  assert.equal(mine.sound, "muezzin1"); assert.equal(mine.dhikrSound, "none");
  assert.equal(normPrefs({ v: 3, dhikrSound: "phone" }).dhikrSound, "phone");
});

test("one switch for the spoken heads-up (before) and the did-you-pray question (after)", () => {
  assert.equal(normPrefs({ v: 3, pre: false, ask: true }).ask, false);
  assert.equal(normPrefs({ v: 3, pre: true, ask: false }).ask, true);
  assert.equal(normPrefs({}).pre, true); assert.equal(normPrefs({}).ask, true);
});

test("daily messages: 08:00 and 00:00 each day, different texts on different days, fixed by the date, off by default", () => {
  const pool = { morning: [{ t: "a", src: "s1" }, { t: "b", src: "s2" }, { t: "c", src: "s3" }], night: [{ t: "x", src: "s4" }, { t: "y", src: "s5" }] };
  assert.equal(normPrefs({}).daily, true);
  assert.equal(buildItems(base({ prefs: { ...on, daily: false }, days: 3, daily: pool })).filter((i) => i.kind === "daily").length, 0);
  const it = buildItems(base({ prefs: { ...on, daily: true }, days: 3, daily: pool })).filter((i) => i.kind === "daily");
  assert.ok(it.length >= 5);
  assert.equal(new Set(it.map((i) => i.id)).size, it.length);
  const am = it.filter((i) => new Date(i.at).getHours() === 8), pm = it.filter((i) => new Date(i.at).getHours() === 0);
  assert.ok(am.length >= 2 && pm.length >= 2);
  assert.ok(am.every((i) => i.slot === "am") && pm.every((i) => i.slot === "pm"));
  assert.equal(new Set(am.map((i) => i.body)).size, am.length);
  const again = buildItems(base({ prefs: { ...on, daily: true }, days: 3, daily: pool })).filter((i) => i.kind === "daily");
  assert.deepEqual(again.map((i) => i.body), it.map((i) => i.body));
});

test("clock-time alerts carry the local date and minute of day the phone side needs after a time-zone change", () => {
  const prefs = { ...DEFAULTS, on: false, pre: false, ask: false, kahf: true, kahfTime: "09:30", dhikr: true, dhikrEvery: 60, dhikrSound: "chime" as const, daily: true };
  const items = buildItems(base({ prefs, dhikr: ["a"], daily: { morning: [{ t: "m", src: "s" }], night: [{ t: "n", src: "s" }] }, days: 20 }));
  const wall = items.filter((i) => i.kind === "daily" || i.kind === "dhikr" || i.kind === "kahf");
  assert.ok(wall.length > 0);
  for (const i of wall) {
    assert.ok(i.dy !== undefined && i.md !== undefined, `${i.kind} has no dy/md`);
    const [h, m] = cairoClock(i.at).split(":").map(Number);
    assert.equal(i.md, h * 60 + m, `${i.kind} minute of day`);
    // the phone rebuilds the instant from dy + md in the new zone; here (Cairo) it must give back exactly the same instant
    const d = i.dy!;
    assert.equal(new Date(Math.floor(d / 10000), Math.floor((d % 10000) / 100) - 1, d % 100, Math.floor(i.md! / 60), i.md! % 60).getTime(), i.at, `${i.kind} dy/md`);
  }
  // prayer alerts are real instants for the chosen city, so they carry no dy/md and are never moved
  assert.ok(buildItems(base({ days: 3 })).every((i) => i.dy === undefined && i.md === undefined));
});
