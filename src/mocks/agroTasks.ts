import { addDaysIso } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import type { WorkEntryRecord } from './fieldWork';
import { seedParcels, USERS } from './fixtures';
import { materialOf } from './materials';
import { varietyNameOf } from './plantings';

/** The work entry fields the derivation reads. */
type Entry = Pick<
  WorkEntryRecord,
  'id' | 'farmId' | 'status' | 'docNo' | 'businessDate' | 'materials' | 'doseDeviation' | 'agronomy'
>;

// Agronomist recommendations of the mock backend (group AG, AG1 inventory «MSW mock the build needs»): the backend's
// `agro_tasks` row (`AgroTaskEntity`, src/modules/agronomy/) and the prototype's extras the backend lacks (BR-126 ..
// BR-133): a number per organisation (`docNo`), the structured fields, a due day, the work entries made from it
// (`entryIds`, AN-75) and the evaluation. The state, the late flag, the links, the fact and the counts are derived on
// every read, as the backend would.

export type DoseUnit = 'L_PER_HA' | 'KG_PER_HA' | 'ML_PER_100L' | 'G_PER_100L';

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
  /** Mock only (BR-129): what it is against («Monilioz»); null when not given. */
  target: string | null;
  /** Mock only (BR-129): the preparations with the name as written (R-25) and the dose (null = not given). */
  materials: { materialId: string; name: string; dose: number | null; doseUnit: DoseUnit }[];
  /** Mock only (BR-129). */
  method: 'SPRAY' | 'FERTIGATION' | 'ROOT' | null;
  /** Mock only (BR-129): the sorts it is for, names as written; none = the whole kvartal. */
  varieties: { id: string; name: string }[];
  /** Mock only (BR-127): the day it must be carried out by. */
  dueDate: string | null;
  /** Mock only (AN-75, BR-128): the work entries made from it with «İş qeydinə çevir». */
  entryIds: string[];
  /** Mock only (BR-131): «Təsirli oldu» / «Təkrar lazımdır» (with the recommendation the repeat wrote). */
  evaluation: {
    result: 'EFFECTIVE' | 'REPEAT';
    byId: string | null;
    at: string;
    repeatId: string | null;
  } | null;
};

export type AgroTaskState = 'OPEN' | 'IN_WORK' | 'EXECUTED' | 'DONE';

/** Mock only (BR-135): the prototype's base targets (P:11884-11886, map §3), one list for every organisation. */
export const BASE_AGRO_TARGETS = [
  { systemKey: 'CODLING_MOTH', name: 'Alma meyvə qurdu' },
  { systemKey: 'POWDERY_MILDEW', name: 'Unlu şeh' },
  { systemKey: 'SCAB', name: 'Qotur (parsha)' },
  { systemKey: 'APHID', name: 'Yarpaq biti' },
  { systemKey: 'MITE', name: 'Gənə' },
  { systemKey: 'MONILIOSIS', name: 'Monilioz' },
  { systemKey: 'GRAPE_DOWNY_MILDEW', name: 'Mildiu (üzüm)' },
  { systemKey: 'NUTRIENT_DEFICIENCY', name: 'Qidalanma çatışmazlığı' },
  { systemKey: 'WEED', name: 'Alaq otu' },
] as const;

/** A target a farm added with «Başqa» (AG5, BR-135; agro-target.service.ts:30). */
export type AgroTargetRecord = { name: string; farmId: string };

const DAY_MS = 86_400_000;
const isDone = (entry: Pick<Entry, 'status'>) =>
  entry.status === 'COMPLETED' || entry.status === 'PARTIAL';

/** The linked work entries without the cancelled ones (BR-128, P:11828), the newest day first. */
export const linksOf = <T extends Pick<Entry, 'id' | 'status' | 'businessDate'>>(
  record: AgroTaskRecord,
  entries: readonly T[],
) =>
  entries
    .filter((entry) => record.entryIds.includes(entry.id) && entry.status !== 'CANCELLED')
    .sort((a, b) => b.businessDate.localeCompare(a.businessDate));

/**
 * The state from the linked work entries (BR-128): DONE when closed; else a completed entry → EXECUTED, a pending one →
 * IN_WORK (cancelled ones do not count), else OPEN.
 */
export function stateOf(
  record: AgroTaskRecord,
  entries: readonly Pick<Entry, 'id' | 'status' | 'businessDate'>[],
): AgroTaskState {
  if (record.status === 'DONE') return 'DONE';
  const linked = linksOf(record, entries);
  if (linked.some(isDone)) return 'EXECUTED';
  return linked.length > 0 ? 'IN_WORK' : 'OPEN';
}

/** Late (BR-127, P:11831): open or in work with a due day before the farm's day; a due of today is not late. */
export function lateDaysOf(state: AgroTaskState, dueDate: string | null, today: string) {
  if ((state !== 'OPEN' && state !== 'IN_WORK') || dueDate === null || dueDate >= today)
    return null;
  return Math.round((Date.parse(today) - Date.parse(dueDate)) / DAY_MS);
}

/**
 * The fact of each completed / partial link (BR-132, P:11840-11842): its material lines, the dose off the norm the
 * completion recorded (the work entry's `doseDeviation`) and the two reasons it asked for.
 */
export const factOf = (record: AgroTaskRecord, entries: readonly Entry[]) =>
  linksOf(record, entries)
    .filter(isDone)
    .map((entry) => ({
      workEntryId: entry.id,
      docNo: entry.docNo,
      materials: entry.materials.map((line) => {
        const dose = entry.doseDeviation?.items.find(
          (item) => item.materialName === line.materialName,
        );
        return {
          name: line.materialName,
          usedMilli: line.quantityMilli,
          unit: line.unit,
          actualDoseMilli: dose?.actualMilli ?? null,
          doseUnit: dose?.doseUnit ?? null,
          deviationPct: dose?.deviationPct ?? null,
        };
      }),
      diffReason: entry.agronomy?.reason ?? null,
      doseReason: entry.doseDeviation?.reason ?? null,
    }));

/** Days since the latest completed / partial link while executed and not evaluated, from 5 on (BR-133, P:11839). */
export function evaluationDueDaysOf(
  record: AgroTaskRecord,
  entries: readonly Pick<Entry, 'id' | 'status' | 'businessDate'>[],
  today: string,
) {
  if (record.evaluation || stateOf(record, entries) !== 'EXECUTED') return 0;
  const latest = linksOf(record, entries).find(isDone)?.businessDate;
  const days = latest ? Math.round((Date.parse(today) - Date.parse(latest)) / DAY_MS) : 0;
  return days >= 5 ? days : 0;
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

/** A preparation of the orchard's catalogue, its name as the catalogue has it. */
const material = (materialId: string, dose: number | null, doseUnit: DoseUnit) => ({
  materialId,
  name: materialOf(materialId)?.name ?? materialId,
  dose,
  doseUnit,
});
const variety = (id: string) => ({ id, name: varietyNameOf(id) ?? id });

/**
 * The seed, derived from the mock's own records: the ACTIVE parcels of each orchard, its users, its catalogue, its sorts
 * and its work entries. «Quba Bağı» (f1) has every card shape (AG2 «MSW mock»): in work (the Topaz spray Sİ-031 the
 * field-work completion compares with, and a cancelled Sİ-006 left out), open text-only on the whole orchard, open
 * structured with two preparations and no dose, late, executed long ago without an evaluation, executed and «təsirli
 * oldu», executed and «təkrar lazımdır» with its repeat, closed with and without a note. «Sezon Bağı» (f4) has 25 (more
 * than the backend's default page of 20) and «Böyük Bağ» (f5) a few, so «Bütün bağlar» of `teskilat@` reads two
 * orchards; «Şamaxı Bağı» (f2) and «Test Bağı» (f3) stay empty, as the prototype's Şamaxı.
 */
export function seedAgroTasks(entries: readonly Pick<Entry, 'id'>[]): AgroTaskRecord[] {
  const today = todayIso();
  const parcels = seedParcels().filter((parcel) => parcel.status === 'ACTIVE');
  const parcelsOf = (farmId: string) => parcels.filter((parcel) => parcel.farmId === farmId);
  // Only entries the work-entry seed has (a renamed seed leaves the link out, not a dead id).
  const linked = (...ids: string[]) => ids.filter((id) => entries.some((entry) => entry.id === id));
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
      target: null,
      materials: [],
      method: null,
      varieties: [],
      // Not late unless the row says so.
      dueDate: addDaysIso(today, 10 + index),
      entryIds: [],
      evaluation: null,
      ...extra,
    };
  };
  const owner = ownerOn('f1');
  // Fresh objects per record: a write on one record never reaches another.
  const spray = (): Partial<AgroTaskRecord> => ({
    method: 'SPRAY',
    materials: [material('mat-f1-topaz', 40, 'ML_PER_100L')],
  });
  const repeat = (): Partial<AgroTaskRecord> => ({
    parcelId: 'f1k1',
    target: 'Qidalanma çatışmazlığı',
    method: 'FERTIGATION',
    materials: [material('mat-f1-urea', 50, 'KG_PER_HA')],
  });
  const f1 = [
    make('f1', 0, 12, {
      ...spray(),
      parcelId: 'f1k2',
      target: 'Yarpaq biti',
      varieties: [variety('var-f1-golden')],
      text: TEXTS[1],
      dueDate: addDaysIso(today, 5),
      entryIds: linked('we-26', 'we-1'),
    }),
    // A whole-orchard text-only one (the backend's own shape).
    make('f1', 1, 1, { parcelId: null, dueDate: null }),
    make('f1', 2, 2, {
      parcelId: 'f1k1',
      method: 'SPRAY',
      text: '',
      materials: [
        material('mat-f1-bordo', 3, 'KG_PER_HA'),
        material('mat-f1-copper', null, 'KG_PER_HA'),
      ],
    }),
    // Late: due six days ago.
    make('f1', 3, 10, {
      ...spray(),
      parcelId: 'f1k3',
      target: 'Monilioz',
      text: TEXTS[0],
      dueDate: addDaysIso(today, -6),
    }),
    // Executed long ago (the Topaz spray Sİ-019 with its dose off the norm), past its due, not evaluated.
    make('f1', 4, 50, {
      ...spray(),
      parcelId: 'f1k3',
      target: 'Unlu şeh',
      text: '',
      dueDate: addDaysIso(today, -40),
      entryIds: linked('we-14', 'we-22'),
    }),
    make('f1', 5, 50, {
      parcelId: 'f1k1',
      entryIds: linked('we-2'),
      evaluation: owner
        ? {
            result: 'EFFECTIVE',
            byId: owner,
            at: `${addDaysIso(today, -3)}T09:00:00.000Z`,
            repeatId: null,
          }
        : null,
    }),
    make('f1', 6, 45, {
      ...repeat(),
      text: TEXTS[2],
      entryIds: linked('we-3'),
      evaluation: {
        result: 'REPEAT',
        byId: authorOn('f1'),
        at: `${addDaysIso(today, -4)}T09:00:00.000Z`,
        repeatId: 'ag-f1-7',
      },
    }),
    // The repeat «Təkrar lazımdır» wrote (P:11845: «vacib», «Təkrar: {AQ}»).
    make('f1', 7, 4, {
      ...repeat(),
      priority: 'IMPORTANT',
      text: 'Təkrar: AQ-007',
      dueDate: addDaysIso(today, 1),
    }),
    make('f1', 8, 40, {
      status: 'DONE',
      doneById: owner,
      doneAt: `${addDaysIso(today, -35)}T10:00:00.000Z`,
      doneNote: 'Görüldü',
    }),
    // Closed without a note; its writer's account is gone («yazdı: —»).
    make('f1', 9, 42, {
      status: 'DONE',
      authorId: null,
      doneById: owner,
      doneAt: `${addDaysIso(today, -38)}T10:00:00.000Z`,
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
