import { Link } from "react-router-dom";
import AsyncView from "../../shared/components/AsyncView";
import OrnamentNumber from "../../shared/components/OrnamentNumber";
import { useAsync } from "../../shared/hooks/useAsync";
import { useI18n } from "../../shared/i18n/index";
import index from "../../data/quran-index.json";
import { quranService, type SurahMeta } from "./quranService";

// First ayah of each of the 240 quarters, generated from api.alquran.cloud (see _source in the JSON).
const QUARTERS = index.quarters as [number, number][];
const QUARTER_MARK = ["", "¼", "½", "¾"];

const to = ([s, a]: [number, number]) => `/surah/${s}#a${a}`;
const place = (q: [number, number], names: Map<number, SurahMeta>, lang: string) => {
  const m = names.get(q[0]);
  return `${lang === "ar" ? m?.name ?? "" : m?.englishName ?? ""} ${q[1]}`;
};

export default function JuzHizbList({ kind }: { kind: "juz" | "hizb" }) {
  const { t, lang } = useI18n();
  const [state, retry] = useAsync(() => quranService.listSurahs(), []);
  const count = kind === "juz" ? 30 : 60;
  const step = kind === "juz" ? 8 : 4;
  const label = kind === "juz" ? t("juzLabel") : lang === "ar" ? "الحزب" : "Hizb";
  return (
    <AsyncView state={state} retry={retry}>
      {(all) => {
        const names = new Map(all.map((s) => [s.number, s]));
        return (
          <ul className="mx-4 mt-3 space-y-2">
            {Array.from({ length: count }, (_, i) => i + 1).map((n) => {
              const start = QUARTERS[(n - 1) * step];
              return (
                <li key={n} className="card">
                  <Link to={to(start)} className="flex items-center gap-3 px-3 py-3">
                    <OrnamentNumber n={n} size={42} />
                    <span className="flex-1">
                      <span className="block text-base font-bold text-ink">{label} {n}</span>
                      <span className="block text-xs text-muted">{lang === "ar" ? "يبدأ من" : "Starts at"} {place(start, names, lang)}</span>
                    </span>
                    <span className="text-gold-dark" aria-hidden>{lang === "ar" ? "‹" : "›"}</span>
                  </Link>
                  {kind === "hizb" && (
                    <div className="flex gap-2 px-3 pb-3 ps-[4.25rem]">
                      {[1, 2, 3].map((k) => {
                        const q = QUARTERS[(n - 1) * 4 + k];
                        return (
                          <Link key={k} to={to(q)} aria-label={`${label} ${n} ${QUARTER_MARK[k]}: ${place(q, names, lang)}`}
                            className="min-h-11 flex-1 rounded-full border border-gold/30 bg-card py-1.5 text-center text-lg font-semibold leading-tight text-brown">{QUARTER_MARK[k]}</Link>
                        );
                      })}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        );
      }}
    </AsyncView>
  );
}
