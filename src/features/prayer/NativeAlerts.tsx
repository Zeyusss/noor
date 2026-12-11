import { useEffect, useRef, useState } from "react";
import { arNum } from "../../shared/lib/bidi";
import { alertsAr, minutesAr } from "../../shared/lib/arCount";
import { useNavigate } from "react-router-dom";
import type { Problem } from "./native";
import { useL } from "../../shared/components/SubPage";
import { btn } from "../more/ui";
import { Collapsible, Row, Section, Switch } from "../more/settingsUi";
import { FIVE } from "./log";
import { khatma } from "../more/lib/khatma";
import { usePrayerStore } from "./prayer";
import { applyPrayedFromNotifications, channelsOffNow, clearMissedAdhan, DHIKR_EVERY, missedAlerts, takeRoute, windowOk, alertProblems, fireLog, armFailures, type FireRow, openBattery, openAppSettings, openSoundSettings, askNotifications, isAdhanVoice, isNative, nativePrefs, normPrefs, openExactSettings, permissionState, stopAdhan, syncAlerts, testAlert, testDhikr, type AlertSound } from "./native";
import { FIRE_ROWS_SHOWN, shownFireRows, type ArmFailure } from "./fireLog";
import { channelNames } from "./channelNames";

/** Clock time of a timestamp, in the phone's own zone: the log is compared by the minute, not the second. */
const hhmm = (ts: number) => new Date(ts).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
/** What the alert was, in the words the rest of the app uses for it. */
const kindLabel = (kind: string, L: (ar: string, en: string) => string) =>
  kind === "adhan" ? L("أذان", "adhan")
    : kind === "pre" ? L("تنبيه قبل الأذان", "before the adhan")
    : kind === "ask" ? L("تنبيه بعد الأذان", "after the adhan")
    : kind === "dhikr" ? L("تذكير ذكر", "dhikr reminder")
    : kind === "daily" ? L("رسالة اليوم", "daily message")
    : kind === "kahf" ? L("تذكير الكهف", "Al-Kahf reminder")
    : L("تنبيه", "alert");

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
  const { L } = useL();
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
  const sectionTitle = L("الأذان", "Adhan");
  return (
    <>
    <Section title={sectionTitle} hint={L("يعمل حتى والتطبيق مغلق.", "Works when the app is closed.")}>
      {st && st.notifications === "denied" && <Row><p className="text-xs text-gold-dark">{L("الإشعارات مغلقة للتطبيق، لذلك لن يُرفع الأذان.", "Notifications are off for the app, so the adhan will not ring.")}</p><button type="button" onClick={() => openAppSettings()} className={`${btn} mt-2`}>{L("افتح إعدادات التطبيق", "Open app settings")}</button></Row>}
      {!ps.loc && <Row><p className="text-xs text-brown">{L("اختر مدينتك أولًا من الأعلى.", "Choose your city first (above).")}</p></Row>}
      {sw(p.on, L("تشغيل الأذان", "Turn the adhan on"), toggleMain)}
      {p.on && (
        <>
          <Row>
            <p className="text-sm font-semibold text-ink">{L("الصلوات", "Prayers")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {FIVE.map((n) => <button key={n} type="button" aria-pressed={p.per[n]} onClick={() => set({ per: { ...p.per, [n]: !p.per[n] } })} className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${p.per[n] ? "border-brown bg-brown text-white" : "border-gold/40 text-muted"}`}>{L(NAMES[n][0], NAMES[n][1])}</button>)}
            </div>
          </Row>
          <Switch on={p.pre} label={L("قبل الصلاة وبعدها", "Before and after the prayer")} onClick={() => set({ pre: !p.pre })}
            hint={L("قبل الأذان بعشر دقائق يصلك صوت منطوق: «باقي على صلاة كذا عشر دقائق» (صوت مولّد بالذكاء الاصطناعي). وبعد الأذان بـ١٥ دقيقة يسألك إشعار: صليت ولا لا؟ ويعمل حتى لو الهاتف على الصامت.", "Ten minutes before the adhan a voice says how long is left (AI-generated voice). Fifteen minutes after, a notification asks if you prayed. The voice plays even when the phone is on silent.")} />
          <Collapsible title={L("صوت الأذان", "Adhan voice")} summary={cur ? cur[1] : ""}>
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
          <Row>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { stopPreview(); testAlert().then(() => setMsg(L("سيصلك تنبيه بعد ٦ ثوانٍ ويعمل الصوت. يمكنك البقاء في التطبيق أو إغلاق الشاشة.", "The alert arrives in 6 seconds and the sound plays. Stay in the app or lock the screen.")), () => setMsg(L("تعذّر التجربة. تأكد من أن الإشعارات مسموحة.", "Test failed. Check that notifications are allowed."))); }} className={btn}>{L("جرّب بعد ٦ ثوانٍ", "Test in 6 seconds")}</button>
              <button type="button" onClick={() => { stopAdhan(); stopPreview(); }} className="min-h-11 rounded-full border border-brown px-5 text-sm font-semibold text-brown">{L("إيقاف الأذان", "Stop the adhan")}</button>
            </div>
            {msg && <p role="status" className="mt-2 text-xs text-brown">{msg}</p>}
          </Row>
        </>
      )}
      {msg && !p.on && <Row><p role="status" className="text-xs text-brown">{msg}</p></Row>}
    </Section>
    </>
  );
}

/** The two optional reminders: Friday Al-Kahf and the periodic dhikr. */
export function NativeReminders() {
  return (<><DailySection /><KahfSection /><DhikrSection /></>);
}

/** If the adhan is late or silent: exact alarms and battery settings, kept out of the main adhan settings. */
export function AdhanTroubleshoot() {
  const { L } = useL();
  const [st, setSt] = useState<{ notifications: string; exact: boolean } | null>(null);
  const [rows, setRows] = useState<FireRow[] | null>(null);
  const [fails, setFails] = useState<ArmFailure[]>([]);
  // nothing is scheduled from the browser build, so the log is empty there rather than reading for ever
  useEffect(() => { if (!isNative) { setRows([]); return; } fireLog().then(setRows).catch(() => setRows([])); armFailures().then(setFails).catch(() => setFails([])); }, []);
  useEffect(() => { const run = () => permissionState().then(setSt).catch(() => {}); run(); const v = () => document.visibilityState === "visible" && run(); document.addEventListener("visibilitychange", v); return () => document.removeEventListener("visibilitychange", v); }, []);
  return (
    <Section title={L("لو الأذان بيتأخر أو مش بيشتغل", "If the adhan is late or silent")}>
      <Row>
            {st && !st.exact && (
              <div className="mb-3 rounded-xl border border-gold/40 p-3">
                <p className="text-xs text-ink">{L("لكي يصدر الأذان في الدقيقة المحددة يلزم السماح بـ \"المنبّهات والتذكيرات\". بدونها قد يؤخر أندرويد التنبيه بضع دقائق.", "For the adhan to ring on the exact minute, allow \"Alarms & reminders\". Without it Android may delay the alert by minutes.")}</p>
                <button type="button" onClick={() => openExactSettings().catch(() => {})} className={`${btn} mt-2`}>{L("السماح بالمنبّهات الدقيقة", "Allow exact alarms")}</button>
              </div>
            )}
            {st && st.exact && <p className="mb-3 text-xs text-green">{L("✓ المنبّهات الدقيقة مسموحة.", "✓ Exact alarms are allowed.")}</p>}
      </Row>
            <div>
              <Collapsible title={L("إعدادات البطارية حسب نوع الهاتف", "Battery settings by phone brand")}>
                <div className="space-y-2 px-4 pb-3 text-xs leading-6 text-ink">
                  <p>{L("بعض الهواتف توقف التطبيقات في الخلفية لتوفير البطارية، فيتأخر الأذان أو لا يصدر. اجعل بطارية نور «بدون قيود» وفعّل التشغيل التلقائي. أسماء القوائم تختلف قليلًا حسب إصدار النظام.", "Some phones stop background apps to save battery, so the adhan can be late or silent. Set Noor's battery use to Unrestricted and allow auto-start. Menu names vary a little by system version.")}</p>
                  <p><b>{L("سامسونج:", "Samsung:")}</b> {L("الإعدادات ثم التطبيقات ثم نور ثم البطارية ثم «غير مقيّد». وفي «العناية بالجهاز ثم البطارية ثم حدود استخدام الخلفية» تأكد أن نور ليس ضمن «التطبيقات النائمة».", "Settings > Apps > Noor > Battery > Unrestricted. Under Device care > Battery > Background usage limits, make sure Noor is not in Sleeping apps.")}</p>
                  <p><b>{L("شاومي (MIUI / HyperOS):", "Xiaomi (MIUI / HyperOS):")}</b> {L("الإعدادات ثم التطبيقات ثم إدارة التطبيقات ثم نور ثم «التشغيل التلقائي» (Autostart) شغّله، ثم «توفير البطارية» ثم «بدون قيود».", "Settings > Apps > Manage apps > Noor > turn on Autostart, then Battery saver > No restrictions.")}</p>
                  <p><b>{L("أوبو / ريلمي (ColorOS):", "Oppo / Realme (ColorOS):")}</b> {L("الإعدادات ثم التطبيقات ثم إدارة التطبيقات ثم نور ثم استخدام البطارية ثم اسمح بالنشاط في الخلفية، وفعّل «التشغيل التلقائي» أو «السماح بالتشغيل التلقائي».", "Settings > Apps > App management > Noor > Battery usage > allow background activity, and turn on Auto-launch.")}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button type="button" onClick={() => openBattery()} className={btn}>{L("فتح إعدادات البطارية", "Open battery settings")}</button>
                    <button type="button" onClick={() => openAppSettings()} className="min-h-11 rounded-full border border-brown px-5 text-sm font-semibold text-brown">{L("إعدادات التطبيق", "App settings")}</button>
                  </div>
                </div>
              </Collapsible>
            </div>
            <div>
              <Collapsible title={L("آخر التنبيهات اللي اشتغلت", "The last alerts that fired")}>
                <div className="space-y-1.5 px-4 pb-3 text-xs leading-6 text-ink">
                  <p className="text-muted">{L("بيتسجل على جهازك بس ومش بيتبعت لأي مكان: وقت التنبيه ووقت وصوله فعلاً، عشان التأخير يبقى رقم مش إحساس. الهاتف بيحفظ آخر ٢٤٠ تنبيه، يعني حوالي أسبوع من تنبيهاتك، عشان لو تذكير ما وصلش تلاقي مكانه فاضي بعد أيام.", "Recorded on your phone only and sent nowhere: the time an alert was due and the time it actually arrived, so a delay is a number instead of a feeling. The phone keeps the last 240 alerts, about a week of your alerts, so a reminder that never arrived still leaves a gap days later.")}</p>
                  {rows !== null && rows.length > FIRE_ROWS_SHOWN && <p className="text-muted">{L(`بيتعرض هنا آخر ${arNum(FIRE_ROWS_SHOWN)} من ${arNum(rows.length)}.`, `Showing the newest ${FIRE_ROWS_SHOWN} of ${rows.length}.`)}</p>}
                  {rows === null && <p className="text-muted">{L("جارٍ القراءة...", "Reading...")}</p>}
                  {rows !== null && rows.length === 0 && <p className="text-muted">{L("لسه مفيش تنبيه اتسجل. أول ما يصلك تنبيه هيتكتب هنا.", "No alert recorded yet. The next one that reaches you is written here.")}</p>}
                  {shownFireRows(rows ?? []).map((r, i) => {
                    const late = Math.round((r.fired - r.due) / 60000);
                    return (
                      <p key={i} className="flex flex-wrap items-baseline gap-x-2 border-b border-line/60 pb-1">
                        <span className="font-semibold">{kindLabel(r.kind, L)}</span>
                        <span className="text-muted">{L("المفروض", "due")} {hhmm(r.due)}</span>
                        <span>{L("وصل", "fired")} {hhmm(r.fired)}</span>
                        <span className={late >= 2 ? "font-bold text-[#9b2c2c]" : "text-green"}>{late >= 2 ? L(`متأخر ${minutesAr(late)}`, `${late} min late`) : L("في وقته", "on time")}</span>
                        {r.idle && <span className="text-muted">{L("والجهاز كان نايم", "phone was idle")}</span>}
                      </p>
                    );
                  })}
                  {fails.slice(0, 5).map((f, i) => (
                    <p key={`f${i}`} className="flex flex-wrap items-baseline gap-x-2 rounded-lg border border-[#9b2c2c]/30 bg-[#9b2c2c]/5 px-2 py-1 text-[#9b2c2c]">
                      <span className="font-bold">{L("فشل حط التنبيه", "could not set the alert")}</span>
                      <span>{hhmm(f.at)}</span>
                      <span className="text-muted" dir="ltr">{f.error}</span>
                      <span className="text-muted">{L(`${alertsAr(f.count)} في القائمة`, `${f.count} alerts in the list`)}</span>
                    </p>
                  ))}
                </div>
              </Collapsible>
            </div>
    </Section>
  );
}

/** Two daily notifications: 08:00 and 00:00 on the phone's clock, a Quran verse or an authentic dhikr, a different one each day. Off by default. */
function DailySection() {
  const { L } = useL();
  const p = normPrefs(nativePrefs.use());
  const [msg, setMsg] = useState("");
  const toggle = async () => {
    if (!p.daily) {
      const ok = await askNotifications();
      if (!ok) { setMsg(L("الإشعارات مغلقة للتطبيق. فعّلها من إعدادات الأندرويد > التطبيقات > نور > الإشعارات.", "Notifications are off for the app. Turn them on in Android Settings > Apps > Noor > Notifications.")); return; }
      setMsg("");
    }
    nativePrefs.set({ ...p, daily: !p.daily });
  };
  return (
    <Section title={L("رسالة الصباح والليل", "Morning and night message")} hint={L("إشعاران في اليوم: الثامنة صباحًا بآية أو ذكر يفتح لك باب الأمل والتوكل، ومنتصف الليل بآية أو ذكر يهدّئ ويعين على الصبر. النصوص من القرآن وحصن المسلم، وتتغير كل يوم. معطّل افتراضيًا.", "Two a day: 8 AM with a verse or dhikr of hope and trust in Allah, and midnight with one for calm and patience. Texts come from the Quran and Hisn al-Muslim and change every day. Off by default.")}>
      <Switch on={p.daily} label={L("آية وذكر الصباح والليل", "Morning and night verse or dhikr")} onClick={toggle} />
      {msg && <Row><p role="status" className="text-xs text-brown">{msg}</p></Row>}
    </Section>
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
    <Section title={L("الجمعة", "Friday")} hint={L("إشعار واحد كل جمعة. معطّل افتراضيًا.", "One notification each Friday. Off by default.")}>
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
    <Section title={L("ذكر كل فترة", "Dhikr every while")} hint={L("ذكر قصير من حصن المسلم كل مدة تختارها. مغلق افتراضيًا.", "A short dhikr from Hisn al-Muslim every interval you choose. Off by default.")}>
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
            <button type="button" onClick={() => testDhikr().then(() => setMsg(L("سيصلك إشعار بعد ٦ ثوانٍ.", "A reminder arrives in 6 seconds.")), () => setMsg(L("تعذّر التجربة. تأكد من أن الإشعارات مسموحة.", "Test failed. Check that notifications are allowed.")))} className={`${btn} mt-3`}>{L("جرّب بعد ٦ ثوانٍ", "Test in 6 seconds")}</button>
          </Row>
        </>
      )}
      {msg && <Row><p role="status" className="text-xs text-brown">{msg}</p></Row>}
    </Section>
  );
}

/** Banner for the prayer times screen: shows only when alerts are on and something can stop the adhan from ringing on time. */
export function AlertHealthBanner() {
  const { L, lang, nf } = useL();
  const p = normPrefs(nativePrefs.use());
  // the khatma reminder is a phone notification too, so it needs the same warnings as the others
  const khatmaRemind = !!khatma.use()?.remind?.on;
  const anyOn = p.on || p.daily || p.kahf || p.dhikr || khatmaRemind;
  const [probs, setProbs] = useState<Problem[]>([]);
  const [hideBattery, setHideBattery] = useState(() => Number(localStorage.getItem("qk.warn.battery") ?? 0) > Date.now());
  useEffect(() => {
    if (!isNative || !anyOn) { setProbs([]); return; }
    const run = () => alertProblems().then(setProbs).catch(() => {});
    run();
    const v = () => document.visibilityState === "visible" && run();
    document.addEventListener("visibilitychange", v);
    return () => document.removeEventListener("visibilitychange", v);
  }, [anyOn]);
  const shown = probs.filter((x) => x !== "battery" || !hideBattery);
  if (!isNative || !anyOn || shown.length === 0) return null;
  const noNotif = shown.includes("notifications");
  const seen = missedAlerts.use();
  const missed = seen.adhan, reminders = seen.reminders;
  const nm = missed ? NAMES[missed.prayer as keyof typeof NAMES] : null;
  // a prayer whose adhan was due while the app was closed and never rang: the phone stopped it, or it was off
  const missedText = !missed ? "" : missed.n > 1
    ? L(`فات ${arNum(missed.n)} أذان من غير ما يرفعوا، آخرهم ${nm ? nm[0] : ""}. غالبًا الهاتف وقف التطبيق أو كان مقفول.`, `${missed.n} adhans were due and did not ring, the last being ${nm ? nm[1] : ""}. The phone most likely stopped the app, or it was off.`)
    : L(`أذان ${nm ? nm[0] : ""} فات من غير ما يرفع. غالبًا الهاتف وقف التطبيق أو كان مقفول.`, `The ${nm ? nm[1] : ""} adhan was due and did not ring. The phone most likely stopped the app, or it was off.`);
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
      <p className="text-sm font-bold text-brown">{noNotif ? L("الإشعارات مقفولة: لن يظهر أي تنبيه", "Notifications are off: no alert will show") : missed ? L("أذان فات من غير ما يرفع", "An adhan was missed") : reminders > 0 ? L("تذكير فات من غير ما يرن", "A reminder did not ring") : L("قد لا يصدر الأذان في وقته", "The adhan may not ring on time")}</p>
      {shown.includes("missed") && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-1.5">
          <div className="min-w-[10rem] flex-1">
            {missed && <p className="text-xs text-ink">{missedText} {L("اسمح له بالعمل في الخلفية.", "Allow it to run in the background.")}</p>}
            {reminders > 0 && <p className={missed ? "mt-1 text-xs text-ink" : "text-xs text-ink"}>{L(`فاتك ${nf(reminders)} تذكير من غير ما يرن، غالبًا الهاتف وقف التطبيق أو كان مقفول.`, `${reminders} reminder${reminders > 1 ? "s" : ""} came due and did not ring. The phone most likely stopped the app, or it was off.`)}</p>}
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => { clearMissedAdhan(); alertProblems().then(setProbs).catch(() => {}); }} className="min-h-10 rounded-full border border-brown px-3 text-xs font-semibold text-brown">{L("حسنًا", "OK")}</button>
            <button type="button" onClick={() => openAppSettings()} className="min-h-10 rounded-full bg-brown px-4 text-xs font-semibold text-white">{L("الإعداد", "Settings")}</button>
          </div>
        </div>
      )}
      {row("schedule", L("تعذّر ضبط التنبيهات على الهاتف، فممكن مفيش أذان متسجل.", "The alerts could not be set on the phone, so the adhan may not be scheduled."), L("حاول تاني", "Try again"), () => { syncAlerts().finally(() => alertProblems().then(setProbs).catch(() => {})); })}
      {row("notifications", L("الإشعارات مغلقة للتطبيق، فلن يظهر الأذان ولا الأذكار ولا الرسائل حتى تسمح بها.", "Notifications are off for the app, so the adhan, dhikr and messages will not show until you allow them."), L("اسمح", "Allow"), () => { askNotifications().then((g) => { if (!g) openAppSettings(); }).catch(() => openAppSettings()); })}
      {row("exact", L("المنبّهات الدقيقة غير مسموحة، لذلك قد يؤخر أندرويد التنبيه أو يفوّته.", "Exact alarms are not allowed, so Android may delay an alert or miss it."), L("سماح", "Allow"), () => { openExactSettings().catch(() => {}); })}
      {row("volume", L("صوت المنبّه في الهاتف على صفر، فالأذان هيطلع ساكت. ارفع صوت المنبّه.", "The phone's alarm volume is at zero, so the adhan would be silent. Turn it up."), L("الصوت", "Sound"), () => { openSoundSettings(); })}
      {row("channels", `${L("قناة إشعارات مقفولة من إعدادات الهاتف: ", "Notification channel turned off in the phone settings: ")}${channelNames(channelsOffNow(), lang).join("، ")}${L(". التنبيهات دي مش هتظهر لحد ما تفتحها.", ". Those alerts will not appear until you turn it back on.")}`, L("الإعداد", "Settings"), () => { openAppSettings(); })}
      {row("battery", L("بطارية التطبيق مقيّدة. اجعلها \"بدون قيود\" حتى لا يتأخر الأذان.", "Battery use is restricted. Set it to Unrestricted so the adhan is not delayed."), L("البطارية", "Battery"), () => { openBattery(); })}
    </div>
  );
}
