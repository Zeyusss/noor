import { makeStore } from "../../shared/lib/store";

export interface OnboardState { done: boolean; step: number; adhanSeen?: boolean }

// People who already use the app (a saved language or city) are not walked through the setup again.
const existing = (() => { try { return !!localStorage.getItem("qk.lang") || !!localStorage.getItem("qk.prayer") && !!JSON.parse(localStorage.getItem("qk.prayer")!)?.loc; } catch { return false; } })();

/** First-run setup progress. `step` is saved on every change, so closing the app midway resumes from the same step. */
export const onboard = makeStore<OnboardState>("qk.onboard", { done: existing, step: 0 });
export const restartOnboarding = () => onboard.set({ done: false, step: 0 });
