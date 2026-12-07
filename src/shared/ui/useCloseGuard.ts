import { useState } from 'react';

/**
 * Every close of a Modal or Drawer goes through `close` (owner Q717 a): nothing while `busy`; a `dirty` form (changed
 * from its start values, Q722 a) first asks (`asking`, drawn by the shell as `DiscardAsk`); a clean one closes at once.
 */
export function useCloseGuard(
  open: boolean,
  onOpenChange: (open: boolean) => void,
  dirty: boolean,
  busy: boolean,
) {
  const [asking, setAsking] = useState(false);
  // A dialog closed while its ask was up must not reopen with the ask.
  if (asking && !open) setAsking(false);
  return {
    asking,
    close: (next: boolean) => {
      if (next) onOpenChange(true);
      else if (busy) return;
      else if (dirty) setAsking(true);
      else onOpenChange(false);
    },
    back: () => setAsking(false),
    confirm: () => {
      setAsking(false);
      onOpenChange(false);
    },
  };
}
