import { Capacitor, registerPlugin } from "@capacitor/core";
import { ayahService } from "../quran/quranService";
import { DUA_REFS } from "../more/lib/duas";
import { prayerInstants, prayerStore } from "../prayer/prayer";

/** The small Android part that draws the home-screen widgets (see NoorWidgetPlugin.java). Only exists inside the Android app. */
interface NoorWidgetPlugin {
  setData(o: { lang: string; city: string; prayers: { k: string; at: number }[]; duas: { day: number; text: string; ref: string }[] }): Promise<void>;
  setPlayback(o: { active: boolean; playing: boolean; title: string; artist: string }): Promise<void>;
  pin(o: { kind: "main" | "strip" }): Promise<{ supported: boolean; requested: boolean; providers?: number }>;
}
const Native = registerPlugin<NoorWidgetPlugin>("NoorWidget");
export const widgetAvailable = Capacitor.isNativePlatform();

const nfAr = (n: number) => n.toLocaleString("ar-EG");

/** Saves the next 8 days of prayer times and the next 7 supplications on the phone, so the widgets work with no internet and with the app closed. */
export async function syncWidget() {
  if (!widgetAvailable) return;
  const s = prayerStore.get(); if (!s.loc) return;
  const lang = localStorage.getItem("qk.lang") === "en" ? "en" : "ar";
  const prayers: { k: string; at: number }[] = [];
  const now = new Date();
  for (let i = -1; i < 8; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const t = prayerInstants(s.loc, s.method, d);
    for (const k of ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const) prayers.push({ k, at: t[k].getTime() });
  }
  const day0 = Math.floor(Date.now() / 864e5);
  const duas: { day: number; text: string; ref: string }[] = [];
  for (let i = 0; i < 7; i++) {
    const [su, ay] = DUA_REFS[(day0 + i) % DUA_REFS.length];
    try {
      const x = await ayahService.getAyahRef(su, ay);
      duas.push({ day: day0 + i, text: x.text, ref: `${x.surah.name} · ${nfAr(x.numberInSurah)}` });
    } catch { /* offline and not saved yet: the widget shows its own hint for that day */ }
  }
  await Native.setData({ lang, city: s.loc.city ?? "", prayers, duas });
}

export async function syncPlayback(o: { active: boolean; playing: boolean; title: string; artist: string }) {
  if (widgetAvailable) await Native.setPlayback(o).catch(() => {});
}

/** Asks the launcher to pin a widget. Android shows its own confirmation; not every launcher supports it. */
export async function pinWidget(kind: "main" | "strip") {
  if (!widgetAvailable) return { supported: false, requested: false };
  try { return await Native.pin({ kind }); } catch { return { supported: false, requested: false }; }
}
