import type { ReactNode } from "react";
import type { AsyncState } from "../hooks/useAsync";
import { useI18n } from "../i18n/index";

export default function AsyncView<T>({ state, retry, children }: {
  state: AsyncState<T>; retry: () => void; children: (data: T) => ReactNode;
}) {
  const { t } = useI18n();
  if (state.status === "loading")
    return (
      <div role="status" aria-label={t("loading")} className="space-y-3 p-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="card h-16 animate-pulse" />)}
      </div>
    );
  if (state.status === "error")
    return (
      <div className="card m-4 p-6 text-center">
        <p className="mb-3 text-muted">{t("error")}</p>
        <button onClick={retry} className="rounded-full bg-brown px-6 py-2 text-white">{t("retry")}</button>
      </div>
    );
  return <>{children(state.data)}</>;
}
