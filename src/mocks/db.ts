import type { Party } from '@/features/registry';
import { seedParties } from './fixtures';

// In-memory mock database. Lives for the page session in the browser; reset after every test.
export const db = {
  parties: seedParties(),
  /** Issued tokens -> user id. */
  tokens: new Map<string, string>(),
  /** Idempotency: POST clientUuid -> created party id. */
  createdByClient: new Map<string, string>(),
};

export function resetMockDb() {
  db.parties = seedParties();
  db.tokens.clear();
  db.createdByClient.clear();
}

export function replaceParty(next: Party) {
  db.parties = db.parties.map((party) => (party.id === next.id ? next : party));
}
