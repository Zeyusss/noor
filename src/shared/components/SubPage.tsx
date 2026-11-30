import BackButton from "./BackButton";
import type { ReactNode } from "react";
import { useI18n } from "../i18n/index";

export const useL = () => {
  const { lang } = useI18n();
  return {
    lang,
    L: (ar: string, en: string) => (lang === "ar" ? ar : en),
    nf: (n: number | string) => (lang === "ar" ? String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : String(n)),
  };
};

export default function SubPage({ title, sub, back = "/more", children }: { title: string; sub?: string; back?: string; children: ReactNode }) {
  return (
    <main className="flex-1 pb-8">
      <header className="relative px-4 pb-3 pt-5 text-center">
        <BackButton to={back} />
        <h1 className="page-title px-10 pt-1">{title}</h1>
        {sub && <p className="text-sm text-muted">{sub}</p>}
      </header>
      {children}
    </main>
  );
}
