import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { seedParcels, USERS } from './fixtures';

/** The work entry fields the derivation reads. */
type Entry = { id: string; farmId: string; status: string };

// Agronomist recommendations of the mock backend (group AG, AG1 inventory «MSW mock the build needs»): the backend's
// `agro_tasks` row (`AgroTaskEntity`, src/modules/agronomy/) and the prototype's extras the backend lacks (BR-126 ..
// BR-131): a number per organisation (`docNo`), a due day, the work entries made from it (`entryIds`, AN-75) and the
// evaluation. The state, the late flag and the counts are derived on every read, as the backend would.

export type AgroTaskRecord = {
  id: string;
  clientUuid: string | null;
  createdAt: string;
  updatedAt: string;
  farmId: string;
  parcelId: string | null;
  text: string;
  priority: 'NORMAL' | 'IMPORTANT' | 'URGENT';
  status: 'OPEN' | 'DONE';
  /** The farm's day it was written (K-16). */
  taskDate: string;
  authorId: string | null;
  doneById: string | null;
  doneAt: string | null;
  doneNote: string | null;
  /** Mock only (BR-129): «AQ-nnn», one series per organisation. */
  docNo: string;
  /** Mock only (BR-127): the day it must be carried out by. */
  dueDate: string | null;
  /** Mock only (AN-75, BR-128): the work entries made from it with «İş qeydinə çevir». */
  entryIds: string[];
  /** Mock only (BR-131): «Təsirli oldu» / «Təkrar lazımdır». */
  evaluation: { result: 'EFFECTIVE' | 'REPEAT'; byId: string; at: string } | null;
};

export type AgroTaskState = 'OPEN' | 'IN_WORK' | 'EXECUTED' | 'DONE';

/**
 * The state from the linked work entries (BR-128): DONE when closed; else a completed entry → EXECUTED, a pending one →
 * IN_WORK (cancelled ones do not count), else OPEN.
 */
export function stateOf(record: AgroTaskRecord, entries: readonly Entry[]): AgroTaskState {
  if (record.status === 'DONE') return 'DONE';
  const linked = entries.filter(
    (entry) => record.entryIds.includes(entry.id) && entry.status !== 'CANCELLED',
  );
  if (linked.some((entry) => entry.status === 'COMPLETED' || entry.status === 'PARTIAL'))
    return 'EXECUTED';
  return linked.length > 0 ? 'IN_WORK' : 'OPEN';
}

/** Late (BR-127, P:11831): open or in work with a due day before the farm's day; a due of today is not late. */
export function lateDaysOf(state: AgroTaskState, dueDate: string | null, today: string) {
  if ((state !== 'OPEN' && state !== 'IN_WORK') || dueDate === null || dueDate >= today)
    return null;
  return Math.round((Date.parse(today) - Date.parse(dueDate)) / 86_400_000);
}

const docNo = (index: number) => `AQ-${String(index).padStart(3, '0')}`;

/** The farm's recommender: its Aqronom, else its Sahib (the seed has no other writer). */
const authorOn = (farmId: string) =>
  (
    USERS.find(
      (user) => user.role === 'AGRONOMIST' && user.farms.some((farm) => farm.id === farmId),
    ) ??
    USERS.find((user) => user.role === 'OWNER' && user.farms.some((farm) => farm.id === farmId))
  )?.id ?? null;

const ownerOn = (farmId: string) =>
  USERS.find((user) => user.role === 'OWNER' && user.farms.some((farm) => farm.id === farmId))
    ?.id ?? null;

const TEXTS = [
  'Monilioz əlaməti var — 5 gün ərzində dərmanlama aparılsın',
  'Yarpaq biti çoxalıb, çiləmə lazımdır',
  'Damcı suvarma ilə azot gübrəsi verilsin',
  'Kök altına kalium verilsin',
  'Dəmgil əlaməti — çiləmə təkrarlansın',
] as const;
const PRIORITIES = ['NORMAL', 'IMPORTANT', 'URGENT'] as const;

/**
 * The seed, derived from the mock's own records: the ACTIVE parcels of each orchard, its users and its work entries.
 * «Quba Bağı» (f1) has one recommendation of each state; «Sezon Bağı» (f4) 25 (more than the backend's default page of
 * 20) and «Böyük Bağ» (f5) a few, so «Bütün bağlar» of `teskilat@` reads two orchards; «Şamaxı Bağı» (f2) and «Test
 * Bağı» (f3) stay empty, as the prototype's Şamaxı.
 */
export function seedAgroTasks(entries: readonly Entry[]): AgroTaskRecord[] {
  const today = todayIso();
  const parcels = seedParcels().filter((parcel) => parcel.status === 'ACTIVE');
  const parcelsOf = (farmId: string) => parcels.filter((parcel) => parcel.farmId === farmId);
  const make = (
    farmId: string,
    index: number,
    daysAgo: number,
    extra: Partial<AgroTaskRecord> = {},
  ): AgroTaskRecord => {
    const farmParcels = parcelsOf(farmId);
    const day = addDaysIso(today, -daysAgo);
    return {
      id: `ag-${farmId}-${String(index)}`,
      clientUuid: null,
      createdAt: `${day}T08:00:00.000Z`,
      updatedAt: `${day}T08:00:00.000Z`,
      farmId,
      parcelId: farmParcels[index % Math.max(1, farmParcels.length)]?.id ?? null,
      text: TEXTS[index % TEXTS.length] ?? TEXTS[0],
      priority: PRIORITIES[index % PRIORITIES.length] ?? 'NORMAL',
      status: 'OPEN',
      taskDate: day,
      authorId: authorOn(farmId),
      doneById: null,
      doneAt: null,
      doneNote: null,
      docNo: docNo(index + 1),
      // Not late unless the row says so.
      dueDate: addDaysIso(today, 10 + index),
      entryIds: [],
      evaluation: null,
      ...extra,
    };
  };
  const f1Entries = entries.filter((entry) => entry.farmId === 'f1');
  const pending = f1Entries.find((entry) => entry.status === 'PENDING');
  const completed = f1Entries.filter((entry) => entry.status === 'COMPLETED');
  const owner = ownerOn('f1');
  const f1 = [
    // A whole-orchard text-only one (the backend's own shape).
    make('f1', 0, 1, { parcelId: null, dueDate: null }),
    make('f1', 1, 2, { dueDate: addDaysIso(today, 5) }),
    // Late: due six days ago.
    make('f1', 2, 10, { dueDate: addDaysIso(today, -6) }),
    make('f1', 3, 12, { entryIds: pending ? [pending.id] : [] }),
    make('f1', 4, 20, { entryIds: completed[0] ? [completed[0].id] : [] }),
    make('f1', 5, 30, {
      entryIds: completed[1] ? [completed[1].id] : [],
      evaluation: owner
        ? { result: 'EFFECTIVE', byId: owner, at: `${addDaysIso(today, -3)}T09:00:00.000Z` }
        : null,
    }),
    make('f1', 6, 40, {
      status: 'DONE',
      doneById: owner,
      doneAt: `${addDaysIso(today, -35)}T10:00:00.000Z`,
      doneNote: 'Görüldü',
    }),
  ];
  // One late on «Sezon Bağı», as the prototype's QA-SEZON (AQ-008, ag0 F).
  const f4 = Array.from({ length: 25 }, (_, index) =>
    make('f4', index, index + 1, index === 3 ? { dueDate: addDaysIso(today, -4) } : {}),
  );
  const f5 = Array.from({ length: 3 }, (_, index) =>
    make('f5', index, index + 2, { docNo: docNo(26 + index) }),
  );
  return [...f1, ...f4, ...f5];
}
