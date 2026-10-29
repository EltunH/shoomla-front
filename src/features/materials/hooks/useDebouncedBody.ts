import { useMemo } from 'react';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';

/**
 * A preview request body debounced by 300 ms (the form asks the backend while the user types). `json` is the body as
 * typed now; `isSettled` says the debounced body is that body, so an answer to it belongs to the form on screen.
 */
export function useDebouncedBody<T>(body: T) {
  const json = JSON.stringify(body);
  const debouncedJson = useDebouncedValue(json, 300);
  // JSON round trip: a body with equal fields keeps its identity, so the query key does not churn per render.
  const debounced = useMemo(() => JSON.parse(debouncedJson) as T, [debouncedJson]);
  return { json, debounced, isSettled: debouncedJson === json };
}
