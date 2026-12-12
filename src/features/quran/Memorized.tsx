import BackButton from "../../shared/components/BackButton";
import { Link } from "react-router-dom";
import { quranService } from "./quranService";
import { memorized, useMemorized } from "./memorized";
import { useAsync } from "../../shared/hooks/useAsync";
import AsyncView from "../../shared/components/AsyncView";
import OrnamentNumber from "../../shared/components/OrnamentNumber";
import { useI18n } from "../../shared/i18n/index";
import EmptyState from "../../shared/components/EmptyState";
import { IconCheck } from "../../shared/components/Icons";
import { ayahCount } from "../../shared/lib/plural";

export default function Memorized() {
  const { t, lang } = useI18n();
  const mem = useMemorized();
  const [state, retry] = useAsync(() => quranService.listSurahs(), []);
  const nf = (n: number) => n.toLocaleString(lang === "ar" ? "ar-EG" : "en", { useGrouping: lang !== "ar" });
  const total = memorized.total();
  return (
    <main className="flex-1 pb-8">
      <header className="relative px-4 pb-3 pt-5 text-center">
        <BackButton to={"/"} />
        <h1 className="page-title pt-1">{t("memScreen")}</h1>
        <p className="text-sm text-muted">{t("memSub")}</p>
      </header>
      <AsyncView state={state} retry={retry}>
        {(all) => {
          const sum = all.reduce((n, s) => n + s.numberOfAyahs, 0); // 6236, from the API's surah list
          const rows = all.filter((s) => mem[s.number]?.length);
          const pct = sum ? (total / sum) * 100 : 0;
          return (
            <>
              <section className="card mx-4 p-4">
                <p className="text-sm text-muted">{nf(total)} {t("memTotal")} {nf(sum)}</p>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-beige" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-gold" style={{ width: `${total ? Math.max(pct, 2) : 0}%` }} />
                </div>
              </section>
              {!rows.length ? (
                <EmptyState icon={<IconCheck className="size-7" />} title={t("memEmpty")} hint={t("memEmptySub")} to="/quran" cta={lang === "ar" ? "افتح سورة" : "Open a surah"} />
              ) : (
                <ul className="mx-4 mt-3 space-y-2">
                  {rows.map((s) => {
                    const n = mem[s.number].length, p = (n / s.numberOfAyahs) * 100;
                    return (
                      <li key={s.number}>
                        <Link to={`/surah/${s.number}`} className="card flex items-center gap-3 px-3 py-3">
                          <OrnamentNumber n={s.number} size={40} />
                          <span className="min-w-0 flex-1">
                            <span className="block font-bold text-ink">{lang === "ar" ? s.name : s.englishName}</span>
                            <span className="block text-xs text-muted">{nf(n)} / {ayahCount(s.numberOfAyahs, lang, nf)}</span>
                            <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-beige"><span className="block h-full bg-gold" style={{ width: `${p}%` }} /></span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          );
        }}
      </AsyncView>
    </main>
  );
}
