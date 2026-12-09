import { useState, type ReactNode } from "react";
import { quranService, type EditionMeta } from "./quranService";
import { settings, useSettings, type Edition } from "../settings/settings";
import { useAsync } from "../../shared/hooks/useAsync";
import { FULL_EDITIONS } from "./fullEditions";
import { useI18n } from "../../shared/i18n/index";

const toEdition = (m: EditionMeta): Edition => ({ id: m.identifier, name: m.name, englishName: m.englishName, lang: m.language, dir: m.direction ?? "ltr" });
const selectCls = "mt-1 min-h-11 w-full rounded-xl border border-gold/40 bg-card px-3 py-2 text-sm text-ink";

/** The list of choices is requested from the network only after the user taps to open it, never when the screen opens. */
function Lazy({ label, current, className = "", children }: { label: string; current: string; className?: string; children: ReactNode }) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  if (open) return <>{children}</>;
  return (
    <div className={`block text-sm ${className}`}>{label}
      <button type="button" onClick={() => setOpen(true)} className={`${selectCls} flex items-center justify-between text-start`}>
        <span>{current}</span><span aria-hidden="true">▾</span>
        <span className="sr-only">{lang === "ar" ? "اضغط لعرض القائمة" : "Tap to show the list"}</span>
      </button>
    </div>
  );
}

export function TranslationPicker() {
  const { t } = useI18n();
  const { translation } = useSettings();
  return <Lazy label={t("translation")} current={translation ? translation.englishName : t("noTranslation")}><TranslationList /></Lazy>;
}
function TranslationList() {
  const { t, lang } = useI18n();
  const { translation } = useSettings();
  const [state, retry] = useAsync(() => quranService.listTranslations(), []);
  const all = state.status === "ready" ? state.data : [];
  const names = new Intl.DisplayNames([lang], { type: "language" });
  const groups = new Map<string, EditionMeta[]>();
  all.forEach((m) => groups.set(m.language, [...(groups.get(m.language) ?? []), m]));
  const label = (m: EditionMeta) => (m.language === "ar" || m.language === "ur" || m.language === "fa" ? m.name : m.englishName);
  const change = (id: string) => {
    if (id === "none") return settings.set({ translation: null });
    const m = all.find((x) => x.identifier === id); if (m) settings.set({ translation: toEdition(m) });
  };
  return (
    <label className="block text-sm">{t("translation")}
      <select value={translation?.id ?? "none"} onChange={(e) => change(e.target.value)} className={selectCls}>
        <option value="none">{t("noTranslation")}</option>
        {translation && !all.some((m) => m.identifier === translation.id) && <option value={translation.id}>{translation.englishName}</option>}
        {[...groups].map(([code, list]) => (
          <optgroup key={code} label={names.of(code) ?? code}>
            {list.map((m) => <option key={m.identifier} value={m.identifier}>{label(m)}</option>)}
          </optgroup>
        ))}
      </select>
      {state.status === "error" && <button type="button" onClick={retry} className="mt-1 text-xs text-brown underline">{t("listFailed")} · {t("retry")}</button>}
    </label>
  );
}

export function ReciterPicker({ className = "" }: { className?: string }) {
  const { t, lang } = useI18n();
  const { reciter } = useSettings();
  return <Lazy label={t("reciterPick")} current={lang === "ar" ? reciter.name : reciter.englishName} className={className}><ReciterList className={className} /></Lazy>;
}
function ReciterList({ className = "" }: { className?: string }) {
  const { t, lang } = useI18n();
  const { reciter } = useSettings();
  const [state, retry] = useAsync(() => quranService.listReciters(), []);
  // Arabic recitations only; the "-2" entries are the same reciters at another bitrate
  const all = (state.status === "ready" ? state.data : []).filter((m) => m.language === "ar" && !m.identifier.endsWith("-2"));
  const label = (m: { name: string; englishName: string }) => (lang === "ar" ? m.name : m.englishName);
  const change = (id: string) => { const m = all.find((x) => x.identifier === id); if (m) settings.set({ reciter: toEdition(m) }); };
  return (
    <label className={`block text-sm ${className}`}>{t("reciterPick")}
      <select value={reciter.id} onChange={(e) => change(e.target.value)} className={selectCls}>
        {!all.some((m) => m.identifier === reciter.id) && <option value={reciter.id}>{label(reciter)}</option>}
        {all.map((m) => <option key={m.identifier} value={m.identifier}>{label(m)}</option>)}
      </select>
      {state.status === "error" && <button type="button" onClick={retry} className="mt-1 text-xs text-brown underline">{t("listFailed")} · {t("retry")}</button>}
    </label>
  );
}

/** Reciters that have one recording per whole surah (used by the Audio tab). */
export function FullReciterPicker({ className = "" }: { className?: string }) {
  const { t, lang } = useI18n();
  const { fullReciter } = useSettings();
  return <Lazy label={t("reciterPick")} current={lang === "ar" ? fullReciter.name : fullReciter.englishName} className={className}><FullReciterList className={className} /></Lazy>;
}
function FullReciterList({ className = "" }: { className?: string }) {
  const { t, lang } = useI18n();
  const { fullReciter } = useSettings();
  const [state, retry] = useAsync(() => quranService.listFullReciters(), []);
  const all = (state.status === "ready" ? state.data : []).filter((m) => FULL_EDITIONS.has(m.identifier));
  const label = (m: { name: string; englishName: string }) => (lang === "ar" ? m.name : m.englishName);
  const change = (id: string) => { const m = all.find((x) => x.identifier === id); if (m) settings.set({ fullReciter: toEdition(m) }); };
  return (
    <label className={`block text-sm ${className}`}>{t("reciterPick")}
      <select value={fullReciter.id} onChange={(e) => change(e.target.value)} className={selectCls}>
        {!all.some((m) => m.identifier === fullReciter.id) && <option value={fullReciter.id}>{label(fullReciter)}</option>}
        {[...all].sort((a, b) => (lang === "ar" ? a.name.localeCompare(b.name, "ar") : a.englishName.localeCompare(b.englishName))).map((m) => <option key={m.identifier} value={m.identifier}>{label(m)}</option>)}
      </select>
      {state.status === "error" && <button type="button" onClick={retry} className="mt-1 text-xs text-brown underline">{t("listFailed")} · {t("retry")}</button>}
    </label>
  );
}
