// Prayer alerts for the Android app. Times are calculated on the phone and handed to a small native part (NoorAdhan) that sets
// Android alarms. When one fires it plays the adhan itself, on the alarm audio stream if the user chose that, so it also
// sounds when the phone is on silent or vibrate. In the browser (web app) none of this runs: see PrayerAlert.tsx.
import { Capacitor, registerPlugin } from "@capacitor/core";
import { makeStore } from "../../shared/lib/store";
import { FIVE, type Five } from "./log";
import { prayerInstants, prayerStore } from "./prayer";
import { cityLabel } from "./cities";

interface Item { id: number; at: number; sound: string; title: string; body: string; kind?: "adhan" | "remind" | "kahf" }
interface NoorAdhanPlugin {
  schedule(o: { items: Item[]; alarmStream: boolean }): Promise<{ count: number; exact: boolean }>;
  cancelAll(): Promise<void>;
  test(o: { item: Item; alarmStream: boolean }): Promise<void>;
  stop(): Promise<void>;
  wipe(): Promise<void>;
  batteryState(): Promise<{ unrestricted: boolean }>;
  openBattery(): Promise<void>;
  openAppSettings(): Promise<void>;
}
const Native = registerPlugin<NoorAdhanPlugin>("NoorAdhan");

export const isNative = Capacitor.isNativePlatform();
export type AlertSound = "muezzin1" | "muezzin2" | "muezzin3" | "haram" | "chime" | "system";
export const LEADS = [0, 5, 10, 15, 30] as const;
export interface NativePrefs { on: boolean; per: Record<Five, boolean>; sound: AlertSound; fajr: boolean; alarm: boolean; remind: number; kahf: boolean; kahfTime: string }
const DEFAULTS: NativePrefs = { on: false, per: { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true }, sound: "muezzin1", fajr: true, alarm: true, remind: 0, kahf: false, kahfTime: "09:00" };
export const nativePrefs = makeStore<Omit<Partial<NativePrefs>, "sound"> & { sound?: string }>("qk.native.alerts", DEFAULTS);
/** Saved choices with defaults filled in. Earlier test builds saved "adhan" and "adhan2" as the sound name. */
export const normPrefs = (p: Omit<Partial<NativePrefs>, "sound"> & { sound?: string }): NativePrefs => {
  const legacy = p.sound === "adhan" || p.sound === "adhan2" ? "muezzin1" : p.sound;
  const ok = ["muezzin1", "muezzin2", "muezzin3", "haram", "chime", "system"].includes(legacy ?? "");
  return { on: !!p.on, per: { ...DEFAULTS.per, ...(p.per ?? {}) }, sound: (ok ? legacy : "muezzin1") as AlertSound, fajr: p.fajr ?? true, alarm: p.alarm ?? true,
    remind: (LEADS as readonly number[]).includes(p.remind as number) ? (p.remind as number) : 0, kahf: !!p.kahf,
    kahfTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(p.kahfTime ?? "") ? (p.kahfTime as string) : "09:00" };
};
export const isAdhanVoice = (s: AlertSound) => s === "muezzin1" || s === "muezzin2" || s === "muezzin3" || s === "haram";

const DAYS = 60; // scheduled ahead each time the app opens; the phone keeps them after a restart. The native part warns when under 7 days are left.
const NAMES: Record<Five, [string, string]> = { Fajr: ["الفجر", "Fajr"], Dhuhr: ["الظهر", "Dhuhr"], Asr: ["العصر", "Asr"], Maghrib: ["المغرب", "Maghrib"], Isha: ["العشاء", "Isha"] };
// The plugin object is wrapped on purpose: returning a Capacitor plugin straight from a promise makes JS call .then() on it, which it does not have
const plugin = async () => ({ LN: (await import("@capacitor/local-notifications")).LocalNotifications });
const lang = () => (localStorage.getItem("qk.lang") === "en" ? "en" : "ar");
const pad = (n: number) => String(n).padStart(2, "0");
const idFor = (d: Date, i: number) => Number(`${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`) * 10 + i;

function text(name: Five | null, city: string, at: Date, l: number) {
  const time = at.toLocaleTimeString(l ? "en" : "ar-EG", { hour: "numeric", minute: "2-digit" });
  const place = [city, time].filter(Boolean).join(" · ");
  return l
    ? { title: name ? `It is now time for the ${NAMES[name][1]} adhan` : "Noor adhan test", body: `${place} · May Allah accept from you` }
    : { title: name ? `حان الآن موعد أذان ${NAMES[name][0]}` : "تجربة أذان نور", body: `${place} · تقبل الله` };
}
const soundFor = (p: NativePrefs, name: Five | null) => (name === "Fajr" && p.fajr && isAdhanVoice(p.sound) ? "fajr" : p.sound);

export async function permissionState(): Promise<{ notifications: "granted" | "denied" | "prompt"; exact: boolean }> {
  const { LN } = await plugin();
  const n = (await LN.checkPermissions()).display;
  let exact = true;
  try { exact = (await LN.checkExactNotificationSetting()).exact_alarm === "granted"; } catch { /* older Android: no such setting */ }
  return { notifications: n === "granted" ? "granted" : n === "denied" ? "denied" : "prompt", exact };
}
export async function askNotifications(): Promise<boolean> { const { LN } = await plugin(); return (await LN.requestPermissions()).display === "granted"; }
export async function openExactSettings() { const { LN } = await plugin(); await LN.changeExactNotificationSetting(); }

function remindText(name: Five, city: string, at: Date, lead: number, l: number) {
  const time = at.toLocaleTimeString(l ? "en" : "ar-EG", { hour: "numeric", minute: "2-digit" });
  const body = [city, time].filter(Boolean).join(" · ");
  const n = l ? String(lead) : lead.toLocaleString("ar-EG");
  return l
    ? { title: `${NAMES[name][1]} adhan in ${n} minutes`, body }
    : { title: `بعد ${n} ${lead <= 10 ? "دقائق" : "دقيقة"}: أذان ${NAMES[name][0]}`, body };
}
const kahfText = (l: number) => (l
  ? { title: "Friday: Surat Al-Kahf", body: "Jumu'ah mubarak. It is time to read Surat Al-Kahf." }
  : { title: "الجمعة: سورة الكهف", body: "جمعة مباركة. حان وقت قراءة سورة الكهف." });

/** Replace every pending alert with the next DAYS days of adhan alerts, pre-prayer reminders and the Friday Al-Kahf reminder. */
export async function syncAlerts(): Promise<number> {
  if (!isNative) return 0;
  const { LN } = await plugin(), p = normPrefs(nativePrefs.get());
  // alerts made by earlier test builds went through the notification system; clear any that are left
  try { const pending = (await LN.getPending()).notifications.filter((n) => n.id < 1900000000); if (pending.length) await LN.cancel({ notifications: pending.map((n) => ({ id: n.id })) }); } catch { /* nothing pending */ }
  const s = prayerStore.get();
  const wantAdhan = p.on && !!s.loc;
  if (!wantAdhan && !p.kahf) { await Native.cancelAll().catch(() => {}); return 0; }
  const st = await permissionState();
  if (st.notifications !== "granted") return 0;
  const l = lang() === "ar" ? 0 : 1, now = Date.now(), items: Item[] = [];
  for (let d = 0; d < DAYS; d++) {
    const day = new Date(); day.setDate(day.getDate() + d);
    if (wantAdhan) {
      const inst = prayerInstants(s.loc!, s.method, day);
      for (let i = 0; i < FIVE.length; i++) {
        const name = FIVE[i], at = inst[name];
        if (!p.per[name]) continue;
        if (at.getTime() > now + 5000) items.push({ id: idFor(day, i), at: at.getTime(), sound: soundFor(p, name), kind: "adhan", ...text(name, cityLabel(s.loc!, l === 0 ? "ar" : "en") ?? "", at, l) });
        const r = at.getTime() - p.remind * 60000;
        if (p.remind > 0 && r > now + 5000) items.push({ id: idFor(day, i + 5), at: r, sound: "", kind: "remind", ...remindText(name, cityLabel(s.loc!, l === 0 ? "ar" : "en") ?? "", at, p.remind, l) });
      }
    }
    if (p.kahf && day.getDay() === 5) {
      const [hh, mm] = p.kahfTime.split(":").map(Number), at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hh, mm, 0, 0);
      if (at.getTime() > now + 5000) items.push({ id: 1500000000 + (day.getFullYear() * 10000 + (day.getMonth() + 1) * 100 + day.getDate() - 20000000), at: at.getTime(), sound: "", kind: "kahf", ...kahfText(l) });
    }
  }
  const r = await Native.schedule({ items, alarmStream: p.alarm });
  return r.count;
}

/** What could stop the adhan from ringing on time. Empty list means all clear. */
export type Problem = "notifications" | "exact" | "battery";
export async function alertProblems(): Promise<Problem[]> {
  if (!isNative) return [];
  const out: Problem[] = [];
  try { const st = await permissionState(); if (st.notifications !== "granted") out.push("notifications"); if (!st.exact) out.push("exact"); } catch { /* unknown */ }
  if (!(await batteryUnrestricted())) out.push("battery");
  return out;
}

/** A test alert 6 seconds from now with the chosen sound. It can be run again and again. */
export async function testAlert() {
  const p = normPrefs(nativePrefs.get()), l = lang() === "ar" ? 0 : 1, at = new Date(Date.now() + 6000);
  await Native.test({ item: { id: 1, at: at.getTime(), sound: p.sound, ...text(null, cityLabel(prayerStore.get().loc, l === 0 ? "ar" : "en") ?? "", at, l) }, alarmStream: p.alarm });
}
export const stopAdhan = () => Native.stop().catch(() => {});

export const batteryUnrestricted = () => Native.batteryState().then((r) => r.unrestricted).catch(() => false);
export const openBattery = () => Native.openBattery().catch(() => {});
export const openAppSettings = () => Native.openAppSettings().catch(() => {});

/** "Delete all my data" (Android): cancel the adhan alarm, forget the saved alert list and its preferences, remove every notification, and cancel the notifications made through the notification plugin. */
export async function wipeNativeAlerts() {
  if (!isNative) return;
  await Native.wipe().catch(() => {});
  try { const { LN } = await plugin(); const p = (await LN.getPending()).notifications; if (p.length) await LN.cancel({ notifications: p.map((n) => ({ id: n.id })) }); await LN.removeAllDeliveredNotifications(); } catch { /* nothing pending */ }
}
