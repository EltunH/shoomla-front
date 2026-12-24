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
  systemKey: NonNullable<MachineType['systemKey']>;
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

type MachineType = ApiSchemas['MachineTypeResponseDTO'];

/** The farms' own types (`POST /v1/machine-types`, TX4); emptied by `resetMachines`. */
const ADDED_TYPES: MachineType[] = [];

/** A farm's own type (machine-type.service.ts:40-65; the handler checks the name first). */
export function addMachineType(farmId: string, machineClass: MachineClass, name: string) {
  const at = new Date().toISOString();
  const type: MachineType = {
    id: `mt-${crypto.randomUUID()}`,
    createdAt: at,
    updatedAt: at,
    farmId,
    systemKey: null,
    machineClass,
    name,
  };
  ADDED_TYPES.push(type);
  return type;
}

/** `GET /v1/machine-types?farmId` (BW8g4): the farm's system types, self-propelled first (openapi summary), then its own. */
export const machineTypesOf = (farmId: string): MachineType[] => [
  ...MACHINE_TYPE_SEED.map((type) => ({
    id: `mt-${farmId}-${type.systemKey}`,
    createdAt: '2026-09-01T08:00:00.000Z',
    updatedAt: '2026-09-01T08:00:00.000Z',
    farmId,
    systemKey: type.systemKey,
    machineClass: type.machineClass,
    name: type.name,
  })),
  ...ADDED_TYPES.filter((type) => type.farmId === farmId),
];

/** The mock's local day plus `days`, ISO (a seed date stays past / near whatever day the mock runs). */
const dayFromNow = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/**
 * The machinery register (mock), the card as `CreateMachineRequestDTO` keeps it (create-machine-request.dto.ts:15-104).
 * `typeId` names the farm's type (`machineTypesOf`), `class` is its `machineClass`; `typeName` the az text other mock
 * modules print; money in qəpik, hours × 1000. The figures are derived on read (handlers/machinery.ts).
 */
export type MachineRecord = {
  id: string;
  farmId: string;
  name: string;
  class: MachineClass;
  typeId: string;
  typeName: string;
  driverId: string | null;
  model: string | null;
  buyYear: number | null;
  buyPrice: number;
  lifeYears: number;
  baseHoursMilli: number;
  nextServiceMilli: number | null;
  fuelNormMilli: number | null;
  sprayerTankMilli: number | null;
  inspectionDueOn: string | null;
  /** The optimistic-lock stamp `PATCH` compares (3.0.4); a seed card keeps the fixtures' one. */
  updatedAt: string;
  /** M-5 soft delete (TX5): gone from the lists, the card and what names it stay readable. */
  deletedAt: string | null;
};

const card = (
  // Every card names its price: the backend has none without one (`buy_price` NOT NULL, `@Min(1)`; gate AV G-3).
  record: Pick<
    MachineRecord,
    'id' | 'farmId' | 'name' | 'class' | 'typeId' | 'typeName' | 'buyPrice'
  > &
    Partial<MachineRecord>,
): MachineRecord => ({
  driverId: null,
  model: null,
  buyYear: null,
  lifeYears: 10,
  baseHoursMilli: 0,
  nextServiceMilli: null,
  fuelNormMilli: null,
  sprayerTankMilli: null,
  inspectionDueOn: null,
  updatedAt: '2026-09-01T08:00:00.000Z',
  deletedAt: null,
  ...record,
});

/**
 * The register is written by TX4 (`POST` / `PATCH /v1/machines`): one array the other mock modules read, back to the
 * seed after every test (`resetMockDb`), like the materials catalogue.
 */
export const MACHINES: MachineRecord[] = seedMachines();

export function resetMachines() {
  MACHINES.splice(0, MACHINES.length, ...seedMachines());
  ADDED_TYPES.length = 0;
  MACHINE_SERVICES.splice(0, MACHINE_SERVICES.length, ...seedServices());
}

function seedMachines(): MachineRecord[] {
  return [
    // P:3637 «Belarus MTZ-82» Traktor; card driver «Elnur Məmmədov» (FIELD_WORK_SPEC 11.6, AN-63). (mock) base and
    // target put its counter near the service target (prototype S1 «3 208,5 saat» / «3 250 saat»).
    card({
      id: 'mc-f1-mtz82',
      farmId: 'f1',
      name: 'Belarus MTZ-82',
      class: 'SELF_PROPELLED',
      typeId: 'mt-f1-TRACTOR',
      typeName: 'Traktor',
      driverId: 'emp-f1-3',
      // (mock) the owner's live register text for this tractor (Materials Stock Logic §6).
      model: 'Trl-45',
      buyYear: 2019,
      buyPrice: 4_500_000,
      baseHoursMilli: 3_200_000,
      nextServiceMilli: 3_250_000,
      fuelNormMilli: 8_000,
    }),
    card({
      id: 'mc-f1-sprayer',
      farmId: 'f1',
      name: 'Çiləyici',
      class: 'IMPLEMENT',
      typeId: 'mt-f1-SPRAYER',
      typeName: 'Çiləyici',
      buyYear: 2021,
      buyPrice: 1_400_000,
      sprayerTankMilli: 600_000,
      // (mock, AM5) its inspection day 12 days past: the RED Texnika alert of Quba (was a fixed demo row, BF G-21).
      inspectionDueOn: dayFromNow(-12),
    }),
    // (mock) a tractor with no use and no buy year (prototype S1 «dwadwwq»: «0 saat», «—»).
    card({
      id: 'mc-f1-mtz80',
      farmId: 'f1',
      name: 'MTZ-80',
      class: 'SELF_PROPELLED',
      typeId: 'mt-f1-TRACTOR',
      typeName: 'Traktor',
      // (mock) «dwadwwq»'s price in the owner data (Ziyan option «… · alış 12 500 ₼», avf-proto-1280.txt).
      buyPrice: 1_250_000,
    }),
    // (mock) one tractor on the second orchard (golden M1, PM:374), driven by a monthly-paid driver.
    card({
      id: 'mc-f2-mtz892',
      farmId: 'f2',
      name: 'Belarus MTZ-892',
      class: 'SELF_PROPELLED',
      typeId: 'mt-f2-TRACTOR',
      typeName: 'Traktor',
      driverId: 'emp-f2-2',
      buyYear: 2020,
      buyPrice: 5_200_000,
    }),
    // (mock) «Sezon Bağı» (sezon@, teskilat@): one past its service target (prototype S4 QA-Traktor 106 ≥ 105), a truck
    // whose inspection day is past, an implement.
    card({
      id: 'mc-f4-deere',
      farmId: 'f4',
      name: 'QA-Traktor',
      class: 'SELF_PROPELLED',
      typeId: 'mt-f4-TRACTOR',
      typeName: 'Traktor',
      // (mock) the owner data's QA-Traktor «5 000 ₼» (its register audit line).
      buyPrice: 500_000,
      baseHoursMilli: 106_000,
      nextServiceMilli: 105_000,
    }),
    card({
      id: 'mc-f4-kamaz',
      farmId: 'f4',
      name: 'Kamaz 5511',
      class: 'SELF_PROPELLED',
      typeId: 'mt-f4-TRUCK',
      typeName: 'Yük maşını',
      buyYear: 2018,
      buyPrice: 6_000_000,
      lifeYears: 15,
      baseHoursMilli: 12_400_000,
      inspectionDueOn: dayFromNow(-10),
    }),
    card({
      id: 'mc-f4-plough',
      farmId: 'f4',
      name: 'Kotan PLN-3',
      class: 'IMPLEMENT',
      typeId: 'mt-f4-PLOUGH',
      typeName: 'Kotan',
      // (mock) no owner-data counterpart.
      buyPrice: 350_000,
    }),
    // (mock) «Böyük Bağ»: one of each class, so «Bütün bağlar» of teskilat@ reads two orchards.
    card({
      id: 'mc-f5-mtz1221',
      farmId: 'f5',
      name: 'Belarus MTZ-1221',
      class: 'SELF_PROPELLED',
      typeId: 'mt-f5-TRACTOR',
      typeName: 'Traktor',
      // (mock) no owner-data counterpart.
      buyPrice: 8_500_000,
      baseHoursMilli: 540_000,
      nextServiceMilli: 600_000,
    }),
    card({
      id: 'mc-f5-trailer',
      farmId: 'f5',
      name: 'Qoşqu 2PTS-4',
      class: 'IMPLEMENT',
      typeId: 'mt-f5-TRAILER',
      typeName: 'Qoşqu',
      model: 't-722',
      // (mock) the owner data's «Test aqreqati — Qoşqu t-722 · alış 14 000 ₼».
      buyPrice: 1_400_000,
    }),
  ];
}

/**
 * A machine's service journal line (`MachineServiceResponseDTO`, machine-service-response.dto.ts): append-only, written
 * by TX5 (`POST /v1/machines/{id}/services`), back to the seed with the register. (mock) Belarus MTZ-82's two lines: an
 * old one without a target and the one that set today's 3 250 h.
 */
export type MachineServiceRecord = {
  id: string;
  machineId: string;
  serviceOn: string;
  atHoursMilli: number | null;
  note: string;
  nextServiceMilli: number | null;
  createdAt: string;
};

export const MACHINE_SERVICES: MachineServiceRecord[] = seedServices();

function seedServices(): MachineServiceRecord[] {
  return [
    {
      id: 'ms-f1-mtz82-1',
      machineId: 'mc-f1-mtz82',
      serviceOn: '2026-07-07',
      atHoursMilli: 3_150_000,
      note: 'Filtr dəyişdi',
      nextServiceMilli: null,
      createdAt: '2026-07-07T09:00:00.000Z',
    },
    {
      id: 'ms-f1-mtz82-2',
      machineId: 'mc-f1-mtz82',
      serviceOn: '2026-10-19',
      atHoursMilli: 3_200_000,
      note: 'Yağ dəyişdi',
      nextServiceMilli: 3_250_000,
      createdAt: '2026-10-19T09:00:00.000Z',
    },
  ];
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
