import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SubPage, { useL } from "../../shared/components/SubPage";
import { ReciterPicker } from "../quran/EditionPickers";
import { quranService } from "../quran/quranService";
import { alertOn, chime } from "../prayer/PrayerAlert";
import NativeAlerts, { AdhanTroubleshoot, NativeReminders } from "../prayer/NativeAlerts";
import { isNative } from "../prayer/native";
import { METHODS, TUNE_MAX, defaultMethod, prayerStore, usePrayerStore, type Tune } from "../prayer/prayer";
import { restartOnboarding } from "../onboarding/onboarding";
import { offline } from "../downloads/offline";
import CityPicker from "../prayer/CityPicker";
import { cityLabel } from "../prayer/cities";
import { hadj } from "./lib/hijri";
import { field, btn } from "./ui";
import { Collapsible, Row, Section, Switch, labelCls } from "./settingsUi";
import { tajweedOn } from "../quran/tajweed";
import BrightnessSlider from "../../shared/components/BrightnessSlider";
import { keepAwakeOn } from "../../shared/hooks/useWakeLock";
import { themeMode, setTheme, textScale, setTextScale, type ThemeMode } from "../../shared/lib/theme";

export function MoreSettings() {
  const { L, lang, nf } = useL();
  const ps = usePrayerStore();
  const [pickCity, setPickCity] = useState(false);
  const nav = useNavigate();
  const adj = hadj.use();
  const mode = themeMode.use();
  const scale = textScale.use();
  const tj = tajweedOn.use();
  const awake = keepAwakeOn.use();
  const [dl, setDl] = useState<{ i: number; fail: number; run: boolean } | null>(null);
  async function downloadAll() {
    setDl({ i: 0, fail: 0, run: true });
    let fail = 0;
    try {
      const all = await quranService.listSurahs();
      for (let i = 0; i < all.length; i++) {
        setDl({ i: i + 1, fail, run: true });
        await offline.download(all[i], "text");
      }
    } catch { fail++; }
    setDl((s) => ({ i: s?.i ?? 0, fail, run: false }));
  }
  const methodName = METHODS.find((m) => m.id === ps.method);
  return (
    <SubPage title={L("الإعدادات", "Settings")} sub={L("خصّص نور كما يناسبك", "Make Noor yours")}>
      <div className="mx-4 space-y-6">
        <Section title={L("المدينة والمواقيت", "City and prayer times")} hint={L("تُحسب على هاتفك ولا يغادر موقعك جهازك.", "Calculated on your phone. Your location never leaves it.")}>
          <Row>
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0"><span className={labelCls}>{L("المدينة", "City")}</span><span className="block text-sm text-muted">{ps.loc ? (cityLabel(ps.loc, lang) ?? `${ps.loc.lat.toFixed(2)}, ${ps.loc.lon.toFixed(2)}`) : L("لم تُحدَّد بعد", "Not set yet")}</span></span>
              <button onClick={() => setPickCity((v) => !v)} className="min-h-11 shrink-0 rounded-full border border-brown px-4 text-sm font-semibold text-brown">{L("تغيير", "Change")}</button>
            </div>
            {pickCity && <div className="mt-3"><CityPicker onDone={() => setPickCity(false)} /></div>}
          </Row>
          <Row>
            <label className={labelCls}>{L("طريقة الحساب", "Calculation method")}
              <select className={field} value={ps.method} onChange={(e) => prayerStore.setMethod(Number(e.target.value))}>{METHODS.map((m) => <option key={m.id} value={m.id}>{lang === "ar" ? m.ar : m.en}</option>)}</select>
            </label>
            {methodName && <p className="mt-1 text-xs text-muted">{L("إذا لم تكن متأكدًا فاتركها على الافتراضي.", "If unsure, keep the default.")}</p>}
          </Row>
          <Collapsible title={L("تعديل المواقيت بالدقائق", "Adjust times by minutes")} summary={Object.values(ps.tune).some(Boolean) ? L("معدَّلة", "Adjusted") : L("بدون تعديل", "No adjustment")}>
            <Row>
              <p className="text-xs text-muted">{L("لو مسجد منطقتك يختلف عن التطبيق بدقيقة أو اثنتين. من ١٠- إلى ١٠+ دقائق لكل صلاة. يُطبَّق على المواقيت المعروضة وعلى تنبيهات الأذان.", "If your local mosque differs by a minute or two. From -10 to +10 minutes per prayer. Applies to the times shown and to the adhan alerts.")}</p>
              <div className="mt-3 space-y-2">
                {(["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as (keyof Tune)[]).map((n) => {
                  const v = ps.tune[n], nm = { Fajr: ["الفجر", "Fajr"], Dhuhr: ["الظهر", "Dhuhr"], Asr: ["العصر", "Asr"], Maghrib: ["المغرب", "Maghrib"], Isha: ["العشاء", "Isha"] }[n];
                  const stepBtn = "grid size-11 place-items-center rounded-full border border-brown text-lg font-semibold text-brown disabled:opacity-40";
                  return (
                    <div key={n} className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-ink">{L(nm[0], nm[1])}</span>
                      <span className="flex items-center gap-2" dir="ltr">
                        <button type="button" className={stepBtn} disabled={v <= -TUNE_MAX} aria-label={L("أنقص دقيقة من ", "One minute less for ") + L(nm[0], nm[1])} onClick={() => prayerStore.setTune(n, v - 1)}>−</button>
                        <span className="w-14 text-center text-sm tabular-nums text-ink" aria-live="polite">{v > 0 ? `+${v}` : v} {L("د", "min")}</span>
                        <button type="button" className={stepBtn} disabled={v >= TUNE_MAX} aria-label={L("زد دقيقة على ", "One minute more for ") + L(nm[0], nm[1])} onClick={() => prayerStore.setTune(n, v + 1)}>+</button>
                      </span>
                    </div>
                  );
                })}
              </div>
              {Object.values(ps.tune).some(Boolean) && <button type="button" onClick={() => prayerStore.resetTune()} className="mt-3 min-h-11 rounded-full border border-brown px-5 text-sm font-semibold text-brown">{L("إلغاء كل التعديلات", "Clear all adjustments")}</button>}
            </Row>
          </Collapsible>
          <Collapsible title={L("العصر والتاريخ الهجري", "Asr and Hijri date")} summary={L("للضبط الدقيق", "Fine tuning")}>
            <Row>
              <label className={labelCls}>{L("وقت العصر", "Asr time")}
                <select className={field} value={ps.school} onChange={(e) => prayerStore.setSchool(Number(e.target.value) as 0 | 1)}>
                  <option value={0}>{L("الجمهور (ظل المثل)", "Standard (shadow = 1x)")}</option><option value={1}>{L("الأحناف (ظل المثلين)", "Hanafi (shadow = 2x)")}</option>
                </select>
              </label>
            </Row>
            <Row>
              <label className={labelCls}>{L("تعديل التاريخ الهجري", "Hijri date adjustment")}
                <select className={field} value={adj} onChange={(e) => { const v = Number(e.target.value) as -1 | 0 | 1; hadj.set(v); prayerStore.setAdj(v); }}>
                  <option value={0}>{L("من غير تعديل", "No adjustment")}</option><option value={1}>{L("يوم زيادة", "+1 day")}</option><option value={-1}>{L("يوم نقص", "-1 day")}</option>
                </select>
              </label>
            </Row>
          </Collapsible>
        </Section>

        {isNative ? <><NativeAlerts /><NativeReminders /></> : (
          <Section title={L("التنبيه", "Alert")}>
            <Row>
              <p className="text-xs text-muted">{L("نغمة وإشعار داخل التطبيق عند دخول الوقت. يعمل والتطبيق مفتوح فقط: صفحة الويب لا تستطيع التنبيه وهي مغلقة.", "A chime and banner inside the app when the time comes. It works only while the app is open: a web page cannot ring when closed.")}</p>
              <button onClick={() => { const v = !alertOn.get(); alertOn.set(v); if (v) chime(); }} aria-pressed={alertOn.use()} className={`${btn} mt-3`}>{alertOn.use() ? L("مفعّل، اضغط للإيقاف", "On, tap to turn off") : L("فعّل التنبيه", "Turn on")}</button>
            </Row>
          </Section>
        )}

        <Section title={L("المظهر والقراءة", "Look and reading")}>
          <Row>
            <p className={labelCls}>{L("المظهر", "Appearance")}</p>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-beige p-1" role="radiogroup" aria-label={L("المظهر", "Appearance")}>
              {([["auto", "تلقائي", "Auto"], ["light", "فاتح", "Light"], ["dark", "داكن", "Dark"]] as [ThemeMode, string, string][]).map(([m, ar, en]) => (
                <button key={m} role="radio" aria-checked={mode === m} onClick={() => setTheme(m)}
                  className={`min-h-10 rounded-lg text-sm font-semibold ${mode === m ? "bg-brown text-white shadow-sm" : "text-brown"}`}>{L(ar, en)}</button>
              ))}
            </div>
          </Row>
          <Row>
            <p className={labelCls}>{L("حجم الخط في التطبيق", "Text size in the app")}</p>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-beige p-1" role="radiogroup" aria-label={L("حجم الخط", "Text size")}>
              {([[1, "عادي", "Normal"], [1.15, "كبير", "Large"], [1.3, "أكبر", "Larger"]] as [number, string, string][]).map(([n, ar, en]) => (
                <button key={n} role="radio" aria-checked={scale === n} onClick={() => setTextScale(n)}
                  className={`min-h-10 rounded-lg text-sm font-semibold ${scale === n ? "bg-brown text-white shadow-sm" : "text-brown"}`}>{L(ar, en)}</button>
              ))}
            </div>
          </Row>
          <Row><BrightnessSlider /></Row>
          <Switch on={tj} onClick={() => tajweedOn.set(!tj)} label={L("ألوان التجويد", "Tajweed colours")} hint={L("تلوين أحكام التلاوة في صفحة السورة", "Colour the recitation rules in the surah page")} />
          <Switch on={awake} onClick={() => keepAwakeOn.set(!awake)} label={L("إبقاء الشاشة مضاءة أثناء القراءة", "Keep the screen on while reading")} hint={L("تنطفئ الشاشة تلقائيًا بعد ١٠ دقائق بدون لمس لتوفير البطارية", "The screen turns off after 10 minutes without a touch, to save battery")} />
          <Row><ReciterPicker className="w-full font-semibold text-ink" /></Row>
          <Link to="/language" className="flex min-h-12 items-center justify-between gap-3 px-4 py-2">
            <span><span className={labelCls}>{L("اللغة", "Language")}</span><span className="block text-xs text-muted">{L("العربية أو الإنجليزية", "Arabic or English")}</span></span>
            <span className="text-gold-dark" aria-hidden>{L("‹", "›")}</span>
          </Link>
        </Section>

        <Section title={L("بياناتك", "Your data")}>
          <Collapsible title={L("القرآن بدون إنترنت", "Quran offline")} summary={L("حمّل نص القرآن على جهازك", "Save the Quran text on this device")}>
            <Row>
              <p className="text-xs text-muted">{L("يحمّل نص القرآن كله (والترجمة المختارة) على جهازك. أما الصوت فيُحمَّل من صفحة التحميلات.", "Saves the whole Quran text (and the chosen translation) on this device. Audio is downloaded from the Downloads screen.")}</p>
              <button onClick={downloadAll} disabled={dl?.run} className={`${btn} mt-3 disabled:opacity-60`}>{dl?.run ? `${nf(dl.i)} / ${nf(114)}` : L("حمّل القرآن كله للجهاز", "Download the whole Quran")}</button>
              {dl && !dl.run && <p className="mt-2 text-xs text-green">{dl.fail ? L("حدثت مشكلة، حاول مرة أخرى", "Something failed, try again") : L("تم، القرآن كله الآن على جهازك", "Done, the whole Quran is on this device")}</p>}
            </Row>
          </Collapsible>
          <Collapsible title={L("المقدمة والإعدادات الافتراضية", "Intro and defaults")} summary={L("شاهد المقدمة مرة أخرى أو استعد الافتراضي", "Replay the intro or restore defaults")}>
            <Row>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { restartOnboarding(); nav("/", { replace: true }); }} className="min-h-11 rounded-full border border-brown px-5 text-sm font-semibold text-brown">{L("شاهد المقدمة مرة أخرى", "Replay the intro")}</button>
                <button type="button" onClick={() => {
                  if (!window.confirm(L("هل تريد إعادة المظهر وطريقة الحساب والعصر والهجري إلى الافتراضي؟ تبقى المدينة والقارئ وتنبيهات الأذان كما هي.", "Restore appearance, calculation method, Asr and Hijri to defaults? Your city, reciter and adhan alerts stay as they are."))) return;
                  setTheme("auto"); setTextScale(1); prayerStore.setMethod(defaultMethod()); prayerStore.setSchool(0); hadj.set(0); prayerStore.setAdj(0);
                }} className="min-h-11 rounded-full border border-brown px-5 text-sm font-semibold text-brown">{L("استعادة الافتراضي", "Restore defaults")}</button>
              </div>
            </Row>
          </Collapsible>
          <Row>
            <p className="text-xs text-muted">{L("يمسح كل ما يحفظه نور على هذا الجهاز: الإعدادات والتقدّم والتحميلات وتنبيهات الأذان.", "Removes everything Noor keeps on this device: settings, progress, downloads and adhan alerts.")}</p>
            <Link to="/more/delete-data" className="mt-2 inline-flex min-h-11 items-center rounded-full border border-[#9b2c2c] px-5 text-sm font-semibold text-[#9b2c2c]">{L("حذف كل بياناتي", "Delete all my data")}</Link>
          </Row>
        </Section>

        {isNative && <AdhanTroubleshoot />}

        <Section title={L("مساعدة", "Help")}>
          <Link to="/more/permissions" className="flex min-h-12 items-center justify-between gap-3 px-4 py-2">
            <span><span className={labelCls}>{L("الأذونات", "Permissions")}</span><span className="block text-xs text-muted">{L("ما يستخدمه التطبيق ولماذا", "What the app uses and why")}</span></span>
            <span className="text-gold-dark" aria-hidden>{L("‹", "›")}</span>
          </Link>
          <Link to="/help" className="flex min-h-12 items-center justify-between gap-3 px-4 py-2">
            <span><span className={labelCls}>{L("المساعدة والدعم", "Help and support")}</span></span>
            <span className="text-gold-dark" aria-hidden>{L("‹", "›")}</span>
          </Link>
        </Section>
      </div>
    </SubPage>
  );
}
