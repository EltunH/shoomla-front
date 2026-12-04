import type { DoseUnit } from '@/features/field-work';
import { MACHINES } from './machinery';
import { varietyNameOf } from './plantings';

/**
 * A work line as this mock stores it (BW8g decision D-g1): the fields the app read before the backend contract, frozen
 * here so the eight handlers that read `db.workEntries` keep their records while the app's type follows openapi. The API
 * answer is mapped from it (`served` in handlers/fieldWork.ts: `WorkEntryResponseDTO` / `WorkEntryDetailResponseDTO` +
 * the BR extras).
 */
type RowRange = { fromRow: number; toRow: number };
type Gender = 'MALE' | 'FEMALE';
type Stamp = { name: string; at: string } | null;
export type WorkEntryRecord = {
  id: string;
  planId: string;
  docNo: string;
  businessDate: string;
  farmId: string;
  /** Null = an imported «köhnə qeyd» without a kvartal (owner Q173 a). */
  parcelId: string | null;
  parcelNo: number | null;
  taskTypeId: string;
  /** The task name when written (R-25, Q249 a): the BR-43 extra of the answer. */
  taskName: string;
  taskUnit: string | null;
  varietyIds: string[];
  rowRanges: RowRange[] | null;
  planText: string;
  fertigation: boolean;
  responsibleId: string | null;
  responsibleName: string | null;
  status: 'PENDING' | 'COMPLETED' | 'PARTIAL' | 'CANCELLED';
  payMode: 'DAILY' | 'PIECE';
  /** Qepik per unit (served as `pieceRateE4` = × 100). */
  pieceRate: number | null;
  pieceUnit: 'WORK' | 'TREE' | null;
  piece: {
    mode: 'CREW' | 'EACH';
    payQuantityMilli: number;
    rows: { name: string; quantityMilli: number; amount: number | null }[];
    rowRanges: RowRange[] | null;
  } | null;
  crew: {
    categoryId: string;
    headcount: number;
    gender: Gender | null;
    rate: number | null;
    total: number | null;
  }[];
  staffIds: string[];
  names: Record<string, string>;
  crewText: string;
  dayOverReason?: string | null | undefined;
  planLineCount: number;
  wageTotal: number | null;
  wageShare: number | null;
  actualMilli: number | null;
  fullSize: { quantityMilli: number; scope: 'ROWS' | 'PARCEL' } | null;
  harvest: { varietyId: string; quantityGram: number }[];
  materials: {
    materialId: string;
    batchId: string;
    materialName: string;
    unit: string;
    quantityMilli: number;
  }[];
  solutionMilli: number | null;
  note: string | null;
  noMaterialReason: string | null;
  belowNorm:
    | {
        reason: string;
        heads: number;
        unit: string;
        isHarvest: boolean;
        normPerHeadMilli: number;
        actualPerHeadMilli: number;
        normTotalMilli: number;
        actualTotalMilli: number;
        shortfallMilli: number;
        shortfallPct: number;
        source: 'MANUAL' | 'MEDIAN';
        sampleCount: number;
      }
    | { reason: string }
    | null;
  doseDeviation: {
    reason: string;
    limitPct: number;
    tankCount: number;
    items: {
      materialName: string;
      doseUnit: DoseUnit | null;
      actualMilli: number;
      normMilli: number;
      deviationPct: number;
    }[];
  } | null;
  /** `materialId` / `phiDays` kept from the check when known (served `phiFlag.items`). */
  phi: {
    reason: string;
    materialName: string;
    materialId?: string | undefined;
    phiDays?: number | undefined;
    sprayedOn: string;
    safeFrom: string;
    resolved: { reason: string; byName: string; byId?: string | undefined; at: string } | null;
  } | null;
  /** `safeOn` / the preparation kept from the check when known (served `reiFlag`). */
  reEntry: {
    kind: 'HAND' | 'MACHINE' | 'WASH';
    reason: string;
    safeOn?: string | undefined;
    materialName?: string | undefined;
    sprayedOn?: string | undefined;
  } | null;
  agronomy: {
    kind: 'DIFF' | 'NO_RECOMMENDATION';
    recommendationNo: string | null;
    missing: string[];
    extra: string[];
    reason: string;
  } | null;
  attendeeIds: string[];
  wageStatus: 'PAID' | 'PAYABLE' | null;
  wageDocNo: string | null;
  isCapex: boolean;
  assignedById: string | null;
  paidById: string | null;
  cancelReason: string | null;
  createdAt: string;
  imported?: boolean | undefined;
  importedCrew?: { name: string; headcount: number } | null | undefined;
  createdBy: Stamp;
  completedBy: Stamp;
  financeRecords: {
    docNo: string;
    kind: 'WAGE' | 'DRIVER';
    amount: number | null;
    party: string | null;
    paid: boolean;
    paidByName: string | null;
    assignedByName: string | null;
  }[];
  machineId: string | null;
  machineName: string | null;
  implementId: string | null;
  implementName: string | null;
  machineHoursMilli: number | null;
  fuel: { docNo: string; tankName: string; litresMilli: number; value: number | null }[];
  driverId: string | null;
  driverName: string | null;
  driverPay: {
    mode: 'HOURLY' | 'DAILY' | 'MONTHLY';
    rate: number | null;
    hoursMilli: number | null;
    amount: number | null;
    financeDocNo: string | null;
  } | null;
  /** The water fact of a WATER line (served as `waterHoursMilli` / `waterLakeId`); null lake = none. */
  water: { lakeId: string | null; hoursMilli: number } | null;
};
type WorkEntry = WorkEntryRecord;

// Field-work catalogues, journal seed and the backend's computations (wage split, norm median), reproduced for the
// mock only. App code never does this: it renders the API figures (FIELD_WORK_SPEC section 7).

const FARMS = ['f1', 'f2'] as const;

/** (mock) A task type's group as this mock stores it; the API answers openapi `workGroup` (handlers/taskTypes.ts). */
export type TaskGroupRecord = 'GENERAL' | 'IRRIGATION' | 'SPRAY_FERT';

type TaskSeed = [
  key: string,
  name: string,
  unit: string | null,
  needsMaterial: boolean,
  group: TaskGroupRecord,
];

// Prototype base task types in the `taskDefs` order (P:7602-7616); the material need of the base list (P:7610).
const TASKS: TaskSeed[] = [
  ['spray', 'Dərmanlama', 'cərgə', true, 'SPRAY_FERT'],
  ['irrigate', 'Suvarma', 'cərgə', false, 'IRRIGATION'],
  // System task (P:7613, owner 20.10): irrigation + material always, stored on (BE migration LockFertigationTask,
  // owner decision 3a); the legacy one keeps old lines (P:7616), its material comes with the fertigation default, not
  // the catalogue flag (P:7610).
  ['fertigation', 'Fertiqasiya', 'cərgə', true, 'IRRIGATION'],
  ['fertigate', 'Fertiqasiya (suvarma+dərman)', 'cərgə', false, 'IRRIGATION'],
  ['prune', 'Budama', 'cərgə', false, 'GENERAL'],
  ['fertilize', 'Gübrələmə', 'cərgə', true, 'SPRAY_FERT'],
  ['bury', 'Parsinka basdırma', 'ədəd', true, 'GENERAL'],
  ['tie', 'İplə bağlama', 'metr', true, 'GENERAL'],
  ['mow', 'Ot biçini', 'cərgə', false, 'GENERAL'],
  ['harvest', 'Məhsul yığımı', 'kq', false, 'GENERAL'],
  ['scout', 'Scouting', null, false, 'GENERAL'],
];

/**
 * Every base row's key: the backend's (BE registry-seed.constant.ts:108-117, BW8b4); the legacy fertigation has no
 * backend row (AN-143, BW8g). HARVEST and FERTIGATION are locked (BE registry.constant.ts:60-62; owner decision 3a,
 * 2026-11-30, replaces Q493 a).
 */
const SYSTEM_KEYS: Record<string, string> = {
  spray: 'SPRAYING',
  irrigate: 'IRRIGATION',
  fertigation: 'FERTIGATION',
  fertigate: 'LEGACY_FERTIGATION',
  prune: 'PRUNING',
  fertilize: 'FERTILIZING',
  bury: 'POST_SETTING',
  tie: 'TRELLIS_TYING',
  mow: 'MOWING',
  harvest: 'HARVEST',
  scout: 'SCOUTING',
};
export const LOCKED_TASK_KEYS: readonly string[] = ['HARVEST', 'FERTIGATION'];

/**
 * (mock) The English name the backend stores a base task type with (openapi example «Harvest»; the other texts are this
 * mock's own, not verified against the seed file); the records keep the az name the other mocks join on (D-1).
 */
const TASK_API_NAMES: Record<string, string> = {
  SPRAYING: 'Spraying',
  IRRIGATION: 'Irrigation',
  FERTIGATION: 'Fertigation',
  PRUNING: 'Pruning',
  FERTILIZING: 'Fertilizing',
  POST_SETTING: 'Post setting',
  TRELLIS_TYING: 'Trellis tying',
  MOWING: 'Mowing',
  HARVEST: 'Harvest',
  SCOUTING: 'Scouting',
};
export const taskTypeApiName = (task: { systemKey: string | null; name: string }) =>
  (task.systemKey ? TASK_API_NAMES[task.systemKey] : undefined) ?? task.name;

/**
 * A task type as the mock backend stores it (RC5, AN-224 .. AN-227): one row per orchard with its own `active`,
 * `needsMaterial` (owner Q240 a), its unit as text (the other mocks read it; the API answers `unitId`) and a hand norm
 * per head and day (`norm`: the complete preview's below-norm check reads it; not in the backend, BR-29).
 */
export type TaskTypeRecord = {
  id: string;
  createdAt: string;
  farmId: string;
  name: string;
  unit: string | null;
  needsMaterial: boolean;
  systemKey: string | null;
  group: TaskGroupRecord;
  active: boolean;
  updatedAt: string;
  norm: number | null;
};

/** Base task types in every orchard (B-49: an empty orchard still lists them). */
const TASK_FARMS = ['f1', 'f2', 'f3', 'f4', 'f5'] as const;
const SEED_STAMP = '2026-10-01T08:00:00.000Z';
/** Hand norms of the seed (S-3): Şamaxı's own values, read by Quba as «digər bağdan» (P:9951). */
const SEED_NORMS: Record<string, number> = { 'tt-f2-spray': 25, 'tt-f2-bury': 150 };

const taskRecord = (
  farmId: string,
  key: string,
  [name, unit, needsMaterial, group]: [string, string | null, boolean, TaskGroupRecord],
  systemKey: string | null,
  norm: number | null = null,
  createdAt = SEED_STAMP,
): TaskTypeRecord => ({
  id: `tt-${farmId}-${key}`,
  createdAt,
  farmId,
  name,
  unit,
  needsMaterial,
  systemKey,
  group,
  active: true,
  updatedAt: SEED_STAMP,
  norm,
});
/** (mock) The creation stamp of the n-th seeded user task type: the tab lists user rows by creation (AN-202). */
const userStamp = (index: number) =>
  new Date(Date.parse(SEED_STAMP) + index * 60_000).toISOString();

/**
 * User task types (S-2): Quba's dg task with its own norm and an observation task (both unused: free delete); Şamaxı's
 * «Tor çəkmə» with two completed lines (unit lock, delete refused) and «Torpaq yumşaltma» with a decimal norm.
 */
const seedTaskTypes = (): TaskTypeRecord[] => [
  ...TASK_FARMS.flatMap((farmId) =>
    TASKS.map(([key, ...fields]) =>
      taskRecord(farmId, key, fields, SYSTEM_KEYS[key] ?? null, SEED_NORMS[`tt-${farmId}-${key}`]),
    ),
  ),
  // A «Dərman-gübrə» task always needs material (openapi rule 3.10.5-work-group).
  taskRecord(
    'f1',
    'u-shade',
    ['Kölgələmə toru', 'metr', true, 'SPRAY_FERT'],
    null,
    400,
    userStamp(1),
  ),
  taskRecord('f1', 'u-look', ['Baxış işi', null, false, 'GENERAL'], null, null, userStamp(2)),
  taskRecord('f2', 'u-net', ['Tor çəkmə', 'metr', true, 'GENERAL'], null, 400, userStamp(3)),
  taskRecord(
    'f2',
    'u-loosen',
    ['Torpaq yumşaltma', 'ha', false, 'GENERAL'],
    null,
    1.5,
    userStamp(4),
  ),
];

export const TASK_TYPES: TaskTypeRecord[] = seedTaskTypes();
/** The seed names a seed line was written with (R-25, Q249 a): the reset of the lines runs before the task types'. */
const SEED_TASK_NAMES = new Map(TASK_TYPES.map((item) => [item.id, item.name]));

/** Back to the seed (mock reset): drops the task types a test or a session added, undoes registry edits. */
export function resetTaskTypes() {
  TASK_TYPES.splice(0, TASK_TYPES.length, ...seedTaskTypes());
}

/**
 * A category's pay schedule (S3 RS2, AN-254): every N days from a start day, or on weekdays (0 = Sunday .. 6, the
 * prototype `cfgPayCat` P:7808-7824); null = the general schedule of «Tənzimləmələr».
 */
export type PaySchedule =
  | { mode: 'EVERY_N'; everyDays: number; startDate: string }
  | { mode: 'WEEKDAYS'; weekdays: number[] };

/**
 * A day-labour category as the mock backend stores it (S3 RS2, AN-253): one row per orchard, user rows only; the other
 * mocks read `kind` and `schedule`, the API answers openapi `payType` / `paySchedule` (handlers/workerCategories.ts).
 */
export type WorkerCategoryRecord = {
  id: string;
  createdAt?: string;
  farmId: string;
  name: string;
  kind: 'DAILY' | 'MONTHLY';
  rate: number | null;
  rateFemale: number | null;
  active: boolean;
  systemKey: null;
  schedule: PaySchedule | null;
  /**
   * The crew's own pay period over the general one (the Kassa chip, owner Q707 a, P:9241 `cfgPayOv`); none = the
   * general. NOT IN BACKEND YET (AN-378, BR-149).
   */
  payPeriod?: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | null;
  updatedAt: string;
};

// Registry «Günəmuzd kateqoriyaları» (P:7036); rates in qepik. The backend seeds no day-labour category: they are the
// customer's data (OWNER-QERARLAR.md:500, 3.10-registry.md:39; owner Q312 .. Q314 a), so these rows are the orchards'
// own (no `systemKey`), and a new orchard («Test Bağı») starts with none. (mock, S3 RS2) Quba Bağı pays «Qonaqkənddən»
// on Mondays and Fridays and «Göylərdən» every 5 days from 02.10.2026 (the owner data's Sefeviler, live W-3), and keeps
// a switched-off «Yığım fəhləsi» nothing names.
const CATEGORIES: [key: string, name: string, rate: number][] = [
  ['hemyeli', 'Həmyəlidən gələnlər', 2500],
  ['qonaqkend', 'Qonaqkənddən', 2500],
  ['goyler', 'Göylərdən', 3000],
  ['aletli', 'Alətli işçi', 3500],
];
const SEED_SCHEDULES: Record<string, PaySchedule> = {
  'wc-f1-qonaqkend': { mode: 'WEEKDAYS', weekdays: [1, 5] },
  'wc-f1-goyler': { mode: 'EVERY_N', everyDays: 5, startDate: '2026-10-02' },
};

const seedWorkerCategories = (): WorkerCategoryRecord[] => [
  ...FARMS.flatMap((farmId) =>
    CATEGORIES.map(([key, name, rate]) => {
      const id = `wc-${farmId}-${key}`;
      return {
        id,
        farmId,
        name,
        kind: 'DAILY' as const,
        rate,
        rateFemale: key === 'hemyeli' ? 2000 : null,
        active: true,
        systemKey: null,
        schedule: SEED_SCHEDULES[id] ?? null,
        updatedAt: SEED_STAMP,
      };
    }),
  ),
  {
    id: 'wc-f1-yigim',
    farmId: 'f1',
    name: 'Yığım fəhləsi',
    kind: 'DAILY',
    rate: 2500,
    rateFemale: 2500,
    active: false,
    systemKey: null,
    schedule: null,
    updatedAt: SEED_STAMP,
  },
];

export const WORKER_CATEGORIES: WorkerCategoryRecord[] = seedWorkerCategories();

/** Back to the seed (mock reset): drops the categories a test or a session added, undoes registry edits. */
export function resetWorkerCategories() {
  WORKER_CATEGORIES.splice(0, WORKER_CATEGORIES.length, ...seedWorkerCategories());
}

/** A stored employee (AN-63 driver fields, AN-245 registry fields): the API row is this plus the derived fields. */
export type EmployeeRecord = {
  id: string;
  farmId: string;
  /** The first name; `surname` apart, like the backend entity (3.10-registry.md:27). */
  name: string;
  surname: string | null;
  gender: 'MALE' | 'FEMALE';
  position: string | null;
  isDriver: boolean;
  payMode: 'MONTHLY' | 'HOURLY' | 'DAILY';
  /** Qepik a month (monthly pay), per motor-hour (HOURLY), per day (DAILY); null when not that mode. */
  salary: number | null;
  payday: string | null;
  hourRate: number | null;
  dayRate: number | null;
  hiredOn: string | null;
  /** Set only on a switched-off row (3.10-registry.md:158, owner Q306 b). */
  leftOn: string | null;
  active: boolean;
  canPayOut?: boolean;
  canReceive?: boolean;
  /** Set on a mock create; a seeded row answers the fixtures' stamp. */
  createdAt?: string;
  updatedAt: string;
};

const SEEDED = '2026-10-01T08:00:00.000Z';
const monthly = {
  isDriver: false,
  payMode: 'MONTHLY',
  salary: 80_000,
  payday: '1-5',
  hourRate: null,
  dayRate: null,
  hiredOn: null,
  leftOn: null,
  updatedAt: SEEDED,
} as const;
const driver = {
  isDriver: true,
  position: null,
  salary: null,
  payday: null,
  hiredOn: null,
  leftOn: null,
} as const;

// Monthly staff (prototype seed names P:8001-8002) and the drivers (registry form P:16165-16174, FIELD_WORK_SPEC
// 11.6): f1 «Elnur Məmmədov» 8 ₼ per motor-hour drives the MTZ-82; (mock) a day-wage driver on f1 and a monthly one
// on f2. Driver fields are AN-63. (mock) The drivers on f1 may not pay out of the kassa (R-53, AN-91); only the two
// brigadiers may take money in (R-53 «in», AN-116; the prototype lists one receiver per orchard, P:15428). (mock, S3
// RS1) «Nərmin Testova» left Şamaxı on 17.10 (the owner data's QA-Nərmin, live L-3): switched off with her day.
function seedEmployees(): EmployeeRecord[] {
  return [
    {
      id: 'emp-f1-1',
      farmId: 'f1',
      name: 'Elşən',
      surname: 'Quliyev',
      gender: 'MALE',
      position: 'Briqadir',
      active: true,
      ...monthly,
      canPayOut: true,
      canReceive: true,
    },
    {
      id: 'emp-f1-2',
      farmId: 'f1',
      name: 'Rauf',
      surname: 'Hüseynov',
      gender: 'MALE',
      position: 'Bağban',
      active: true,
      ...monthly,
      canPayOut: true,
      canReceive: false,
    },
    {
      id: 'emp-f1-3',
      farmId: 'f1',
      name: 'Elnur',
      surname: 'Məmmədov',
      gender: 'MALE',
      active: true,
      ...driver,
      payMode: 'HOURLY',
      hourRate: 800,
      dayRate: null,
      canPayOut: false,
      canReceive: false,
      updatedAt: SEEDED,
    },
    {
      id: 'emp-f1-4',
      farmId: 'f1',
      name: 'Kamran',
      surname: 'Əliyev',
      gender: 'MALE',
      active: true,
      ...driver,
      payMode: 'DAILY',
      hourRate: null,
      dayRate: 4000,
      canPayOut: false,
      canReceive: false,
      updatedAt: SEEDED,
    },
    {
      id: 'emp-f2-1',
      farmId: 'f2',
      name: 'Vasif',
      surname: 'Məmmədov',
      gender: 'MALE',
      position: 'Briqadir',
      active: true,
      ...monthly,
      canPayOut: true,
      canReceive: true,
    },
    {
      id: 'emp-f2-2',
      farmId: 'f2',
      name: 'Tural',
      surname: 'Həsənov',
      gender: 'MALE',
      active: true,
      ...driver,
      payMode: 'MONTHLY',
      salary: 80_000,
      payday: '1-5',
      hourRate: null,
      dayRate: null,
      canPayOut: true,
      canReceive: false,
      updatedAt: SEEDED,
    },
    {
      id: 'emp-f2-3',
      farmId: 'f2',
      name: 'Nərmin',
      surname: 'Testova',
      gender: 'FEMALE',
      position: null,
      ...monthly,
      salary: 50_000,
      payday: '5',
      active: false,
      leftOn: '2026-10-17',
      canPayOut: false,
      canReceive: false,
    },
  ];
}

export const EMPLOYEES: EmployeeRecord[] = seedEmployees();

/** Back to the seed (mock reset): drops the staff a test or a session added, undoes registry edits. */
export function resetEmployees() {
  EMPLOYEES.splice(0, EMPLOYEES.length, ...seedEmployees());
}

/** «{name} {surname}» (P:9776): the full name every reader shows. */
export const staffName = (person: Pick<EmployeeRecord, 'name' | 'surname'>) =>
  [person.name, person.surname].filter(Boolean).join(' ');

/** The full name of the person with this id, soft-deleted ones too; null for no such person. */
export function staffNameOf(id: string | null | undefined) {
  const person = EMPLOYEES.find((item) => item.id === id);
  return person ? staffName(person) : null;
}

/**
 * The names a record stores for the categories, staff and sorts it points at, taken when it is written (R-25; owner
 * Q450 a, AN-280): a later rename or delete leaves them.
 */
export function recordNames(
  categoryIds: readonly string[],
  staffIds: readonly string[],
  varietyIds: readonly string[] = [],
) {
  const names: Record<string, string> = {};
  for (const id of categoryIds)
    names[id] = WORKER_CATEGORIES.find((item) => item.id === id)?.name ?? '—';
  for (const id of staffIds) names[id] = staffNameOf(id) ?? '—';
  for (const id of varietyIds) names[id] = varietyNameOf(id) ?? '—';
  return names;
}

/** The task's unit stored on a line when it is written (AN-280). */
export const taskUnitOf = (taskTypeId: string) =>
  TASK_TYPES.find((item) => item.id === taskTypeId)?.unit ?? null;

const task = (farmId: string, key: string) => `tt-${farmId}-${key}`;
const category = (farmId: string, key: string) => `wc-${farmId}-${key}`;

/** Day rate of a crew line: override, else the female or male catalogue rate (PF F-d). */
export function crewRate(line: {
  categoryId: string;
  gender: 'MALE' | 'FEMALE' | null;
  rate?: number | null;
}) {
  if (line.rate != null) return line.rate;
  const item = WORKER_CATEGORIES.find((entry) => entry.id === line.categoryId);
  if (!item) return 0;
  return line.gender === 'FEMALE' ? (item.rateFemale ?? item.rate ?? 0) : (item.rate ?? 0);
}

/** Largest-remainder split of qepik into `parts` equal weights (3.00 (e), PF F-c): 100 / 6 -> 17·17·17·17·16·16. */
export function splitEvenly(total: number, parts: number): number[] {
  const base = Math.floor(total / parts);
  const rest = total - base * parts;
  return Array.from({ length: parts }, (_, index) => base + (index < rest ? 1 : 0));
}

/**
 * A stored line. `financeRecords` is joined from the finance records on every read (`served`, AN-162); the stored
 * copy stays empty. `voidedWage`: a second wage record of the line, cancelled in Maliyyə (prototype Sİ-092: MS-104
 * live, MS-105 «ləğv»); mock-internal, finance lists it as void, the entry read leaves it out (owner Q129 a).
 */
export type StoredWorkEntry = WorkEntry & {
  voidedWage?: { docNo: string; voidReason: string } | null;
};

/**
 * The crew of a line as the prototype's `w.crew` (P:14185, party P:15190): one category «{name} {n} nəfər», several
 * «{A} + {B} · {n} nəfər» (each name once), none «İşçi {n} nəfər»; n counts the monthly staff too (Maya wage gate R2-3).
 * The monthly staff are named after the categories, in pick order (owner Q67 c, 2026-11-08; an unknown id is counted only).
 */
/** What the crew text reads: the day-wage lines and the monthly staff. */
type CrewOf = Pick<WorkEntry, 'staffIds'> & {
  crew: readonly { categoryId: string; headcount: number }[];
};
export const crewText = (entry: CrewOf) => {
  const names = [
    ...new Set([
      ...entry.crew.map(
        (line) => WORKER_CATEGORIES.find((item) => item.id === line.categoryId)?.name ?? 'İşçi',
      ),
      ...entry.staffIds.flatMap((id) => {
        const person = EMPLOYEES.find((item) => item.id === id);
        return person ? [staffName(person)] : [];
      }),
    ]),
  ];
  const total = entry.crew.reduce((sum, line) => sum + line.headcount, 0) + entry.staffIds.length;
  return names.length <= 1
    ? `${names[0] ?? 'İşçi'} ${String(total)} nəfər`
    : `${names.join(' + ')} · ${String(total)} nəfər`;
};
/**
 * The stored crew text of a work entry (AN-190): empty for a line with no crew and no staff (`w.crew||''`). An imported
 * line keeps the crew text of its file (no category, AN-201).
 */
export const entryCrewText = (entry: CrewOf & Partial<Pick<WorkEntry, 'imported' | 'crewText'>>) =>
  entry.imported
    ? (entry.crewText ?? '')
    : entry.crew.length + entry.staffIds.length > 0
      ? crewText(entry)
      : '';

type EntrySeed = {
  id: string;
  planId: string;
  docNo: string;
  date: string;
  farmId?: string;
  parcelId: string;
  task: string;
  crew?: [categoryKey: string, headcount: number, gender?: 'MALE' | 'FEMALE'][];
  staffIds?: string[];
  planText: string;
  status: WorkEntry['status'];
  lines?: number;
  actualMilli?: number;
  harvest?: WorkEntry['harvest'];
  varietyIds?: string[];
  cancelReason?: string;
  wageStatus?: WorkEntry['wageStatus'];
  /** «İşə görə» line: qepik per unit and unit (AN-53). */
  piece?: { rate: number; unit: 'WORK' | 'TREE' };
  /** Machine and implement ids of the plan, motor-hours once completed (FIELD_WORK_SPEC 11.6). */
  machine?: { machineId: string; implementId?: string; hoursMilli?: number; driverId?: string };
  /** Driver pay written at completion (AN-64). */
  driverPay?: WorkEntry['driverPay'];
  /** Water fact of a completed irrigation line (AN-68). */
  water?: WorkEntry['water'];
  /** Material spent by a completed line (batch ids of materials.ts). */
  materials?: WorkEntry['materials'];
  /** PHI warning stored at completion (AN-72). */
  phi?: WorkEntry['phi'];
  /** Planner and completer (AN-162); default: the farm's planner, the completion an hour later. null = legacy line. */
  createdBy?: string | null;
  completedBy?: string | null;
  note?: string;
  solutionMilli?: number;
  belowNorm?: StoredWorkEntry['belowNorm'];
  doseDeviation?: StoredWorkEntry['doseDeviation'];
  voidedWage?: StoredWorkEntry['voidedWage'];
};

const machineName = (id: string | undefined) =>
  MACHINES.find((item) => item.id === id)?.name ?? null;
const employeeName = (id: string | undefined) => staffNameOf(id);

/** The morning planner of a farm's seed lines: the f1 Operator, else the Sahib (owner data: «Elçin Şəfa», data-scan). */
const PLANNER: Record<string, string> = { f1: 'Rəşad Hüseynov', f2: 'Elçin Şəfa' };
const stamp = (name: string | null | undefined, at: string): WorkEntry['createdBy'] =>
  name ? { name, at } : null;

function entry(seed: EntrySeed): StoredWorkEntry {
  const farmId = seed.farmId ?? 'f1';
  const crew = (seed.crew ?? []).map(([key, headcount, gender = 'MALE']) => ({
    categoryId: category(farmId, key),
    headcount,
    gender,
    rate: null,
    total: null,
  }));
  // A piece line has no day wage: its pay is known at completion (fact × rate).
  const wageTotal = seed.piece
    ? 0
    : crew.reduce((sum, line) => sum + line.headcount * crewRate(line), 0);
  const hasDayWage = crew.length > 0 && !seed.piece;
  const lines = seed.lines ?? 1;
  const done = seed.status === 'COMPLETED' || seed.status === 'PARTIAL';
  const planner = seed.createdBy === undefined ? PLANNER[farmId] : seed.createdBy;
  return {
    id: seed.id,
    planId: seed.planId,
    docNo: seed.docNo,
    businessDate: seed.date,
    farmId,
    parcelId: seed.parcelId,
    parcelNo: Number(seed.parcelId.slice(-1)),
    taskTypeId: task(farmId, seed.task),
    taskName: SEED_TASK_NAMES.get(task(farmId, seed.task)) ?? '',
    taskUnit: taskUnitOf(task(farmId, seed.task)),
    varietyIds: seed.varietyIds ?? [],
    rowRanges: null,
    planText: seed.planText,
    fertigation: false,
    responsibleId: farmId === 'f1' ? 'emp-f1-1' : 'emp-f2-1',
    responsibleName: farmId === 'f1' ? 'Elşən Quliyev' : 'Vasif Məmmədov',
    status: seed.status,
    payMode: seed.piece ? 'PIECE' : 'DAILY',
    pieceRate: seed.piece?.rate ?? null,
    pieceUnit: seed.piece?.unit ?? null,
    piece: null,
    crew: crew.map((line) => ({
      ...line,
      rate: seed.piece ? null : crewRate(line),
      total: seed.piece ? null : line.headcount * crewRate(line),
    })),
    staffIds: seed.staffIds ?? [],
    names: recordNames(
      crew.map((line) => line.categoryId),
      seed.staffIds ?? [],
      [...(seed.varietyIds ?? []), ...(seed.harvest ?? []).map((row) => row.varietyId)],
    ),
    crewText: entryCrewText({ crew, staffIds: seed.staffIds ?? [] }),
    planLineCount: lines,
    wageTotal: hasDayWage ? wageTotal : null,
    wageShare: hasDayWage ? (splitEvenly(wageTotal, lines)[0] ?? 0) : null,
    actualMilli: seed.actualMilli ?? null,
    // Filled at read from the parcel geometry (handlers `served`).
    fullSize: null,
    harvest: seed.harvest ?? [],
    materials: seed.materials ?? [],
    solutionMilli: seed.solutionMilli ?? null,
    note: seed.note ?? null,
    noMaterialReason: null,
    belowNorm: seed.belowNorm ?? null,
    doseDeviation: seed.doseDeviation ?? null,
    phi: seed.phi ?? null,
    reEntry: null,
    agronomy: null,
    attendeeIds: done ? (seed.staffIds ?? []) : [],
    wageStatus: done && crew.length ? (seed.wageStatus ?? 'PAYABLE') : null,
    // Every wage has its finance record in the prototype (P:15187-15197): MS-0{20+n} for the seed's Sİ-n, clear of the
    // finance seed's own MS numbers (crew-pay gate G-4).
    wageDocNo:
      done && crew.length
        ? `MS-${String(20 + Number(seed.docNo.slice(3))).padStart(3, '0')}`
        : null,
    isCapex: false,
    assignedById: done && crew.length ? 'emp-f1-1' : null,
    paidById: seed.wageStatus === 'PAID' ? 'emp-f1-1' : null,
    cancelReason: seed.cancelReason ?? null,
    createdAt: `${seed.date}T07:00:00.000Z`,
    createdBy: stamp(planner, `${seed.date}T07:00:00.000Z`),
    completedBy: done
      ? stamp(
          seed.completedBy === undefined ? planner : seed.completedBy,
          `${seed.date}T08:00:00.000Z`,
        )
      : null,
    financeRecords: [],
    voidedWage: seed.voidedWage ?? null,
    machineId: seed.machine?.machineId ?? null,
    machineName: machineName(seed.machine?.machineId),
    implementId: seed.machine?.implementId ?? null,
    implementName: machineName(seed.machine?.implementId),
    machineHoursMilli: seed.machine?.hoursMilli ?? null,
    // Filled at read from the fuel issues (handlers `served`).
    fuel: [],
    driverId: seed.machine?.driverId ?? null,
    driverName: employeeName(seed.machine?.driverId),
    driverPay: seed.driverPay ?? null,
    water: seed.water ?? null,
  };
}

// Journal seed for 2026-10 (prototype seed P:7996-8004, dates moved into the default «last month» range). Five
// completed Budama lines on f1k4 (5 rows per head) give the norm median something to work with (R-27, ≥ 5 samples).
export function seedWorkEntries(): StoredWorkEntry[] {
  const normSamples = [1, 2, 3, 5, 6].map((day, index) =>
    entry({
      id: `we-n${String(index + 1)}`,
      planId: `wp-n${String(index + 1)}`,
      docNo: `Sİ-00${String(index + 1)}`,
      date: `2026-10-0${String(day)}`,
      parcelId: 'f1k4',
      task: 'prune',
      crew: [['hemyeli', 2]],
      planText: '10 cərgə',
      status: 'COMPLETED',
      actualMilli: 10_000,
    }),
  );
  return [
    ...normSamples,
    entry({
      id: 'we-1',
      planId: 'wp-1',
      docNo: 'Sİ-006',
      date: '2026-10-15',
      parcelId: 'f1k2',
      task: 'irrigate',
      crew: [['qonaqkend', 2]],
      planText: 'A blok',
      status: 'CANCELLED',
      cancelReason: 'Yağış yağdı, iş təxirə salındı',
    }),
    entry({
      id: 'we-2',
      planId: 'wp-2',
      docNo: 'Sİ-007',
      date: '2026-10-20',
      parcelId: 'f1k1',
      task: 'harvest',
      crew: [['hemyeli', 8]],
      planText: '4 t',
      status: 'COMPLETED',
      actualMilli: 4_000_000,
      varietyIds: [],
      harvest: [
        { varietyId: 'var-f1-golden', quantityGram: 3_000_000 },
        { varietyId: 'var-f1-fuji', quantityGram: 1_000_000 },
      ],
      wageStatus: 'PAID',
      // B19a: a paid wage (MS-027) and the driver pay (MS-060), two finance cells; completed by the Sahib. B19b: a
      // harvest below a manual norm (8 heads × 600 kq = 4 800 kq, fact 4 000 kq; prototype Sİ-093 shape, P:15345).
      completedBy: 'Elçin Şəfa',
      belowNorm: {
        reason: 'Son toplama, az məhsul',
        heads: 8,
        unit: 'kq',
        isHarvest: true,
        normPerHeadMilli: 600_000,
        actualPerHeadMilli: 500_000,
        normTotalMilli: 4_800_000,
        actualTotalMilli: 4_000_000,
        shortfallMilli: 800_000,
        shortfallPct: 17,
        source: 'MANUAL',
        sampleCount: 0,
      },
      // Detail «TEXNİKA» rows: 6,5 h (P:4832), fuel YN-001 20 L (machinery.ts), hourly driver 6,5 × 8 ₼ = 52 ₼.
      machine: { machineId: 'mc-f1-mtz82', hoursMilli: 6_500, driverId: 'emp-f1-3' },
      driverPay: {
        mode: 'HOURLY',
        rate: 800,
        hoursMilli: 6_500,
        amount: 5_200,
        // Clear of the finance seed's MS-001 and the seed wage records MS-021…MS-051 (Maya wage gate G-11).
        financeDocNo: 'MS-060',
      },
    }),
    entry({
      id: 'we-3',
      planId: 'wp-3',
      docNo: 'Sİ-008',
      date: '2026-10-22',
      parcelId: 'f1k1',
      task: 'tie',
      staffIds: ['emp-f1-1', 'emp-f1-2'],
      planText: '2 cərgə',
      status: 'COMPLETED',
      actualMilli: 420_000,
      // B19a B-10: a legacy line, no planner and no completer known («—»).
      createdBy: null,
      completedBy: null,
    }),
    ...['f1k1', 'f1k3'].map((parcelId, index) =>
      entry({
        id: `we-${String(4 + index)}`,
        planId: 'wp-4',
        docNo: `Sİ-${String(9 + index).padStart(3, '0')}`,
        date: '2026-10-25',
        parcelId,
        task: 'prune',
        crew: [
          ['hemyeli', 3],
          ['goyler', 2],
        ],
        planText: '5 cərgə',
        status: 'COMPLETED',
        lines: 2,
        actualMilli: 5_000,
        // B19b: Sİ-009 below the median of the five f1k4 Budama lines (5 cərgə per head; 5 heads did 5 in all).
        ...(index === 0
          ? {
              belowNorm: {
                reason: 'Yeni işçilər, təlim günü',
                heads: 5,
                unit: 'cərgə',
                isHarvest: false,
                normPerHeadMilli: 5_000,
                actualPerHeadMilli: 1_000,
                normTotalMilli: 25_000,
                actualTotalMilli: 5_000,
                shortfallMilli: 20_000,
                shortfallPct: 80,
                source: 'MEDIAN' as const,
                sampleCount: 5,
              },
            }
          : {}),
      }),
    ),
    entry({
      id: 'we-6',
      planId: 'wp-6',
      docNo: 'Sİ-011',
      date: '2026-10-26',
      parcelId: 'f1k4',
      task: 'prune',
      crew: [['hemyeli', 2]],
      planText: '10 cərgə',
      status: 'PENDING',
      // A second pending line on the MTZ-82: the busy warning lists both (AN-65). Hourly driver of the card.
      machine: { machineId: 'mc-f1-mtz82', driverId: 'emp-f1-3' },
    }),
    entry({
      id: 'we-7',
      planId: 'wp-7',
      docNo: 'Sİ-012',
      date: '2026-10-27',
      parcelId: 'f1k2',
      task: 'harvest',
      crew: [['hemyeli', 4, 'FEMALE']],
      planText: '~2 t, Golden',
      status: 'PENDING',
      varietyIds: ['var-f1-golden'],
    }),
    entry({
      id: 'we-9',
      planId: 'wp-9',
      docNo: 'Sİ-014',
      date: '2026-10-27',
      parcelId: 'f1k3',
      task: 'spray',
      crew: [['aletli', 2]],
      planText: 'Topaz, bütün kvartal',
      status: 'PENDING',
      // The card's driver overridden by the day-wage driver (AN-63): 40 ₼ once that day.
      machine: { machineId: 'mc-f1-mtz82', implementId: 'mc-f1-sprayer', driverId: 'emp-f1-4' },
    }),
    entry({
      id: 'we-10',
      planId: 'wp-10',
      docNo: 'Sİ-015',
      date: '2026-10-27',
      parcelId: 'f1k1',
      task: 'prune',
      crew: [['hemyeli', 3]],
      planText: 'Budama, ağac başına',
      status: 'PENDING',
      piece: { rate: 20, unit: 'TREE' },
    }),
    // Irrigation (FIELD_WORK_SPEC 11.6, AN-68): a pending Suvarma on f1k1 (served by «Göl №1»), a completed one with
    // «Göl №1 · 4 saat» (P:4826 placeholder) and a completed one without water («Su yazılmayıb»). Dated before the
    // other pending lines and on days without attendance records, so the journal order and the October joins stay.
    entry({
      id: 'we-11',
      planId: 'wp-11',
      docNo: 'Sİ-016',
      date: '2026-10-26',
      parcelId: 'f1k1',
      task: 'irrigate',
      crew: [['qonaqkend', 2]],
      planText: 'Damcı suvarma, bütün kvartal',
      status: 'PENDING',
    }),
    entry({
      id: 'we-12',
      planId: 'wp-12',
      docNo: 'Sİ-017',
      date: '2026-10-18',
      parcelId: 'f1k2',
      task: 'irrigate',
      crew: [['qonaqkend', 2]],
      planText: 'Damcı suvarma',
      status: 'COMPLETED',
      actualMilli: 60_000,
      water: { lakeId: 'lake-f1-1', hoursMilli: 4_000 },
      // B19a B-6: the wage was booked twice and one record cancelled (prototype Sİ-092); MS-037 stays live.
      voidedWage: { docNo: 'MS-061', voidReason: 'Təkrar yazılıb' },
    }),
    entry({
      id: 'we-13',
      planId: 'wp-13',
      docNo: 'Sİ-018',
      date: '2026-10-19',
      parcelId: 'f1k1',
      task: 'irrigate',
      crew: [['qonaqkend', 2]],
      planText: 'Damcı suvarma',
      status: 'COMPLETED',
      actualMilli: 84_000,
      // B19b B-8: a legacy below-norm flag with no figures and no reason (prototype Sİ-992 shape).
      belowNorm: { reason: '' },
    }),
    // Season gates (FIELD_WORK_SPEC 12.6, AN-71): a Fuji harvest after Fuji was marked «yığım bitdi» and before its
    // window opens (seasonGates.ts), and a pruning dated in the closed 2025 apple season (R-07f).
    entry({
      id: 'we-19',
      planId: 'wp-19',
      docNo: 'Sİ-024',
      date: '2026-10-24',
      parcelId: 'f1k1',
      task: 'harvest',
      crew: [['hemyeli', 4, 'FEMALE']],
      planText: '~1 t, Fuji',
      status: 'PENDING',
      varietyIds: ['var-f1-fuji'],
    }),
    entry({
      id: 'we-20',
      planId: 'wp-20',
      docNo: 'Sİ-025',
      date: '2025-12-20',
      parcelId: 'f1k1',
      task: 'prune',
      crew: [['hemyeli', 2]],
      planText: '5 cərgə',
      status: 'PENDING',
    }),
    // PHI (FIELD_WORK_SPEC 12.6, AN-72): Topaz (14 days) sprayed on f1k3 on 21.10 - a pending Golden harvest there on
    // 26.10 asks the reason; a harvest completed on 23.10 carries the stored warning (journal chip, detail resolve).
    // Days without attendance records, so the October attendance joins stay.
    entry({
      id: 'we-14',
      planId: 'wp-14',
      docNo: 'Sİ-019',
      date: '2026-10-21',
      parcelId: 'f1k3',
      task: 'spray',
      crew: [['aletli', 2]],
      planText: 'Topaz, bütün kvartal',
      status: 'COMPLETED',
      actualMilli: 29_000,
      // B19b: 1 L Topaz in 250 L of solution = 400 ml/100L against the norm 40 (+900 %, doseCheck), 3 tanks.
      solutionMilli: 250_000,
      doseDeviation: {
        reason: 'Zərərverici sıxlığına görə güclü doza',
        limitPct: 20,
        tankCount: 3,
        items: [
          {
            materialName: 'Topaz 100 EC',
            doseUnit: 'ML_PER_100L',
            actualMilli: 400_000,
            normMilli: 40_000,
            deviationPct: 900,
          },
        ],
      },
      materials: [
        {
          materialId: 'mat-f1-topaz',
          batchId: 'bt-3',
          materialName: 'Topaz 100 EC',
          unit: 'L',
          quantityMilli: 1_000,
        },
      ],
    }),
    entry({
      id: 'we-21',
      planId: 'wp-21',
      docNo: 'Sİ-026',
      date: '2026-10-26',
      parcelId: 'f1k3',
      task: 'harvest',
      crew: [['hemyeli', 4, 'FEMALE']],
      planText: '~1 t, Golden',
      status: 'PENDING',
      varietyIds: ['var-f1-golden'],
    }),
    entry({
      id: 'we-22',
      planId: 'wp-22',
      docNo: 'Sİ-027',
      date: '2026-10-23',
      parcelId: 'f1k3',
      task: 'harvest',
      crew: [['hemyeli', 4, 'FEMALE']],
      planText: '500 kq, Golden',
      status: 'COMPLETED',
      actualMilli: 500_000,
      harvest: [{ varietyId: 'var-f1-golden', quantityGram: 500_000 }],
      phi: {
        reason: 'Yalnız şirəyə gedir, MRL analizi edilib',
        materialName: 'Topaz 100 EC',
        sprayedOn: '2026-10-21',
        safeFrom: '2026-11-04',
        resolved: null,
      },
    }),
    // Re-entry (FIELD_WORK_SPEC 12.6, AN-74) after the Topaz spray of 21.10 on f1k3 (hand 7 days, wash 6 h): a pending
    // pruning on 24.10 (hand, safe from 28.10) and a pending irrigation the same day as the spray (f1k3 is TANK, so
    // the wash counts; safe from 22.10). On f2 a Topaz spray on 25.10 puts the tractor line Sİ-013 (27.10) inside the
    // machine time (3 days). Days without attendance records.
    entry({
      id: 'we-23',
      planId: 'wp-23',
      docNo: 'Sİ-028',
      date: '2026-10-24',
      parcelId: 'f1k3',
      task: 'prune',
      crew: [['hemyeli', 2]],
      planText: '10 cərgə',
      status: 'PENDING',
    }),
    entry({
      id: 'we-24',
      planId: 'wp-24',
      docNo: 'Sİ-029',
      date: '2026-10-21',
      parcelId: 'f1k3',
      task: 'irrigate',
      crew: [['qonaqkend', 2]],
      planText: 'Çiləmədən sonra suvarma',
      status: 'PENDING',
    }),
    entry({
      id: 'we-25',
      planId: 'wp-25',
      docNo: 'Sİ-030',
      date: '2026-10-25',
      farmId: 'f2',
      parcelId: 'f2k1',
      task: 'spray',
      crew: [['goyler', 2]],
      planText: 'Topaz, bütün kvartal',
      status: 'COMPLETED',
      actualMilli: 20_000,
      materials: [
        {
          materialId: 'mat-f2-topaz',
          batchId: 'bt-6',
          materialName: 'Topaz 100 EC',
          unit: 'L',
          quantityMilli: 500,
        },
      ],
    }),
    // Agronomy (FIELD_WORK_SPEC 12.6, AN-75): the spray planned from recommendation AQ-001 (Topaz, agronomy.ts).
    entry({
      id: 'we-26',
      planId: 'wp-26',
      docNo: 'Sİ-031',
      date: '2026-10-26',
      parcelId: 'f1k2',
      task: 'spray',
      crew: [['aletli', 2]],
      planText: 'Aqronom tövsiyəsi AQ-001: Topaz',
      status: 'PENDING',
    }),
    // B19a B-9 (owner Q130 a): an observation (Scouting) planned by the Sahib and completed by the Operator; no crew,
    // so no wage record. A day without attendance records.
    entry({
      id: 'we-27',
      planId: 'wp-27',
      docNo: 'Sİ-032',
      date: '2026-10-23',
      parcelId: 'f1k2',
      task: 'scout',
      planText: 'Alma güvəsi tələləri',
      status: 'COMPLETED',
      createdBy: 'Elçin Şəfa',
      completedBy: 'Rəşad Hüseynov',
      note: 'Tələlərdə 3 kəpənək, hədd altı',
    }),
    // Gate BG3 G-26: the rest of the open seasons' harvest as completed work, so the finance maya read (these facts)
    // gives the plantings summary and the golden data `SEASON_MAYA`: Golden 5 t (f1k1 3 t, f1k3 0,5 + 1,5 t), Fuji 1 t,
    // Redhaven 4 t (f1k4). No crew, so no wage record; outside the journal's default range. The Golden line comes after
    // Sİ-027 (still in the Topaz PHI, so it carries the same reason): the sales' FIFO (`phiOfSale`) keeps the 3 000 ..
    // 3 500 kq batch of Sİ-027 where a sale after the seeded 3 200 kq meets the PHI. Redhaven inside its window.
    entry({
      id: 'we-28',
      planId: 'wp-28',
      docNo: 'Sİ-035',
      date: '2026-10-24',
      parcelId: 'f1k3',
      task: 'harvest',
      planText: '1,5 t, Golden',
      status: 'COMPLETED',
      actualMilli: 1_500_000,
      harvest: [{ varietyId: 'var-f1-golden', quantityGram: 1_500_000 }],
      phi: {
        reason: 'Yalnız şirəyə gedir, MRL analizi edilib',
        materialName: 'Topaz 100 EC',
        sprayedOn: '2026-10-21',
        safeFrom: '2026-11-04',
        resolved: null,
      },
    }),
    entry({
      id: 'we-29',
      planId: 'wp-29',
      docNo: 'Sİ-036',
      date: '2026-08-15',
      parcelId: 'f1k4',
      task: 'harvest',
      planText: '4 t, Redhaven',
      status: 'COMPLETED',
      actualMilli: 4_000_000,
      harvest: [{ varietyId: 'var-f1-redhaven', quantityGram: 4_000_000 }],
    }),
    entry({
      id: 'we-8',
      planId: 'wp-8',
      docNo: 'Sİ-013',
      date: '2026-10-27',
      farmId: 'f2',
      parcelId: 'f2k1',
      task: 'prune',
      crew: [['goyler', 5]],
      planText: '5 cərgə',
      status: 'PENDING',
      // f2 has a tractor but no fuel tank: the complete modal shows the no-tank note. Monthly driver: no pay box.
      machine: { machineId: 'mc-f2-mtz892', driverId: 'emp-f2-2' },
    }),
    // RC5 S-2: two completed lines of the user task «Tor çəkmə» (registry unit lock, delete refused, owner Q276 a);
    // August, monthly staff only (no day wage), outside the journal's default range.
    ...['2026-08-12', '2026-08-13'].map((date, index) =>
      entry({
        id: `we-net-${String(index + 1)}`,
        planId: `wp-net-${String(index + 1)}`,
        docNo: `Sİ-0${String(33 + index)}`,
        date,
        farmId: 'f2',
        parcelId: 'f2k1',
        task: 'u-net',
        staffIds: ['emp-f2-1'],
        planText: 'Dolu toru',
        status: 'COMPLETED',
        actualMilli: 400_000,
      }),
    ),
    // DS gate G-8: sezon@ «Sezon Bağı» «Son əməliyyatlar» with the «yarımçıq» and «ləğv» pills live (definition of
    // done 5). No crew, staff, harvest or material: no wage, stock, Maya or attendance figure moves; no responsible
    // person (the f2 default would name another farm's staff).
    ...[
      entry({
        id: 'we-s4-1',
        planId: 'wp-s4-1',
        docNo: 'Sİ-020',
        date: '2026-11-20',
        farmId: 'f4',
        parcelId: 'f4k1',
        task: 'prune',
        planText: '10 cərgə',
        status: 'PARTIAL',
        actualMilli: 4_000,
      }),
      entry({
        id: 'we-s4-2',
        planId: 'wp-s4-2',
        docNo: 'Sİ-021',
        date: '2026-11-18',
        farmId: 'f4',
        parcelId: 'f4k1',
        task: 'prune',
        planText: '6 cərgə',
        status: 'CANCELLED',
        cancelReason: 'Dolu yağdı, iş təxirə salındı',
      }),
    ].map((row) => ({ ...row, responsibleId: null, responsibleName: null })),
  ];
}
