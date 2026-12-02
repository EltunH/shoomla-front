import { useState } from 'react';

/** The open rows of a list: which keys are in, and a toggle for one; `initial` = the keys open at mount. */
export function useToggleSet(initial: readonly string[] = []) {
  const [items, setItems] = useState<ReadonlySet<string>>(() => new Set(initial));
  const toggle = (key: string) =>
    setItems((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  return [items, toggle] as const;
}
