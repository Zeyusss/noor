import SubPage, { useL } from "../../shared/components/SubPage";
import AsyncView from "../../shared/components/AsyncView";
import { useAsync } from "../../shared/hooks/useAsync";
import { loadAsma } from "./lib/names";

export function Names() {
  const { L, lang, nf } = useL();
  const [state, retry] = useAsync(loadAsma, []);
  const today = Math.floor(Date.now() / 864e5) % 99;
  return (
    <SubPage title={L("أسماء الله الحسنى", "Names of Allah")} sub={L("الاسم الأخضر هو اسم اليوم", "The green name is today's name")}>
      <AsyncView state={state} retry={retry}>
        {(names) => (
          <>
            {/* One name per row, full width: the Arabic meaning is an explanation, and the longest of the ninety-nine
                needs the whole width to wrap in two or three lines instead of a column of single words. */}
            <ul className="mx-4 space-y-2.5">
              {names.map((n, i) => (
                <li key={n.number} className={`card px-4 py-3 ${i === today ? "!border-green !bg-green/10" : ""}`}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span lang="ar" className={`quran-text text-2xl leading-[1.9] ${i === today ? "text-green" : "text-ink"}`}>{n.name}</span>
                    <span className="shrink-0 text-xs text-muted">{nf(n.number)}</span>
                  </div>
                  <span className="block text-[11px] text-muted" dir="ltr">{n.transliteration}</span>
                  <p lang={lang} className="mt-1 text-sm leading-relaxed text-ink">{lang === "ar" ? n.ar : n.en.meaning}</p>
                </li>
              ))}
            </ul>
            <p className="mx-6 mt-4 text-center text-xs text-muted">
              {L(
                "المصدر: القائمة من AlAdhan (aladhan.com)، والمعاني العربية من husna.islamtab.com، محفوظة داخل التطبيق",
                "Source: the list from AlAdhan (aladhan.com), the Arabic meanings from husna.islamtab.com, stored inside the app",
              )}
            </p>
          </>
        )}
      </AsyncView>
    </SubPage>
  );
}
