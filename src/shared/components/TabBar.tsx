import { NavLink } from "react-router-dom";
import { useI18n, type Key } from "../i18n/index";

const I = (d: string) => (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);
const tabs: { to: string; label: Key; icon: string; end?: boolean }[] = [
  { to: "/", label: "tabHome", icon: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z", end: true },
  { to: "/prayer", label: "tabPrayer", icon: "M12 3v2M5 21V11a7 7 0 0 1 14 0v10M3 21h18M9 21v-5a3 3 0 0 1 6 0v5" },
  { to: "/quran", label: "tabQuran", icon: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13M9 7h6" },
  { to: "/qibla", label: "tabQibla", icon: "M12 3l2.5 7.5L12 21l-2.5-10.5zM12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" },
  { to: "/more", label: "tabMore", icon: "M5 12h.01M12 12h.01M19 12h.01M5 5h.01M12 5h.01M19 5h.01M5 19h.01M12 19h.01M19 19h.01" },
];

export default function TabBar() {
  const { t } = useI18n();
  return (
    <nav className="sticky bottom-0 z-10 mt-auto border-t border-gold/25 bg-card/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 backdrop-blur">
      <ul className="grid grid-cols-5">
        {tabs.map((tab) => (
          <li key={tab.to}>
            <NavLink to={tab.to} end={tab.end}
              className={({ isActive }) => `flex flex-col items-center gap-0.5 py-1 text-[11px] ${isActive ? "text-brown font-semibold" : "text-muted"}`}>
              {I(tab.icon)}
              <span>{t(tab.label)}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
