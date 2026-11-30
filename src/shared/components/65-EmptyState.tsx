import type { ReactNode } from "react";
import { Link } from "react-router-dom";

// One empty state for every list: gold-ringed icon, a short title, one line of help, and an optional way forward.
export default function EmptyState({ icon, title, hint, to, cta }: { icon: ReactNode; title: string; hint?: string; to?: string; cta?: string }) {
  return (
    <div className="card mx-4 mt-4 px-6 py-8 text-center" role="status">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-beige text-gold-dark ring-1 ring-gold/50 ring-offset-4 ring-offset-card">{icon}</span>
      <p className="mt-5 font-bold text-ink">{title}</p>
      {hint && <p className="mx-auto mt-1 max-w-[17rem] text-sm leading-6 text-muted">{hint}</p>}
      {to && cta && <Link to={to} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-brown px-6 text-sm font-semibold text-white">{cta}</Link>}
    </div>
  );
}
