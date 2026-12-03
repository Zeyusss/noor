import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "../../shared/i18n/index";
import { useL } from "../../shared/components/SubPage";
import Emblem from "../../shared/components/Emblem";
import CityPicker from "../prayer/CityPicker";
import { cityLabel } from "../prayer/cities";
import { METHODS, prayerStore, usePrayerStore } from "../prayer/prayer";
import { askNotifications, syncAlerts, isNative, nativePrefs, normPrefs, openExactSettings, permissionState, stopAdhan, testAlert } from "../prayer/native";
import { onboard } from "./onboarding";
import { themeMode, setTheme, textScale, setTextScale, type ThemeMode } from "../../shared/lib/theme";
import { tajweedOn } from "../quran/tajweed";
import { ReciterPicker } from "../quran/EditionPickers";
import { useSettings } from "../settings/settings";
import { Switch } from "../more/settingsUi";
import { PermissionList } from "../more/PermissionList";
import { btn, field } from "../more/ui";

const VOICES: [string, string, string][] = [["haram-loud", "الحرم المكي (صوت أعلى)", "Makkah (louder)"], ["muezzin1", "مؤذن ١", "Muezzin 1"], ["muezzin2", "مؤذن ٢", "Muezzin 2"], ["muezzin3", "مؤذن ٣", "Muezzin 3"], ["haram", "الحرم المكي", "Makkah (Haram)"]];
const Tag = ({ children }: { children: ReactNode }) => <em className="ms-2 rounded-full bg-beige px-2 py-0.5 text-[11px] font-bold not-italic text-brown">{children}</em>;
const STEPS = isNative ? ["welcome", "language", "look", "features", "place", "alerts", "adhan", "perms", "done"] : ["welcome", "language", "look", "features", "place", "done"];

/** First-run intro and guided setup. Every screen can be skipped; the choices can all be changed later in Settings. */
export default function Onboarding() {
  const st = onboard.use();
  if (st.done) return null;
  return <Flow />;
}

function Flow() {
  const { L, nf, lang } = useL();
  const { setLang } = useI18n();
  const nav = useNavigate();
  const st = onboard.use(), ps = usePrayerStore();
  const idx = Math.min(Math.max(st.step, 0), STEPS.length - 1), id = STEPS[idx];
  const go = (n: number) => onboard.set({ ...onboard.get(), step: Math.min(Math.max(n, 0), STEPS.length - 1) });
  const finish = (to: string) => { stopPreview(); onboard.set({ ...onboard.get(), done: true, step: 0 }); nav(to, { replace: true }); };

  // adhan audio preview
  const au = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const stopPreview = () => { au.current?.pause(); au.current = null; setPlaying(null); };
  useEffect(() => stopPreview, []);
  useEffect(() => { stopPreview(); }, [id]);
  const preview = (f: string) => {
    if (playing === f) { stopPreview(); return; }
    stopPreview();
    const a = new Audio(`${import.meta.env.BASE_URL}adhan/${f}.ogg`);
    a.onended = () => { if (au.current === a) stopPreview(); };
    a.onerror = () => { if (au.current === a) stopPreview(); };
    au.current = a; setPlaying(f); a.play().catch(stopPreview);
  };

  const p = normPrefs(nativePrefs.use());
  const setP = (v: Partial<typeof p>) => nativePrefs.set({ ...p, ...v });

  // permission state, refreshed when the user comes back from Android settings
  const [perm, setPerm] = useState<{ notifications: string; exact: boolean } | null>(null);
  const refresh = () => { if (!isNative) return; permissionState().then(setPerm).catch(() => {}); };
  useEffect(() => { refresh(); const v = () => document.visibilityState === "visible" && refresh(); document.addEventListener("visibilitychange", v); return () => document.removeEventListener("visibilitychange", v); }, []);

  const [changeCity, setChangeCity] = useState(false);
  const city = ps.loc ? (cityLabel(ps.loc, lang) ?? `${ps.loc.lat.toFixed(2)}, ${ps.loc.lon.toFixed(2)}`) : null;
  const methodName = METHODS.find((m) => m.id === ps.method);
  const mode = themeMode.use(), scale = textScale.use(), tj = tajweedOn.use(), { reciter } = useSettings();
  const reciterName = { ar: reciter.name, en: reciter.englishName || reciter.name };
  const sound = VOICES.find((v) => v[0] === p.sound);

  const sel = (on: boolean) => `flex items-center gap-3 rounded-2xl border p-3 ${on ? "border-brown bg-brown/5" : "border-line bg-card"}`;
  const radio = (on: boolean) => <span className={`grid size-5 shrink-0 place-items-center rounded-full border ${on ? "border-brown" : "border-gold/60"}`}>{on && <span className="size-2.5 rounded-full bg-brown" />}</span>;
  const note = (t: string) => <p className="mt-3 rounded-xl border border-dashed border-gold/60 bg-beige/50 px-3 py-2 text-xs leading-relaxed text-brown"><b>{L("لو تخطيت: ", "If you skip: ")}</b>{t}</p>;

  let title = "", body: ReactNode = null, ifSkip = "", cta = L("التالي", "Next");
  let onNext: (() => void) | null = null;
  if (id === "welcome") {
    body = (<div className="flex flex-col items-center pt-10 text-center"><Emblem size={120} /><h1 className="kufi mt-5 text-5xl text-brown">{L("نور", "Noor")}</h1>
      <p className="mt-4 max-w-xs text-base leading-8 text-muted"><span className="block" dir="rtl">القرآن ومواقيت الصلاة والأذان والأذكار، في مكان واحد.</span><span className="mt-2 block" dir="ltr">The Quran, prayer times, adhan and daily remembrance, all in one place.</span></p></div>);
    cta = "ابدأ · Start";
  } else if (id === "features") {
    title = L("كل ما تحتاجه يوميًا", "Everything you need every day");
    body = (<div className="space-y-2.5">{([["القرآن كامل", "Full Quran", "تجويد وتفسير وترجمة وتلاوات", "Tajweed, tafsir, translation and recitations"], ["المواقيت والأذان", "Prayer times and adhan", "القبلة وتنبيه عند موعد كل صلاة", "Qibla and an alert at every prayer"], ["أذكار وأدعية", "Adhkar and duas", "وتسبيح وختمة", "Tasbih and khatma"], ["أوفلاين", "Offline", "حمّل القرآن واقرأ بدون إنترنت", "Download the Quran and read without internet"]] as const).map(([a, e, sa, se]) => (
      <div key={a} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3"><span className="text-2xl text-gold-dark" aria-hidden>✦</span><span><span className="block text-sm font-bold text-ink">{L(a, e)}</span><span className="block text-xs text-muted">{L(sa, se)}</span></span></div>))}</div>);
    cta = L("هيا نضبط الإعدادات", "Let's set it up");
  } else if (id === "language") {
    title = L("اختر اللغة", "Choose your language");
    body = (<div className="space-y-2.5" role="radiogroup">
      {([["ar", "العربية", true], ["en", "English", false]] as const).map(([l, n, d]) => <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => setLang(l)} className={`w-full text-start ${sel(lang === l)}`}>{radio(lang === l)}<span className="text-sm font-bold text-ink">{n}{d && <Tag>{L("افتراضي", "Default")}</Tag>}</span></button>)}
      <p className="text-xs text-muted">{L("يمكنك تغييرها لاحقًا من الإعدادات.", "You can change it later in Settings.")}</p></div>);
    ifSkip = L("العربية.", "Arabic.");
  } else if (id === "look") {
    title = L("المظهر والقراءة", "Look and reading");
    body = (<div className="space-y-3">
      <div className="rounded-2xl border border-line bg-card p-3"><p className="text-sm font-bold text-ink">{L("المظهر", "Appearance")}</p>
        <div className="mt-2 grid grid-cols-[1.5fr_1fr_1fr] gap-1 rounded-xl bg-beige p-1" role="radiogroup" aria-label={L("المظهر", "Appearance")}>
          {([["auto", "تلقائي", "Auto"], ["light", "فاتح", "Light"], ["dark", "داكن", "Dark"]] as [ThemeMode, string, string][]).map(([m, ar, en]) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setTheme(m)} className={`min-h-10 rounded-lg text-sm font-semibold ${mode === m ? "bg-brown text-white shadow-sm" : "text-brown"}`}>{L(ar, en)}{m === "auto" && <Tag>{L("افتراضي", "Default")}</Tag>}</button>))}
        </div></div>
      <div className="rounded-2xl border border-line bg-card p-3"><p className="text-sm font-bold text-ink">{L("حجم الخط في التطبيق", "Text size in the app")}</p>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-beige p-1" role="radiogroup" aria-label={L("حجم الخط", "Text size")}>
          {([[1, "عادي", "Normal"], [1.15, "كبير", "Large"], [1.3, "أكبر", "Larger"]] as [number, string, string][]).map(([n, ar, en]) => (
            <button key={n} type="button" role="radio" aria-checked={scale === n} onClick={() => setTextScale(n)} className={`min-h-10 rounded-lg text-sm font-semibold ${scale === n ? "bg-brown text-white shadow-sm" : "text-brown"}`}>{L(ar, en)}</button>))}
        </div></div>
      <div className="rounded-2xl border border-line bg-card p-3"><p className="text-sm font-bold text-ink">{L("القارئ المفضل", "Favourite reciter")}</p><div className="mt-2"><ReciterPicker className="w-full font-semibold text-ink" /></div></div>
      <div className="rounded-2xl border border-line bg-card"><Switch on={tj} onClick={() => tajweedOn.set(!tj)} label={L("ألوان التجويد", "Tajweed colours")} hint={L("تلوين أحكام التلاوة في صفحة السورة", "Colour the recitation rules in the surah page")} /></div></div>);
    ifSkip = L("المظهر تلقائي، وألوان التجويد حسب الافتراضي.", "Appearance follows your device; tajweed colours stay at their default.");
  } else if (id === "place") {
    title = L("أين أنت؟", "Where are you?");
    body = (<div className="space-y-4">
      <p className="text-xs leading-relaxed text-muted">{L("لنحسب مواقيت الصلاة. يبقى الموقع على هاتفك.", "To work out prayer times. Your location stays on your phone.")}</p>
      {city && !changeCity ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-brown bg-brown/5 p-3"><span className="text-sm font-bold text-ink">✓ {city}</span><button type="button" onClick={() => setChangeCity(true)} className="min-h-10 rounded-full border border-brown px-4 text-sm font-semibold text-brown">{L("تغيير", "Change")}</button></div>
      ) : <div className="rounded-2xl border border-line bg-card p-3"><CityPicker onDone={() => setChangeCity(false)} /></div>}
      <label className="block text-sm font-bold text-ink">{L("طريقة حساب المواقيت", "Calculation method")}<Tag>{L("الأنسب لبلدك مختارة", "Best for your country is selected")}</Tag>
        <select className={field} value={ps.method} onChange={(e) => prayerStore.setMethod(Number(e.target.value))}>{METHODS.map((m) => <option key={m.id} value={m.id}>{lang === "ar" ? m.ar : m.en}</option>)}</select>
      </label>
      <p className="text-xs text-muted">{L("وقت العصر والتاريخ الهجري تجدهما في الإعدادات.", "Asr time and Hijri date are in Settings.")}</p></div>);
    ifSkip = L("ستطلب منك الشاشة الرئيسية اختيار مدينة، لأنه لا مواقيت ولا أذان دون مدينة. الحساب: " + (methodName?.ar ?? "") + ".", "the Home screen will ask you to choose a city, because there are no times or adhan without one. Method: " + (methodName?.en ?? "") + ".");
  } else if (id === "alerts") {
    const ROWS: [keyof typeof p, string, string, string, string][] = [
      ["on", "الأذان للصلوات الخمس", "Adhan for the five prayers", "في وقته بالصوت الذي تختاره في الخطوة التالية", "At its time, with the voice you pick next"],
      ["alarm", "الأذان يعمل حتى في الصامت والاهتزاز", "Adhan plays on silent and vibrate", "بصوت المنبّه، يتوقف بزر الإيقاف", "On the alarm volume, stops with the Stop button"],
      ["pre", "قبل الصلاة بعشر دقائق وسؤال بعدها", "Ten minutes before, and a check after", "تنبيه منطوق قبل الأذان، وسؤال خفيف بعده", "A spoken heads-up before, a light question after"],
      ["daily", "رسالة الصباح والليل", "Morning and night message", "الثامنة صباحًا ومنتصف الليل، آية أو ذكر كل يوم", "8 AM and midnight, a verse or dhikr each day"],
      ["kahf", "تذكير سورة الكهف يوم الجمعة", "Al-Kahf reminder on Fridays", "إشعار واحد كل جمعة", "One notification each Friday"],
      ["dhikr", "ذكر دوري", "Periodic dhikr", "كل ساعة من الثامنة صباحًا إلى العاشرة مساءً", "Every hour from 8 AM to 10 PM"],
    ];
    title = L("التنبيهات", "Notifications");
    body = (<div className="space-y-3">
      <p className="text-xs leading-relaxed text-muted">{L("كلها مفعّلة لك من البداية. أوقف ما لا تريده، ثم اضغط زر واحد ليسمح نور بالإشعارات ويجدولها كلها الآن.", "Everything is already on for you. Switch off what you don't want, then one tap lets Noor send notifications and schedules them all now.")}</p>
      <div className="overflow-hidden rounded-2xl border border-line bg-card divide-y divide-gold/20">
        {ROWS.map(([k, ar, en, ha, he]) => <Switch key={k} on={!!p[k]} label={L(ar, en)} hint={L(ha, he)} onClick={() => setP({ [k]: !p[k] } as Partial<typeof p>)} />)}
      </div>
      {perm && perm.notifications === "granted" && <p role="status" className="text-xs font-bold text-green">{L("✓ الإشعارات مسموحة", "✓ Notifications allowed")}</p>}
    </div>);
    cta = perm?.notifications === "granted" ? L("التالي", "Next") : L("اسمح بالإشعارات وفعّلها كلها", "Allow notifications and turn them on");
    onNext = async () => { try { await askNotifications(); await syncAlerts(); } catch { /* the Permissions step shows what is missing */ } refresh(); go(idx + 1); };
    ifSkip = L("تبقى التنبيهات مفعّلة في الإعدادات لكن لن يظهر منها شيء حتى تسمح بالإشعارات.", "the switches stay on in Settings, but nothing shows until you allow notifications.");
  } else if (id === "adhan") {
    title = L("تنبيه الأذان", "Adhan alerts");
    body = (<div className="space-y-2.5">
      <div className="overflow-hidden rounded-2xl border border-line bg-card"><Switch on={p.on} label={L("فعّل تنبيهات الأذان", "Turn on adhan alerts")} hint={L("لكل الصلوات الخمس. يمكنك اختيار صلوات محددة من الإعدادات.", "For all five prayers. Pick prayers in Settings.")} onClick={() => setP({ on: !p.on })} /></div>
      {p.on && (<>
        <div className="space-y-2" role="radiogroup">{VOICES.map(([f, ar, en]) => (
          <div key={f} className={sel(p.sound === f)}>
            <button type="button" role="radio" aria-checked={p.sound === f} onClick={() => setP({ sound: f as typeof p.sound })} className="flex min-h-10 flex-1 items-center gap-3 text-start">{radio(p.sound === f)}<span className="text-sm font-bold text-ink">{L(ar, en)}{f === "haram-loud" && <Tag>{L("افتراضي", "Default")}</Tag>}</span></button>
            <button type="button" onClick={() => preview(f)} aria-label={(playing === f ? L("إيقاف ", "Stop ") : L("استماع ", "Listen ")) + L(ar, en)} className="grid size-10 shrink-0 place-items-center rounded-full border border-gold/50 text-brown">{playing === f ? "■" : "▶"}</button>
          </div>))}</div>
        <div className="overflow-hidden rounded-2xl border border-line bg-card">
          <Switch on={p.alarm} label={L("يعمل حتى في وضع الصامت", "Play even on silent")} hint={L("بصوت المنبّه. لإيقاف الأذان استخدم زر «إيقاف» في الإشعار أو داخل التطبيق.", "Uses the alarm volume. To stop the adhan use the Stop button in the notification or inside the app.")} onClick={() => setP({ alarm: !p.alarm })} />
          <div className="border-t border-gold/20"><Switch on={p.fajr} label={L("أذان فجر خاص", "Special Fajr adhan")} onClick={() => setP({ fajr: !p.fajr })} /></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { stopPreview(); testAlert().catch(() => {}); }} className={btn}>{L("جرّب الأذان بعد 6 ثوانٍ", "Test in 6 seconds")}</button>
          <button type="button" onClick={() => { stopAdhan(); stopPreview(); }} className="min-h-11 rounded-full border border-brown px-5 text-sm font-semibold text-brown">{L("إيقاف", "Stop")}</button>
        </div>
        <p className="text-xs text-muted">{L("يمكنك تجربة الصوت الآن والتطبيق مفتوح، أو إغلاق الشاشة والانتظار.", "You can test now with the app open, or lock the screen and wait.")}</p>
      </>)}</div>);
    ifSkip = L("الأذان مفعّل للصلوات الخمس بصوت مؤذن ١ مع أذان فجر خاص، ويعمل حتى في وضع الصامت.", "the adhan stays on for all five prayers with Muezzin 1 and a special Fajr, and plays even on silent.");
  } else if (id === "perms") {
    title = L("الأذونات", "Permissions");
    body = (<div className="space-y-2.5">
      <p className="text-xs leading-relaxed text-muted">{L("هذه كل الأذونات التي يستخدمها نور ولماذا. اسمح بما تريد وتخطَّ الباقي، ويمكنك تغييرها لاحقًا من المزيد ‹ الأذونات.", "These are all the permissions Noor uses, and why. Allow what you want and skip the rest; change them later in More › Permissions.")}</p>
      <PermissionList /></div>);
    ifSkip = L("لا يُفرض أي إذن عليك. دون الإشعارات والمنبّهات الدقيقة قد لا يظهر الأذان في وقته.", "no permission is forced. Without notifications and exact alarms the adhan may not appear on time.");
  } else {
    type Row = { k: string; ic: string; label: string; value: string; ok: boolean; fix?: string; act?: () => void };
    const rows: Row[] = [
      { k: "lang", ic: "文", label: L("اللغة", "Language"), value: lang === "ar" ? "العربية" : "English", ok: true },
      { k: "look", ic: "◐", label: L("المظهر", "Appearance"), value: `${L(mode === "auto" ? "تلقائي" : mode === "dark" ? "داكن" : "فاتح", mode === "auto" ? "Auto" : mode === "dark" ? "Dark" : "Light")}${tj ? L(" · تجويد ملوّن", " · tajweed colours") : ""}`, ok: true },
      { k: "rec", ic: "♪", label: L("القارئ", "Reciter"), value: lang === "ar" ? reciterName.ar : reciterName.en, ok: true },
      { k: "city", ic: "⌖", label: L("المدينة والحساب", "City and method"), value: ps.loc ? `${city} · ${lang === "ar" ? methodName?.ar : methodName?.en}` : L("لم تختر مدينة بعد، فلا مواقيت ولا أذان", "No city yet, so no times or adhan"), ok: !!ps.loc, fix: L("اختر", "Choose"), act: () => go(STEPS.indexOf("place")) },
    ];
    if (isNative) {
      rows.push({ k: "adhan", ic: "☾", label: L("الأذان", "Adhan"), value: p.on ? `${sound ? L(sound[1], sound[2]) : ""}` : L("التنبيهات مغلقة", "Alerts are off"), ok: !!p.on, fix: L("فعّل", "Turn on"), act: () => go(STEPS.indexOf("adhan")) });
      const notifOk = !!perm && perm.notifications === "granted", exactOk = !!perm?.exact;
      rows.push({ k: "perm", ic: "✦", label: L("الصلاحيات", "Permissions"), value: !p.on ? L("غير مطلوبة والتنبيهات مغلقة", "Not needed while alerts are off") : notifOk && exactOk ? L("الإشعارات والمنبّهات مسموحة", "Notifications and alarms allowed") : !notifOk ? L("الإشعارات غير مسموحة بعد، لذلك لن يُرفع الأذان", "Notifications not allowed, so the adhan will not ring") : L("المنبّهات الدقيقة مغلقة، وقد يتأخر الأذان", "Exact alarms off, the adhan may be late"), ok: !p.on || (notifOk && exactOk), fix: L("اسمح", "Allow"), act: () => { if (!notifOk) askNotifications().then(refresh); else openExactSettings().catch(() => {}); } });
    }
    const todo = rows.filter((r) => !r.ok).length;
    title = "";
    body = (<div className="pt-2">
      <div className="flex flex-col items-center text-center">
        <span className="grid size-24 place-items-center rounded-full border border-gold/50 bg-card shadow-sm"><Emblem size={64} /></span>
        <h1 className="kufi mt-4 text-3xl text-brown">{todo === 0 ? L("تم، كل شيء جاهز", "All set") : L("جاهز تقريبًا", "Almost ready")}</h1>
        <p className="mt-2 max-w-xs text-sm leading-7 text-muted">{todo === 0 ? L("تم ضبط نور كما تريد. تقبّل الله طاعتك.", "Noor is set up your way. May your prayers be accepted.") : L((todo === 1 ? "بقي أمر واحد لتكمله ليعمل كل شيء." : todo === 2 ? "بقي أمران لتكملهما ليعمل كل شيء." : `بقيت ${nf(todo)} أمور لتكملها ليعمل كل شيء.`), `${todo} thing${todo > 1 ? "s" : ""} left to finish so everything works.`)}</p>
      </div>
      <div className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
        {rows.map((r) => (
          <div key={r.k} className={`flex items-center gap-3 p-3 ${r.ok ? "" : "bg-[#fff3dc]"}`}>
            <span className={`grid size-9 shrink-0 place-items-center rounded-full text-base ${r.ok ? "bg-green/10 text-green" : "bg-gold/25 text-[#7a4a10]"}`} aria-hidden>{r.ok ? "✓" : "!"}</span>
            <span className="min-w-0 flex-1"><span className="block text-xs font-bold text-muted">{r.label}</span><span className={`block text-sm leading-6 ${r.ok ? "text-ink" : "text-[#7a4a10]"}`}>{r.value}</span></span>
            {!r.ok && r.act && <button type="button" onClick={r.act} className="min-h-10 shrink-0 rounded-full bg-brown px-4 text-sm font-bold text-white">{r.fix}</button>}
          </div>))}
      </div>
      <p className="mt-4 text-center text-xs leading-relaxed text-muted">{L("لتغيير أي شيء: المزيد ‹ الإعدادات. ويمكنك مشاهدة المقدمة مرة أخرى من هناك.", "Change anything in More › Settings. You can replay this intro from there.")}</p></div>);
  }
  const last = id === "done", first = id === "welcome";
  return (
    <div className="fixed inset-0 z-[60] flex justify-center bg-bg" role="dialog" aria-modal="true" aria-label={L("مقدمة نور", "Noor intro")}>
      <div className="flex h-full w-full max-w-[430px] flex-col">
        <div className="flex items-center justify-between px-5 pb-1 pt-5">
          <span className="min-w-14">{!first && <button type="button" onClick={() => go(idx - 1)} className="min-h-11 min-w-11 text-sm font-bold text-gold-dark">{L("رجوع ›", "‹ Back")}</button>}</span>
          <span className="flex gap-1.5" aria-hidden>{STEPS.map((_, i) => <i key={i} className={`h-1.5 rounded-full transition-all ${i === idx ? "w-5 bg-brown" : "w-1.5 bg-beige"}`} />)}</span>
          <span className="min-w-14 text-end text-xs font-bold text-muted">{nf(idx + 1)} {L("من", "of")} {nf(STEPS.length)}</span>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-3 pt-2">
          {title && <h1 className="kufi mb-3 text-2xl leading-relaxed text-brown">{title}</h1>}
          {body}
          {ifSkip && note(ifSkip)}
        </div>
        <div className="space-y-1 px-5 pb-6 pt-2">
          {last ? (<>
            <button type="button" onClick={() => finish("/")} className="min-h-12 w-full rounded-full bg-brown text-base font-bold text-white">{L("افتح الرئيسية", "Open Home")}</button>
            <button type="button" onClick={() => finish("/more/settings")} className="min-h-12 w-full rounded-full border-[1.5px] border-brown text-sm font-bold text-brown">{L("راجع الإعدادات", "Review settings")}</button>
          </>) : (<>
            <button type="button" onClick={() => (onNext ? onNext() : go(idx + 1))} className="min-h-12 w-full rounded-full bg-brown text-base font-bold text-white">{cta}</button>
            <button type="button" onClick={() => (first ? finish("/") : go(idx + 1))} className="min-h-11 w-full text-center text-sm font-bold text-gold-dark underline">{first ? <span dir="ltr">تخطي الإعدادات · Skip setup</span> : L("تخطي", "Skip")}</button>
          </>)}
          <p className="text-center text-xs text-muted">{first ? <><span className="block" dir="rtl">يمكنك ضبط كل شيء من داخل التطبيق لاحقًا: المزيد ‹ الإعدادات.</span><span className="block" dir="ltr">You can set everything inside the app later: More › Settings.</span></> : L("يمكنك تغيير أي اختيار لاحقًا من المزيد ‹ الإعدادات.", "You can change any choice later in More › Settings.")}</p>
          {first && <p dir="ltr" className="pt-2 text-center text-[11px] text-muted/80">© {new Date().getFullYear()} Zeyad Mohamed. All rights reserved.</p>}
        </div>
      </div>
    </div>
  );
}
