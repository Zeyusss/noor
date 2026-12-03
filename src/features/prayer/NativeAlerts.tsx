import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Problem } from "./native";
import { useL } from "../../shared/components/SubPage";
import { btn } from "../more/ui";
import { Collapsible, Row, Section, Switch } from "../more/settingsUi";
import { FIVE } from "./log";
import { usePrayerStore } from "./prayer";
import { applyPrayedFromNotifications, DHIKR_EVERY, fullscreenAllowed, LEADS, openFullscreenSettings, takeRoute, windowOk, alertProblems, openBattery, openAppSettings, askNotifications, isAdhanVoice, isNative, nativePrefs, normPrefs, openExactSettings, permissionState, stopAdhan, syncAlerts, testAlert, testDhikr, type AlertSound } from "./native";

/** Keeps the phone's scheduled alerts in step with the saved place, method and choices. Renders nothing. */
export function NativeAlertSync() {
  const ps = usePrayerStore(), prefs = nativePrefs.use();
  const nav = useNavigate();
  const key = `${ps.loc?.lat},${ps.loc?.lon},${ps.method},${ps.school},${JSON.stringify(ps.tune)},${JSON.stringify(prefs)}`;
  const timer = useRef<number>(0);
  useEffect(() => {
    if (!isNative) return;
    const run = () => { applyPrayedFromNotifications(); takeRoute().then((r) => { if (r) nav("/" + r); }); clearTimeout(timer.current); timer.current = window.setTimeout(() => { syncAlerts().catch(() => {}); }, 1500); };
    run();
    const vis = () => { if (document.visibilityState === "visible") run(); };
    document.addEventListener("visibilitychange", vis);
    return () => { document.removeEventListener("visibilitychange", vis); clearTimeout(timer.current); };
  }, [key, nav]);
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
      if (!ok) { setMsg(L("الإشعارات مغلقة للتطبيق. فعّلها من إعدادات الأندرويد > التطبيقات > نور > الإشعارات.", "Notifications are off for the app. Turn them on in Android Settings > Apps > Noor > Notifications.")); return; }
      setMsg("");
    }
    set({ on: !p.on });
  };
  // the full-screen adhan screen: check Android's permission when it is on (Android 14+ asks for it in system settings)
  const [fsOk, setFsOk] = useState(true);
  useEffect(() => {
    if (!isNative || !p.fullscreen) return;
    const run = () => fullscreenAllowed().then(setFsOk);
    run();
    const v = () => { if (document.visibilityState === "visible") run(); };
    document.addEventListener("visibilitychange", v);
    return () => document.removeEventListener("visibilitychange", v);
  }, [p.fullscreen]);
  const toggleFullscreen = async () => {
    const next = !p.fullscreen;
    set({ fullscreen: next });
    if (next) setFsOk(await fullscreenAllowed());
  };
  const sw = (on: boolean, label: string, onClick: () => void, hint?: string) => <Switch on={on} label={label} hint={hint} onClick={onClick} />;
  const sounds: [AlertSound, string, string][] = [
    ["muezzin1", L("مؤذن ١", "Muezzin 1"), L("هادئ وطويل", "Calm, long")],
    ["muezzin2", L("مؤذن ٢", "Muezzin 2"), L("صوت مختلف", "A different voice")],
    ["muezzin3", L("مؤذن ٣", "Muezzin 3"), L("قصير", "Short")],
    ["haram", L("الحرم المكي", "Makkah (Haram)"), L("تسجيل من المسجد الحرام", "Recorded at the Great Mosque")],
    ["muezzin1-loud", L("مؤذن ١ (صوت أعلى)", "Muezzin 1 (louder)"), L("نفس التسجيل بصوت أعلى", "Same recording, louder")],
    ["muezzin3-loud", L("مؤذن ٣ (صوت أعلى)", "Muezzin 3 (louder)"), L("نفس التسجيل بصوت أعلى", "Same recording, louder")],
    ["haram-loud", L("الحرم المكي (صوت أعلى)", "Makkah (louder)"), L("نفس التسجيل بصوت أعلى", "Same recording, louder")],
    ["chime", L("نغمة قصيرة", "Short chime"), L("من غير أذان", "No adhan")],
    ["system", L("صوت الإشعار العادي", "Default sound"), L("صوت هاتفك", "Your phone's sound")],
  ];
  const cur = sounds.find((x) => x[0] === p.sound);
  const sectionTitle = L("الأذان والتنبيهات", "Adhan and alerts");
  return (
    <>
    <Section title={sectionTitle} hint={L("يعمل حتى والتطبيق مغلق. تُسجَّل المواقيت في منبّه أندرويد لمدة 60 يومًا، وتتجدد كلما فتحت التطبيق. إذا بقي أقل من 7 أيام يصلك إشعار هادئ لتفتح التطبيق.", "Works when the app is closed. Times are set in Android's alarm system for 60 days and refresh each time you open the app. If less than 7 days are left you get a quiet notification to open the app.")}>
      {st && st.notifications === "denied" && <Row><p className="text-xs text-gold-dark">{L("الإشعارات مغلقة للتطبيق، لذلك لن يُرفع الأذان.", "Notifications are off for the app, so the adhan will not ring.")}</p><button type="button" onClick={() => openAppSettings()} className={`${btn} mt-2`}>{L("افتح إعدادات التطبيق", "Open app settings")}</button></Row>}
      {!ps.loc && <Row><p className="text-xs text-brown">{L("اختر مدينتك أولًا من الأعلى.", "Choose your city first (above).")}</p></Row>}
      {sw(p.on, L("تفعيل تنبيهات الصلاة", "Prayer alerts"), toggleMain)}
      {p.on && (
        <>
          <Row>
            <p className="text-sm font-semibold text-ink">{L("الصلوات", "Prayers")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {FIVE.map((n) => <button key={n} type="button" aria-pressed={p.per[n]} onClick={() => set({ per: { ...p.per, [n]: !p.per[n] } })} className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${p.per[n] ? "border-brown bg-brown text-white" : "border-gold/40 text-muted"}`}>{L(NAMES[n][0], NAMES[n][1])}</button>)}
            </div>
          </Row>
          <Row>
            <p className="text-sm font-semibold text-ink">{L("تنبيه قبل الصلاة", "Reminder before the prayer")}</p>
            <p className="mt-0.5 text-xs text-muted">{L("إشعار هادئ بصوت إشعارات هاتفك (يحترم وضع الصامت) قبل الأذان بالمدة التي تختارها. ويتبع الصلوات المختارة بالأعلى.", "A quiet notification with your phone's own sound (it follows silent mode), ahead of the adhan. It follows the prayers chosen above.")}</p>
            <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={L("تنبيه قبل الصلاة", "Reminder before the prayer")}>
              {LEADS.map((n) => <button key={n} type="button" role="radio" aria-checked={p.remind === n} onClick={() => set({ remind: n })} className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${p.remind === n ? "border-brown bg-brown text-white" : "border-gold/50 text-brown"}`}>{n === 0 ? L("إيقاف", "Off") : lang === "ar" ? `${n.toLocaleString("ar-EG")} د` : `${n} min`}</button>)}
            </div>
          </Row>
          <Row>
            <p className="text-sm font-semibold text-ink">{L("تنبيه منطوق قبل الأذان", "Spoken heads-up before the adhan")}</p>
            <p className="mt-0.5 text-xs text-muted">{L("قبل كل أذان بعشر دقائق يصلك إشعار بصوت منطوق: «باقي على صلاة كذا عشر دقائق». الصوت مولّد بالذكاء الاصطناعي ويحترم وضع الصامت.", "Ten minutes before each adhan a notification speaks: \"ten minutes left until the prayer\". The voice is AI-generated and respects silent mode.")}</p>
            <div className="mt-2"><Switch on={p.pre} label={L("تنبيه قبل الأذان بعشر دقائق", "Heads-up 10 minutes before")} onClick={() => set({ pre: !p.pre })} /></div>
          </Row>
          <Row>
            <p className="text-sm font-semibold text-ink">{L("سؤال بعد الأذان", "Did-you-pray check")}</p>
            <p className="mt-0.5 text-xs text-muted">{L("بعد الأذان بـ ١٥ دقيقة يصلك إشعار خفيف: صليت ولا لا؟ ولا يظهر لو سجّلت الصلاة قبله.", "15 minutes after the adhan a light notification asks whether you prayed. It does not appear if you already logged the prayer.")}</p>
            <div className="mt-2"><Switch on={p.ask} label={L("سؤال «صليت؟»", "Did-you-pray check")} onClick={() => set({ ask: !p.ask })} /></div>
          </Row>
          <Collapsible title={L("صوت الأذان", "Adhan voice")} summary={cur ? cur[1] : ""} defaultOpen>
            <div className="space-y-2 p-3" role="radiogroup">
              {sounds.map(([id, label, sub]) => (
                <div key={id} className={`flex items-center gap-2 rounded-xl border p-1.5 ${p.sound === id ? "border-brown bg-brown/5" : "border-gold/30"}`}>
                  <button type="button" role="radio" aria-checked={p.sound === id} onClick={() => set({ sound: id })} className="flex min-h-11 flex-1 items-center gap-3 px-2 text-start">
                    <span className={`grid size-5 shrink-0 place-items-center rounded-full border ${p.sound === id ? "border-brown" : "border-gold/60"}`}>{p.sound === id && <span className="size-2.5 rounded-full bg-brown" />}</span>
                    <span><span className="block text-sm font-semibold text-ink">{label}</span><span className="block text-xs text-muted">{sub}</span></span>
                  </button>
                  {id !== "system" && <button type="button" onClick={() => preview(id)} aria-label={(playing === id ? L("إيقاف ", "Stop ") : L("استماع ", "Listen ")) + label} className="grid size-11 shrink-0 place-items-center rounded-full border border-gold/40 text-brown">{playing === id ? "■" : "▶"}</button>}
                </div>
              ))}
            </div>
            {isAdhanVoice(p.sound) && (
              <div className="border-t border-gold/20">
                {sw(p.fajr, L("أذان فجر خاص", "Special Fajr adhan"), () => { stopPreview(); set({ fajr: !p.fajr }); }, L("فيه «الصلاة خير من النوم»", "With “prayer is better than sleep”"))}
                {p.fajr && <div className="px-4 pb-3"><button type="button" onClick={() => preview(p.sound.endsWith("-loud") ? "fajr-loud" : "fajr")} className="min-h-11 rounded-full border border-brown px-4 text-sm font-semibold text-brown">{playing === "fajr" || playing === "fajr-loud" ? L("■ إيقاف", "■ Stop") : L("▶ استمع إلى أذان الفجر", "▶ Listen to the Fajr adhan")}</button></div>}
              </div>
            )}
          </Collapsible>
          {sw(p.alarm, L("شغّل الأذان حتى في وضع الصامت أو الاهتزاز", "Play even on silent or vibrate"), () => set({ alarm: !p.alarm }), L("يعمل بصوت المنبّه. إذا كان صوت المنبّه صفرًا أو كان «عدم الإزعاج» يمنع المنبّهات فلن تسمعه. لإيقاف الأذان استخدم زر «إيقاف» في الإشعار أو داخل التطبيق.", "Plays at the alarm volume. If the alarm volume is zero or Do Not Disturb blocks alarms, you will not hear it. To stop the adhan use the Stop button in the notification or inside the app."))}
          {sw(p.fullscreen, L("شاشة الأذان الكاملة", "Full-screen adhan screen"), toggleFullscreen, L("وقت الأذان تظهر شاشة كاملة فوق شاشة القفل: اسم الصلاة ووقتها، زر «صليت»، متابعة الأسبوع، واختصارا المصحف والقبلة. على أندرويد ١٤ وأحدث يطلب النظام إذنًا تمنحه بنفسك من الإعدادات. معطّلة افتراضيًا.", "At adhan time a full screen appears over the lock screen: the prayer name and time, a Prayed button, the week tracker, and Quran and Qibla shortcuts. On Android 14+ the system asks you to grant a permission yourself. Off by default."))}
          {p.fullscreen && !fsOk && (
            <Row>
              <p className="text-xs text-ink">{L("أندرويد لم يسمح بعد بالشاشة الكاملة لنور. افتح الإعدادات وامنح الإذن بنفسك.", "Android has not allowed Noor's full screen yet. Open settings and grant it yourself.")}</p>
              <button type="button" onClick={() => openFullscreenSettings()} className={`${btn} mt-2`}>{L("فتح إعدادات الشاشة الكاملة", "Open full-screen settings")}</button>
            </Row>
          )}
          <Row>
            {st && !st.exact && (
              <div className="mb-3 rounded-xl border border-gold/40 p-3">
                <p className="text-xs text-ink">{L("لكي يصدر الأذان في الدقيقة المحددة يلزم السماح بـ \"المنبّهات والتذكيرات\". بدونها قد يؤخر أندرويد التنبيه بضع دقائق.", "For the adhan to ring on the exact minute, allow \"Alarms & reminders\". Without it Android may delay the alert by minutes.")}</p>
                <button type="button" onClick={() => openExactSettings().catch(() => {})} className={`${btn} mt-2`}>{L("السماح بالمنبّهات الدقيقة", "Allow exact alarms")}</button>
              </div>
            )}
            {st && st.exact && <p className="mb-3 text-xs text-green">{L("✓ المنبّهات الدقيقة مسموحة.", "✓ Exact alarms are allowed.")}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { stopPreview(); testAlert().then(() => setMsg(L("سيصلك تنبيه بعد 6 ثوانٍ ويعمل الصوت. يمكنك البقاء في التطبيق أو إغلاق الشاشة.", "The alert arrives in 6 seconds and the sound plays. Stay in the app or lock the screen.")), () => setMsg(L("تعذّر التجربة. تأكد من أن الإشعارات مسموحة.", "Test failed. Check that notifications are allowed."))); }} className={btn}>{L("جرّب بعد 6 ثوانٍ", "Test in 6 seconds")}</button>
              <button type="button" onClick={() => { stopAdhan(); stopPreview(); }} className="min-h-11 rounded-full border border-brown px-5 text-sm font-semibold text-brown">{L("إيقاف الأذان", "Stop the adhan")}</button>
            </div>
            {msg && <p role="status" className="mt-2 text-xs text-brown">{msg}</p>}
            <div className="mt-3">
              <Collapsible title={L("الأذان بيتأخر أو مش بيشتغل؟ إعدادات البطارية", "Adhan late or silent? Battery settings")}>
                <div className="space-y-2 px-4 pb-3 text-xs leading-6 text-ink">
                  <p>{L("بعض الهواتف توقف التطبيقات في الخلفية لتوفير البطارية، فيتأخر الأذان أو لا يصدر. اجعل بطارية نور «بدون قيود» وفعّل التشغيل التلقائي. أسماء القوائم تختلف قليلًا حسب إصدار النظام.", "Some phones stop background apps to save battery, so the adhan can be late or silent. Set Noor's battery use to Unrestricted and allow auto-start. Menu names vary a little by system version.")}</p>
                  <p><b>{L("سامسونج:", "Samsung:")}</b> {L("الإعدادات ← التطبيقات ← نور ← البطارية ← «غير مقيّد». وفي «العناية بالجهاز ← البطارية ← حدود استخدام الخلفية» تأكد أن نور ليس ضمن «التطبيقات النائمة».", "Settings > Apps > Noor > Battery > Unrestricted. Under Device care > Battery > Background usage limits, make sure Noor is not in Sleeping apps.")}</p>
                  <p><b>{L("شاومي (MIUI / HyperOS):", "Xiaomi (MIUI / HyperOS):")}</b> {L("الإعدادات ← التطبيقات ← إدارة التطبيقات ← نور ← «التشغيل التلقائي» (Autostart) شغّله، ثم «توفير البطارية» ← «بدون قيود».", "Settings > Apps > Manage apps > Noor > turn on Autostart, then Battery saver > No restrictions.")}</p>
                  <p><b>{L("أوبو / ريلمي (ColorOS):", "Oppo / Realme (ColorOS):")}</b> {L("الإعدادات ← التطبيقات ← إدارة التطبيقات ← نور ← استخدام البطارية ← اسمح بالنشاط في الخلفية، وفعّل «التشغيل التلقائي» أو «السماح بالتشغيل التلقائي».", "Settings > Apps > App management > Noor > Battery usage > allow background activity, and turn on Auto-launch.")}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button type="button" onClick={() => openBattery()} className={btn}>{L("فتح إعدادات البطارية", "Open battery settings")}</button>
                    <button type="button" onClick={() => openAppSettings()} className="min-h-11 rounded-full border border-brown px-5 text-sm font-semibold text-brown">{L("إعدادات التطبيق", "App settings")}</button>
                  </div>
                </div>
              </Collapsible>
            </div>
          </Row>
        </>
      )}
      {msg && !p.on && <Row><p role="status" className="text-xs text-brown">{msg}</p></Row>}
    </Section>
    <KahfSection />
    <DhikrSection />
    </>
  );
}

/** Friday Al-Kahf reminder: off by default, one notification each Friday at the chosen time. */
function KahfSection() {
  const { L } = useL();
  const p = normPrefs(nativePrefs.use());
  const [msg, setMsg] = useState("");
  const toggle = async () => {
    if (!p.kahf) {
      const ok = await askNotifications();
      if (!ok) { setMsg(L("الإشعارات مغلقة للتطبيق. فعّلها من إعدادات الأندرويد > التطبيقات > نور > الإشعارات.", "Notifications are off for the app. Turn them on in Android Settings > Apps > Noor > Notifications.")); return; }
      setMsg("");
    }
    nativePrefs.set({ ...p, kahf: !p.kahf });
  };
  return (
    <Section title={L("تذكير الجمعة", "Friday reminder")} hint={L("إشعار واحد كل جمعة. معطّل افتراضيًا.", "One notification each Friday. Off by default.")}>
      <Switch on={p.kahf} label={L("تذكير بسورة الكهف يوم الجمعة", "Remind me to read Al-Kahf on Fridays")} onClick={toggle} />
      {p.kahf && (
        <Row>
          <label className="block text-sm font-semibold text-ink">{L("وقت التذكير", "Reminder time")}
            <input type="time" value={p.kahfTime} onChange={(e) => e.target.value && nativePrefs.set({ ...p, kahfTime: e.target.value })} className="mt-1 block min-h-11 rounded-xl border border-gold/50 bg-card px-3 text-base text-ink" />
          </label>
        </Row>
      )}
      {msg && <Row><p role="status" className="text-xs text-brown">{msg}</p></Row>}
    </Section>
  );
}

/** Periodic dhikr reminder: off by default. A short notification every 30 minutes to 6 hours between 08:00 and 22:00. */
function DhikrSection() {
  const { L, lang } = useL();
  const p = normPrefs(nativePrefs.use());
  const [msg, setMsg] = useState("");
  const toggle = async () => {
    if (!p.dhikr) {
      const ok = await askNotifications();
      if (!ok) { setMsg(L("الإشعارات مغلقة للتطبيق. فعّلها من إعدادات الأندرويد > التطبيقات > نور > الإشعارات.", "Notifications are off for the app. Turn them on in Android Settings > Apps > Noor > Notifications.")); return; }
      setMsg("");
    }
    nativePrefs.set({ ...p, dhikr: !p.dhikr });
  };
  const label = (n: number) => n < 60 ? (lang === "ar" ? `${n.toLocaleString("ar-EG")} دقيقة` : `${n} min`) : n === 60 ? L("ساعة", "1 hour") : lang === "ar" ? `${(n / 60).toLocaleString("ar-EG")} ساعات` : `${n / 60} hours`;
  const sounds: [typeof p.dhikrSound, string][] = [["phone", L("صوت إشعار الهاتف", "Phone notification sound")], ["chime", L("نغمة نور القصيرة", "Noor short chime")], ["spoken", L("ذكر منطوق", "Spoken dhikr")], ["none", L("بدون صوت", "No sound")]];
  return (
    <Section title={L("ذكر دوري", "Dhikr reminders")} hint={L("إشعار قصير بذكر من حصن المسلم كل مدة تختارها، بين الوقتين اللذين تحددهما (افتراضيًا من 8 صباحًا إلى 10 مساءً). يعمل والتطبيق مغلق لمدة 30 يومًا، ويتجدد كلما فتحت التطبيق. معطّل افتراضيًا.", "A short notification with a dhikr from Hisn al-Muslim every interval you choose, between the hours you set (8 AM to 10 PM by default). Works when the app is closed for 30 days and refreshes each time you open the app. Off by default.")}>
      <Switch on={p.dhikr} label={L("تفعيل الذكر الدوري", "Dhikr reminders")} onClick={toggle} />
      {p.dhikr && (
        <>
          <Row>
            <p className="text-sm font-semibold text-ink">{L("كل كم؟", "How often")}</p>
            <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={L("المدة بين التذكيرات", "Time between reminders")}>
              {DHIKR_EVERY.map((n) => <button key={n} type="button" role="radio" aria-checked={p.dhikrEvery === n} onClick={() => nativePrefs.set({ ...p, dhikrEvery: n })} className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${p.dhikrEvery === n ? "border-brown bg-brown text-white" : "border-gold/50 text-brown"}`}>{label(n)}</button>)}
            </div>
          </Row>
          <Row>
            <p className="text-sm font-semibold text-ink">{L("الوقت", "Hours")}</p>
            <p className="mt-0.5 text-xs text-muted">{L("يصلك التذكير من وقت البدء إلى وقت الانتهاء، وبقية اليوم هادئة.", "Reminders come between the start and the end time. The rest of the day is quiet.")}</p>
            <div className="mt-2 flex flex-wrap gap-4">
              <label className="block text-sm font-semibold text-ink">{L("من", "From")}
                <input type="time" value={p.dhikrFrom} onChange={(e) => { if (!e.target.value) return; if (windowOk(e.target.value, p.dhikrTo)) { setMsg(""); nativePrefs.set({ ...p, dhikrFrom: e.target.value }); } else setMsg(L("وقت البدء لازم يكون قبل وقت الانتهاء بنصف ساعة على الأقل.", "The start time must be at least 30 minutes before the end time.")); }} className="mt-1 block min-h-11 rounded-xl border border-gold/50 bg-card px-3 text-base text-ink" />
              </label>
              <label className="block text-sm font-semibold text-ink">{L("إلى", "To")}
                <input type="time" value={p.dhikrTo} onChange={(e) => { if (!e.target.value) return; if (windowOk(p.dhikrFrom, e.target.value)) { setMsg(""); nativePrefs.set({ ...p, dhikrTo: e.target.value }); } else setMsg(L("وقت الانتهاء لازم يكون بعد وقت البدء بنصف ساعة على الأقل.", "The end time must be at least 30 minutes after the start time.")); }} className="mt-1 block min-h-11 rounded-xl border border-gold/50 bg-card px-3 text-base text-ink" />
              </label>
            </div>
          </Row>
          <Row>
            <p className="text-sm font-semibold text-ink">{L("الصوت", "Sound")}</p>
            <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={L("صوت الذكر الدوري", "Dhikr reminder sound")}>
              {sounds.map(([id, name]) => <button key={id} type="button" role="radio" aria-checked={p.dhikrSound === id} onClick={() => nativePrefs.set({ ...p, dhikrSound: id })} className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${p.dhikrSound === id ? "border-brown bg-brown text-white" : "border-gold/50 text-brown"}`}>{name}</button>)}
            </div>
            <p className="mt-2 text-xs text-muted">{L("الصوت يتبع وضع الصامت في هاتفك. يمكنك أيضًا تغييره من إعدادات إشعارات نور في أندرويد.", "The sound follows your phone's silent mode. You can also change it in Noor's notification settings in Android.")}</p>
            <button type="button" onClick={() => testDhikr().then(() => setMsg(L("سيصلك إشعار بعد 6 ثوانٍ.", "A reminder arrives in 6 seconds.")), () => setMsg(L("تعذّر التجربة. تأكد من أن الإشعارات مسموحة.", "Test failed. Check that notifications are allowed.")))} className={`${btn} mt-3`}>{L("جرّب بعد 6 ثوانٍ", "Test in 6 seconds")}</button>
          </Row>
        </>
      )}
      {msg && <Row><p role="status" className="text-xs text-brown">{msg}</p></Row>}
    </Section>
  );
}

/** Banner for the prayer times screen: shows only when alerts are on and something can stop the adhan from ringing on time. */
export function AlertHealthBanner() {
  const { L } = useL();
  const p = normPrefs(nativePrefs.use());
  const [probs, setProbs] = useState<Problem[]>([]);
  const [hideBattery, setHideBattery] = useState(() => Number(localStorage.getItem("qk.warn.battery") ?? 0) > Date.now());
  useEffect(() => {
    if (!isNative || !p.on) { setProbs([]); return; }
    const run = () => alertProblems().then(setProbs).catch(() => {});
    run();
    const v = () => document.visibilityState === "visible" && run();
    document.addEventListener("visibilitychange", v);
    return () => document.removeEventListener("visibilitychange", v);
  }, [p.on]);
  const shown = probs.filter((x) => x !== "battery" || !hideBattery);
  if (!isNative || !p.on || shown.length === 0) return null;
  const later = () => { localStorage.setItem("qk.warn.battery", String(Date.now() + 14 * 86400000)); setHideBattery(true); };
  const row = (key: Problem, text: string, label: string, act: () => void) => shown.includes(key) && (
    <div key={key} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-1.5">
      <p className="min-w-[10rem] flex-1 text-xs text-ink">{text}</p>
      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={act} className="min-h-10 rounded-full bg-brown px-4 text-xs font-semibold text-white">{label}</button>
        {key === "battery" && <button type="button" onClick={later} className="min-h-10 rounded-full border border-brown px-3 text-xs font-semibold text-brown">{L("لاحقًا", "Later")}</button>}
      </div>
    </div>
  );
  return (
    <div role="alert" className="card mx-4 mt-3 border border-gold/60 bg-[#fff3d9] p-3">
      <p className="text-sm font-bold text-brown">{L("قد لا يصدر الأذان في وقته", "The adhan may not ring on time")}</p>
      {row("notifications", L("الإشعارات مغلقة للتطبيق.", "Notifications are off for the app."), L("فتح الإعدادات", "Open settings"), () => { openAppSettings(); })}
      {row("exact", L("المنبّهات الدقيقة غير مسموحة، لذلك قد يؤخر أندرويد الأذان.", "Exact alarms are not allowed, so Android may delay the adhan."), L("سماح", "Allow"), () => { openExactSettings().catch(() => {}); })}
      {row("battery", L("بطارية التطبيق مقيّدة. اجعلها \"بدون قيود\" حتى لا يتأخر الأذان.", "Battery use is restricted. Set it to Unrestricted so the adhan is not delayed."), L("البطارية", "Battery"), () => { openBattery(); })}
    </div>
  );
}
