import { brightness, B_MIN } from "../lib/brightness";
import { useL } from "./SubPage";

/** Brightness slider with a reset to "follow the phone". */
export default function BrightnessSlider() {
  const { L, nf } = useL();
  const b = brightness.use();
  const v = b ?? 1;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3">
        <p className="text-sm">{L("سطوع الشاشة في التطبيق", "Brightness in the app")}</p>
        <button onClick={() => brightness.set(null)} disabled={b === null} className="min-h-11 rounded-full border border-gold/40 px-3 text-xs font-semibold text-brown disabled:opacity-40">{L("تلقائي", "Auto")}</button>
      </div>
      <div className="flex items-center gap-3" dir="ltr">
        <span aria-hidden className="text-xs text-muted">☾</span>
        <input type="range" min={B_MIN * 100} max={100} step={1} value={Math.round(v * 100)} onChange={(e) => brightness.set(Number(e.target.value) / 100)}
          aria-label={L("سطوع الشاشة", "Brightness")} className="h-11 flex-1 accent-[var(--gold)]" />
        <span aria-hidden className="text-sm text-muted">☀</span>
      </div>
      <p className="text-center text-xs text-muted">{b === null ? L("حسب إعداد الهاتف", "Following the phone") : `${nf(Math.round(v * 100))}%`}</p>
    </div>
  );
}
