import type { MaterialUnit, Parcel, ParcelHistoryEntry } from '@/features/land';
import type { Transfer } from '@/features/materials';
import type { Party } from '@/features/registry';
import {
  FARM_SETTINGS,
  resetFarms,
  resetLakes,
  resetProducts,
  resetUsers,
  seedFarmSettings,
  seedParcels,
  seedParties,
  seedTenures,
  STAMP,
  type ParcelSeed,
} from './fixtures';
import { parcelFigures } from './land';
import { createdNote } from './parcelNotes';
import { similarTo } from './names';
import type { OrgAuditRow } from './audit';
import { apiError } from './respond';
import { seedAttendanceDays } from './attendance';
import {
  resetEmployees,
  resetTaskTypes,
  resetWorkerCategories,
  seedWorkEntries,
} from './fieldWork';
import { seedAgroTasks, type AgroTargetRecord } from './agroTasks';
import { seedIrrigationLogs, seedIrrigationPlans } from './irrigation';
import { seedFuel } from './fuel';
import { resetMachines } from './machinery';
import {
  seedCashOperations,
  seedFinanceEvents,
  seedPartyOpenings,
  type OpeningBalance,
  seedStorageLots,
  type Payment,
} from './finance';
import { resetMaterials, seedDisposals, seedPurchases, seedStockBatches } from './materials';
import { seedTaraMoves, seedTaraTypes } from './tara';
import { seedLossReasons } from './lossReasons';
import { seedProductCategories } from './productCategories';
import { seedUnits } from './units';
import { resetRoles } from './roles';
import { resetPlatform } from './platform';
import { resetAccounts } from './users';
import { resetFinanceCategories, type ManualWriteOff, type ShipmentClosure } from './finance';
import {
  seedLosses,
  seedMaturityOverrides,
  seedPlantings,
  seedSeasonMarks,
  seedSeasons,
  resetVarieties,
} from './plantings';

export const withFigures = (seed: ParcelSeed): Parcel => ({ ...seed, ...parcelFigures(seed) });

// Two edits on f1k1 take its timeline past one page of 15 (S3 B15d, AN-183 paging live).
const SEED_EDITS: Record<string, ParcelHistoryEntry[]> = {
  f1k1: ['2026-10-05T10:30:00.000Z', '2026-10-01T09:15:00.000Z'].map((at, index) => ({
    id: `h-f1k1-e${String(index + 1)}`,
    action: 'UPDATED',
    at,
    actorName: 'Elçin Şəfa',
    note: 'kiçik düzəliş',
  })),
};

function seedHistory() {
  return new Map<string, ParcelHistoryEntry[]>(
    seedParcels().map((parcel) => [
      parcel.id,
      [
        ...(SEED_EDITS[parcel.id] ?? []),
        {
          id: `h-${parcel.id}-1`,
          action: 'CREATED',
          at: STAMP,
          actorName: 'Elçin Şəfa',
          note: createdNote(withFigures(parcel)),
        },
      ],
    ]),
  );
}

// In-memory mock database. Lives for the page session in the browser; reset after every test.
export const db = {
  parties: seedParties(),
  /** The names of deleted parties by id: a money row keeps naming its party (BR-80). */
  deletedPartyNames: new Map<string, string>(),
  parcels: seedParcels().map(withFigures),
  /** Parcel id -> audit rows, newest first. */
  parcelHistory: seedHistory(),
  /** Parcel id -> tenure row; no row = OWNED. */
  tenures: seedTenures(),
  plantings: seedPlantings(),
  losses: seedLosses(),
  seasons: seedSeasons(),
  /** «Reyestr › İtki səbəbləri», one row per orchard (AN-37, AN-210). */
  lossReasons: seedLossReasons(),
  /** Sahib first productive year per parcel (AN-44). */
  maturityOverrides: seedMaturityOverrides(),
  /** «Yığım bitdi» marks and harvest windows written by the sort modal (AN-141). */
  seasonMarks: seedSeasonMarks(),
  workEntries: seedWorkEntries(),
  /** Agronomist recommendations (group AG, `agro_tasks`); state, late and counts are derived on each read. */
  agroTasks: seedAgroTasks(seedWorkEntries()),
  /** The targets organisations added to the base list (BR-135); none in the seed. */
  agroTargets: [] as AgroTargetRecord[],
  /** «Suvarma & Göllər» logs (IR1, `irrigation_logs`); the work facts are `workEntries` with water. */
  irrigationLogs: seedIrrigationLogs(),
  /** «Suvarma & Göllər» schedules (IR2, `irrigation_plans`); their state is derived on each read, as the backend. */
  irrigationPlans: seedIrrigationPlans(),
  attendanceDays: seedAttendanceDays(),
  stockBatches: seedStockBatches(),
  purchases: seedPurchases(),
  disposals: seedDisposals(),
  /** Kassa operations `KS-` (FN-3); the kassa balance is derived, `cashBalance` in finance.ts (FN-c). */
  cashOperations: seedCashOperations(),
  /** Manual Məsrəf / Sərmayə / income events (FN-4). */
  financeEvents: seedFinanceEvents(),
  /** Party opening balances (S9:156), sized to the registry fixture balances. */
  partyOpenings: seedPartyOpenings(seedParties()),
  /** «+ İlkin qalıq» rows written from the Kassa (AN-167); the seed has none, like the prototype. */
  openingBalances: [] as OpeningBalance[],
  /** «İlkin sərmayə» per farm (AN-113); none is written in the seed, like the prototype. */
  initialCapital: new Map<string, number>(),
  /** Payment receipts `ÖD-` (AC-4); the seed has none, every party balance is its opening and records. */
  payments: [] as Payment[],
  /** Last `ÖD-` number issued. */
  paymentSequence: 0,
  /** Last `MA-` number issued (the seed uses MA-001..009). */
  purchaseSequence: 9,
  /** Last stocktake number issued (`st-N`, mock; the seed's Bordo stocktake is folded into its batch figures). */
  stocktakeSequence: 0,
  /** Transfers `TR-` written in this session (AN-86; the seed has none). */
  transfers: [] as Transfer[],
  /** Task type id -> last piece rate and unit used in a plan (the backend remembers it, AN-53). */
  taskPieceRates: new Map<string, { rate: number; unit: 'WORK' | 'TREE' }>(),
  /** Work entry id -> the user who completed it, the author of its wage record (P:15187). */
  wageAuthors: new Map<string, string>(),
  /** Wage / driver record id -> its own date after a date fix (AN-108); else the work line's day. */
  wageDates: new Map<string, string>(),
  /** Last `Sİ-` number issued (the seed uses Sİ-001..018). */
  // The highest seed «Sİ-n», so a new line never repeats one (FW-01 gate G-11).
  docSequence: 36,
  /** Fuel tanks, `YN-` movements and their FIFO takes (W5b, TX6); the ledger is ./fuel.ts. */
  ...seedFuel(),
  /** Manual Ziyan records «+ Yeni qeyd» (AN-110); the seed has none, like the prototype. */
  writeOffs: [] as ManualWriteOff[],
  /** Ziyan values written later, by journal row id (AN-110). */
  writeOffValues: new Map<string, number>(),
  /** Ziyan rows taken out of the journal, with their field-by-field audit copy (AN-110). */
  writeOffDeleted: new Map<string, unknown>(),
  /** Maya forecast per kvartal (AN-125). */
  mayaForecasts: new Map<string, { expectedGram: number; price: number | null }>(),
  /** Closed shipments by sale id (AN-112); the seed has none. */
  shipmentClosures: new Map<string, ShipmentClosure>(),
  /** Saxlama lotları `LT-` (AN-111). */
  storageLots: seedStorageLots(),
  /** Issued access tokens -> user id. */
  tokens: new Map<string, string>(),
  /** Idempotency: POST clientUuid -> created record id. */
  createdByClient: new Map<string, string>(),
  /** Account mails (invite, resent invite, reset link) per organisation id, their send times (OWNER_MAIL_LIMIT). */
  ownerMails: new Map<string, number[]>(),
  /** The last reset link per user (AUTH_LINK interval, rule 3.2.4-link-interval). */
  resetLinks: new Map<string, number>(),
  /**
   * Soft-deleted catalogue rows by id (R-33, `deleted_at`; owner B3): they stay in their store, switched off, so the
   * records keep their id and name; the registry lists, the duplicate checks and the writes skip them.
   */
  deleted: new Set<string>(),
  /** Trellis stock «sahədə» records written by the kvartal wizard (AN-128); the seed has none. */
  fieldMaterials: seedFieldMaterials(),
  /** Tara types and `TA-` receipts (AN-90, S3 B11). */
  taraTypes: seedTaraTypes(),
  taraMoves: seedTaraMoves(),
  /** `{typeId}|{place}` to be counted again: a sale was voided after a count had counted its tara. */
  taraRecounts: new Set<string>(),
  /** «Reyestr › Vahidlər» (AN-203, S3 RC1): the one unit catalogue; the tara type form adds to it (P:11727-11728). */
  units: seedUnits(),
  /** «Reyestr › Məhsullar» product categories, per orchard (owner Q223 b, BW8b2); the products are `PRODUCTS`. */
  productCategories: seedProductCategories(),
  /** «Görüldü» alert keys per user id, with the day of the mark (BR-90, owner Q632 a); the seed has none. */
  alertSeen: new Map<string, Map<string, string>>(),
  /** The journal's written rows: sign-ins and refused reads (group LG); the business rows derive from the records. */
  auditLog: [] as OrgAuditRow[],
  /** The writer (user id) of a record made in the session whose kind keeps no author (gate LG G-4, `journal.ts`). */
  auditAuthors: new Map<string, string>(),
  /**
   * Record id -> catalogue id -> the name the record was written with, kept at the first rename after it (AM3, audit
   * F-7; mock-only `formerNames`, AN-381, BR-152): a record with no entry was written under today's name.
   */
  writtenNames: new Map<string, Map<string, string>>(),
};

/** A registry rename (party, finance category): the records written before it keep the old name (AM3, BR-152). */
export function keepWrittenName(id: string, old: string) {
  const records = [...db.financeEvents, ...db.purchases];
  for (const record of records) {
    if (record.partyId !== id && !('categoryId' in record && record.categoryId === id)) continue;
    const names = db.writtenNames.get(record.id) ?? new Map<string, string>();
    if (!names.has(id)) names.set(id, old);
    db.writtenNames.set(record.id, names);
  }
}

export type FieldMaterial = {
  id: string;
  parcelId: string;
  name: string;
  unit: MaterialUnit;
  quantityMilli: number;
  fromRow: number;
  toRow: number;
  note: string | null;
  /** Qepik per unit; null / absent = unpriced (the wizard's trellis lines). */
  unitPrice?: number | null;
  /** A split or custom wizard line: the place names its rows even over the whole kvartal (P:13156-13168). */
  rowsExplicit?: boolean;
};

/**
 * (mock) Field material already in the seed kvartal «Alma bağı · 1-ci kvartal» (the prototype seed P:8028-8033 and the
 * owner data have the same kind of rows), so a Ziyan from the field can be seen (S3 B3, DoD 5).
 */
function seedFieldMaterials(): FieldMaterial[] {
  return [
    {
      id: 'fm-1',
      parcelId: 'f1k1',
      name: 'Məftil',
      unit: 'METRE',
      quantityMilli: 8_400_000,
      fromRow: 1,
      toRow: 84,
      note: null,
    },
    {
      id: 'fm-2',
      parcelId: 'f1k1',
      name: 'Tros',
      unit: 'METRE',
      quantityMilli: 1_200_000,
      fromRow: 1,
      toRow: 84,
      note: null,
      unitPrice: 200,
    },
    {
      id: 'fm-3',
      parcelId: 'f1k1',
      name: 'Gripler',
      unit: 'PIECE',
      quantityMilli: 2_400_000,
      fromRow: 1,
      toRow: 85,
      // The row card memo line (gate land-b16-b17 G-2, B16c I-10; the prototype's «#metr derinliye»).
      note: '#metr derinliye',
      // A custom wizard line with typed rows: the place names them (P:13167-13168), one row past the kvartal's 84:
      // the unpriced orphan (DoD 5).
      rowsExplicit: true,
    },
    {
      id: 'fm-4',
      parcelId: 'f1k1',
      name: 'Anker',
      unit: 'PIECE',
      quantityMilli: 120_000,
      fromRow: 1,
      toRow: 90,
      note: null,
      // Its own rows past the kvartal's 84 (a kvartal edit cut them): an orphan (P:7972, DoD 5).
      rowsExplicit: true,
      // Priced, so the loss names its value (P:10295-10296, DoD 5).
      unitPrice: 300,
    },
    // Gate land-b16-b17 G-2 (B16c I-9): f2k4 rows 1-10 are 100 m, 11-20 60 m. A range over both lengths gets «≈», and
    // the same-name whole-kvartal record leaves rows 8-12 (P:10799-10826). Unpriced wizard lines: no AN-17 link, so
    // f2k4 stays the hard-delete kvartal.
    {
      id: 'fm-5',
      parcelId: 'f2k4',
      name: 'Məftil',
      unit: 'METRE',
      quantityMilli: 2_000_000,
      fromRow: 1,
      toRow: 20,
      note: null,
    },
    {
      id: 'fm-6',
      parcelId: 'f2k4',
      name: 'Məftil',
      unit: 'METRE',
      quantityMilli: 500_000,
      fromRow: 8,
      toRow: 12,
      note: null,
    },
  ];
}

export function resetMockDb() {
  // Before every seed that reads FARMS: a «Yeni bağ» of the last test goes (AU3).
  resetFarms();
  // First: the purchase, batch and disposal seeds read the catalogue.
  resetMaterials();
  db.parties = seedParties();
  db.deletedPartyNames.clear();
  db.parcels = seedParcels().map(withFigures);
  db.parcelHistory = seedHistory();
  db.tenures = seedTenures();
  db.plantings = seedPlantings();
  resetVarieties();
  db.losses = seedLosses();
  db.seasons = seedSeasons();
  db.lossReasons = seedLossReasons();
  db.maturityOverrides = seedMaturityOverrides();
  db.seasonMarks = seedSeasonMarks();
  db.workEntries = seedWorkEntries();
  db.agroTasks = seedAgroTasks(db.workEntries);
  db.agroTargets = [];
  db.irrigationLogs = seedIrrigationLogs();
  db.irrigationPlans = seedIrrigationPlans();
  // IR3: the irrigation module writes the lakes.
  resetLakes();
  db.attendanceDays = seedAttendanceDays();
  db.stockBatches = seedStockBatches();
  db.purchases = seedPurchases();
  db.disposals = seedDisposals();
  db.cashOperations = seedCashOperations();
  db.financeEvents = seedFinanceEvents();
  db.partyOpenings = seedPartyOpenings(seedParties());
  db.openingBalances = [];
  db.initialCapital.clear();
  db.payments = [];
  db.paymentSequence = 0;
  db.purchaseSequence = 9;
  db.stocktakeSequence = 0;
  db.transfers = [];
  db.taskPieceRates.clear();
  db.wageAuthors.clear();
  db.wageDates.clear();
  db.docSequence = 36;
  Object.assign(db, seedFuel());
  // TX4: the register and the farms' own machine types are written.
  resetMachines();
  db.mayaForecasts.clear();
  db.shipmentClosures.clear();
  db.storageLots = seedStorageLots();
  db.writeOffs = [];
  db.writeOffValues.clear();
  db.writeOffDeleted.clear();
  db.tokens.clear();
  db.createdByClient.clear();
  db.ownerMails.clear();
  db.resetLinks.clear();
  db.deleted.clear();
  db.fieldMaterials = seedFieldMaterials();
  db.taraTypes = seedTaraTypes();
  db.taraMoves = seedTaraMoves();
  db.taraRecounts.clear();
  db.units = seedUnits();
  resetTaskTypes();
  resetEmployees();
  resetWorkerCategories();
  resetFinanceCategories();
  resetProducts();
  db.productCategories = seedProductCategories();
  db.alertSeen.clear();
  db.auditLog = [];
  db.auditAuthors.clear();
  db.writtenNames.clear();
  Object.assign(FARM_SETTINGS, seedFarmSettings());
  resetUsers();
  resetAccounts();
  resetRoles();
  resetPlatform();
}

/** Not soft-deleted (`deleted_at IS NULL`): what a registry list, a duplicate check or a write sees. */
export const isLive = (row: { id: string }) => !db.deleted.has(row.id);

/** B3 «used» delete: the row leaves the lists and the pickers (switched off), the records keep its id and name. */
export function softDelete(row: { id: string; active?: boolean }) {
  db.deleted.add(row.id);
  row.active = false;
}

/**
 * A registry list: the live rows (switched-off ones included, `active: false`); a deleted row is never listed, records
 * keep its name (owner Q450 a, AN-280), so `includeDeleted` is 422 like the backend's. `similarTo` keeps the live rows
 * whose name only looks like it (Z-18, 3.10-registry.md:95).
 */
export function listed<T extends { id: string }>(
  request: Request,
  rows: T[],
  nameOf: (row: T) => string = (row) => (row as T & { name: string }).name,
) {
  const params = new URL(request.url).searchParams;
  // MSW answers with a Response thrown by a handler (msw `RequestHandler.run`), so every list caller gets the 422.
  if (params.has('includeDeleted'))
    // oxlint-disable-next-line typescript/only-throw-error
    throw apiError(422, 'VALIDATION', 'includeDeleted is not supported', {
      details: { field: 'includeDeleted' },
    });
  const typed = params.get('similarTo');
  if (typed !== null) return similarTo(rows.filter(isLive), typed, nameOf);
  return rows.filter(isLive);
}

export function replaceParty(next: Party) {
  db.parties = db.parties.map((party) => (party.id === next.id ? next : party));
}
