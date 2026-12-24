import { useState } from 'react';

/**
 * The `clientUuid` of a create form (3.0.5): the same body sent again keeps its key and returns the record it made; a
 * changed body takes a new one, else the backend would answer the first record for it (sync B4 F-4).
 */
export function useRetryKey() {
  const [keys] = useState(() => new Map<string, string>());
  return (body: object) => {
    const json = JSON.stringify(body);
    const key = keys.get(json) ?? crypto.randomUUID();
    keys.set(json, key);
    return key;
  };
}
