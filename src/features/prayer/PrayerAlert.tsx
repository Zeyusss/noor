import { useEffect, useRef, useState } from "react";
import { makeStore } from "../../shared/lib/store";
import { FIVE, dateKey } from "./log";
import { dayKey, ddmmyyyy, prayerStore, secondsNow, toMinutes } from "./prayer";
import { useL } from "../../shared/components/SubPage";

export const alertOn = makeStore<boolean>("qk.alert", false);
const NAMES = { Fajr: ["الفجر", "Fajr"], Dhuhr: ["الظهر", "Dhuhr"], Asr: ["العصر", "Asr"], Maghrib: ["المغرب", "Maghrib"], Isha: ["العشاء", "Isha"] } as const;

/** A soft two-note chime made with the Web Audio API (no audio file). */
export function chime() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    [660, 880].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f;
      const t0 = ctx.currentTime + i * 0.45;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.2);
      o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + 1.3);
    });
    setTimeout(() => ctx.close(), 2500);
  } catch { /* audio blocked */ }
}

/** Works only while the app is open: a web page cannot ring when it is closed. */
export default function PrayerAlert() {
  const { L } = useL();
  const on = alertOn.use();
  const [msg, setMsg] = useState<string | null>(null);
  const fired = useRef(new Set<string>());
  useEffect(() => {
    if (!on) return;
    const check = () => {
      const s = prayerStore.get();
      const day = s.loc ? s.days[dayKey(s.loc, s.method, ddmmyyyy(0))] : undefined;
      if (!day) return;
      const now = secondsNow(day.tz);
      for (const p of FIVE) {
        const at = toMinutes(day.timings[p]) * 60, k = `${dateKey()}-${p}`;
        if (now >= at && now < at + 60 && !fired.current.has(k)) {
          fired.current.add(k);
          setMsg(`${L("حان الآن وقت صلاة", "It is now time for")} ${L(NAMES[p][0], NAMES[p][1])}`);
          chime(); navigator.vibrate?.([200, 100, 200]);
          setTimeout(() => setMsg(null), 25000);
        }
      }
    };
    check(); const id = setInterval(() => { if (document.visibilityState === "visible") check(); }, 15000); return () => clearInterval(id);
  }, [on, L]);
  if (!msg) return null;
  return (
    <div role="alert" className="fixed inset-x-0 top-4 z-40 mx-auto flex w-[calc(100%-32px)] max-w-[398px] items-center gap-3 rounded-2xl bg-brown px-4 py-3 text-[#f7ead2] shadow-card" style={{ border: "1px solid var(--gold)" }}>
      <span className="flex-1 text-sm font-bold">{msg}</span>
      <button onClick={() => setMsg(null)} className="text-sm text-[#f0c874]">{L("حسنًا", "OK")}</button>
    </div>
  );
}
