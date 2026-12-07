import { useState } from 'react';

/**
 * The `dirty` of a useState form (owner Q717 a, Q722 a): true while the values differ from the ones of the first render,
 * the dialog's start values. Pass text trimmed the way the save trims it; a value typed back to its start is clean.
 */
export function useChanged(...values: unknown[]): boolean {
  const now = JSON.stringify(values);
  const [start] = useState(now);
  return now !== start;
}
