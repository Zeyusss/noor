import SubPage, { useL } from "../../shared/components/SubPage";
import AsyncView from "../../shared/components/AsyncView";
import { useAsync } from "../../shared/hooks/useAsync";
import { loadAsma } from "./lib/names";

export function Names() {
  const { L, nf } = useL();
  const [state, retry] = useAsync(loadAsma, []);
  const today = Math.floor(Date.now() / 864e5) % 99;
  return (
    <SubPage title={L("أسماء الله الحسنى", "Names of Allah")} sub={L("الاسم الأخضر هو اسم اليوم", "The green name is today's name")}>
      <AsyncView state={state} retry={retry}>
        {(names) => (
          <>
            <ul className="mx-4 grid grid-cols-2 gap-2.5">
              {names.map((n, i) => (
                <li key={n.number} className={`card px-3 py-3 text-center ${i === today ? "!border-green !bg-green/10" : ""}`}>
                  <span className="block text-xs text-muted">{nf(n.number)}</span>
                  <span lang="ar" className={`quran-text block text-2xl leading-[1.9] ${i === today ? "text-green" : "text-ink"}`}>{n.name}</span>
                  <span className="block text-xs text-muted">{n.transliteration}</span>
                  <span className="block text-xs text-ink">{n.en.meaning}</span>
                </li>
              ))}
            </ul>
            <p className="mx-6 mt-4 text-center text-xs text-muted">{L("المصدر: AlAdhan (aladhan.com)، محفوظة داخل التطبيق", "Source: AlAdhan (aladhan.com), stored inside the app")}</p>
          </>
        )}
      </AsyncView>
    </SubPage>
  );
}
