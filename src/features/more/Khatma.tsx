import { useState } from "react";
import { Link } from "react-router-dom";
import SubPage, { useL } from "../../shared/components/SubPage";
import AsyncView from "../../shared/components/AsyncView";
import { useAsync } from "../../shared/hooks/useAsync";
import { quranService, lastRead } from "../quran/quranService";
import { khatma, planToday, portion, pagesOf, posOf, streaks, missedDays, endDate, dayDate, ramadanPlan, type Plan } from "./lib/khatma";
import { hadj } from "./lib/hijri";
import { isNative, askNotifications } from "../prayer/native";
import { btn } from "./ui";
import { Switch } from "./settingsUi";

const PRESETS: [number, string, string][] = [[7, "٧ أيام", "7 days"], [15, "١٥ يوم", "15 days"], [30, "٣٠ يوم", "30 days"], [60, "٦٠ يوم", "60 days"], [90, "٩٠ يوم", "90 days"]];

export function Khatma() {
  const { L, nf, lang } = useL();
  const plan = khatma.use();
  const adj = hadj.use();
  const [state, retry] = useAsync(() => quranService.listSurahs(), []);
  const [pick, setPick] = useState<number | "ramadan" | "custom">(30);
  const [custom, setCustom] = useState("45");
  const fmt = (d: Date) => new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en", { day: "numeric", month: "long" }).format(d);
  return (
    <SubPage title={L("خطة الختمة", "Khatma plan")}>
      <AsyncView state={state} retry={retry}>
        {(surahs) => {
          const counts = surahs.map((s) => s.numberOfAyahs);
          const total = counts.reduce((a, b) => a + b, 0);
          const name = (n: number) => surahs[n - 1].name;
          const start = (days: number, kind: Plan["kind"], from?: Date) => {
            const lr = lastRead.get();
            khatma.set({ days, start: (from ?? new Date()).toISOString(), done: [], kind, base: lr ? { surah: lr.surah, ayah: lr.ayah } : null, remind: plan?.remind });
          };
          const rp = ramadanPlan(adj);
          const days = pick === "ramadan" ? rp.days : pick === "custom" ? Math.min(365, Math.max(1, Number(custom) || 30)) : pick;
          const perDay = Math.ceil(total / days), pages = pagesOf(perDay);
          if (plan) {
            const di = planToday(plan), pt = portion(counts, plan.days, di), set = new Set(plan.done);
            const { cur, best } = streaks(plan), missed = missedDays(plan), pct = Math.round((plan.done.length / plan.days) * 100);
            const lr = lastRead.get();
            const endPos = posOf(counts, pt.to.surah, pt.to.ayah), fromPos = posOf(counts, pt.from.surah, pt.from.ayah);
            const hp = lr ? posOf(counts, lr.surah, lr.ayah) : 0;
            const inside = !!lr && hp >= fromPos && hp < endPos;
            const part = inside ? Math.round(((hp - fromPos + 1) / (endPos - fromPos + 1)) * 100) : set.has(di) ? 100 : 0;
            const go = inside && lr ? `/surah/${lr.surah}#a${lr.ayah}` : `/surah/${pt.from.surah}#a${pt.from.ayah}`;
            const week = [6, 5, 4, 3, 2, 1, 0].map((b) => di - b);
            const mp = missed.length ? portion(counts, plan.days, missed[0]) : null;
            const missedPages = missed.reduce((a, k) => a + pagesOf(portion(counts, plan.days, k).count), 0);
            const R = 44, C = 2 * Math.PI * R;
            const setRemind = async (on: boolean, t = plan.remind?.t ?? "05:30") => {
              if (on && isNative) await askNotifications().catch(() => false);
              khatma.set({ ...plan, remind: { on, t } });
            };
            return (
              <div className="mx-4 space-y-3">
                <div className="card p-4 text-center">
                  <div className="relative mx-auto size-28">
                    <svg viewBox="0 0 100 100" className="size-28 -rotate-90" aria-hidden><circle cx="50" cy="50" r={R} fill="none" stroke="var(--beige)" strokeWidth="9" /><circle cx="50" cy="50" r={R} fill="none" stroke="var(--gold)" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} /></svg>
                    <span className="absolute inset-0 grid place-items-center text-xl font-bold text-brown">{nf(pct)}٪</span>
                  </div>
                  <p className="mt-2 font-bold text-ink">{L(`ختمة ${nf(plan.days)} يوم · يوم ${nf(di + 1)}`, `${plan.days}-day khatma · day ${di + 1}`)}</p>
                  <p className="text-xs text-muted">{L(`هتخلص بإذن الله يوم ${fmt(endDate(plan))}`, `Finishing, God willing, on ${fmt(endDate(plan))}`)}</p>
                  <p className="mt-2 flex flex-wrap justify-center gap-2 text-xs font-bold text-[#7a5a1e]">
                    <span className="rounded-full border border-gold/50 bg-beige px-3 py-0.5">{L(`${nf(cur)} أيام ورا بعض`, `${cur}-day streak`)}</span>
                    <span className="rounded-full border border-gold/50 bg-beige px-3 py-0.5">{L(`أطول سلسلة ${nf(best)}`, `Best ${best}`)}</span>
                  </p>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-muted">{L("ورد اليوم", "Today's reading")}</p>
                  <p className="mt-0.5 font-bold text-ink">{L(`${name(pt.from.surah)} ${nf(pt.from.ayah)} ← ${name(pt.to.surah)} ${nf(pt.to.ayah)} · حوالي ${nf(pagesOf(pt.count))} صفحة`, `${name(pt.from.surah)} ${pt.from.ayah} to ${name(pt.to.surah)} ${pt.to.ayah} · about ${pagesOf(pt.count)} pages`)}</p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-beige"><div className="h-full rounded-full bg-gold" style={{ width: `${part}%` }} /></div>
                  <p className="mt-1 text-xs text-muted">{set.has(di) ? L("خلّصت ورد اليوم ✓", "Today's reading is done ✓") : inside && lr ? L(`قريت لحد ${name(lr.surah)} ${nf(lr.ayah)} (بيتحسب تلقائي)`, `Read up to ${name(lr.surah)} ${lr.ayah} (tracked automatically)`) : L("لما توصل لآخر الورد بيتعلّم تلقائي", "It ticks by itself when you reach the end")}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Link to={go} className={`${btn} text-center`}>{inside ? L("كمّل القراءة", "Continue reading") : L("افتح ورد اليوم", "Open today's reading")}</Link>
                    <button className="min-h-11 rounded-full border border-brown py-2 text-sm font-semibold text-brown" onClick={() => khatma.set({ ...plan, done: set.has(di) ? plan.done.filter((x) => x !== di) : [...plan.done, di] })}>{set.has(di) ? L("تراجع", "Undo") : L("خلّصت اليوم", "Done today")}</button>
                  </div>
                </div>
                <div className="card p-4">
                  <p className="text-xs text-muted">{L("آخر ٧ أيام", "Last 7 days")}</p>
                  <div className="mt-2 flex justify-between">
                    {week.map((k) => { const d = k >= 0 ? dayDate(plan, k) : null, ok = set.has(k), today = k === di, miss = k >= 0 && k < di && !ok;
                      return (<div key={k} className="flex-1 text-center text-[11px] text-muted"><span className={`mx-auto mb-1 grid size-8 place-items-center rounded-full text-sm ${ok ? "bg-brown text-white" : today ? "border-2 border-gold text-gold" : miss ? "bg-[#f4e3c8] font-bold text-[#a97c30]" : "bg-beige text-muted"}`}>{ok ? "✓" : miss ? "!" : ""}</span>{d ? new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en", { weekday: "narrow" }).format(d) : "–"}</div>); })}
                  </div>
                  {missed.length > 0 && mp && (
                    <div className="mt-3 rounded-xl bg-[#f4e3c8] p-3 text-xs leading-relaxed text-[#7a4a10]">
                      {L(`فاتك ${nf(missed.length)} ${missed.length > 2 ? "أيام" : "يوم"} (حوالي ${nf(missedPages)} صفحة).`, `You missed ${missed.length} day${missed.length > 1 ? "s" : ""} (about ${missedPages} pages).`)}
                      <Link to={`/surah/${mp.from.surah}#a${mp.from.ayah}`} className="ms-2 font-bold underline">{L("افتح أول ورد فاتك", "Open the first one you missed")}</Link>
                    </div>
                  )}
                </div>
                <div className="card overflow-hidden">
                  <Switch on={!!plan.remind?.on} onClick={() => setRemind(!plan.remind?.on)} label={L("فكّرني بورد اليوم", "Remind me of today's reading")} hint={isNative ? L("إشعار يومي في الوقت اللي تختاره", "A daily notification at the time you choose") : L("التذكير شغّال على تطبيق الأندرويد بس", "Reminders work in the Android app only")} />
                  {plan.remind?.on && <label className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm font-semibold text-ink">{L("وقت التذكير", "Reminder time")}<input type="time" value={plan.remind.t} onChange={(e) => e.target.value && setRemind(true, e.target.value)} className="rounded-lg border border-gold/40 bg-card px-3 py-1.5" /></label>}
                </div>
                <details className="card p-4">
                  <summary className="cursor-pointer text-sm font-bold text-brown">{L("ابدأ ختمة جديدة", "Start a new khatma")}</summary>
                  {setup()}
                </details>
                <button onClick={() => khatma.set(null)} className="min-h-11 rounded-full border border-line px-5 py-2 text-sm text-muted">{L("إلغاء الخطة", "Cancel the plan")}</button>
              </div>
            );
          }
          return <div className="mx-4">{setup()}</div>;

          function setup() {
            return (
              <div className="space-y-3">
                <p className="mt-2 text-sm font-semibold text-ink">{L("تختم في قد إيه؟", "How long to finish?")}</p>
                <div className="flex flex-wrap gap-2" role="radiogroup">
                  {PRESETS.map(([d, ar, en]) => <button key={d} type="button" role="radio" aria-checked={pick === d} onClick={() => setPick(d)} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${pick === d ? "border-brown bg-brown text-white" : "border-line bg-card text-brown"}`}>{L(ar, en)}</button>)}
                  <button type="button" role="radio" aria-checked={pick === "ramadan"} onClick={() => setPick("ramadan")} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${pick === "ramadan" ? "border-brown bg-brown text-white" : "border-line bg-card text-brown"}`}>{L("رمضان", "Ramadan")}</button>
                  <button type="button" role="radio" aria-checked={pick === "custom"} onClick={() => setPick("custom")} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${pick === "custom" ? "border-brown bg-brown text-white" : "border-line bg-card text-brown"}`}>{L("يوم مخصص…", "Custom…")}</button>
                </div>
                {pick === "custom" && <input type="number" inputMode="numeric" min={1} max={365} value={custom} onChange={(e) => setCustom(e.target.value)} className="w-28 rounded-xl border border-gold/40 bg-card px-3 py-2 text-sm" aria-label={L("عدد الأيام", "Number of days")} />}
                <div className="rounded-2xl border border-line bg-card p-3">
                  <p className="font-bold text-ink">{L(`${nf(days)} يوم = حوالي ${nf(pages)} صفحة في اليوم`, `${days} days = about ${pages} pages a day`)}</p>
                  <p className="mt-1 text-xs text-muted">{pick === "ramadan" ? L(`من ${fmt(rp.start)}${hijriNote(rp.start)}. الأيام محسوبة من التقويم الهجري في التطبيق.`, `From ${fmt(rp.start)}${hijriNote(rp.start)}. Days come from the in-app Hijri calendar.`) : L(`تبدأ النهاردة وتخلص ${fmt(new Date(Date.now() + (days - 1) * 864e5))}. القرآن (${nf(total)} آية) بيتقسم بالتساوي.`, `Starts today, ends ${fmt(new Date(Date.now() + (days - 1) * 864e5))}. The Quran (${total} ayahs) is split evenly.`)}</p>
                </div>
                <button onClick={() => start(days, pick === "ramadan" ? "ramadan" : "days", pick === "ramadan" ? rp.start : undefined)} className={`${btn} w-full`}>{L("ابدأ الختمة", "Start the khatma")}</button>
              </div>
            );
          }
          function hijriNote(_d: Date) { return ""; }
        }}
      </AsyncView>
    </SubPage>
  );
}
