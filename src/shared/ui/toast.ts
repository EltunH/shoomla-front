export type ToastKind = 'success' | 'error' | 'warning';
export type ToastItem = { id: number; message: string; kind: ToastKind; ms: number };

// The prototype toast (PATTERNS.md section 13, P:7453-7454): 4 s, errors 6 s, at most 4 on screen, and the same message
// again within 1.5 s is dropped.
const SUCCESS_MS = 4000;
const ERROR_MS = 6000;
const MAX_VISIBLE = 4;
const DUPLICATE_MS = 1500;

let items: ToastItem[] = [];
let lastId = 0;
let lastShown: { message: string; at: number } | null = null;
const listeners = new Set<() => void>();

function publish(next: ToastItem[]) {
  items = next;
  listeners.forEach((listener) => listener());
}

function close(id: number) {
  publish(items.filter((item) => item.id !== id));
}

function show(kind: ToastKind, message: string) {
  // Not `Date.now()`: the gap between two calls is what counts, whatever the wall clock does.
  const at = performance.now();
  if (lastShown?.message === message && at - lastShown.at < DUPLICATE_MS) return;
  lastShown = { message, at };
  const ms = kind === 'error' ? ERROR_MS : SUCCESS_MS;
  const id = ++lastId;
  publish([...items.slice(1 - MAX_VISIBLE), { id, message, kind, ms }]);
  setTimeout(() => close(id), ms);
}

/**
 * For a dialog's `onInteractOutside`: closing a toast is not a click outside the open form, which would lose its input.
 * A modal hears the outside pointer at the `click`, after the toast's own click removed its card from the toaster: the
 * card's `data-toast` still marks the detached target (check-order gate G-1).
 */
export function keepOpenOnToast(event: { target: EventTarget | null; preventDefault: () => void }) {
  if (event.target instanceof Element && event.target.closest('[data-toaster], [data-toast]')) {
    event.preventDefault();
  }
}

/** What `Toaster` renders; features only use `toast`. */
export const toastStore = {
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => items,
  close,
  clear: () => {
    lastShown = null;
    publish([]);
  },
};

export const toast = {
  success: (message: string) => show('success', message),
  error: (message: string) => show('error', message),
  warning: (message: string) => show('warning', message),
};
