import { Component, type ReactNode } from "react";

const KEY = "qk.lastError";
/** Plain text about the crash, kept on the device only. It holds no location, name or settings: just the error, the screen, the app version and the time. */
function details(e: unknown): string {
  const err = e as { message?: string; stack?: string } | null;
  const stack = (err?.stack ?? "").split("\n").slice(0, 6).join("\n");
  return [`Noor ${__APP_VERSION__}`, new Date().toISOString(), `Screen: ${location.pathname}`, `Error: ${String(err?.message ?? e).slice(0, 300)}`, stack, navigator.userAgent].filter(Boolean).join("\n");
}

const isEn = () => { try { return localStorage.getItem("qk.lang") === "en"; } catch { return false; } };

/** Catches a crash (or a screen file that failed to download) and shows a friendly screen instead of a blank page. */
export default class ErrorBoundary extends Component<{ children: ReactNode; home?: boolean }, { failed: boolean; info: string; copied: boolean }> {
  state = { failed: false, info: "", copied: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) {
    console.error("Screen crashed", e);
    const info = details(e);
    this.setState({ info });
    try { localStorage.setItem(KEY, info); } catch { /* storage full or blocked: the screen still works */ }
  }
  copy = async () => {
    const text = this.state.info || (() => { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } })();
    try { await navigator.clipboard.writeText(text); }
    catch { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch { /* nothing more to try */ } t.remove(); }
    this.setState({ copied: true });
  };
  render() {
    if (!this.state.failed) return this.props.children;
    const en = isEn();
    const base = import.meta.env.BASE_URL;
    return (
      <main role="alert" dir={en ? "ltr" : "rtl"} lang={en ? "en" : "ar"} className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
        <h1 className="page-title !px-0">{en ? "Something went wrong" : "حدث خطأ غير متوقع"}</h1>
        <p className="mt-2 max-w-xs text-sm leading-7 text-muted">
          {en ? "This screen could not be shown. Your saved data is safe. Reload to try again." : "تعذّر عرض هذه الشاشة. بياناتك المحفوظة في أمان. أعد التحميل للمحاولة مرة أخرى."}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => window.location.reload()} className="min-h-11 rounded-full bg-brown px-6 text-sm font-semibold text-white">{en ? "Reload" : "إعادة التحميل"}</button>
          {this.props.home !== false && <button type="button" onClick={() => window.location.assign(base)} className="min-h-11 rounded-full border border-brown px-6 text-sm font-semibold text-brown">{en ? "Home" : "الرئيسية"}</button>}
        </div>
        <button type="button" onClick={this.copy} className="mt-3 min-h-11 px-4 text-xs underline opacity-80">{this.state.copied ? (en ? "Copied" : "تم النسخ") : en ? "Copy problem details" : "نسخ تفاصيل المشكلة"}</button>
        <p className="mt-1 max-w-xs text-[11px] leading-5 text-muted">{en ? "Stored on your phone only. Nothing is sent anywhere." : "تُحفظ على هاتفك فقط ولا يُرسل شيء لأي جهة."}</p>
      </main>
    );
  }
}
