import type { ReactNode } from "react";

/** Shared pieces of the settings screens, so every toggle, section and row looks the same. */
export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="px-1">
        <h2 className="kufi text-base text-brown">{title}</h2>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      <div className="card divide-y divide-gold/20 overflow-hidden">{children}</div>
    </section>
  );
}

export function Row({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`px-4 py-3 ${className}`}>{children}</div>;
}

export function Switch({ on, label, hint, onClick, disabled = false }: { on: boolean; label: string; hint?: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={onClick} className={`flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2 text-start ${disabled ? "opacity-60" : ""}`}>
      <span className="min-w-0"><span className="block text-sm font-semibold text-ink">{label}</span>{hint && <span className="mt-0.5 block text-xs leading-relaxed text-muted">{hint}</span>}</span>
      <span aria-hidden className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-brown" : "bg-beige"}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${on ? "start-[22px]" : "start-0.5"}`} /></span>
    </button>
  );
}

export function Collapsible({ title, summary, defaultOpen = false, children }: { title: string; summary?: string; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details open={defaultOpen} className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0"><span className="block text-sm font-semibold text-ink">{title}</span>{summary && <span className="block text-xs text-muted">{summary}</span>}</span>
        <span aria-hidden className="text-gold-dark transition-transform group-open:rotate-90 rtl:group-open:-rotate-90">‹</span>
      </summary>
      <div className="border-t border-gold/20">{children}</div>
    </details>
  );
}

export const labelCls = "block text-sm font-semibold text-ink";
