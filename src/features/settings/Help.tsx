import BackButton from "../../shared/components/BackButton";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CONTACT } from "../../config";
import { IconChat, IconChevron, IconMail, IconPhone } from "../../shared/components/Icons";
import { useI18n, type Key } from "../../shared/i18n/index";
import { isNative } from "../prayer/native";

const faq: { q: Key; a: Key; link?: Key }[] = [
  { q: "q1", a: "a1" }, { q: "q2", a: "a2" }, { q: "q3", a: "a3", link: "a3b" }, isNative ? { q: "qA", a: "aA", link: "aAb" } : { q: "q4", a: "a4" }, { q: "q5", a: "a5" },
];

export default function Help() {
  const { t, lang } = useI18n();
  const nav = useNavigate();
  const [form, setForm] = useState(false);
  const [open, setOpen] = useState<number | null>(0);
  const [name, setName] = useState(""); const [msg, setMsg] = useState("");
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const body = `${msg}\n\n${name}`.trim();
    window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(t("fSubject"))}&body=${encodeURIComponent(body)}`;
  };
  const rows = [
    { key: "msg", Icon: IconChat, title: t("cMsg"), sub: t("cMsgSub"), onClick: () => setForm((v) => !v), expanded: form },
    { key: "wa", Icon: IconPhone, title: t("cWa"), sub: CONTACT.whatsappDisplay, href: `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(t("waText"))}` },
    { key: "mail", Icon: IconMail, title: t("cMail"), sub: CONTACT.email, href: `mailto:${CONTACT.email}` },
  ];
  const rowCls = "card flex w-full items-center gap-3 px-3 py-3 text-start";
  const inner = (r: (typeof rows)[number]) => (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-beige text-brown"><r.Icon /></span>
      <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{r.title}</span><span className="block text-xs text-muted" dir="ltr" style={{ textAlign: "start" }}>{r.sub}</span></span>
      <IconChevron className={`size-5 text-gold-dark ${r.expanded ? "-rotate-90" : lang === "en" ? "rotate-180" : ""}`} />
    </>
  );
  return (
    <main className="flex-1 pb-8">
      <header className="relative px-4 pb-3 pt-5 text-center">
        <BackButton to={"/"} />
        <h1 className="page-title pt-1">{t("helpTitle")}</h1>
        <p className="text-sm text-muted">{t("helpSub")}</p>
      </header>

      <ul className="mx-4 space-y-2">
        {rows.map((r) => (
          <li key={r.key}>
            {r.href
              ? <a href={r.href} target={r.key === "wa" ? "_blank" : undefined} rel="noreferrer" className={rowCls}>{inner(r)}</a>
              : <button onClick={r.onClick} aria-expanded={r.expanded} className={rowCls}>{inner(r)}</button>}
            {r.key === "msg" && form && (
              <form onSubmit={send} className="card mt-2 space-y-3 p-4">
                <label className="block text-sm text-muted">{t("fName")}
                  <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-gold/40 bg-card px-3 py-2 text-ink" />
                </label>
                <label className="block text-sm text-muted">{t("fMsg")}
                  <textarea required value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} className="mt-1 w-full rounded-xl border border-gold/40 bg-card px-3 py-2 text-ink" />
                </label>
                <button type="submit" className="w-full rounded-full bg-brown py-2.5 font-semibold text-white">{t("fSend")}</button>
                <p className="text-center text-xs text-muted">{t("fNote")}</p>
              </form>
            )}
          </li>
        ))}
      </ul>

      <h2 className="mx-4 mb-2 mt-6 font-bold text-brown">{t("faqTitle")}</h2>
      <ul className="mx-4 space-y-2">
        {faq.map((f, i) => (
          <li key={f.q} className="card overflow-hidden">
            <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center gap-3 px-4 py-3 text-start">
              <span className="flex-1 font-semibold text-ink">{t(f.q)}</span>
              <IconChevron className={`size-5 shrink-0 text-gold-dark transition-transform ${open === i ? "-rotate-90" : lang === "en" ? "rotate-180" : ""}`} />
            </button>
            {open === i && (
              <div className="border-t border-gold/20 px-4 pb-4 pt-3 text-sm leading-7 text-muted">
                {t(f.a)}
                {f.link && <button onClick={() => nav(f.q === "qA" ? "/more/settings" : "/language")} className="mt-2 block min-h-11 rounded-full bg-brown px-5 py-1.5 text-white">{t(f.link)}</button>}
              </div>
            )}
          </li>
        ))}
      </ul>

      <Link to="/privacy" className="card mx-4 mt-4 flex min-h-11 items-center justify-between px-4 text-sm font-semibold text-brown">
        <span>{lang === "ar" ? "سياسة الخصوصية" : "Privacy policy"}</span>
        <IconChevron className={`size-5 text-gold-dark ${lang === "en" ? "rotate-180" : ""}`} />
      </Link>
      <Link to="/sources" className="card mx-4 mt-3 flex min-h-11 items-center justify-between px-4 text-sm font-semibold text-brown">
        <span>{lang === "ar" ? "المصادر والتراخيص" : "Sources and licences"}</span>
        <IconChevron className={`size-5 text-gold-dark ${lang === "en" ? "rotate-180" : ""}`} />
      </Link>
    </main>
  );
}
