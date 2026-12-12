import BackButton from "../../shared/components/BackButton";
import { useEffect, useState } from "react";
import { quranService, type SurahMeta } from "../quran/quranService";
import { offline, useDownloads, idOfItem, currentEdition, type Item, type Kind } from "./offline";
import { sizeIsEstimate } from "./lib/downloadMath";
import { useSettings } from "../settings/settings";
import { useAsync } from "../../shared/hooks/useAsync";
import AsyncView from "../../shared/components/AsyncView";
import { IconTrash, IconDownload } from "../../shared/components/Icons";
import { useI18n } from "../../shared/i18n/index";
import EmptyState from "../../shared/components/EmptyState";
import { ayahCount } from "../../shared/lib/plural";
import { Capacitor } from "@capacitor/core";

const isApp = Capacitor.isNativePlatform();
const estimated = (i: Item) => sizeIsEstimate(i.kind, isApp);

function fmtBytes(b: number, lang: string) {
  const loc = lang === "ar" ? "ar-EG" : "en";
  const [v, u] = b >= 1e9 ? [b / 1e9, lang === "ar" ? "ج.ب" : "GB"] : b >= 1e6 ? [b / 1e6, lang === "ar" ? "م.ب" : "MB"] : [Math.max(b / 1e3, 1), lang === "ar" ? "ك.ب" : "KB"];
  return `${v.toLocaleString(loc, { maximumFractionDigits: v < 10 ? 1 : 0, useGrouping: lang !== "ar" })} ${u}`;
}

export default function Downloads() {
  const { t, lang } = useI18n();
  const { items, jobs } = useDownloads();
  useSettings(); // re-render when the translation or reciter changes
  const [tab, setTab] = useState<"all" | Kind>("all");
  const [sel, setSel] = useState(1);
  const [quota, setQuota] = useState(0);
  const [state, retry] = useAsync(() => quranService.listSurahs(), []);
  useEffect(() => { offline.quota().then(setQuota); }, []);

  const used = items.reduce((n, i) => n + i.bytes, 0);
  const pct = quota ? (used / quota) * 100 : 0;
  const nf = (n: number, d = 0) => n.toLocaleString(lang === "ar" ? "ar-EG" : "en", { maximumFractionDigits: d, useGrouping: lang !== "ar" });
  const pctText = used && pct < 0.1 ? `< ${nf(0.1, 1)}%` : `${nf(pct, pct < 10 ? 1 : 0)}%`;
  const kindTab = (k: string) => (k === "full" ? "audio" : k);
  const shown = items.filter((i) => tab === "all" || kindTab(i.kind) === tab);
  const running = Object.entries(jobs).filter(([id]) => tab === "all" || kindTab(id.split(":")[0]) === tab);
  const nameOf = (i: Pick<Item, "name" | "englishName">) => (lang === "ar" ? i.name : i.englishName);

  return (
    <main className="flex-1 pb-8">
      <header className="relative px-4 pb-3 pt-5 text-center">
        <BackButton to={"/"} />
        <h1 className="page-title pt-1">{t("dlTitle")}</h1>
        <p className="text-sm text-muted">{t("dlSub")}</p>
      </header>

      <section className="card mx-4 p-4" aria-label={t("storageUsed")}>
        <div className="flex items-end justify-between">
          <span className="font-semibold text-ink">{t("storageUsed")}</span>
          <span dir="ltr" className="text-2xl font-bold text-brown">{used ? fmtBytes(used, lang) : "—"}</span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-beige" role="progressbar" aria-valuenow={Math.round(pct * 10) / 10} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-gold" style={{ width: `${used ? Math.max(pct, 2) : 0}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted">{quota && used ? `${pctText} ${t("dlOfFree")}` : ""}</p>
      </section>

      <section className="card mx-4 mt-3 p-4">
        <h2 className="mb-2 font-bold text-ink">{t("dlNew")}</h2>
        <AsyncView state={state} retry={retry}>
          {(all: SurahMeta[]) => {
            const meta = all.find((s) => s.number === sel) ?? all[0];
            return (
              <>
                <select value={sel} onChange={(e) => setSel(Number(e.target.value))} aria-label={t("dlPick")}
                  className="w-full rounded-xl border border-gold/40 bg-card px-3 py-2.5 text-ink">
                  {all.map((s) => <option key={s.number} value={s.number}>{nf(s.number)}. {lang === "ar" ? s.name : s.englishName}</option>)}
                </select>
                <p className="mt-2 text-xs text-muted">{t("dlUses")} <bdi>{currentEdition("text").name || t("noTranslation")}</bdi> · <bdi>{[...new Set([currentEdition("audio").name, currentEdition("full").name])].join(" · ")}</bdi></p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {(isApp ? (["text", "full"] as const) : (["text", "audio", "full"] as const)).map((k) => {
                    const id = idOfItem(meta.number, k, currentEdition(k).id); const have = items.some((i) => i.id === id); const job = jobs[id];
                    return (
                      <button key={k} disabled={have || (!!job && !job.error)} onClick={() => { offline.clearError(id); offline.download(meta, k); }}
                        className={`flex min-h-11 items-center justify-center gap-2 rounded-full bg-brown py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${k === "full" ? "col-span-2" : ""}`}>
                        <IconDownload className="size-4" />{k === "text" ? t("dlText") : k === "audio" ? t("dlAudio") : t("dlFull")}
                      </button>
                    );
                  })}
                </div>
                {isApp && <p className="mt-3 text-xs leading-6 text-muted">{lang === "ar" ? "في تطبيق الأندرويد يتوفر تحميل السورة كاملة (ملف صوتي واحد يعمل بدون إنترنت). تحميل الصوت آية بآية متاح في نسخة الويب فقط." : "In the Android app you can download a whole surah (one audio file that plays offline). Verse-by-verse audio download is available in the web version only."}</p>}
              </>
            );
          }}
        </AsyncView>
      </section>

      <div role="tablist" className="mx-4 mt-4 grid grid-cols-3 gap-1 rounded-full bg-beige p-1">
        {([["all", t("tabAll")], ["text", t("tabQuranDl")], ["audio", t("tabAudioDl")]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`min-h-11 rounded-full text-sm font-semibold ${tab === k ? "bg-brown text-white shadow-card" : "text-brown"}`}>{label}</button>
        ))}
      </div>

      <ul className="mx-4 mt-3 space-y-2" aria-live="polite">
        {running.map(([id, j]) => {
          const [k, n] = id.split(":"); const m = state.status === "ready" ? state.data.find((s) => s.number === Number(n)) : null;
          return (
            <li key={id} className="card px-3 py-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-ink">{m ? (lang === "ar" ? m.name : m.englishName) : n} <span className="text-xs font-normal text-muted">· {k === "text" ? t("kindText") : k === "full" ? t("kindFull") : t("kindAudio")}</span></span>
                {j.error
                  ? <button onClick={() => { offline.clearError(id); if (m) offline.download(m, k as Kind); }} className="min-h-11 rounded-full bg-brown px-4 text-xs text-white">{t("retry")}</button>
                  : <span className="text-xs text-muted">{t("dlRunning")} {nf(j.done)}/{nf(j.total)}</span>}
              </div>
              {j.error
                ? <p className="mt-1 text-xs text-red-700">{j.noSpace ? t("dlNoSpace") : t("dlFailed")}</p>
                : <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-beige"><div className="h-full bg-gold transition-all" style={{ width: `${(j.done / Math.max(j.total, 1)) * 100}%` }} /></div>}
            </li>
          );
        })}
        {shown.map((i) => (
          <li key={i.id} className="card flex items-center gap-3 px-3 py-3">
            <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-green px-1 text-center text-white">
              <span className="quran-text text-[13px] leading-tight">{i.name.replace("سُورَةُ", "").trim()}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-ink">{nameOf(i)}</span>
              <span className="block text-xs text-muted">{i.kind === "text" ? t("kindText") : i.kind === "full" ? t("kindFull") : t("kindAudio")}{i.editionName ? ` (${i.editionName})` : ""} · {ayahCount(i.count, lang, (n) => n.toLocaleString(lang === "ar" ? "ar-EG" : "en", { useGrouping: lang !== "ar" }))} · {estimated(i) ? "≈ " : ""}{fmtBytes(i.bytes, lang)}</span>
            </span>
            <button onClick={() => offline.remove(i)} aria-label={`${t("deleteLbl")} ${nameOf(i)}`} className="grid size-11 place-items-center rounded-full border border-gold/40 text-brown"><IconTrash /></button>
          </li>
        ))}
      </ul>
      {!shown.length && !running.length && (
        <EmptyState icon={<IconDownload className="size-7" />} title={t("dlEmpty")} hint={t("dlEmptySub")} />
      )}
      {items.some(estimated) && <p className="mx-4 mt-3 text-center text-xs text-muted">{t("approx")}</p>}
    </main>
  );
}
