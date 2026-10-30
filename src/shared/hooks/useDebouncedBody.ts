import { useMemo } from 'react';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';

/**
 * A preview request body that waits for the typing to stop: the body to ask with, and whether it is still the form's
 * current one. An answer is fresh only for the current body, not a placeholder and not refetching (after a 409 the old
 * answer is still held while the new one loads) — `isFreshAnswer`.
 */
export function useDebouncedBody<T>(body: T): { debounced: T; isCurrent: boolean } {
  const json = JSON.stringify(body);
  const debouncedJson = useDebouncedValue(json, 300);
  const debounced = useMemo(() => JSON.parse(debouncedJson) as T, [debouncedJson]);
  return { debounced, isCurrent: debouncedJson === json };
}

export const isFreshAnswer = (
  query: { isPlaceholderData: boolean; isFetching: boolean },
  isCurrent: boolean,
) => isCurrent && !query.isPlaceholderData && !query.isFetching;
