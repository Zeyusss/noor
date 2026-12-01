import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "../../shared/i18n/index";
import { useL } from "../../shared/components/SubPage";
import Emblem from "../../shared/components/Emblem";
import CityPicker from "../prayer/CityPicker";
import { METHODS, prayerStore, usePrayerStore, defaultMethod } from "../prayer/prayer";
import { askNotifications, batteryUnrestricted, isNative, nativePrefs, normPrefs, openBattery, openExactSettings, permissionState, stopAdhan, testAlert } from "../prayer/native";
import { onboard } from "./onboarding";
import { Switch } from "../more/settingsUi";
import { btn, field } from "../more/ui";

const VOICES: [string, string, string][] = [["muezzin1", "مؤذن ١", "Muezzin 1"], ["muezzin2", "مؤذن ٢", "Muezzin 2"], ["muezzin3", "مؤذن ٣", "Muezzin 3"], ["haram", "الحرم المكي", "Makkah (Haram)"]];
const Tag = ({ children }: { children: ReactNode }) => <em className="ms-2 rounded-full bg-beige px-2 py-0.5 text-[11px] font-bold not-italic text-brown">{children}</em>;
const STEPS = isNative ? ["welcome", "features", "language", "place", "adhan", "perms", "done"] : ["welcome", "features", "language", "place", "done"];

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

  // the adhan step starts with alerts on (the default): only the first time the step is shown
  useEffect(() => {
    if (id !== "adhan" || onboard.get().adhanSeen) return;
    nativePrefs.set({ ...nativePrefs.get(), on: true });
    onboard.set({ ...onboard.get(), adhanSeen: true });
  }, [id]);
  const p = normPrefs(nativePrefs.use());
  const setP = (v: Partial<typeof p>) => nativePrefs.set({ ...p, ...v });

  // permission state, refreshed when the user comes back from Android settings
  const [perm, setPerm] = useState<{ notifications: string; exact: boolean } | null>(null);
  const [battery, setBattery] = useState(false);
  const refresh = () => { if (!isNative) return; permissionState().then(setPerm).catch(() => {}); batteryUnrestricted().then(setBattery); };
  useEffect(() => { refresh(); const v = () => document.visibilityState === "visible" && refresh(); document.addEventListener("visibilitychange", v); return () => document.removeEventListener("visibilitychange", v); }, []);

  const [changeCity, setChangeCity] = useState(false);
  const city = ps.loc ? (ps.loc.city ?? `${ps.loc.lat.toFixed(2)}, ${ps.loc.lon.toFixed(2)}`) : null;
  const methodName = METHODS.find((m) => m.id === ps.method);
  const sound = VOICES.find((v) => v[0] === p.sound);

  const sel = (on: boolean) => `flex items-center gap-3 rounded-2xl border p-3 ${on ? "border-brown bg-brown/5" : "border-line bg-card"}`;
  const radio = (on: boolean) => <span className={`grid size-5 shrink-0 place-items-center rounded-full border ${on ? "border-brown" : "border-gold/60"}`}>{on && <span className="size-2.5 rounded-full bg-brown" />}</span>;
  const permRow = (title: string, why: string, ok: boolean, label: string, onClick: () => void) => (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
      <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-ink">{title}</span><span className="block text-xs leading-relaxed text-muted">{why}</span></span>
      {ok ? <span className="shrink-0 rounded-full bg-green/10 px-3 py-1.5 text-xs font-bold text-green">{L("تم ✓", "Done ✓")}</span> : <button type="button" onClick={onClick} className="min-h-10 shrink-0 rounded-full bg-brown px-4 text-sm font-bold text-white">{label}</button>}
    </div>
  );
  const note = (t: string) => <p className="mt-3 rounded-xl border border-dashed border-gold/60 bg-beige/50 px-3 py-2 text-xs leading-relaxed text-brown"><b>{L("لو تخطيت: ", "If you skip: ")}</b>{t}</p>;

  let title = "", body: ReactNode = null, ifSkip = "", cta = L("التالي", "Next");
  if (id === "welcome") {
    body = (<div className="flex flex-col items-center pt-10 text-center"><Emblem size={120} /><h1 className="kufi mt-5 text-5xl text-brown">{L("نور", "Noor")}</h1>
      <p className="mt-4 max-w-xs text-base leading-8 text-muted">{L("القرآن ومواقيت الصلاة والأذان والأذكار، في مكان واحد.", "The Quran, prayer times, adhan and daily remembrance, all in one place.")}</p></div>);
    cta = L("ابدأ", "Start");
  } else if (id === "features") {
    title = L("كل اللي تحتاجه يوميًا", "Everything you need every day");
    body = (<div className="space-y-2.5">{([["القرآن كامل", "Full Quran", "تجويد وتفسير وترجمة وتلاوات", "Tajweed, tafsir, translation and recitations"], ["المواقيت والأذان", "Prayer times and adhan", "القبلة وتنبيه في ميعاد كل صلاة", "Qibla and an alert at every prayer"], ["أذكار وأدعية", "Adhkar and duas", "وتسبيح وختمة", "Tasbih and khatma"], ["أوفلاين", "Offline", "حمّل القرآن واقرأ بدون نت", "Download the Quran and read without internet"]] as const).map(([a, e, sa, se]) => (
      <div key={a} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3"><span className="text-2xl text-gold" aria-hidden>✦</span><span><span className="block text-sm font-bold text-ink">{L(a, e)}</span><span className="block text-xs text-muted">{L(sa, se)}</span></span></div>))}</div>);
    cta = L("يلا نظبط الإعدادات", "Let's set it up");
  } else if (id === "language") {
    title = L("اختار اللغة", "Choose your language");
    body = (<div className="space-y-2.5" role="radiogroup">
      {([["ar", "العربية", true], ["en", "English", false]] as const).map(([l, n, d]) => <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => setLang(l)} className={`w-full text-start ${sel(lang === l)}`}>{radio(lang === l)}<span className="text-sm font-bold text-ink">{n}{d && <Tag>{L("افتراضي", "Default")}</Tag>}</span></button>)}
      <p className="text-xs text-muted">{L("تقدر تغيّرها بعدين من الإعدادات.", "You can change it later in Settings.")}</p></div>);
    ifSkip = L("العربية.", "Arabic.");
  } else if (id === "place") {
    title = L("أنت فين؟", "Where are you?");
    body = (<div className="space-y-4">
      <p className="text-xs leading-relaxed text-muted">{L("عشان نحسب مواقيت الصلاة. الموقع بيفضل على تليفونك.", "To work out prayer times. Your location stays on your phone.")}</p>
      {city && !changeCity ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-brown bg-brown/5 p-3"><span className="text-sm font-bold text-ink">✓ {city}</span><button type="button" onClick={() => setChangeCity(true)} className="min-h-10 rounded-full border border-brown px-4 text-sm font-semibold text-brown">{L("تغيير", "Change")}</button></div>
      ) : <div className="rounded-2xl border border-line bg-card p-3"><CityPicker onDone={() => setChangeCity(false)} /></div>}
      <label className="block text-sm font-bold text-ink">{L("طريقة حساب المواقيت", "Calculation method")}<Tag>{L("الأنسب لبلدك مختارة", "Best for your country is selected")}</Tag>
        <select className={field} value={ps.method} onChange={(e) => prayerStore.setMethod(Number(e.target.value))}>{METHODS.map((m) => <option key={m.id} value={m.id}>{lang === "ar" ? m.ar : m.en}{m.id === defaultMethod() ? ` (${L("افتراضي", "default")})` : ""}</option>)}</select>
      </label>
      <p className="text-xs text-muted">{L("وقت العصر والتاريخ الهجري تلاقيهم في الإعدادات.", "Asr time and Hijri date are in Settings.")}</p></div>);
    ifSkip = L("هنطلب منك تختار مدينة من الرئيسية، لأن مفيش مواقيت ولا أذان من غير مدينة. الحساب: " + (methodName?.ar ?? "") + ".", "the Home screen will ask you to choose a city, because there are no times or adhan without one. Method: " + (methodName?.en ?? "") + ".");
  } else if (id === "adhan") {
    title = L("تنبيه الأذان", "Adhan alerts");
    body = (<div className="space-y-2.5">
      <div className="overflow-hidden rounded-2xl border border-line bg-card"><Switch on={p.on} label={L("فعّل تنبيهات الأذان", "Turn on adhan alerts")} hint={L("لكل الصلوات الخمس. تقدر تختار صلوات من الإعدادات.", "For all five prayers. Pick prayers in Settings.")} onClick={() => setP({ on: !p.on })} /></div>
      {p.on && (<>
        <div className="space-y-2" role="radiogroup">{VOICES.map(([f, ar, en]) => (
          <div key={f} className={sel(p.sound === f)}>
            <button type="button" role="radio" aria-checked={p.sound === f} onClick={() => setP({ sound: f as typeof p.sound })} className="flex min-h-10 flex-1 items-center gap-3 text-start">{radio(p.sound === f)}<span className="text-sm font-bold text-ink">{L(ar, en)}{f === "muezzin1" && <Tag>{L("افتراضي", "Default")}</Tag>}</span></button>
            <button type="button" onClick={() => preview(f)} aria-label={(playing === f ? L("إيقاف ", "Stop ") : L("استماع ", "Listen ")) + L(ar, en)} className="grid size-10 shrink-0 place-items-center rounded-full border border-gold/50 text-brown">{playing === f ? "■" : "▶"}</button>
          </div>))}</div>
        <div className="overflow-hidden rounded-2xl border border-line bg-card">
          <Switch on={p.alarm} label={L("يشتغل حتى لو صامت", "Play even on silent")} hint={L("بصوت المنبّه. دوس زر الصوت في التليفون يوقف الأذان.", "Uses the alarm volume. Press a volume button to stop the adhan.")} onClick={() => setP({ alarm: !p.alarm })} />
          <div className="border-t border-gold/20"><Switch on={p.fajr} label={L("أذان فجر خاص", "Special Fajr adhan")} onClick={() => setP({ fajr: !p.fajr })} /></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { stopPreview(); testAlert().catch(() => {}); }} className={btn}>{L("جرّب الأذان بعد 6 ثواني", "Test in 6 seconds")}</button>
          <button type="button" onClick={() => { stopAdhan(); stopPreview(); }} className="min-h-11 rounded-full border border-brown px-5 text-sm font-semibold text-brown">{L("إيقاف", "Stop")}</button>
        </div>
        <p className="text-xs text-muted">{L("تقدر تجرّب الصوت دلوقتي وانت فاتح التطبيق، أو تقفل الشاشة وتستنى.", "You can test now with the app open, or lock the screen and wait.")}</p>
      </>)}</div>);
    ifSkip = L("الأذان شغّال للخمس صلوات بمؤذن ١ وفجر خاص، ويشتغل حتى في الصامت.", "the adhan stays on for all five prayers with Muezzin 1 and a special Fajr, and plays even on silent.");
  } else if (id === "perms") {
    title = L("عشان الأذان يوصلك", "So the adhan reaches you");
    body = (<div className="space-y-2.5">
      {permRow(L("الإشعارات", "Notifications"), L("عشان يظهر إشعار الأذان في وقته", "So the adhan notification can appear on time"), perm?.notifications === "granted", L("سماح", "Allow"), () => { askNotifications().then(refresh); })}
      {permRow(L("المنبّهات الدقيقة", "Exact alarms"), L("عشان الأذان يرن في الدقيقة بالظبط مش متأخر", "So the adhan rings on the exact minute"), !!perm?.exact, L("سماح", "Allow"), () => { openExactSettings().catch(() => {}); })}
      {permRow(L("البطارية بدون قيود", "Unrestricted battery"), L("عشان التليفون ما يأخّرش الأذان (شاومي وأوبو وسامسونج)", "So the phone does not delay the adhan (Xiaomi, Oppo, Samsung)"), battery, L("فتح", "Open"), () => { openBattery(); })}
      {permRow(L("الموقع", "Location"), L("عشان نحسب مواقيت مدينتك، ومش بيطلع من تليفونك", "To work out your city's times; it never leaves your phone"), !!ps.loc, L("اختار مدينة", "Pick a city"), () => go(STEPS.indexOf("place")))}
      <p className="text-xs text-muted">{L("لو رفضت أي إذن التطبيق يكمل عادي.", "If you refuse any permission the app carries on as normal.")}</p></div>);
    ifSkip = L("مفيش إذن بيتطلب غصب. من غير الإشعارات والمنبّهات الأذان مش هيرن.", "no permission is forced. Without notifications and exact alarms the adhan will not ring.");
  } else {
    const issues: ReactNode[] = [];
    if (!ps.loc) issues.push(<div key="c" className="flex items-center justify-between gap-3"><span>{L("لسه ما اخترتش مدينة، فمفيش مواقيت ولا أذان.", "No city yet, so there are no times or adhan.")}</span><button type="button" onClick={() => go(STEPS.indexOf("place"))} className="shrink-0 underline">{L("اختار", "Choose")}</button></div>);
    if (isNative && p.on && perm && perm.notifications !== "granted") issues.push(<div key="n" className="flex items-center justify-between gap-3"><span>{L("الإشعارات لسه مش مسموحة، فالأذان مش هيرن.", "Notifications are not allowed yet, so the adhan will not ring.")}</span><button type="button" onClick={() => { askNotifications().then(refresh); }} className="shrink-0 underline">{L("اسمح الآن", "Allow now")}</button></div>);
    if (isNative && p.on && perm && perm.notifications === "granted" && !perm.exact) issues.push(<div key="e" className="flex items-center justify-between gap-3"><span>{L("المنبّهات الدقيقة مش مسموحة، الأذان ممكن يتأخر دقائق.", "Exact alarms are off, so the adhan may be minutes late.")}</span><button type="button" onClick={() => { openExactSettings().catch(() => {}); }} className="shrink-0 underline">{L("اسمح", "Allow")}</button></div>);
    title = L("تمام، كله جاهز", "All set");
    body = (<div className="flex flex-col items-center pt-4 text-center"><Emblem size={84} />
      <p className="mt-5 text-sm leading-8 text-muted">{city ?? L("بدون مدينة", "No city yet")} · {lang === "ar" ? methodName?.ar : methodName?.en}<br />{isNative ? (p.on ? `${L("الأذان", "Adhan")}: ${sound ? L(sound[1], sound[2]) : L("نغمة", "sound")} · ${L("شغّال", "on")}` : L("الأذان: مقفول", "Adhan: off")) : ""}</p>
      {issues.length > 0 && <div className="mt-4 w-full space-y-2 rounded-2xl border border-gold bg-[#fff3dc] p-3 text-start text-xs leading-relaxed text-[#7a4a10]">{issues.map((x, i) => <div key={i}>{x}</div>)}</div>}
      <p className="mt-4 rounded-xl border border-line bg-card px-3 py-2 text-xs leading-relaxed text-brown">{L("لتغيير أي حاجة: المزيد ‹ الإعدادات. وتقدر تشوف المقدمة تاني من هناك.", "To change anything: More › Settings. You can replay this intro from there.")}</p></div>);
  }
  const last = id === "done", first = id === "welcome";
  return (
    <div className="fixed inset-0 z-[60] flex justify-center bg-bg" role="dialog" aria-modal="true" aria-label={L("مقدمة نور", "Noor intro")}>
      <div className="flex h-full w-full max-w-[430px] flex-col">
        <div className="flex items-center justify-between px-5 pb-1 pt-5">
          <span className="min-w-14">{!first && <button type="button" onClick={() => go(idx - 1)} className="min-h-10 text-sm font-bold text-gold-dark">{L("رجوع ›", "‹ Back")}</button>}</span>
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
            <button type="button" onClick={() => go(idx + 1)} className="min-h-12 w-full rounded-full bg-brown text-base font-bold text-white">{cta}</button>
            <button type="button" onClick={() => (first ? finish("/") : go(idx + 1))} className="min-h-11 w-full text-center text-sm font-bold text-gold-dark underline">{first ? L("تخطي الإعدادات", "Skip setup") : L("تخطي", "Skip")}</button>
          </>)}
          <p className="text-center text-xs text-muted">{first ? L("تقدر تظبط كل حاجة من جوه التطبيق بعدين: المزيد ‹ الإعدادات.", "You can set everything inside the app later: More › Settings.") : L("تقدر تغيّر أي اختيار بعدين من المزيد ‹ الإعدادات.", "You can change any choice later in More › Settings.")}</p>
        </div>
      </div>
    </div>
  );
}
