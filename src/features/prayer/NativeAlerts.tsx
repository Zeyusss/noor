import { useEffect, useRef, useState } from "react";
import { useL } from "../../shared/components/SubPage";
import { btn } from "../more/ui";
import { FIVE } from "./log";
import { usePrayerStore } from "./prayer";
import { askNotifications, isAdhanVoice, isNative, nativePrefs, normPrefs, openExactSettings, permissionState, stopAdhan, syncAlerts, testAlert, type AlertSound } from "./native";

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
  const p = normPrefs(nativePrefs.use()), ps = usePrayerStore();
  const set = (v: Partial<typeof p>) => nativePrefs.set({ ...p, ...v });
  const [playing, setPlaying] = useState<string | null>(null);
  const au = useRef<HTMLAudioElement | null>(null);
  const stopPreview = () => { au.current?.pause(); au.current = null; setPlaying(null); };
  useEffect(() => stopPreview, []);
  // listen inside the app: one preview at a time, no need to leave the app or wait for a prayer time
  const preview = (id: string) => {
    if (playing === id) { stopPreview(); return; }
    stopPreview();
    const file = id === "system" ? null : id;
    if (!file) return;
    const a = new Audio(`${import.meta.env.BASE_URL}adhan/${file}.ogg`);
    a.onended = () => { if (au.current === a) stopPreview(); };
    a.onerror = () => { if (au.current === a) { stopPreview(); setMsg(L("تعذّر تشغيل الصوت.", "Could not play the sound.")); } };
    au.current = a; setPlaying(id); a.play().catch(() => { stopPreview(); setMsg(L("تعذّر تشغيل الصوت.", "Could not play the sound.")); });
  };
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
    set({ on: !p.on });
  };
  const sw = (on: boolean, label: string, onClick: () => void) => (
    <button type="button" role="switch" aria-checked={on} onClick={onClick} className="flex min-h-11 w-full items-center justify-between gap-3 py-1 text-sm text-ink">
      <span>{label}</span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-green" : "bg-muted/40"}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${on ? "end-0.5" : "start-0.5"}`} /></span>
    </button>
  );
  const sounds: [AlertSound, string, string][] = [
    ["muezzin1", L("مؤذن ١", "Muezzin 1"), L("هادئ وطويل", "Calm, long")],
    ["muezzin2", L("مؤذن ٢", "Muezzin 2"), L("صوت مختلف", "A different voice")],
    ["muezzin3", L("مؤذن ٣", "Muezzin 3"), L("قصير", "Short")],
    ["haram", L("الحرم المكي", "Makkah (Haram)"), L("تسجيل من المسجد الحرام", "Recorded at the Great Mosque")],
    ["chime", L("نغمة قصيرة", "Short chime"), L("من غير أذان", "No adhan")],
    ["system", L("صوت الإشعار العادي", "Default sound"), L("صوت تليفونك", "Your phone's sound")],
  ];
  return (
    <div className="card p-4">
      <p className="text-sm font-semibold text-ink">{L("أذان وتنبيه الصلاة (يشتغل والتطبيق مقفول)", "Adhan and prayer alerts (work when the app is closed)")}</p>
      <p className="text-xs text-muted">{L("المواقيت بتتحسب على تليفونك وبتتسجّل في منبّه أندرويد لمدة 30 يوم، وبتتجدد كل ما تفتح التطبيق.", "Times are calculated on your phone and set in Android's alarm system for 30 days. They refresh each time you open the app.")}</p>
      {!ps.loc && <p className="mt-2 text-xs text-brown">{L("اختار مدينتك الأول من الأعلى.", "Choose your city first (above).")}</p>}
      <div className="mt-2 divide-y divide-gold/20">
        {sw(p.on, L("تفعيل التنبيهات", "Turn on alerts"), toggleMain)}
        {p.on && FIVE.map((n) => <div key={n}>{sw(p.per[n], L(NAMES[n][0], NAMES[n][1]), () => set({ per: { ...p.per, [n]: !p.per[n] } }))}</div>)}
      </div>
      {p.on && (
        <>
          <p className="mt-3 text-xs font-semibold text-ink">{L("الصوت (دوس ▶ تسمع قبل ما تختار)", "Sound (press ▶ to listen before you choose)")}</p>
          <div className="mt-1 space-y-2" role="radiogroup">
            {sounds.map(([id, label, sub]) => (
              <div key={id} className={`flex items-center gap-2 rounded-xl border p-2 ${p.sound === id ? "border-brown bg-brown/5" : "border-gold/40"}`}>
                <button type="button" role="radio" aria-checked={p.sound === id} onClick={() => set({ sound: id })} className="flex min-h-11 flex-1 items-center gap-2 text-start">
                  <span className={`grid size-5 shrink-0 place-items-center rounded-full border ${p.sound === id ? "border-brown" : "border-gold/60"}`}>{p.sound === id && <span className="size-2.5 rounded-full bg-brown" />}</span>
                  <span><span className="block text-sm text-ink">{label}</span><span className="block text-xs text-muted">{sub}</span></span>
                </button>
                {id !== "system" && <button type="button" onClick={() => preview(id)} aria-label={(playing === id ? L("إيقاف ", "Stop ") : L("استماع ", "Listen ")) + label} className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/40 text-brown">{playing === id ? "■" : "▶"}</button>}
              </div>
            ))}
          </div>
          {isAdhanVoice(p.sound) && (
            <div className="mt-2">
              {sw(p.fajr, L("أذان الفجر بصوت خاص (فيه «الصلاة خير من النوم»)", "Special Fajr adhan (with “prayer is better than sleep”)"), () => { stopPreview(); set({ fajr: !p.fajr }); })}
              {p.fajr && <button type="button" onClick={() => preview("fajr")} className={`${btn} mt-1`}>{playing === "fajr" ? L("■ إيقاف", "■ Stop") : L("▶ اسمع أذان الفجر", "▶ Listen to the Fajr adhan")}</button>}
            </div>
          )}
          <div className="mt-2 border-t border-gold/20 pt-2">
            {sw(p.alarm, L("شغّل الأذان حتى لو التليفون صامت أو فايبريشن", "Play the adhan even on silent or vibrate"), () => set({ alarm: !p.alarm }))}
            <p className="text-xs text-muted">{L("بيشتغل بصوت المنبّه. لو صوت المنبّه صفر أو وضع عدم الإزعاج مقفل التنبيهات، مش هتسمعه. لو قفلتها بيتبع وضع الصامت.", "It plays at the alarm volume. If the alarm volume is zero or Do Not Disturb blocks alarms you will not hear it. Turned off, it follows the silent mode.")}</p>
          </div>
          {st && !st.exact && (
            <div className="mt-3 rounded-xl border border-gold/40 p-3">
              <p className="text-xs text-ink">{L("عشان الأذان يدخل في الدقيقة بالظبط لازم تسمح بـ \"المنبّهات والتذكيرات\". من غيرها أندرويد ممكن يأخّر التنبيه دقائق.", "For the adhan to ring on the exact minute, allow \"Alarms & reminders\". Without it Android may delay the alert by minutes.")}</p>
              <button type="button" onClick={() => openExactSettings().catch(() => {})} className={`${btn} mt-2`}>{L("السماح بالمنبّهات الدقيقة", "Allow exact alarms")}</button>
            </div>
          )}
          {st && st.exact && <p className="mt-3 text-xs text-green">{L("المنبّهات الدقيقة مسموحة.", "Exact alarms are allowed.")}</p>}
          <button type="button" onClick={() => { stopPreview(); testAlert().then(() => setMsg(L("هييجي تنبيه بعد 6 ثواني ويشتغل الصوت. تقدر تفضل في التطبيق أو تقفل الشاشة.", "The alert arrives in 6 seconds and the sound plays. Stay in the app or lock the screen.")), () => setMsg(L("تعذّر التجربة. تأكد إن الإشعارات مسموحة.", "Test failed. Check that notifications are allowed."))); }} className={`${btn} mt-3`}>{L("جرّب التنبيه بعد 6 ثواني (تقدر تكررها)", "Test the alert in 6 seconds (repeatable)")}</button>
          <button type="button" onClick={() => { stopAdhan(); stopPreview(); }} className={`${btn} mt-2`}>{L("إيقاف الأذان", "Stop the adhan")}</button>
        </>
      )}
      {msg && <p role="status" className="mt-2 text-xs text-brown">{msg}</p>}
      <p className="mt-3 text-xs text-muted">{lang === "ar" ? "لو بعض التنبيهات متأخرة: على بعض الهواتف (شاومي، أوبو، سامسونج) فعّل \"بدون قيود\" للبطارية من إعدادات التطبيق." : "If alerts are late on some phones (Xiaomi, Oppo, Samsung), set the app's battery use to \"Unrestricted\" in its Android settings."}</p>
    </div>
  );
}
