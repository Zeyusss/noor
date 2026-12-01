import { useEffect, useRef, useState } from "react";
import { useL } from "../../shared/components/SubPage";
import { btn } from "../more/ui";
import { FIVE } from "./log";
import { usePrayerStore } from "./prayer";
import { askNotifications, isNative, nativePrefs, openExactSettings, permissionState, syncAlerts, testAlert, type AlertSound } from "./native";

/** Keeps the phone's scheduled alerts in step with the saved place, method and choices. Renders nothing. */
export function NativeAlertSync() {
  const ps = usePrayerStore(), prefs = nativePrefs.use();
  const key = `${ps.loc?.lat},${ps.loc?.lon},${ps.method},${ps.school},${JSON.stringify(prefs)}`;
  const timer = useRef<number>(0);
  useEffect(() => {
    if (!isNative) return;
    const run = () => { clearTimeout(timer.current); timer.current = window.setTimeout(() => { syncAlerts().catch(() => {}); }, 1500); };
    run();
    const vis = () => { if (document.visibilityState === "visible") run(); };
    document.addEventListener("visibilitychange", vis);
    return () => { document.removeEventListener("visibilitychange", vis); clearTimeout(timer.current); };
  }, [key]);
  return null;
}

const NAMES = { Fajr: ["الفجر", "Fajr"], Dhuhr: ["الظهر", "Dhuhr"], Asr: ["العصر", "Asr"], Maghrib: ["المغرب", "Maghrib"], Isha: ["العشاء", "Isha"] } as const;

/** Settings card for the Android app: master switch, one switch per prayer, sound, permissions. */
export default function NativeAlerts() {
  const { L, lang } = useL();
  const p = nativePrefs.use(), ps = usePrayerStore();
  const [st, setSt] = useState<{ notifications: string; exact: boolean } | null>(null);
  const [msg, setMsg] = useState("");
  const refresh = () => permissionState().then(setSt).catch(() => {});
  useEffect(() => { refresh(); const v = () => document.visibilityState === "visible" && refresh(); document.addEventListener("visibilitychange", v); return () => document.removeEventListener("visibilitychange", v); }, []);

  const toggleMain = async () => {
    if (!p.on) {
      const ok = await askNotifications();
      await refresh();
      if (!ok) { setMsg(L("الإشعارات مقفولة للتطبيق. فعّلها من إعدادات الأندرويد > التطبيقات > نور > الإشعارات.", "Notifications are off for the app. Turn them on in Android Settings > Apps > Noor > Notifications.")); return; }
      setMsg("");
    }
    nativePrefs.set({ ...p, on: !p.on });
  };
  const sw = (on: boolean, label: string, onClick: () => void) => (
    <button type="button" role="switch" aria-checked={on} onClick={onClick} className="flex min-h-11 w-full items-center justify-between gap-3 py-1 text-sm text-ink">
      <span>{label}</span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-green" : "bg-muted/40"}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${on ? "end-0.5" : "start-0.5"}`} /></span>
    </button>
  );
  const sounds: [AlertSound, string][] = [["adhan", L("أذان: مؤذن ١ (طويل)", "Adhan: voice 1 (long)")], ["adhan2", L("أذان: مؤذن ٢ (قصير)", "Adhan: voice 2 (short)")], ["chime", L("نغمة قصيرة", "Short chime")], ["system", L("صوت الإشعار العادي", "Default sound")]];
  return (
    <div className="card p-4">
      <p className="text-sm font-semibold text-ink">{L("أذان وتنبيه الصلاة (يشتغل والتطبيق مقفول)", "Adhan and prayer alerts (work when the app is closed)")}</p>
      <p className="text-xs text-muted">{L("المواقيت بتتحسب على تليفونك وبتتسجّل في منبّه أندرويد لمدة 30 يوم، وبتتجدد كل ما تفتح التطبيق.", "Times are calculated on your phone and set in Android's alarm system for 30 days. They refresh each time you open the app.")}</p>
      {!ps.loc && <p className="mt-2 text-xs text-brown">{L("اختار مدينتك الأول من الأعلى.", "Choose your city first (above).")}</p>}
      <div className="mt-2 divide-y divide-gold/20">
        {sw(p.on, L("تفعيل التنبيهات", "Turn on alerts"), toggleMain)}
        {p.on && FIVE.map((n) => <div key={n}>{sw(p.per[n], L(NAMES[n][0], NAMES[n][1]), () => nativePrefs.set({ ...p, per: { ...p.per, [n]: !p.per[n] } }))}</div>)}
      </div>
      {p.on && (
        <>
          <p className="mt-3 text-xs font-semibold text-ink">{L("الصوت", "Sound")}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {sounds.map(([id, label]) => <button key={id} type="button" aria-pressed={p.sound === id} onClick={() => nativePrefs.set({ ...p, sound: id })} className={`min-h-11 rounded-full border px-4 text-sm ${p.sound === id ? "border-brown bg-brown text-white" : "border-gold/40 bg-card text-ink"}`}>{label}</button>)}
          </div>
          {st && !st.exact && (
            <div className="mt-3 rounded-xl border border-gold/40 p-3">
              <p className="text-xs text-ink">{L("عشان الأذان يدخل في الدقيقة بالظبط لازم تسمح بـ \"المنبّهات والتذكيرات\". من غيرها أندرويد ممكن يأخّر التنبيه دقائق.", "For the adhan to ring on the exact minute, allow \"Alarms & reminders\". Without it Android may delay the alert by minutes.")}</p>
              <button type="button" onClick={() => openExactSettings().catch(() => {})} className={`${btn} mt-2`}>{L("السماح بالمنبّهات الدقيقة", "Allow exact alarms")}</button>
            </div>
          )}
          {st && st.exact && <p className="mt-3 text-xs text-green">{L("المنبّهات الدقيقة مسموحة.", "Exact alarms are allowed.")}</p>}
          <button type="button" onClick={() => { testAlert().then(() => setMsg(L("هييجي تنبيه بعد ثواني. اقفل الشاشة أو اخرج من التطبيق وانتظر.", "An alert will arrive in a few seconds. Lock the screen or leave the app and wait.")), () => setMsg(L("تعذّر التجربة. تأكد إن الإشعارات مسموحة.", "Test failed. Check that notifications are allowed."))); }} className={`${btn} mt-3`}>{L("جرّب التنبيه بعد 6 ثواني", "Test the alert in 6 seconds")}</button>
        </>
      )}
      {msg && <p role="status" className="mt-2 text-xs text-brown">{msg}</p>}
      <p className="mt-3 text-xs text-muted">{lang === "ar" ? "لو بعض التنبيهات متأخرة: على بعض الهواتف (شاومي، أوبو، سامسونج) فعّل \"بدون قيود\" للبطارية من إعدادات التطبيق." : "If alerts are late on some phones (Xiaomi, Oppo, Samsung), set the app's battery use to \"Unrestricted\" in its Android settings."}</p>
    </div>
  );
}
