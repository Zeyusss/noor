import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import SubPage, { useL } from "../../shared/components/SubPage";
import AsyncView from "../../shared/components/AsyncView";
import { useAsync } from "../../shared/hooks/useAsync";
import { AFTER_PRAYER, MORNING_EVENING, SLEEP, WAKE, loadHisn, markDone } from "./adhkar";

const SOURCE_AR = "المصدر: حصن المسلم (hisnmuslim.com). النصوص مأخوذة كما هي من الموقع.";
const SOURCE_EN = "Source: Hisn al-Muslim (hisnmuslim.com). Texts are used exactly as published there.";

export function AdhkarIndex() {
  const { L, nf } = useL();
  const [q, setQ] = useState("");
  const [state, retry] = useAsync(() => loadHisn(), []);
  const top: [number, string][] = [
    [MORNING_EVENING, L("أذكار الصباح والمساء", "Morning and evening adhkar")],
    [AFTER_PRAYER, L("أذكار بعد الصلاة", "Adhkar after prayer")],
    [SLEEP, L("أذكار النوم", "Adhkar before sleep")],
    [WAKE, L("أذكار الاستيقاظ", "Adhkar on waking")],
  ];
  return (
    <SubPage title={L("الأذكار", "Adhkar")} sub={L("من حصن المسلم", "From Hisn al-Muslim")}>
      <AsyncView state={state} retry={retry}>
        {(cats) => {
          const list = q.trim() ? cats.filter((c) => c.title.includes(q.trim())) : cats;
          return (
            <>
              {!q.trim() && (
                <div className="mx-4 grid grid-cols-2 gap-2.5">
                  {top.map(([id, name]) => (
                    <Link key={id} to={`/more/adhkar/${id}`} className="card px-3 py-4 text-center text-sm font-bold text-brown">{name}</Link>
                  ))}
                </div>
              )}
              <div className="mx-4 mt-4">
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("ابحث في الأذكار", "Search adhkar")} aria-label={L("ابحث في الأذكار", "Search adhkar")}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2.5 text-ink" />
              </div>
              <ul className="mx-4 mt-3 space-y-2">
                {list.map((c) => (
                  <li key={c.id}>
                    <Link to={`/more/adhkar/${c.id}`} className="card flex items-center justify-between px-4 py-3">
                      <span className="text-sm font-semibold text-ink">{c.title}</span>
                      <span className="text-xs text-muted">{nf(c.items.length)}</span>
                    </Link>
                  </li>
                ))}
                {!list.length && <li className="py-6 text-center text-sm text-muted">{L("لا توجد نتائج", "No results")}</li>}
              </ul>
              <p className="mx-6 mt-4 text-center text-xs text-muted">{L(SOURCE_AR, SOURCE_EN)}</p>
            </>
          );
        }}
      </AsyncView>
    </SubPage>
  );
}

export function AdhkarReader() {
  const { L, nf } = useL();
  const { id } = useParams();
  const [sp] = useSearchParams();
  const k = sp.get("k");
  const [state, retry] = useAsync(() => loadHisn(), []);
  const [counts, setCounts] = useState<Record<number, number>>({});
  return (
    <SubPage title={L("الأذكار", "Adhkar")} back="/more/adhkar">
      <AsyncView state={state} retry={retry}>
        {(cats) => {
          const c = cats.find((x) => String(x.id) === id);
          if (!c) return <p className="py-10 text-center text-muted">{L("القسم غير موجود", "Not found")}</p>;
          const left = (i: number) => Math.max(0, c.items[i].n - (counts[i] ?? 0));
          const allDone = c.items.every((_, i) => left(i) === 0);
          return (
            <>
              <h2 className="mx-4 mb-3 text-center text-lg font-bold text-brown">{c.title}</h2>
              <p className="mx-6 mb-3 text-center text-xs text-muted">{L("اضغط على الذكر لتعدّه. الأذكار التي لها عدد تُعدّ حتى تكتمل.", "Tap an item to count it. Items with a repeat count finish when it reaches zero.")}</p>
              <ul className="mx-4 space-y-3">
                {c.items.map((it, i) => (
                  <li key={i}>
                    <button onClick={() => setCounts((x) => ({ ...x, [i]: Math.min(it.n, (x[i] ?? 0) + 1) }))}
                      className={`card block w-full p-4 text-start ${left(i) === 0 ? "opacity-55" : ""}`} aria-label={L("اضغط للعد", "Tap to count")}>
                      <span lang="ar" dir="rtl" className="quran-text block text-[21px] leading-[2.1] text-ink">{it.t}</span>
                      <span className="mt-2 flex items-center justify-between text-xs text-muted">
                        <span>{it.n > 1 ? L(`التكرار: ${nf(it.n)} مرة`, `Repeat: ${it.n} times`) : L("مرة واحدة", "Once")}</span>
                        <span className={`grid min-w-9 place-items-center rounded-full border px-2 py-1 font-bold ${left(i) === 0 ? "border-green bg-green text-white" : "border-gold text-brown"}`}>{left(i) === 0 ? "✓" : nf(left(i))}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {(allDone || k) && (
                <div className="mt-5 text-center">
                  <Link to="/" onClick={() => k && markDone(k)} className="inline-block rounded-full bg-brown px-6 py-2 text-sm font-semibold text-white">{allDone ? L("تقبّل الله، العودة إلى الرئيسية", "Done, back to Home") : L("أتممتها، العودة إلى الرئيسية", "Mark as done and go Home")}</Link>
                </div>
              )}
              <p className="mx-6 mt-4 text-center text-xs text-muted">{L(SOURCE_AR, SOURCE_EN)}</p>
            </>
          );
        }}
      </AsyncView>
    </SubPage>
  );
}
