import { useState } from "react";
import { Link } from "react-router-dom";
import SubPage, { useL } from "../../shared/components/SubPage";
import { ReciterPicker } from "../quran/EditionPickers";
import { quranService } from "../quran/quranService";
import { alertOn, chime } from "../prayer/PrayerAlert";
import NativeAlerts from "../prayer/NativeAlerts";
import WidgetCard from "../widget/WidgetCard";
import { isNative } from "../prayer/native";
import { METHODS, prayerStore, usePrayerStore } from "../prayer/prayer";
import { offline } from "../downloads/offline";
import CityPicker from "../prayer/CityPicker";
import { hadj } from "./lib/hijri";
import { field, btn } from "./ui";
import { tajweedOn } from "../quran/tajweed";
import { themeMode, setTheme, type ThemeMode } from "../../shared/lib/theme";

export function MoreSettings() {
  const { L, lang, nf } = useL();
  const ps = usePrayerStore();
  const [pickCity, setPickCity] = useState(false);
  const adj = hadj.use();
  const mode = themeMode.use();
  const tj = tajweedOn.use();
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
  return (
    <SubPage title={L("الإعدادات", "Settings")} sub={L("المدينة وطريقة الحساب", "Location and calculation method")}>
      <div className="mx-4 space-y-4">
        <div className="card p-4">
          <p className="text-sm font-semibold text-ink">{L("المظهر", "Appearance")}</p>
          <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label={L("المظهر", "Appearance")}>
            {([["auto", "تلقائي", "Auto"], ["light", "فاتح", "Light"], ["dark", "داكن", "Dark"]] as [ThemeMode, string, string][]).map(([m, ar, en]) => (
              <button key={m} role="radio" aria-checked={mode === m} onClick={() => setTheme(m)}
                className={`min-h-11 rounded-xl border text-sm font-semibold ${mode === m ? "border-brown bg-brown text-white" : "border-gold/30 text-brown"}`}>{L(ar, en)}</button>
            ))}
          </div>
        </div>
        <div className="card p-4">
          <p className="text-sm font-semibold text-ink">{L("المدينة", "Location")}</p>
          <p className="text-sm text-muted">{ps.loc ? (ps.loc.city ?? `${ps.loc.lat.toFixed(2)}, ${ps.loc.lon.toFixed(2)}`) : L("لسه ماتحددتش", "Not set yet")}</p>
          <button onClick={() => setPickCity((v) => !v)} className={`${btn} mt-3`}>{L("تغيير المدينة", "Change city")}</button>
          {pickCity && <div className="mt-3"><CityPicker onDone={() => setPickCity(false)} /></div>}
        </div>
        <div className="card p-4">
          <button role="switch" aria-checked={tj} onClick={() => tajweedOn.set(!tj)} className="flex min-h-11 w-full items-center justify-between gap-3 text-start">
            <span><span className="block text-sm font-semibold text-ink">{L("ألوان التجويد", "Tajweed colours")}</span><span className="block text-xs text-muted">{L("تلوين أحكام التلاوة في صفحة السورة", "Colour the recitation rules in the surah page")}</span></span>
            <span aria-hidden className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${tj ? "bg-brown" : "bg-beige"}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${tj ? "start-[22px]" : "start-0.5"}`} /></span>
          </button>
        </div>
        <label className="block text-sm font-semibold text-ink">{L("طريقة الحساب", "Calculation method")}
          <select className={field} value={ps.method} onChange={(e) => prayerStore.setMethod(Number(e.target.value))}>{METHODS.map((m) => <option key={m.id} value={m.id}>{lang === "ar" ? m.ar : m.en}</option>)}</select>
        </label>
        <label className="block text-sm font-semibold text-ink">{L("وقت العصر", "Asr time")}
          <select className={field} value={ps.school} onChange={(e) => prayerStore.setSchool(Number(e.target.value) as 0 | 1)}>
            <option value={0}>{L("الجمهور (ظل المثل)", "Standard (shadow = 1x)")}</option><option value={1}>{L("الأحناف (ظل المثلين)", "Hanafi (shadow = 2x)")}</option>
          </select>
        </label>
        <label className="block text-sm font-semibold text-ink">{L("تعديل التاريخ الهجري", "Hijri date adjustment")}
          <select className={field} value={adj} onChange={(e) => { const v = Number(e.target.value) as -1 | 0 | 1; hadj.set(v); prayerStore.setAdj(v); }}>
            <option value={0}>{L("من غير تعديل", "No adjustment")}</option><option value={1}>{L("يوم زيادة", "+1 day")}</option><option value={-1}>{L("يوم نقص", "-1 day")}</option>
          </select>
        </label>
        <div><ReciterPicker className="w-full font-semibold text-ink" /></div>
        <Link to="/language" className="card flex items-center justify-between p-4">
          <span><span className="block text-sm font-semibold text-ink">{L("اللغة", "Language")}</span><span className="block text-xs text-muted">{L("العربية أو الإنجليزية", "Arabic or English")}</span></span>
          <span className="text-gold" aria-hidden>{L("‹", "›")}</span>
        </Link>
        <div className="card p-4">
          <p className="text-sm font-semibold text-ink">{L("القرآن بدون نت", "Quran offline")}</p>
          <p className="text-xs text-muted">{L("بينزّل نص القرآن كله (والترجمة المختارة) على جهازك. الصوت بيتحمّل من صفحة التحميلات.", "Saves the whole Quran text (and the chosen translation) on this device. Audio is downloaded from the Downloads screen.")}</p>
          <button onClick={downloadAll} disabled={dl?.run} className={`${btn} mt-3 disabled:opacity-60`}>{dl?.run ? `${nf(dl.i)} / ${nf(114)}` : L("حمّل القرآن كله للجهاز", "Download the whole Quran")}</button>
          {dl && !dl.run && <p className="mt-2 text-xs text-green">{dl.fail ? L("حصلت مشكلة، جرّب تاني", "Something failed, try again") : L("تمام، القرآن كله بقى على جهازك", "Done, the whole Quran is on this device")}</p>}
        </div>
        {isNative && <WidgetCard />}
        {isNative ? <NativeAlerts /> : (
        <div className="card p-4">
          <p className="text-sm font-semibold text-ink">{L("تنبيه وقت الصلاة", "Prayer time alert")}</p>
          <p className="text-xs text-muted">{L("نغمة وإشعار جوّه التطبيق لما الوقت يدخل. بيشتغل والتطبيق مفتوح بس: صفحة الويب مبتقدرش ترنّ وهي مقفولة.", "A chime and banner inside the app when the time comes. It works only while the app is open: a web page cannot ring when closed.")}</p>
          <button onClick={() => { const v = !alertOn.get(); alertOn.set(v); if (v) chime(); }} aria-pressed={alertOn.use()} className={`${btn} mt-3`}>{alertOn.use() ? L("شغّال، دوس للإيقاف", "On, tap to turn off") : L("فعّل التنبيه", "Turn on")}</button>
        </div>
        )}
      </div>
    </SubPage>
  );
}
