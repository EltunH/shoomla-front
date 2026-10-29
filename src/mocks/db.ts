import type { Parcel, ParcelHistoryEntry } from '@/features/land';
import type { Stocktake, Transfer } from '@/features/materials';
import type { Party } from '@/features/registry';
import { seedParcels, seedParties, seedTenures, STAMP, type ParcelSeed } from './fixtures';
import { parcelFigures } from './land';
import { seedAttendanceDays } from './attendance';
import { seedWorkEntries } from './fieldWork';
import { seedFuelIssues } from './machinery';
import { seedFinanceEvents } from './finance';
import { seedCashBalances, seedDisposals, seedPurchases, seedStockBatches } from './materials';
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
  purchases: seedPurchases(),
  disposals: seedDisposals(),
  /** Manual finance records `MS-`, `SR-`, `GS-`, `MW-` (purchases are derived from `purchases`). */
  financeEvents: seedFinanceEvents(),
  /** Farm id -> kassa balance in qepik (mock, R-01). */
  cashBalances: seedCashBalances(),
  /** Last `MA-` number issued (the seed uses MA-001..009). */
  purchaseSequence: 9,
  /** Last `ÖD-` payment receipt issued (beh, AN-83; the seed has none). */
  paymentSequence: 0,
  /** Stocktakes written in this session; the seed's own stocktake is already in the batch figures (bt-2). */
  stocktakes: [] as Stocktake[],
  /** Transfers `TR-` written in this session (AN-86; the seed has none). */
  transfers: [] as Transfer[],
  /** Task type id -> last piece rate and unit used in a plan (the backend remembers it, AN-53). */
  taskPieceRates: new Map<string, { rate: number; unit: 'WORK' | 'TREE' }>(),
  /** Last `Sİ-` number issued (the seed uses Sİ-001..018). */
  docSequence: 18,
  /** Fuel issues `YN-` (W5b); balances are purchases − issues (machinery.ts). */
  fuelIssues: seedFuelIssues(),
  /** Last `YN-` number issued (the seed uses YN-001). */
  fuelSequence: 1,
  /** Last `MS-` driver pay finance doc issued (the seed uses MS-001, AN-64). */
  driverPaySequence: 1,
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
  db.purchases = seedPurchases();
  db.disposals = seedDisposals();
  db.financeEvents = seedFinanceEvents();
  db.cashBalances = seedCashBalances();
  db.purchaseSequence = 9;
  db.paymentSequence = 0;
  db.stocktakes = [];
  db.transfers = [];
  db.taskPieceRates.clear();
  db.docSequence = 18;
  db.fuelIssues = seedFuelIssues();
  db.fuelSequence = 1;
  db.driverPaySequence = 1;
  db.tokens.clear();
  db.createdByClient.clear();
}

export function replaceParty(next: Party) {
  db.parties = db.parties.map((party) => (party.id === next.id ? next : party));
}
