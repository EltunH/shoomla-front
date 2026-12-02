import type { ApiSchemas } from '@/shared/api/contract';
import type { WorkEntryRecord as WorkEntry } from './fieldWork';

// Machinery and fuel (backend W5a / W5b branches, 3.12; FIELD_WORK_SPEC 11.6): machines, tanks, purchases, issues
// and the backend's balance and FIFO value, reproduced for the mock only. App code renders the API figures.
// Names marked (mock) are from no source; the prototype has no seed for any of these (P:8336).

type MachineClass = 'SELF_PROPELLED' | 'IMPLEMENT';

/**
 * The backend's system machine types (BE registry-seed.constant.ts:176-190, 3.12.10.2), English names; the app shows the
 * label by `systemKey` (prototype `mxNovByKind` P:11140). Every farm has them (`mt-<farm>-<key>`).
 */
const MACHINE_TYPE_SEED: readonly {
  systemKey: string;
  name: string;
  machineClass: MachineClass;
}[] = [
  { systemKey: 'TRACTOR', name: 'Tractor', machineClass: 'SELF_PROPELLED' },
  { systemKey: 'COMBINE', name: 'Combine', machineClass: 'SELF_PROPELLED' },
  { systemKey: 'TRUCK', name: 'Truck', machineClass: 'SELF_PROPELLED' },
  { systemKey: 'WATER_PUMP', name: 'Water pump', machineClass: 'SELF_PROPELLED' },
  {
    systemKey: 'OTHER_SELF_PROPELLED',
    name: 'Other self-propelled',
    machineClass: 'SELF_PROPELLED',
  },
  { systemKey: 'PLOUGH', name: 'Plough', machineClass: 'IMPLEMENT' },
  { systemKey: 'DISC_HARROW', name: 'Disc harrow', machineClass: 'IMPLEMENT' },
  { systemKey: 'CULTIVATOR', name: 'Cultivator', machineClass: 'IMPLEMENT' },
  { systemKey: 'SPRAYER', name: 'Sprayer', machineClass: 'IMPLEMENT' },
  { systemKey: 'SEEDER', name: 'Seeder', machineClass: 'IMPLEMENT' },
  { systemKey: 'ROTARY_TILLER', name: 'Rotary tiller', machineClass: 'IMPLEMENT' },
  { systemKey: 'TRAILER', name: 'Trailer', machineClass: 'IMPLEMENT' },
  { systemKey: 'OTHER_IMPLEMENT', name: 'Other implement', machineClass: 'IMPLEMENT' },
];

/** `GET /v1/machine-types?farmId` (BW8g4): the farm's system types, self-propelled first (openapi summary). */
export const machineTypesOf = (farmId: string): ApiSchemas['MachineTypeResponseDTO'][] =>
  MACHINE_TYPE_SEED.map((type) => ({
    id: `mt-${farmId}-${type.systemKey}`,
    createdAt: '2026-09-01T08:00:00.000Z',
    updatedAt: '2026-09-01T08:00:00.000Z',
    farmId,
    systemKey: type.systemKey,
    machineClass: type.machineClass,
    name: type.name,
  }));

/**
 * The machinery register (mock). `typeId` names the farm's type (`machineTypesOf`); `typeName` is the az text the
 * Materiallar mirror shows (AN-176); `model`: the register's model text, null when not given.
 */
export const MACHINES: {
  id: string;
  farmId: string;
  name: string;
  class: MachineClass;
  typeId: string;
  typeName: string;
  driverId: string | null;
  model: string | null;
}[] = [
  // P:3637 «Belarus MTZ-82» Traktor; card driver «Elnur Məmmədov» (FIELD_WORK_SPEC 11.6, AN-63).
  {
    id: 'mc-f1-mtz82',
    farmId: 'f1',
    name: 'Belarus MTZ-82',
    class: 'SELF_PROPELLED',
    typeId: 'mt-f1-TRACTOR',
    typeName: 'Traktor',
    driverId: 'emp-f1-3',
    // (mock) the owner's live register text for this tractor (Materials Stock Logic §6).
    model: 'Trl-45',
  },
  {
    id: 'mc-f1-sprayer',
    farmId: 'f1',
    name: 'Çiləyici',
    class: 'IMPLEMENT',
    typeId: 'mt-f1-SPRAYER',
    typeName: 'Çiləyici',
    driverId: null,
    model: null,
  },
  // (mock) one tractor on the second orchard (golden M1, PM:374), driven by a monthly-paid driver.
  {
    id: 'mc-f2-mtz892',
    farmId: 'f2',
    name: 'Belarus MTZ-892',
    class: 'SELF_PROPELLED',
    typeId: 'mt-f2-TRACTOR',
    typeName: 'Traktor',
    driverId: 'emp-f2-2',
    model: null,
  },
];

/** `minMilli`: the tank's minimum (prototype `t.minL`, P:14725), litres × 1000; absent = none. */
type Tank = { id: string; farmId: string; name: string; minMilli?: number };

// f1 «Əsas çən» (P:11161) and a second tank (mock) for the tank select; f2 has none (no-tank note). The 100 L minimum
// of the second tank is the mock's (the former fixed demo alert's figure).
const TANKS: Tank[] = [
  { id: 'tk-f1-main', farmId: 'f1', name: 'Əsas çən' },
  { id: 'tk-f1-reserve', farmId: 'f1', name: 'Ehtiyat çən', minMilli: 100_000 },
];

/** Purchases in FIFO order, litres × 1000 at qepik per litre: P:3719-3720 and golden P1 / P2 (PM:380-381). */
const PURCHASES: { tankId: string; litresMilli: number; price: number }[] = [
  { tankId: 'tk-f1-main', litresMilli: 500_000, price: 110 },
  { tankId: 'tk-f1-reserve', litresMilli: 1_000_000, price: 115 },
  { tankId: 'tk-f1-reserve', litresMilli: 800_000, price: 118 },
];

export type FuelIssue = { docNo: string; tankId: string; entryId: string; litresMilli: number };

/** YN-001: 20 L for the completed harvest Sİ-007 (P:4843), from the second tank so «Əsas çən» keeps 500 L. */
export function seedFuelIssues(): FuelIssue[] {
  return [{ docNo: 'YN-001', tankId: 'tk-f1-reserve', entryId: 'we-2', litresMilli: 20_000 }];
}

export const tankOf = (id: string, farmId: string) =>
  TANKS.find((tank) => tank.id === id && tank.farmId === farmId);

const issuedFrom = (tankId: string, issues: FuelIssue[]) =>
  issues.filter((issue) => issue.tankId === tankId);

/** Balance = purchases − issues (S12:278). */
export function tankBalance(tankId: string, issues: FuelIssue[]) {
  const bought = PURCHASES.filter((lot) => lot.tankId === tankId).reduce(
    (sum, lot) => sum + lot.litresMilli,
    0,
  );
  return bought - issuedFrom(tankId, issues).reduce((sum, issue) => sum + issue.litresMilli, 0);
}

/** `FuelTankOptionResponseDTO` (BW8g4): the litres × 1000 a tank holds. */
export function tankOptions(
  farmId: string,
  issues: FuelIssue[],
): ApiSchemas['FuelTankOptionResponseDTO'][] {
  return TANKS.filter((tank) => tank.farmId === farmId).map((tank) => ({
    id: tank.id,
    name: tank.name,
    leftMilli: tankBalance(tank.id, issues),
  }));
}

/** FIFO value of an issue in qepik: earlier issues of the tank use the oldest purchases first (AN-67). */
function fifoValue(issue: FuelIssue, issues: FuelIssue[]) {
  const earlier = issuedFrom(issue.tankId, issues);
  let skip = earlier
    .slice(0, earlier.indexOf(issue))
    .reduce((sum, item) => sum + item.litresMilli, 0);
  let rest = issue.litresMilli;
  let value = 0;
  for (const lot of PURCHASES.filter((item) => item.tankId === issue.tankId)) {
    const free = Math.max(0, lot.litresMilli - skip);
    skip = Math.max(0, skip - lot.litresMilli);
    const take = Math.min(free, rest);
    value += (take * lot.price) / 1000;
    rest -= take;
  }
  return Math.round(value);
}

/** The line's fuel as the entry carries it (B-10, AN-67); money is masked by the caller. */
export function entryFuel(entryId: string, issues: FuelIssue[]): WorkEntry['fuel'] {
  return issues
    .filter((issue) => issue.entryId === entryId)
    .map((issue) => ({
      docNo: issue.docNo,
      tankName: TANKS.find((tank) => tank.id === issue.tankId)?.name ?? '',
      litresMilli: issue.litresMilli,
      value: fifoValue(issue, issues),
    }));
}

/** Pending lines of the farm using the picked units, per unit: first 3 and how many more (R-58, AN-65). */
export function machineBusy(farmId: string, unitIds: string[], entries: WorkEntry[]) {
  return unitIds.flatMap((unitId) => {
    const busy = entries
      .filter(
        (entry) =>
          entry.farmId === farmId &&
          entry.status === 'PENDING' &&
          (entry.machineId === unitId || entry.implementId === unitId),
      )
      .sort(
        (a, b) => a.businessDate.localeCompare(b.businessDate) || a.docNo.localeCompare(b.docNo),
      );
    if (!busy.length) return [];
    return [
      {
        unitId,
        entries: busy.slice(0, 3).map((entry) => ({
          id: entry.id,
          docNo: entry.docNo,
          // The line's stored name (R-25, owner Q249 a).
          taskTypeName: entry.taskName,
          businessDate: entry.businessDate,
        })),
        more: Math.max(0, busy.length - 3),
      },
    ];
  });
}
