// Sheets and dialogs sit on top of a page, so the phone's back button has to close them before it leaves the page.
// A sheet registers its close handler while it is open; the Android back handler asks here first.
type Close = () => void;
const stack: Close[] = [];

/** Register a sheet's close handler. Returns the function that removes it again. */
export function pushBackGuard(close: Close): () => void {
  stack.push(close);
  return () => {
    const i = stack.indexOf(close);
    if (i >= 0) stack.splice(i, 1);
  };
}

/** Close the topmost sheet. Returns false when nothing is open, so the caller can navigate as usual. */
export function runBackGuard(): boolean {
  const close = stack[stack.length - 1];
  if (!close) return false;
  close();
  return true;
}
