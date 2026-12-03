import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import SubPage, { useL } from "../../shared/components/SubPage";
import AsyncView from "../../shared/components/AsyncView";
import { useAsync } from "../../shared/hooks/useAsync";
import { ruled } from "../../shared/lib/ruled";
import { AFTER_PRAYER, MORNING_EVENING, SLEEP, WAKE, isSlug, loadHisn, markDone, stageNow, viewOf } from "./adhkar";

const SOURCE_AR = "المصدر: حصن المسلم (hisnmuslim.com). النصوص مأخوذة كما هي من الموقع.";
const SOURCE_EN = "Source: Hisn al-Muslim (hisnmuslim.com). Texts are used exactly as published there.";

export function AdhkarIndex() {
  const { L, nf } = useL();
  const [q, setQ] = useState("");
  const [state, retry] = useAsync(() => loadHisn(), []);
  const top: [number | string, string][] = [
    ["morning", L("أذكار الصباح", "Morning adhkar")],
    ["evening", L("أذكار المساء", "Evening adhkar")],
    [AFTER_PRAYER, L("أذكار بعد الصلاة", "Adhkar after prayer")],
    [SLEEP, L("أذكار النوم", "Adhkar before sleep")],
    [WAKE, L("أذكار الاستيقاظ", "Adhkar on waking")],
  ];
  return (
    <SubPage title={L("الأذكار", "Adhkar")} sub={L("من حصن المسلم", "From Hisn al-Muslim")}>
      <AsyncView state={state} retry={retry}>
        {(cats) => {
          const all = cats.filter((c) => c.id !== MORNING_EVENING); // morning and evening have their own two entries
          const list = q.trim() ? all.filter((c) => c.title.includes(q.trim())) : all;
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
  const [cur, setCur] = useState(0);
  const [leaving, setLeaving] = useState(false); // the finished dhikr fades out before the next one slides in
  const timer = useRef<number>(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <SubPage title={L("الأذكار", "Adhkar")} back="/more/adhkar">
      <AsyncView state={state} retry={retry}>
        {(cats) => {
          const c = viewOf(cats, id);
          if (!c) return <p className="py-10 text-center text-muted">{L("القسم غير موجود", "Not found")}</p>;
          const total = c.items.length;
          const left = (i: number) => Math.max(0, c.items[i].n - (counts[i] ?? 0));
          const allDone = c.items.every((_, i) => left(i) === 0);
          const i = Math.min(cur, total - 1), it = c.items[i], rest = left(i), sg = stageNow(it, counts[i] ?? 0), shown = sg ? sg.left : rest;
          // one tap counts the current dhikr; when its count reaches zero the next dhikr that is not finished opens by itself
          const tap = () => {
            if (rest === 0) return;
            const next = (counts[i] ?? 0) + 1;
            setCounts((x) => ({ ...x, [i]: next }));
            if (next >= it.n) {
              clearTimeout(timer.current);
              timer.current = window.setTimeout(() => {
                const order = [...Array(total).keys()];
                const nxt = order.slice(i + 1).find((j) => (counts[j] ?? 0) < c.items[j].n);
                if (nxt === undefined) return;
                setLeaving(true);
                timer.current = window.setTimeout(() => { setCur(nxt); setLeaving(false); window.scrollTo({ top: 0, behavior: "smooth" }); }, 220);
              }, 250);
            }
          };
          // a tap anywhere on the page counts once (buttons and links keep their own job)
          const pageTap = (e: React.MouseEvent) => { if ((e.target as HTMLElement).closest("a,button,input,select,summary,textarea")) return; tap(); };
          return (
            <div onClick={pageTap} className="min-h-[calc(100dvh-9rem)] select-none">
              <h2 className="mx-4 text-center text-lg font-bold text-brown">{c.title}</h2>
              <p className="mt-1 text-center text-xs text-muted" aria-live="polite">{L(`الذكر ${nf(i + 1)} من ${nf(total)}`, `Dhikr ${i + 1} of ${total}`)}</p>
              <div className="mx-4 mt-3 h-1.5 overflow-hidden rounded-full bg-beige" aria-hidden><div className="h-full bg-gold" style={{ width: `${(c.items.filter((_, j) => left(j) === 0).length / total) * 100}%` }} /></div>
              <div key={i} className={`card mx-4 mt-4 p-4 ${leaving ? "dhikr-out" : "dhikr-in"} ${rest === 0 && !leaving ? "opacity-70" : ""}`}>
                <span lang="ar" dir="rtl" className="quran-text block text-ink" style={ruled(22, 2.3)}>{it.t}</span>
                <p className="mt-2 text-center text-xs text-muted">{it.st ? L(`التكرار: ${it.st.map((x) => nf(x.n)).join(" ثم ")}`, `Repeat: ${it.st.map((x) => x.n).join(", then ")}`) : it.n > 1 ? L(`التكرار: ${nf(it.n)} مرة`, `Repeat: ${it.n} times`) : L("مرة واحدة", "Once")}</p>
              </div>
              <div className="my-6 flex flex-col items-center gap-2">
                <button type="button" onClick={tap} aria-label={rest === 0 ? L("اكتمل", "Done") : L(`اضغط للعد، المتبقي ${nf(shown)}`, `Tap to count, ${shown} left`)}
                  className={`grid size-36 place-items-center rounded-full border-4 text-5xl font-bold shadow-sm active:scale-95 ${rest === 0 ? "border-green bg-green text-white" : "border-gold bg-card text-brown"}`}>
                  {rest === 0 ? "✓" : nf(shown)}
                </button>
                {sg && rest > 0 && <span lang="ar" dir="rtl" className="quran-text block max-w-[18rem] text-center text-brown" style={ruled(18, 2.3)}>{L(`المرحلة ${nf(sg.i + 1)} من ${nf(sg.of)}: `, `Part ${sg.i + 1} of ${sg.of}: `)}{it.st![sg.i].t}</span>}
                <span className="text-xs text-muted">{rest === 0 ? L("اكتمل هذا الذكر", "This dhikr is done") : L("اضغط الدائرة للعد", "Tap the circle to count")}</span>
              </div>
              <div className="mx-4 flex items-center justify-between gap-3">
                <button type="button" disabled={i === 0} onClick={() => setCur(i - 1)} className="min-h-11 rounded-full border border-line px-5 text-sm font-semibold text-brown disabled:opacity-40">{L("السابق", "Previous")}</button>
                <button type="button" disabled={i === total - 1} onClick={() => setCur(i + 1)} className="min-h-11 rounded-full border border-line px-5 text-sm font-semibold text-brown disabled:opacity-40">{L("التالي", "Next")}</button>
              </div>
              {(allDone || k) && (
                <div className="mt-5 text-center">
                  <Link to="/" onClick={() => k && markDone(k)} className="inline-block rounded-full bg-brown px-6 py-2 text-sm font-semibold text-white">{allDone ? L("تقبّل الله، العودة إلى الرئيسية", "Done, back to Home") : L("أتممتها، العودة إلى الرئيسية", "Mark as done and go Home")}</Link>
                </div>
              )}
              {isSlug(id) && <p className="mx-6 mt-4 text-center text-xs text-muted">{L("الصباح والمساء قائمة واحدة في الكتاب. هنا حذفنا فقط ما نصّه خاص بالوقت الآخر. بعض الأذكار صيغتها صباحية كما في الكتاب، وفي بعضها صيغة المساء مكتوبة داخل النص.", "Morning and evening are one list in the book. Here we only left out what is worded for the other time. Some adhkar are worded for the morning as in the book, and some carry the evening wording inside the text.")}</p>}
              <p className="mx-6 mt-4 text-center text-xs text-muted">{L(SOURCE_AR, SOURCE_EN)}</p>
            </div>
          );
        }}
      </AsyncView>
    </SubPage>
  );
}
