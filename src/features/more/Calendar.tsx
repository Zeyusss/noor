import SubPage, { useL } from "../../shared/components/SubPage";
import { hadj, hijriLabel, upcoming } from "./lib/hijri";
import { field } from "./ui";
import { daysGenAr } from "../../shared/lib/arCount";

export function Calendar() {
  const { L, lang } = useL();
  const adj = hadj.use();
  const ev = upcoming(adj);
  return (
    <SubPage title={L("التقويم والمناسبات", "Calendar and occasions")} sub={hijriLabel(new Date(), lang, adj)}>
      <section className="card mx-4 divide-y divide-line">
        {ev.map((e) => (
          <div key={e.ar} className="flex items-center justify-between px-4 py-3">
            <span><b className="block text-ink">{L(e.ar, e.en)}</b><span className="text-xs text-muted">{e.date.toLocaleDateString(lang === "ar" ? "ar-EG" : "en", { weekday: "long", day: "numeric", month: "long" })}</span></span>
            <span className="text-sm font-semibold text-brown">{e.days === 0 ? L("اليوم", "Today") : L(`بعد ${daysGenAr(e.days)}`, `in ${e.days} days`)}</span>
          </div>
        ))}
      </section>
      <label className="mx-4 mt-4 block text-sm font-semibold text-ink">{L("تعديل التاريخ الهجري", "Hijri date adjustment")}
        <select className={field} value={adj} onChange={(e) => hadj.set(Number(e.target.value))}>
          <option value={0}>{L("من غير تعديل", "No adjustment")}</option><option value={1}>{L("يوم زيادة", "+1 day")}</option><option value={-1}>{L("يوم نقص", "-1 day")}</option>
        </select>
      </label>
      <p className="mx-6 mt-3 text-center text-xs text-muted">{L("التاريخ الهجري محسوب بتقويم أم القرى على جهازك. في مصر قد يختلف يومًا عن إعلان دار الإفتاء، ويمكنك تعديله من هنا.", "The Hijri date uses the Umm al-Qura calendar on your device. In Egypt it can differ by a day from the Dar al-Ifta announcement, so you can adjust it here.")}</p>
    </SubPage>
  );
}
