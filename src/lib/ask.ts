import { useSyncExternalStore } from "react";
import { useClientValue } from "@/lib/useClientValue";

/**
 * Whether the Ask my portfolio panel is open, shared by the nav button, the
 * hero's ask field and the panel. A question can wait for the panel to open.
 */
let open = false;
let waiting: string | null = null;
const listeners = new Set<() => void>();

export const askStore = {
  get: () => open,
  set(next: boolean) {
    open = next;
    if (!next) waiting = null;
    listeners.forEach((listener) => listener());
  },
  /** Opens the panel and runs a question (an id from data/ask.ts) straight away. */
  ask(questionId: string) {
    waiting = questionId;
    askStore.set(true);
  },
  /** The question waiting to run, if any. The panel clears it once it has run it. */
  waiting: () => waiting,
  clearWaiting() {
    waiting = null;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export function useAskOpen() {
  return useSyncExternalStore(askStore.subscribe, askStore.get, () => false);
}

/** "⌘K" on Apple devices, "Ctrl K" elsewhere. */
export function useShortcutLabel() {
  return useClientValue(
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"),
    "⌘K",
  );
}
