import { useNavigate } from "react-router-dom";
import { useI18n } from "../i18n/index";

/** Round back button. Goes to the previous screen when there is one inside the app, otherwise to `to`. */
export default function BackButton({ to = "/", className = "absolute start-4 top-5" }: { to?: string; className?: string }) {
  const { t, lang } = useI18n();
  const nav = useNavigate();
  const go = () => ((window.history.state?.idx ?? 0) > 0 ? nav(-1) : nav(to, { replace: true }));
  return (
    <button type="button" onClick={go} aria-label={t("back")} className={`hbtn text-xl ${className}`}>
      <span className="leading-none">{lang === "ar" ? "›" : "‹"}</span>
    </button>
  );
}
