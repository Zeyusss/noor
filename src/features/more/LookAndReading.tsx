import { Link } from "react-router-dom";
import { useL } from "../../shared/components/SubPage";
import BrightnessSlider from "../../shared/components/BrightnessSlider";
import { keepAwakeOn } from "../../shared/hooks/useWakeLock";
import { themeMode, setTheme, textScale, setTextScale, useResolvedTheme, type ThemeMode } from "../../shared/lib/theme";
import { ReciterPicker } from "../quran/EditionPickers";
import { COLOUR_ROWS, resetColours, setRuleColour, tajweedColours, tajweedOn } from "../quran/tajweed";
import { resolve } from "../quran/tajweedColours";
import { Collapsible, Row, Switch, labelCls } from "./settingsUi";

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
                  className={`min-h-11 rounded-lg text-sm font-semibold ${mode === m ? "bg-brown text-white shadow-sm" : "text-brown"}`}>{L(ar, en)}</button>
              ))}
            </div>
          </Row>
          <Row>
            <p className={labelCls}>{L("حجم الخط في التطبيق", "Text size in the app")}</p>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-beige p-1" role="radiogroup" aria-label={L("حجم الخط", "Text size")}>
              {([[1, "عادي", "Normal"], [1.15, "كبير", "Large"], [1.3, "أكبر", "Larger"]] as [number, string, string][]).map(([n, ar, en]) => (
                <button key={n} role="radio" aria-checked={scale === n} onClick={() => setTextScale(n)}
                  className={`min-h-11 rounded-lg text-sm font-semibold ${scale === n ? "bg-brown text-white shadow-sm" : "text-brown"}`}>{L(ar, en)}</button>
              ))}
            </div>
          </Row>
          <Row><BrightnessSlider /></Row>
          <Switch on={tj} onClick={() => tajweedOn.set(!tj)} label={L("ألوان التجويد", "Tajweed colours")} hint={L("تلوين أحكام التلاوة في صفحة السورة", "Colour the recitation rules in the surah page")} />
          {tj && <TajweedColourEditor />}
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

/** One colour per rule, for the theme on screen: the printed mushaf key until the reader picks something else. */
export function TajweedColourEditor({ open = false, bare = false }: { open?: boolean; bare?: boolean }) {
  const { L } = useL();
  const theme = useResolvedTheme();
  const overrides = tajweedColours.use();
  const colours = resolve(overrides, theme);
  const rows = (
      <div className="divide-y divide-gold/20">
        {COLOUR_ROWS.map((row) => (
          <div key={row.code} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2">
            <span className="min-w-0 text-sm" style={{ color: colours[row.code] }}>{L(row.ar, row.en)}</span>
            <span className="flex shrink-0 items-center gap-2">
              <input
                type="color"
                value={colours[row.code]}
                onChange={(e) => setRuleColour(row.code, theme, e.target.value)}
                aria-label={L(`لون ${row.ar}`, `Colour of ${row.en}`)}
                className="size-9 rounded-lg border border-gold/40 bg-transparent p-0.5"
              />
              {overrides[row.code]?.[theme] && (
                <button type="button" onClick={() => setRuleColour(row.code, theme, null)} className="text-xs text-brown underline">
                  {L("رجّع", "Reset")}
                </button>
              )}
            </span>
          </div>
        ))}
        {Object.keys(overrides).length > 0 && (
          <div className="px-4 py-3">
            <button type="button" onClick={resetColours} className="text-sm font-semibold text-brown underline">
              {L("رجّع كل الألوان", "Reset every colour")}
            </button>
          </div>
        )}
      </div>
  );
  if (bare) return rows;
  return (
    <Collapsible
      defaultOpen={open}
      title={L("ألوان القواعد", "Rule colours")}
      summary={L(
        theme === "dark" ? "بتتعدل في الوضع الداكن" : "بتتعدل في الوضع الفاتح",
        theme === "dark" ? "Editing the dark theme" : "Editing the light theme",
      )}
    >
      {rows}
    </Collapsible>
  );
}
