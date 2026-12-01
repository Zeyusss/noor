// Prayer alerts for the Android app. Times are calculated on the phone and handed to Android's own alarm scheduler,
// so they ring when the app is closed. In the browser (web app) none of this runs: see PrayerAlert.tsx.
import { Capacitor } from "@capacitor/core";
import { makeStore } from "../../shared/lib/store";
import { FIVE, type Five } from "./log";
import { prayerInstants, prayerStore } from "./prayer";

export const isNative = Capacitor.isNativePlatform();
export type AlertSound = "adhan" | "adhan2" | "chime" | "system";
export interface NativePrefs { on: boolean; per: Record<Five, boolean>; sound: AlertSound }
export const nativePrefs = makeStore<NativePrefs>("qk.native.alerts", { on: false, per: { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true }, sound: "adhan" });

const DAYS = 30; // scheduled ahead each time the app opens; Android keeps them after a restart
const NAMES: Record<Five, [string, string]> = { Fajr: ["الفجر", "Fajr"], Dhuhr: ["الظهر", "Dhuhr"], Asr: ["العصر", "Asr"], Maghrib: ["المغرب", "Maghrib"], Isha: ["العشاء", "Isha"] };
// A channel's sound cannot change after it is created, so each sound has its own channel (a new id means a new sound file)
const CHANNELS: Record<AlertSound, { id: string; name: [string, string]; sound?: string }> = {
  adhan: { id: "adhan_v1", name: ["الأذان (مؤذن ١)", "Adhan (voice 1)"], sound: "adhan.ogg" },
  adhan2: { id: "adhan2_v1", name: ["الأذان (مؤذن ٢)", "Adhan (voice 2)"], sound: "adhan2.ogg" },
  chime: { id: "chime_v1", name: ["نغمة تنبيه قصيرة", "Short chime"], sound: "chime.ogg" },
  system: { id: "system_v1", name: ["صوت الإشعار العادي", "Default notification sound"] },
};
// The plugin object is wrapped on purpose: returning a Capacitor plugin straight from a promise makes JS call .then() on it, which it does not have
const plugin = async () => ({ LN: (await import("@capacitor/local-notifications")).LocalNotifications });
const lang = () => (localStorage.getItem("qk.lang") === "en" ? "en" : "ar");
const pad = (n: number) => String(n).padStart(2, "0");
const idFor = (d: Date, i: number) => Number(`${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`) * 10 + i;

async function ensureChannel(sound: AlertSound) {
  const { LN } = await plugin(), c = CHANNELS[sound], l = lang() === "ar" ? 0 : 1;
  await LN.createChannel({ id: c.id, name: c.name[l], description: l ? "Prayer time alerts" : "تنبيهات أوقات الصلاة", importance: 5, visibility: 1, vibration: true, ...(c.sound ? { sound: c.sound } : {}) });
}

export async function permissionState(): Promise<{ notifications: "granted" | "denied" | "prompt"; exact: boolean }> {
  const { LN } = await plugin();
  const n = (await LN.checkPermissions()).display;
  let exact = true;
  try { exact = (await LN.checkExactNotificationSetting()).exact_alarm === "granted"; } catch { /* older Android: no such setting */ }
  return { notifications: n === "granted" ? "granted" : n === "denied" ? "denied" : "prompt", exact };
}
export async function askNotifications(): Promise<boolean> { const { LN } = await plugin(); return (await LN.requestPermissions()).display === "granted"; }
export async function openExactSettings() { const { LN } = await plugin(); await LN.changeExactNotificationSetting(); }

/** Replace every pending alert with the next DAYS days of the enabled prayers. */
export async function syncAlerts(): Promise<number> {
  if (!isNative) return 0;
  const { LN } = await plugin(), p = nativePrefs.get();
  const pending = await LN.getPending();
  if (pending.notifications.length) await LN.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  const s = prayerStore.get();
  if (!p.on || !s.loc) return 0;
  const st = await permissionState();
  if (st.notifications !== "granted") return 0;
  await ensureChannel(p.sound);
  const ch = CHANNELS[p.sound].id, l = lang() === "ar" ? 0 : 1, now = Date.now(), list = [];
  for (let d = 0; d < DAYS; d++) {
    const day = new Date(); day.setDate(day.getDate() + d);
    const inst = prayerInstants(s.loc, s.method, day);
    for (let i = 0; i < FIVE.length; i++) {
      const name = FIVE[i], at = inst[name];
      if (!p.per[name] || at.getTime() <= now + 5000) continue;
      list.push({
        id: idFor(day, i), channelId: ch, smallIcon: "ic_stat_noor", iconColor: "#C79A4B", autoCancel: true,
        title: l ? `Time for ${NAMES[name][1]}` : `حان وقت صلاة ${NAMES[name][0]}`,
        body: [s.loc.city, at.toLocaleTimeString(l ? "en" : "ar-EG", { hour: "numeric", minute: "2-digit" })].filter(Boolean).join(" · "),
        schedule: { at, allowWhileIdle: true }, isExactNotification: st.exact,
      });
    }
  }
  if (list.length) await LN.schedule({ notifications: list });
  return list.length;
}

/** A test alert a few seconds from now, with the chosen sound. */
export async function testAlert() {
  const { LN } = await plugin(), p = nativePrefs.get(), l = lang() === "ar" ? 0 : 1;
  await ensureChannel(p.sound);
  await LN.schedule({ notifications: [{ id: 999999999, channelId: CHANNELS[p.sound].id, smallIcon: "ic_stat_noor", iconColor: "#C79A4B", title: l ? "Noor test alert" : "تجربة تنبيه نور", body: l ? "This is how the prayer alert sounds." : "كده هيكون صوت تنبيه الصلاة.", schedule: { at: new Date(Date.now() + 6000), allowWhileIdle: true }, isExactNotification: false }] });
}
