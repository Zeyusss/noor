import BackButton from "../../shared/components/BackButton";
import { useNavigate } from "react-router-dom";
import { useI18n, type Lang } from "../../shared/i18n/index";
import Emblem from "../../shared/components/Emblem";
import { EgyptFlag, UkFlag } from "../../shared/components/Flags";

export default function Language() {
  const { setLang, t, lang, chosen } = useI18n();
  const nav = useNavigate();
  const pick = (l: Lang) => { setLang(l); nav("/", { replace: true }); };
  const options = [
    { l: "ar" as const, name: t("arName"), cap: t("arCap"), flag: <EgyptFlag /> },
    { l: "en" as const, name: t("enName"), cap: t("enCap"), flag: <UkFlag /> },
  ];
  return (
    <main className="relative flex-1 px-6 pt-14">
      {chosen && <BackButton to="/more" className="absolute start-4 top-5 z-10" />}
      {/* soft arch shape behind the content */}
      <svg viewBox="0 0 400 520" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-4 top-6 h-[420px] w-[calc(100%-2rem)]" aria-hidden>
        <path d="M0 520V190C0 80 90 0 200 0s200 80 200 190v330z" fill="var(--card)" fillOpacity=".55" stroke="var(--gold)" strokeOpacity=".35" strokeWidth="2" />
        <path d="M18 520V194C18 92 100 20 200 20s182 72 182 174v326" fill="none" stroke="var(--gold)" strokeOpacity=".2" strokeWidth="1.5" />
      </svg>
      <div className="relative flex flex-col items-center">
        <Emblem size={92} />
        <h1 className="mt-6 text-3xl font-bold text-ink">{t("chooseLang")}</h1>
        <p className="mt-1 text-sm text-muted">{t("chooseLangSub")}</p>
      </div>
      <div className="relative mt-12 space-y-4">
        {options.map((o) => (
          <button key={o.l} onClick={() => pick(o.l)} aria-label={o.name}
            className="card flex w-full items-center gap-4 px-5 py-5 text-start active:scale-[.99]">
            <span className="text-gold-dark" aria-hidden>{lang === "ar" ? "‹" : "›"}</span>
            <span className="flex-1">
              <span className="block text-xl font-bold text-ink">{o.name}</span>
              <span className="mt-0.5 block text-sm text-muted">{o.cap}</span>
            </span>
            {o.flag}
          </button>
        ))}
      </div>
    </main>
  );
}
