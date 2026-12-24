import { z } from 'zod';
import { pageMetaSchema, type ApiSchemas } from '@/shared/api';

// Contract for `/v1/machines*` and `/v1/machine-types` (backend `src/modules/machinery/`, openapi BW8g4 / TX0 probe
// scripts/parity/tx/out/tx0-backend.txt). Every figure is the backend's (machine-figures.dto.ts); the app formats only.

export const machineClassSchema = z.enum(['SELF_PROPELLED', 'IMPLEMENT']);

const depreciationSchema = z.object({
  yearly: z.number().int(),
  accumulated: z.number().int(),
  residual: z.number().int(),
}) satisfies z.ZodType<ApiSchemas['MachineDepreciationDTO']>;

/**
 * The figures the list row reads (`MachineFiguresDTO`, M-2 .. M-12); the card (TX2) reads the rest. The money keys are
 * left out for a role without the money right (machine.converter.ts:56-85): the readers show «—».
 */
const figuresSchema = z.object({
  usedMilli: z.number().int(),
  counterMilli: z.number().int().nullable(),
  serviceDue: z.boolean(),
  repairValue: z.number().int().optional(),
  costPerHour: z.number().int().nullable().optional(),
  depreciation: depreciationSchema.nullable().optional(),
}) satisfies z.ZodType<Partial<ApiSchemas['MachineFiguresDTO']>>;

/** `GET /v1/machines?farmId&machineClass` item (`MachineListItemResponseDTO`): the card and its figures. */
export const machineSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  name: z.string(),
  machineClass: machineClassSchema,
  typeId: z.string(),
  model: z.string().nullable(),
  /** Qəpik (`MachineResponseDTO.buyPrice`), left out like the figures: the Ziyan options name it (audit F2-04, P:13843). */
  buyPrice: z.number().int().optional(),
  nextServiceMilli: z.number().int().nullable(),
  driverId: z.string().nullable(),
  figures: figuresSchema,
}) satisfies z.ZodType<Partial<Omit<ApiSchemas['MachineListItemResponseDTO'], 'figures'>>>;

/** `MachineServiceResponseDTO`: one line of the service journal (`GET /v1/machines/{id}/services`). */
export const machineServiceSchema = z.object({
  id: z.string(),
  serviceOn: z.string(),
  atHoursMilli: z.number().int().nullable(),
  note: z.string(),
  nextServiceMilli: z.number().int().nullable(),
}) satisfies z.ZodType<Partial<ApiSchemas['MachineServiceResponseDTO']>>;

/**
 * `GET /v1/machines/{id}?farmId` (`MachineDetailResponseDTO`): the card with every figure and its newest service line.
 * `runningValue` is the card total (fuel + repair + other).
 */
export const machineDetailSchema = machineSchema.extend({
  /** The stamp the edit sends back (TX4, `PATCH` 409 when stale). */
  updatedAt: z.string(),
  sprayerTankMilli: z.number().int().nullable(),
  inspectionDueOn: z.string().nullable(),
  buyYear: z.number().int().nullable(),
  lifeYears: z.number().int(),
  baseHoursMilli: z.number().int(),
  fuelNormMilli: z.number().int().nullable(),
  figures: figuresSchema.extend({
    fuelValue: z.number().int().optional(),
    fuelMilli: z.number().int(),
    fuelPerHourMilli: z.number().int().nullable(),
    fuelNormExceeded: z.boolean(),
    otherValue: z.number().int().optional(),
    runningValue: z.number().int().optional(),
  }),
  lastService: machineServiceSchema.nullable(),
});

/** `GET /v1/machines/options` (`MachineOptionResponseDTO`, MACHINE_LIST READ: the Operator too). */
export const machineOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  machineClass: machineClassSchema,
  typeId: z.string(),
}) satisfies z.ZodType<Partial<ApiSchemas['MachineOptionResponseDTO']>>;

/** `GET /v1/machine-types?farmId`: a system type carries `systemKey` (its label, TX1-42 / AN-369). */
export const machineTypeSchema = z.object({
  id: z.string(),
  systemKey: z
    .enum([
      'TRACTOR',
      'COMBINE',
      'TRUCK',
      'WATER_PUMP',
      'OTHER_SELF_PROPELLED',
      'PLOUGH',
      'DISC_HARROW',
      'CULTIVATOR',
      'SPRAYER',
      'SEEDER',
      'ROTARY_TILLER',
      'TRAILER',
      'OTHER_IMPLEMENT',
    ])
    .nullable(),
  machineClass: machineClassSchema,
  name: z.string(),
}) satisfies z.ZodType<
  Pick<ApiSchemas['MachineTypeResponseDTO'], 'id' | 'systemKey' | 'machineClass' | 'name'>
>;
export type MachineType = z.infer<typeof machineTypeSchema>;

/** `POST /v1/machines` / `PATCH /v1/machines/{id}` answer (`MachineResponseDTO`): the card; the app reads its id. */
export const machineCardSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  name: z.string(),
  machineClass: machineClassSchema,
}) satisfies z.ZodType<Partial<ApiSchemas['MachineResponseDTO']>>;

/** `CreateMachineRequestDTO` (create-machine-request.dto.ts:15-104): money in qəpik, hours and litres × 1000. */
export type CreateMachineBody = Omit<ApiSchemas['CreateMachineRequestDTO'], 'baseHoursMilli'> &
  Partial<Pick<ApiSchemas['CreateMachineRequestDTO'], 'baseHoursMilli'>>;
/** `UpdateMachineRequestDTO`: a key left out is kept, `null` clears; `updatedAt` the stamp read (409 when stale). */
export type UpdateMachineBody = ApiSchemas['UpdateMachineRequestDTO'];
export type CreateMachineTypeBody = ApiSchemas['CreateMachineTypeRequestDTO'];
/** `CreateMachineServiceRequestDTO` (create-machine-service-request.dto.ts:8-59): hours × 1000, no money (TX5). */
export type CreateMachineServiceBody = ApiSchemas['CreateMachineServiceRequestDTO'];

/**
 * One row of a machine's work history (TX3). The backend has no such read yet (AN-372 / BR-143): this is the shape the
 * mock serves for the proposed `GET /v1/machines/{id}/work-entries`; CANCELLED rows are left out by the server.
 */
export const machineWorkSchema = z.object({
  id: z.string(),
  docNo: z.string(),
  workDate: z.string(),
  status: z.enum(['PENDING', 'COMPLETED', 'PARTIAL']),
  taskName: z.string(),
  parcelId: z.string().nullable(),
  parcelNo: z.number().int().nullable(),
  productName: z.string().nullable(),
  driverName: z.string().nullable(),
  machineId: z.string(),
  machineName: z.string(),
  machineHoursMilli: z.number().int().nullable(),
  fuelMilli: z.number().int(),
});

/** The history page's `meta`: the window and the sum over every filtered row (not only the page). */
export const machineWorkMetaSchema = pageMetaSchema.extend({
  sum: z.object({
    doneCount: z.number().int(),
    hoursMilli: z.number().int(),
    fuelMilli: z.number().int(),
    pendingCount: z.number().int(),
  }),
});

export type MachineWork = z.infer<typeof machineWorkSchema>;
/** The history's period chips (P:11258-11262); the choice is page-wide (`s.mxHistPer`). */
export const HISTORY_PERIODS = ['last30', 'year', 'all'] as const;
export type HistoryPeriod = (typeof HISTORY_PERIODS)[number];

export type MachineClass = z.infer<typeof machineClassSchema>;
/** The page's machine tabs and the class each reads (`?tab=machines` «Özügedən», `implements` «Aqreqat»). */
export const CLASS_OF = { machines: 'SELF_PROPELLED', implements: 'IMPLEMENT' } as const;
export type MachineTab = keyof typeof CLASS_OF;
export type Machine = z.infer<typeof machineSchema>;
export type MachineDetail = z.infer<typeof machineDetailSchema>;
export type MachineService = z.infer<typeof machineServiceSchema>;
/** The card's detail tabs (P:2556-2557); the choice is page-wide (`s.mxDetTab`, P:11229). */
export const DETAIL_TABS = ['history', 'costs', 'service', 'value'] as const;
export type DetailTab = (typeof DETAIL_TABS)[number];
/** A register row the other modules name a machine by (the Materiallar mirror, the Ziyan journal). */
export type MachineRegisterRow = Pick<
  Machine,
  'id' | 'farmId' | 'name' | 'machineClass' | 'typeId' | 'model'
> & {
  /** Null from `/machines/options` (no money there, backend M-14), absent without the money right. */
  buyPrice?: number | null | undefined;
};
