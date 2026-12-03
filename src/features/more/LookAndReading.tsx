import { Link } from "react-router-dom";
import { useL } from "../../shared/components/SubPage";
import BrightnessSlider from "../../shared/components/BrightnessSlider";
import { keepAwakeOn } from "../../shared/hooks/useWakeLock";
import { themeMode, setTheme, textScale, setTextScale, type ThemeMode } from "../../shared/lib/theme";
import { ReciterPicker } from "../quran/EditionPickers";
import { tajweedOn } from "../quran/tajweed";
import { Row, Switch, labelCls } from "./settingsUi";

/** The rows of "Look and reading". Used by Settings and by the first-run intro so the two never differ. `withLanguage` adds the language link (the intro has its own language step). */
export function LookAndReading({ withLanguage = true }: { withLanguage?: boolean }) {
  const { L } = useL();
  const mode = themeMode.use(), scale = textScale.use(), tj = tajweedOn.use(), awake = keepAwakeOn.use();
  return (
    <>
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
          {withLanguage && (
          <Link to="/language" className="flex min-h-12 items-center justify-between gap-3 px-4 py-2">
              <span><span className={labelCls}>{L("اللغة", "Language")}</span><span className="block text-xs text-muted">{L("العربية أو الإنجليزية", "Arabic or English")}</span></span>
              <span className="text-gold-dark" aria-hidden>{L("‹", "›")}</span>
            </Link>
          )}
    </>
  );
}
