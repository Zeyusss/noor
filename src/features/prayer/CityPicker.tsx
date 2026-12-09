import { useEffect, useState } from "react";
import { arNum } from "../../shared/lib/bidi";
import { useL } from "../../shared/components/SubPage";
import { EGYPT, applyCity, canLocate, locateMe, searchCities, type City } from "./cities";

/** The four cities shown before anything is typed; the rest of the bundled list stays behind the search box. */
const TOP = ["Cairo", "Alexandria", "Giza", "Mansoura"];

const norm = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();

/** Pick a city by name. No permission prompt: the device location is a separate, optional button. */
export default function CityPicker({ onDone, tone = "card", compact = false }: { onDone?: () => void; tone?: "card" | "dark"; compact?: boolean }) {
  const { L, lang } = useL();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<City[] | null>(null);
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    const s = q.trim();
    if (s.length < 2) { setRes(null); setErr(false); return; }
    // a name that matches a stored Egyptian city is never sent to the search service
    if (EGYPT.some((c) => norm(c.name).includes(norm(s)) || norm(c.sub).includes(norm(s)))) { setRes(null); setErr(false); return; }
    const ctl = new AbortController();
    const id = setTimeout(() => { searchCities(s, lang, ctl.signal).then((r) => { setRes(r); setErr(false); }).catch((e) => { if (e?.name !== "AbortError") setErr(true); }); }, 350);
    return () => { clearTimeout(id); ctl.abort(); };
  }, [q, lang]);
  const local = q.trim().length >= 1 ? EGYPT.filter((c) => norm(c.name).includes(norm(q)) || norm(c.sub).includes(norm(q))) : [];
  const shown = q.trim().length >= 2 ? [...local, ...(res ?? []).filter((r) => !local.some((l) => Math.abs(l.lat - r.lat) < 0.2 && Math.abs(l.lon - r.lon) < 0.2))] : null;
  const pick = (c: City) => { applyCity(c); onDone?.(); };
  const chip = tone === "dark" ? "bg-white/15 text-white" : "border border-line bg-bg text-ink";
  const field = tone === "dark" ? "bg-white/15 text-white placeholder:text-white/60 border-white/20" : "bg-card text-ink border-line";
  return (
    <div className="text-start">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("ابحث عن مدينتك", "Search for your city")} aria-label={L("ابحث عن مدينتك", "Search for your city")}
        className={`w-full rounded-xl border px-3 py-2.5 ${field}`} />
      {err && <p role="alert" className="mt-2 text-xs opacity-80">{L("البحث عن مدينة خارج مصر يحتاج إلى إنترنت. المدن المصرية محفوظة داخل التطبيق وتعمل بدون إنترنت.", "Searching for a city outside Egypt needs internet. Egyptian cities are stored in the app and work offline.")}</p>}
      {shown && (
        <ul className={`mt-2 space-y-1 ${compact ? "max-h-44 overflow-y-auto" : ""}`}>
          {shown.map((c, i) => (
            <li key={i}><button onClick={() => pick(c)} className={`w-full rounded-xl px-3 py-2 text-start text-sm ${chip}`}>{c.name}{c.sub && <span className="ms-2 text-xs opacity-70">{c.sub}</span>}</button></li>
          ))}
          {!shown.length && !err && <li className="py-2 text-center text-xs opacity-80">{L("لا توجد نتائج", "No results")}</li>}
        </ul>
      )}
      {!shown && (() => {
        const top = TOP.map((n) => EGYPT.find((c) => c.sub === n)).filter((c): c is City => !!c);
        const rest = EGYPT.filter((c) => !top.includes(c));
        const chipFor = (c: City) => <button key={c.sub} onClick={() => pick(c)} className={`min-h-11 rounded-full px-4 py-1.5 text-sm ${chip}`}>{lang === "ar" ? c.name : c.sub}</button>;
        return (
          <>
            <div className="mt-3 flex flex-wrap gap-1.5">{top.map(chipFor)}</div>
            <details className="mt-2">
              <summary className="flex min-h-11 cursor-pointer items-center text-xs font-semibold underline opacity-80">{L(`بقية المدن المصرية (${arNum(rest.length)})`, `Other Egyptian cities (${rest.length})`)}</summary>
              <div className={`mt-2 flex flex-wrap gap-1.5 ${compact ? "max-h-44 overflow-y-auto" : ""}`}>{rest.map(chipFor)}</div>
            </details>
          </>
        );
      })()}
      {canLocate() && <button disabled={busy} onClick={() => { setBusy(true); setMsg(""); locateMe(lang).then(() => onDone?.()).catch((e) => setMsg(e.message === "denied" ? L("تم رفض إذن الموقع. اختر مدينتك من الأعلى.", "Location was denied. Pick your city above.") : L("تعذّر تحديد موقعك. اختر مدينتك من الأعلى.", "Could not get your location. Pick your city above."))).finally(() => setBusy(false)); }}
        className="mt-3 block min-h-11 w-full text-center text-xs underline opacity-80 disabled:opacity-50">{busy ? L("جارٍ التحديد...", "Locating...") : L("أو استخدم موقعي الحالي (اختياري)", "Or use my current location (optional)")}</button>}
      {msg && <p role="alert" className="mt-1 text-center text-xs opacity-80">{msg}</p>}
    </div>
  );
}
