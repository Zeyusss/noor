import SubPage, { useL } from "../../shared/components/SubPage";
import { ruled } from "../../shared/lib/ruled";
import AsyncView from "../../shared/components/AsyncView";
import { useAsync } from "../../shared/hooks/useAsync";
import { ayahService } from "../quran/quranService";
import { DUA_REFS } from "./lib/duas";

function DuaItem({ s, a, i }: { s: number; a: number; i: number }) {
  const { L, nf } = useL();
  // Staggered so 28 requests do not hit the API at once.
  const [state, retry] = useAsync(() => new Promise<void>((r) => setTimeout(r, i * 150)).then(() => ayahService.getAyahRef(s, a)), []);
  return (
    <li className="card p-4">
      <AsyncView state={state} retry={retry}>
        {(x) => (
          <>
            <p lang="ar" dir="rtl" className="quran-text text-ink" style={ruled(22, 2.3)}>{x.text}</p>
            <p className="mt-1 text-xs text-muted">{x.surah.name} · {L("آية", "ayah")} {nf(x.numberInSurah)}</p>
          </>
        )}
      </AsyncView>
    </li>
  );
}

export function Duas() {
  const { L } = useL();
  return (
    <SubPage title={L("أدعية من القرآن", "Quran supplications")}>
      <ul className="mx-4 space-y-3">
        {DUA_REFS.map(([s, a], i) => <DuaItem key={`${s}:${a}`} s={s} a={a} i={i} />)}
      </ul>
      <p className="mx-6 mt-4 text-center text-xs text-muted">{L("النص من Al Quran Cloud API (النص العثماني). المراجع (السورة والآية) مختارة من الآيات التي فيها دعاء.", "Text from the Al Quran Cloud API (Uthmani). The surah and ayah references are verses that contain a supplication.")}</p>
    </SubPage>
  );
}
