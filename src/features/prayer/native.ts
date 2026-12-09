// Prayer alerts for the Android app. Times are calculated on the phone and handed to a small native part (NoorAdhan) that sets
// Android alarms. When one fires it plays the adhan itself, on the alarm audio stream if the user chose that, so it also
// sounds when the phone is on silent or vibrate. In the browser (web app) none of this runs: see PrayerAlert.tsx.
import { Capacitor, registerPlugin } from "@capacitor/core";
import { makeStore } from "../../shared/lib/store";
import { prayerStore } from "./prayer";
import { markPrayed, prayerLog, type Five } from "./log";
import dhikrPool from "../../data/dhikrPool.json";
import dailyPool from "../../data/dailyPool.json";
import { DAYS, buildItems, normPrefs, isAdhanVoice, text, LEADS, DHIKR_EVERY, windowOk, DEFAULTS, type AlertSound, type Item, type NativePrefs } from "./alertList";
export { LEADS, DHIKR_EVERY, normPrefs, isAdhanVoice, windowOk };
export type { AlertSound, NativePrefs };
import { cityLabel } from "./cities";

interface NoorAdhanPlugin {
  schedule(o: { items: Item[]; alarmStream: boolean }): Promise<{ count: number; exact: boolean; missed?: number; missedPrayer?: string; missedReminders?: number }>;
  cancelAll(): Promise<void>;
  test(o: { item: Item; alarmStream: boolean }): Promise<void>;
  stop(): Promise<void>;
  isPlaying(): Promise<{ playing: boolean }>;
  takePrayed(): Promise<{ items: { k: string; p: string }[] }>;
  setLogSnapshot(o: { json: string }): Promise<void>;
  takeRoute(): Promise<{ route: string }>;
  wipe(): Promise<void>;
  batteryState(): Promise<{ unrestricted: boolean }>;
  alarmVolume(): Promise<{ volume: number; max: number }>;
  openSoundSettings(): Promise<void>;
  openBattery(): Promise<void>;
  openAppSettings(): Promise<void>;
  setBrightness(o: { value: number }): Promise<void>;
  blockedChannels(): Promise<{ off: string[] }>;
  fireLog(): Promise<{ log: string }>;
}
const Native = registerPlugin<NoorAdhanPlugin>("NoorAdhan");

export const isNative = Capacitor.isNativePlatform();
export const nativePrefs = makeStore<Omit<Partial<NativePrefs>, "sound"> & { sound?: string }>("qk.native.alerts", DEFAULTS);
// The plugin object is wrapped on purpose: returning a Capacitor plugin straight from a promise makes JS call .then() on it, which it does not have
const plugin = async () => ({ LN: (await import("@capacitor/local-notifications")).LocalNotifications });
const lang = () => (localStorage.getItem("qk.lang") === "en" ? "en" : "ar");

export async function permissionState(): Promise<{ notifications: "granted" | "denied" | "prompt"; exact: boolean }> {
  const { LN } = await plugin();
  const n = (await LN.checkPermissions()).display;
  let exact = true;
  try { exact = (await LN.checkExactNotificationSetting()).exact_alarm === "granted"; } catch { /* older Android: no such setting */ }
  return { notifications: n === "granted" ? "granted" : n === "denied" ? "denied" : "prompt", exact };
}
export async function askNotifications(): Promise<boolean> { const { LN } = await plugin(); return (await LN.requestPermissions()).display === "granted"; }
export async function openExactSettings() { const { LN } = await plugin(); await LN.changeExactNotificationSetting(); }

/** An adhan that was due while the app was closed and never rang (the phone was off, or an OEM stopped the app). Kept until the user sees it. */
let missedAdhan: { n: number; prayer: string } | null = null;
/** Reminders that came due while the app was closed and never rang: the same "it sometimes does not ring" complaint. */
let missedReminders = 0;
export const missedAdhanNow = () => missedAdhan;
export const missedRemindersNow = () => missedReminders;
export const clearMissedAdhan = () => { missedAdhan = null; missedReminders = 0; };
/** The last attempt to put the alerts on the phone failed, so nothing is scheduled and the user has to be told. */
let scheduleFailed = false;
/** Replace every pending alert with the next DAYS days of adhan alerts, pre-prayer reminders and the Friday Al-Kahf reminder. */
export async function syncAlerts(): Promise<number> {
  if (!isNative) return 0;
  try {
    const { LN } = await plugin(), p = normPrefs(nativePrefs.get());
    pushLogSnapshot();
    // alerts made by earlier test builds went through the notification system; clear any that are left
    try { const pending = (await LN.getPending()).notifications.filter((n) => n.id < 1900000000); if (pending.length) await LN.cancel({ notifications: pending.map((n) => ({ id: n.id })) }); } catch { /* nothing pending */ }
    const s = prayerStore.get();
    const wantAdhan = p.on && !!s.loc;
    if (!wantAdhan && !p.kahf && !p.dhikr && !p.daily) { await Native.cancelAll().catch(() => {}); scheduleFailed = false; return 0; }
    const st = await permissionState();
    if (st.notifications !== "granted") { scheduleFailed = false; return 0; }
    const l = lang() === "ar" ? 0 : 1;
    const items = buildItems({ loc: wantAdhan ? s.loc : null, method: s.method, school: s.school, tune: s.tune, prefs: p, now: Date.now(), days: DAYS, l, dhikr: dhikrPool, daily: dailyPool,
      city: wantAdhan ? cityLabel(s.loc!, l === 0 ? "ar" : "en") ?? "" : "" });
    const r = await Native.schedule({ items, alarmStream: p.alarm });
    if (r.missed && r.missed > 0) missedAdhan = { n: r.missed, prayer: r.missedPrayer ?? "" };
    if (r.missedReminders && r.missedReminders > 0) missedReminders = r.missedReminders;
    scheduleFailed = false;
    return r.count;
  } catch {
    // nothing was put on the phone: say so, instead of the settings screen claiming the alerts are set
    scheduleFailed = true;
    return 0;
  }
}

/** One alert that fired on the phone: when it was due, when it actually fired, and what the phone was doing then. */
export type FireRow = { due: number; fired: number; kind: string; prayer: string; idle: boolean; screenOn: boolean };
/** Reads the phone's own log of the last alerts. Parsed here so the screen only draws rows; anything malformed is dropped. */
export function parseFireLog(raw: string): FireRow[] {
  return (raw || "").split("\n").map((l) => l.split("\t"))
    .filter((f) => f.length === 6 && /^\d+$/.test(f[0]) && /^\d+$/.test(f[1]))
    .map((f) => ({ due: Number(f[0]), fired: Number(f[1]), kind: f[2], prayer: f[3], idle: f[4] === "1", screenOn: f[5] === "1" }));
}
export async function fireLog(): Promise<FireRow[]> { return isNative ? parseFireLog((await Native.fireLog()).log) : []; }

/** Channels the user turned off in the phone settings. Kept so the screen can name them. */
let channelsOffIds: string[] = [];
export const channelsOffNow = () => channelsOffIds;
export async function channelsOff(): Promise<string[]> {
  if (!isNative) { channelsOffIds = []; return []; }
  try { channelsOffIds = (await Native.blockedChannels()).off ?? []; } catch { channelsOffIds = []; }
  return channelsOffIds;
}

/** What could stop the adhan from ringing on time. Empty list means all clear. */
export type Problem = "notifications" | "exact" | "volume" | "battery" | "schedule" | "missed" | "channels";
export async function alertProblems(): Promise<Problem[]> {
  if (!isNative) return [];
  const out: Problem[] = [];
  const p = normPrefs(nativePrefs.get());
  // exact alarms only matter to the adhan and its spoken reminder; the other alerts are ordinary notifications
  try { const st = await permissionState(); if (st.notifications !== "granted") out.push("notifications"); if (!st.exact && (p.on || p.pre || p.dhikr || p.daily || p.kahf)) out.push("exact"); } catch { /* unknown */ }
  // the adhan plays on the alarm stream: at volume 0 the phone looks fine but the adhan is silent
  if (p.on && p.alarm && (await alarmVolumeMuted())) out.push("volume");
  if (!(await batteryUnrestricted())) out.push("battery");
  if (scheduleFailed) out.push("schedule");
  if (missedAdhan || missedReminders > 0) out.push("missed");
  // a channel can be off while the app's own notification permission is granted, and then those alerts never appear
  if ((await channelsOff()).length) out.push("channels");
  return out;
}

/** A test alert 6 seconds from now with the chosen sound. It can be run again and again. */
export async function testAlert() {
  const p = normPrefs(nativePrefs.get()), l = lang() === "ar" ? 0 : 1, at = new Date(Date.now() + 6000);
  await Native.test({ item: { id: 1, at: at.getTime(), sound: p.sound, ...text(null, cityLabel(prayerStore.get().loc, l === 0 ? "ar" : "en") ?? "", at, l) }, alarmStream: p.alarm });
}
/** A dhikr reminder 6 seconds from now, with the chosen sound. */
export async function testDhikr() {
  const p = normPrefs(nativePrefs.get()), l = lang() === "ar" ? 0 : 1, at = new Date(Date.now() + 6000);
  await Native.test({ item: { id: 2, at: at.getTime(), sound: p.dhikrSound, kind: "dhikr", ...(p.dhikrSound === "spoken" ? { clip: 1 } : {}), title: l ? "Dhikr reminder" : "تذكير بالذكر", body: dhikrPool[0] }, alarmStream: false });
}
/** Copies the "Prayed" taps made in adhan notifications (kept on the phone while the app was closed) into the prayer log. */
export async function applyPrayedFromNotifications() {
  if (!isNative) return;
  try { for (const x of (await Native.takePrayed()).items) markPrayed(x.k, x.p as Five); } catch { /* nothing pending */ }
  pushLogSnapshot();
}

/** Mirrors the prayer log onto the phone, so the "did you pray" notification knows what is already logged while the app is closed. */
export function pushLogSnapshot() { if (isNative) Native.setLogSnapshot({ json: JSON.stringify(prayerLog.get()) }).catch(() => {}); }
/** A screen the phone side asked to open ("quran" or "qibla"), or "" if nowhere. */
export const takeRoute = () => Native.takeRoute().then((r) => r.route || "").catch(() => "");
export const stopAdhan = () => Native.stop().catch(() => {});
export const adhanPlaying = () => Native.isPlaying().then((r) => r.playing).catch(() => false);

export const batteryUnrestricted = () => Native.batteryState().then((r) => r.unrestricted).catch(() => false);
export const openBattery = () => Native.openBattery().catch(() => {});
/** True when the phone's alarm volume is at zero (the adhan would be silent). */
export const alarmVolumeMuted = () => Native.alarmVolume().then((r) => r.max > 0 && r.volume === 0).catch(() => false);
export const openSoundSettings = () => Native.openSoundSettings().catch(() => {});
export const openAppSettings = () => Native.openAppSettings().catch(() => {});

/** "Delete all my data" (Android): cancel the adhan alarm, forget the saved alert list and its preferences, remove every notification, and cancel the notifications made through the notification plugin. */
export async function wipeNativeAlerts() {
  if (!isNative) return;
  await Native.wipe().catch(() => {});
  try { const { LN } = await plugin(); const p = (await LN.getPending()).notifications; if (p.length) await LN.cancel({ notifications: p.map((n) => ({ id: n.id })) }); await LN.removeAllDeliveredNotifications(); } catch { /* nothing pending */ }
}

/** Sets this app window's brightness (0.05 to 1), or -1 to follow the phone again. */
export async function setNativeBrightness(value: number) {
  if (!isNative) return;
  try { await Native.setBrightness({ value }); } catch { /* old build without the method */ }
}
