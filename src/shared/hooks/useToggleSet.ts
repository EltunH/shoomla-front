import { useState } from 'react';

/** The open rows of a list: which keys are in, and a toggle for one. */
export function useToggleSet() {
  const [items, setItems] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setItems((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  return [items, toggle] as const;
}
