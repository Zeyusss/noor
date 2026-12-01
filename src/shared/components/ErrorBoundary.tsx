import { Component, type ReactNode } from "react";

const isEn = () => { try { return localStorage.getItem("qk.lang") === "en"; } catch { return false; } };

/** Catches a crash (or a screen file that failed to download) and shows a friendly screen instead of a blank page. */
export default class ErrorBoundary extends Component<{ children: ReactNode; home?: boolean }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error("Screen crashed", e); }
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
      </main>
    );
  }
}
