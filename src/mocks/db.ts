import type { Parcel, ParcelHistoryEntry } from '@/features/land';
import type { Party } from '@/features/registry';
import { seedParcels, seedParties, seedTenures, STAMP, type ParcelSeed } from './fixtures';
import { parcelFigures } from './land';
import { seedAttendanceDays } from './attendance';
import { seedWorkEntries } from './fieldWork';
import { seedStockBatches } from './materials';
import { seedLosses, seedPlantings, seedSeasons } from './plantings';

export const withFigures = (seed: ParcelSeed): Parcel => ({ ...seed, ...parcelFigures(seed) });

function seedHistory() {
  return new Map<string, ParcelHistoryEntry[]>(
    seedParcels().map((parcel) => [
      parcel.id,
      [{ id: `h-${parcel.id}-1`, action: 'CREATED', at: STAMP, actorName: 'Elçin Şəfa' }],
    ]),
  );
}

// In-memory mock database. Lives for the page session in the browser; reset after every test.
export const db = {
  parties: seedParties(),
  parcels: seedParcels().map(withFigures),
  /** Parcel id -> audit rows, newest first. */
  parcelHistory: seedHistory(),
  /** Parcel id -> tenure row; no row = OWNED. */
  tenures: seedTenures(),
  plantings: seedPlantings(),
  losses: seedLosses(),
  seasons: seedSeasons(),
  workEntries: seedWorkEntries(),
  attendanceDays: seedAttendanceDays(),
  stockBatches: seedStockBatches(),
  /** Last `Sİ-` number issued (the seed uses Sİ-001..014). */
  docSequence: 14,
  /** Issued access tokens -> user id. */
  tokens: new Map<string, string>(),
  /** Idempotency: POST clientUuid -> created record id. */
  createdByClient: new Map<string, string>(),
};

export function resetMockDb() {
  db.parties = seedParties();
  db.parcels = seedParcels().map(withFigures);
  db.parcelHistory = seedHistory();
  db.tenures = seedTenures();
  db.plantings = seedPlantings();
  db.losses = seedLosses();
  db.seasons = seedSeasons();
  db.workEntries = seedWorkEntries();
  db.attendanceDays = seedAttendanceDays();
  db.stockBatches = seedStockBatches();
  db.docSequence = 14;
  db.tokens.clear();
  db.createdByClient.clear();
}

export function replaceParty(next: Party) {
  db.parties = db.parties.map((party) => (party.id === next.id ? next : party));
}
