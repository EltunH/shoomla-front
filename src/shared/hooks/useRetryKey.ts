import { useState } from 'react';

/**
 * The `clientUuid` of a create form (3.0.5): the same body sent again keeps its key and returns the record it made; a
 * changed body takes a new one, else the backend would answer the first record for it (sync B4 F-4). The body is what the
 * person entered, without the key itself. `done()` after a save: the same content typed again is a new record.
 */
export function useRetryKey() {
  const [retryKey] = useState(() => {
    const keys = new Map<string, string>();
    const keyOf = (body: unknown) => {
      const json = JSON.stringify(body);
      const key = keys.get(json) ?? crypto.randomUUID();
      keys.set(json, key);
      return key;
    };
    return Object.assign(keyOf, { done: () => keys.clear() });
  });
  return retryKey;
}
