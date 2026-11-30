import { Link } from "react-router-dom";
import SubPage, { useL } from "../../shared/components/SubPage";
import AsyncView from "../../shared/components/AsyncView";
import { useAsync } from "../../shared/hooks/useAsync";
import { quranService } from "../quran/quranService";
import { khatma, planToday, portion } from "./lib/khatma";
import { btn } from "./ui";

export function Khatma() {
  const { L, nf } = useL();
  const plan = khatma.use();
  const [state, retry] = useAsync(() => quranService.listSurahs(), []);
  const opts: [number, string, string][] = [[30, "٣٠ يوم", "30 days"], [60, "٦٠ يوم", "60 days"], [90, "٩٠ يوم", "90 days"], [180, "٦ شهور", "6 months"], [365, "سنة", "1 year"]];
  return (
    <SubPage title={L("خطة الختمة", "Khatma plan")}>
      <AsyncView state={state} retry={retry}>
        {(surahs) => {
          const counts = surahs.map((s) => s.numberOfAyahs);
          const total = counts.reduce((a, b) => a + b, 0);
          const di = plan ? planToday(plan) : 0;
          const pt = plan ? portion(counts, plan.days, di) : null;
          const name = (n: number) => surahs[n - 1].name;
          return (
            <div className="mx-4 space-y-3">
              {plan && pt && (
                <div className="card p-4">
                  <p className="font-bold text-ink">{L(`اليوم ${nf(di + 1)} من ${nf(plan.days)}`, `Day ${di + 1} of ${plan.days}`)}</p>
                  <p className="mt-1 text-sm text-muted">{L(`من ${name(pt.from.surah)} آية ${nf(pt.from.ayah)} إلى ${name(pt.to.surah)} آية ${nf(pt.to.ayah)}`, `${name(pt.from.surah)} ${pt.from.ayah} to ${name(pt.to.surah)} ${pt.to.ayah}`)}</p>
                  <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-beige"><div className="h-full rounded-full bg-gold" style={{ width: `${Math.round((plan.done.length / plan.days) * 100)}%` }} /></div>
                  <p className="mt-1 text-xs text-muted">{nf(Math.round((plan.done.length / plan.days) * 100))}٪ · {L(`${nf(plan.done.length)} يوم خلصتهم`, `${plan.done.length} days done`)}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Link to={`/surah/${pt.from.surah}#a${pt.from.ayah}`} className={`${btn} text-center`}>{L("افتح ورد اليوم", "Open today's reading")}</Link>
                    <button className="min-h-11 rounded-full border border-brown py-2 text-sm font-semibold text-brown" onClick={() => khatma.set({ ...plan, done: plan.done.includes(di) ? plan.done.filter((x) => x !== di) : [...plan.done, di] })}>
                      {plan.done.includes(di) ? L("تراجع", "Undo") : L("خلّصت اليوم", "Done today")}
                    </button>
                  </div>
                </div>
              )}
              <p className="text-sm font-semibold text-ink">{L("تخلّص القرآن في كام يوم؟", "Finish the Quran in how many days?")}</p>
              <div className="flex flex-wrap gap-2">
                {opts.map(([d, ar, en]) => (
                  <button key={d} onClick={() => khatma.set({ days: d, start: new Date().toISOString(), done: [] })}
                    className={`min-h-11 rounded-full border px-4 py-2 text-sm font-semibold ${plan?.days === d ? "border-brown bg-brown text-white" : "border-line bg-card text-brown"}`}>{L(ar, en)}</button>
                ))}
              </div>
              <p className="text-xs text-muted">{L(`هنقسم القرآن (${nf(total)} آية) على الأيام بالتساوي. لو فاتك يوم مفيش مشكلة، الورد بيتحدد بالتاريخ.`, `The Quran (${total} ayahs) is split evenly over the days. If you miss a day nothing breaks: the daily portion follows the date.`)}</p>
              {plan && <button onClick={() => khatma.set(null)} className="min-h-11 rounded-full border border-line px-5 py-2 text-sm text-muted">{L("إلغاء الخطة", "Cancel the plan")}</button>}
            </div>
          );
        }}
      </AsyncView>
    </SubPage>
  );
}
