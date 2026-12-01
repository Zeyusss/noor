import { useState } from "react";
import { useL } from "../../shared/components/SubPage";
import { btn } from "../more/ui";
import { pinWidget, syncWidget, widgetAvailable } from "./widget";

/** Settings card (Android app only): asks the phone's launcher to add a widget. Android always shows its own confirmation. */
export default function WidgetCard() {
  const { L } = useL();
  const [msg, setMsg] = useState<"" | "asked" | "manual">("");
  const [found, setFound] = useState<number | null>(null);
  if (!widgetAvailable) return null;
  const add = async (kind: "main" | "strip") => {
    syncWidget().catch(() => {});
    const r = await pinWidget(kind);
    setFound(typeof r.providers === "number" ? r.providers : null);
    setMsg(r.requested ? "asked" : "manual");
  };
  return (
    <div className="card p-4">
      <p className="text-sm font-semibold text-ink">{L("ويدجت الشاشة الرئيسية", "Home screen widget")}</p>
      <p className="text-xs text-muted">{L("الصلاة الجاية وباقي قد إيه، ودعاء اليوم. ولما تسمع قرآن بتظهر أزرار التحكم. بيشتغل من غير نت.", "The next prayer and the time left, and the supplication of the day. Playback controls show while the Quran plays. Works offline.")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={() => add("main")} className={btn}>{L("أضف الويدجت الكبير", "Add the large widget")}</button>
        <button onClick={() => add("strip")} className={btn}>{L("أضف الشريط الصغير", "Add the small strip")}</button>
      </div>
      {msg === "asked" && <p className="mt-2 text-xs text-green">{L("ظهرتلك نافذة من الموبايل: اختار المكان ودوس إضافة. لو ما ظهرتش اتبع الخطوات تحت.", "Your phone should show a prompt: choose the spot and tap Add. If it does not, use the steps below.")}</p>}
      {msg === "manual" && <p className="mt-2 text-xs text-ink">{L("الموبايل ده مش بيسمح بالإضافة من التطبيق.", "This phone does not allow adding from an app.")}</p>}
      {found !== null && <p className="mt-1 text-xs text-muted" dir="ltr">widgets registered: {found}</p>}
      <p className="mt-2 text-xs text-muted">{L("بالإيد: اضغط ضغطة طويلة على مكان فاضي في الشاشة الرئيسية، اختار «ويدجت»، دوّر على «نور» واسحبه.", "By hand: touch and hold an empty spot on the home screen, choose Widgets, find Noor and drag it.")}</p>
    </div>
  );
}
