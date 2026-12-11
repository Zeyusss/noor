import { Link } from "react-router-dom";
import AsyncView from "../../shared/components/AsyncView";
import { useL } from "../../shared/components/SubPage";
import { useAsync } from "../../shared/hooks/useAsync";
import { adhkarDone, isDone, loadHisn, pickAdhkar, markDone, viewOf } from "./adhkar";
import { ruled } from "../../shared/lib/ruled";
import { dayKey, ddmmyyyy, secondsNow, usePrayerStore, type Day } from "../prayer/prayer";
import { adhkarAr } from "../../shared/lib/arCount";

const PN = { Fajr: ["الفجر", "Fajr"], Dhuhr: ["الظهر", "Dhuhr"], Asr: ["العصر", "Asr"], Maghrib: ["المغرب", "Maghrib"], Isha: ["العشاء", "Isha"] } as const;

/** One small reminder card, chosen by the time of day and the saved prayer times. It shows only while the app is open. */
export default function AdhkarCard() {
  const { L } = useL();
  const s = usePrayerStore();
  const done = adhkarDone.use();
  const day: Day | undefined = s.loc ? s.days[dayKey(s.loc, s.method, ddmmyyyy(0))] : undefined;
  const nowMin = Math.floor((day ? secondsNow(day.tz) : secondsNow(Intl.DateTimeFormat().resolvedOptions().timeZone)) / 60);
  const pick = pickAdhkar(day, nowMin);
  const [state, retry] = useAsync(() => loadHisn(), []);
  if (!pick || isDone(done, pick.key)) return null;
  const title = pick.kind === "morning" ? L("أذكار الصباح", "Morning adhkar")
    : pick.kind === "evening" ? L("أذكار المساء", "Evening adhkar")
    : pick.kind === "sleep" ? L("أذكار النوم", "Adhkar before sleep")
    : L(`أذكار بعد صلاة ${PN[pick.prayer!][0]}`, `Adhkar after ${PN[pick.prayer!][1]}`);
  const hint = pick.kind === "after" ? L("تذكير بعد الصلاة", "Reminder after prayer") : pick.kind === "sleep" ? L("قبل ما تنام", "Before you sleep") : L("وقتها الآن", "Their time is now");
  return (
    <section className="card mx-4 mt-3 p-4" style={{ borderColor: "color-mix(in srgb, var(--gold) 60%, transparent)" }} aria-label={title}>
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-bold text-brown">{title}</h2>
        <span className="text-[11px] text-muted">{hint}</span>
      </div>
      <AsyncView state={state} retry={retry}>
        {(cats) => {
          const c = viewOf(cats, pick.route ?? String(pick.id))!;
          const first = c.items[0];
          return (
            <>
              <p lang="ar" dir="rtl" className="quran-text mt-2 line-clamp-3 text-ink" style={ruled(19, 2.3)}>{first.t}</p>
              <div className="mt-3 flex items-center gap-2">
                <Link to={`/more/adhkar/${pick.route ?? pick.id}?k=${pick.key}`} className="inline-flex min-h-11 items-center rounded-full bg-brown px-5 py-1.5 text-sm font-semibold text-white">{L("افتح الأذكار", "Open")}</Link>
                <button onClick={() => markDone(pick.key)} className="min-h-11 rounded-full border border-line px-4 py-1.5 text-sm text-brown">{L("أتممتها", "Done")}</button>
                <span className="ms-auto text-xs text-muted">{L(adhkarAr(c.items.length), `${c.items.length} adhkar`)}</span>
              </div>
            </>
          );
        }}
      </AsyncView>
    </section>
  );
}
