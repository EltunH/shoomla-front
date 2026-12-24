import { z } from 'zod';
import type { ApiSchemas } from '@/shared/api/contract';
import { hiddenMoneySchema } from '@/shared/api/envelope';
import { VALIDATION_KEYS } from '@/shared/i18n';
import { headsOf } from './format';

// Contract for /v1/work-entries and the registry catalogues it reads (backend 3.06 + PLAN-field-work;
// docs/design/FIELD_WORK_SPEC.md section 4). Request names come from PLAN-field-work; response names marked (inferred)
// must be confirmed against openapi.json (docs/API_NEEDS.md AN-0). Every figure here is computed by the backend.

export const workStatusSchema = z.enum(['PENDING', 'COMPLETED', 'PARTIAL', 'CANCELLED']);
export const genderSchema = z.enum(['MALE', 'FEMALE']);
/** Re-entry after a spray (AN-74): hand work, machine work, or irrigation washing the leaves. */
export const reEntryKindSchema = z.enum(['HAND', 'MACHINE', 'WASH']);
/**
 * Spray against its agronomist recommendation (A3 / A7, P:14912-14919, AN-75): preparation names the recommendation
 * has but the spray did not use (`missing`) and used ones it does not name (`extra`). `NO_RECOMMENDATION`: a spray
 * with no linked recommendation (P:14917; owner Q713 a, on the mock until BR-153).
 */
export const agronomyDiffSchema = z.object({
  kind: z.enum(['DIFF', 'NO_RECOMMENDATION']),
  recommendationNo: z.string().nullable(),
  missing: z.array(z.string()),
  extra: z.array(z.string()),
});
export const wageStatusSchema = z.enum(['PAID', 'PAYABLE']);
/** «Günəmuzd» day wage or «İşə görə» piece pay: one mode per plan, never mixed (prototype N4, AN-53). */
export const payModeSchema = z.enum(['DAILY', 'PIECE']);
/** Piece pay unit: the task's own unit, or trees for a task measured in rows (P:13802, AN-53). */
export const pieceUnitSchema = z.enum(['WORK', 'TREE']);
/** Prototype work groups «Adi işlər · Suvarma · Dərman-gübrə» (P:10853); not in the backend (AN-49). */
export const taskGroupSchema = z.enum(['GENERAL', 'IRRIGATION', 'SPRAY_FERT']);

/** openapi `workGroup` → the field-work group (same meaning: WATER = «Suvarma», CHEMICAL = «Dərman-gübrə», P:10853). */
const GROUP_OF = { GENERAL: 'GENERAL', WATER: 'IRRIGATION', CHEMICAL: 'SPRAY_FERT' } as const;

/**
 * GET /v1/task-types (openapi `TaskTypeResponseDTO`, BW8b4) in the field-work shape: `group` from `workGroup`; the
 * remembered piece rate (AN-53) in qepik = `pieceRateE4` (ten-thousandths of a manat) / 100, a unit conversion for the
 * form, absent or null = none (masked for a role without the finance read); its unit TASK = the task's own (WORK). The
 * unit comes by id (null = observation); its texts join from the units list (`useTaskTypesQuery`). systemKey HARVEST =
 * «Məhsul yığımı» (PF F-h).
 */
export const taskTypeSchema = z
  .object({
    id: z.string(),
    farmId: z.string(),
    name: z.string(),
    unitId: z.string().nullable(),
    needsMaterial: z.boolean(),
    systemKey: z.string().nullable(),
    workGroup: z.enum(['GENERAL', 'WATER', 'CHEMICAL']),
    pieceRateE4: z.number().int().nullable().optional(),
    pieceUnit: z.enum(['TASK', 'TREE']).nullable(),
    active: z.boolean(),
    locked: z.boolean(),
  })
  .transform(({ workGroup, pieceRateE4, pieceUnit, ...row }) => ({
    ...row,
    group: GROUP_OF[workGroup],
    pieceRate: pieceRateE4 == null ? null : pieceRateE4 / 100,
    pieceUnit:
      pieceUnit === null ? null : pieceUnit === 'TASK' ? ('WORK' as const) : ('TREE' as const),
  }));

/**
 * GET /v1/worker-categories (openapi `WorkerCategoryResponseDTO`, BW8b4): rates in qepik, left out for a role without
 * the finance read (null here; PF F-12).
 */
export const workerCategorySchema = z.object({
  id: z.string(),
  farmId: z.string(),
  name: z.string(),
  payType: z.enum(['DAILY', 'MONTHLY']),
  rate: z
    .number()
    .int()
    .nullish()
    .transform((value) => value ?? null),
  rateFemale: z
    .number()
    .int()
    .nullish()
    .transform((value) => value ?? null),
  active: z.boolean(),
});

/** How a driver is paid (R-39 + daily Task 8): per motor-hour, once per working day, or by the monthly salary. */
export const driverPayModeSchema = z.enum(['HOURLY', 'DAILY', 'MONTHLY']);

/**
 * GET /v1/employees (openapi `EmployeeResponseDTO`, BW8c3): monthly staff and drivers, the name list of the forms
 * (3.10 note 2); the drawer's «Sürücü» options are the employees with `isDriver` (P:13971).
 */
export const employeeSchema = z
  .object({
    id: z.string(),
    farmId: z.string(),
    /** The first name; the surname apart (3.10-registry.md:27, AN-245). Readers get the full name in `name`. */
    name: z.string(),
    surname: z.string().nullable().optional(),
    position: z.string().nullable(),
    active: z.boolean(),
    isDriver: z.boolean(),
    /** MONTHLY for a monthly person (AN-245); null from an older answer. */
    payMode: driverPayModeSchema.nullable(),
    /** A monthly person's pay day («5», «1-5»): the salary dialog's row joins it by id (BW8j7 J7-5, D-j3). */
    payday: z.string().nullish(),
    /** Qepik per motor-hour (HOURLY) and per day (DAILY); left out for a role without the finance read (null here). */
    hourRate: z.number().int().nullish(),
    dayRate: z.number().int().nullish(),
    /**
     * May pay out of the farm kassa (openapi `cashPay`, R-53, prototype «kassadan ödəyə bilər», P:15230): only these are
     * payers; read by the pickers as `canPayOut` (BW8c3).
     */
    cashPay: z.boolean(),
    /**
     * May take money into the farm kassa (openapi `cashReceive`, R-53 «in», prototype `kassaCan(n,'in',farm)`,
     * P:15428): only these receive a sale's cash or beh; read as `canReceive`.
     */
    cashReceive: z.boolean(),
  })
  // «{name} {surname}» (P:9776): every picker, journal and report shows the full name.
  .transform(({ surname, hourRate, dayRate, cashPay, cashReceive, payday, ...person }) => ({
    ...person,
    payday: payday ?? null,
    name: [person.name, surname].filter(Boolean).join(' '),
    hourRate: hourRate ?? null,
    dayRate: dayRate ?? null,
    canPayOut: cashPay,
    canReceive: cashReceive,
  }));

/**
 * `GET /v1/machines/options?farmId` (openapi `MachineOptionResponseDTO`, paged, BW8g4): live machines of the farm, no
 * money. Self-propelled machines give motor-hours; an implement is towed by one (S12:263). `driverId`: the card's
 * driver, the plan drawer's default (S12:196, AN-63). The type is joined by `typeId` (`machineTypeSchema`).
 */
export const machineOptionDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  machineClass: z.enum(['SELF_PROPELLED', 'IMPLEMENT']),
  typeId: z.string(),
  driverId: z.string().nullable(),
}) satisfies z.ZodType<ApiSchemas['MachineOptionResponseDTO']>;

/** The backend's system machine types (openapi `MachineTypeResponseDTO.systemKey`). */
const machineTypeKeySchema = z.enum([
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
]);

/** `GET /v1/machine-types?farmId` (openapi `MachineTypeResponseDTO`): a system type carries `systemKey` (its label). */
export const machineTypeSchema = z.object({
  id: z.string(),
  systemKey: machineTypeKeySchema.nullable(),
  name: z.string(),
}) satisfies z.ZodType<Pick<ApiSchemas['MachineTypeResponseDTO'], 'id' | 'systemKey' | 'name'>>;

/** A machine for the readers: `class` from `machineClass`, `type` the joined type row (null: not listed, «—»). */
export const machineOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  class: z.enum(['SELF_PROPELLED', 'IMPLEMENT']),
  type: z.object({ systemKey: z.string().nullable(), name: z.string() }).nullable(),
  driverId: z.string().nullable(),
});

/**
 * `GET /v1/fuel-tanks/options?farmId` (openapi `FuelTankOptionResponseDTO`, paged, BW8g4): the balance L × 1000 the
 * backend sends as `leftMilli`, kept as `balanceMilli` for the readers.
 */
const fuelTankOptionDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  leftMilli: z.number().int(),
}) satisfies z.ZodType<ApiSchemas['FuelTankOptionResponseDTO']>;
export const fuelTankOptionSchema = fuelTankOptionDtoSchema.transform(({ leftMilli, ...tank }) => ({
  ...tank,
  balanceMilli: leftMilli,
}));

const rowRangeSchema = z.object({ fromRow: z.number().int(), toRow: z.number().int() });

/**
 * NOT IN BACKEND YET (docs/API_NEEDS.md AN-280, owner Q450 a, BR-22): the names of the catalogue rows a record points
 * at (crew categories, monthly staff, sorts), by id, as the row was named when the record was written (R-25). A deleted row
 * is never listed again, so history reads its name here; the pickers read the live lists.
 */
export const recordNamesSchema = z.record(z.string(), z.string());

export const crewLineSchema = z.object({
  categoryId: z.string(),
  headcount: z.number().int(),
  gender: genderSchema.nullable(),
  /** Qepik per day; null when masked. */
  rate: hiddenMoneySchema,
  /** Headcount × rate of this line, qepik; null when masked (prototype line total P:5205, AN-58). */
  total: hiddenMoneySchema,
});

/** A parcel or the line's rows in the task's unit × 1000 (AN-54). */
const fullSizeSchema = z.object({
  quantityMilli: z.number().int(),
  scope: z.enum(['ROWS', 'PARCEL']),
});
/** Who did a write and when (AN-162, inferred). */
const stampSchema = z.object({ name: z.string(), at: z.string() });

/** Label dose norm unit of a preparation (backend `dose_unit`, PLAN-materials M-b). */
export const doseUnitSchema = z.enum(['ML_PER_100L', 'G_PER_100L', 'L_PER_HA', 'KG_PER_HA']);

/**
 * openapi `BelowNormResponseDTO` (R-27): the fact per head, the norm it fell below (the median per head of the last
 * completed lines), the sample and the farm's limit, all the backend's. The mock's BR-29 extras (AN-163): the heads,
 * the totals, the shortfall and the norm's source; absent from the backend («—»).
 */
const belowNormSchema = z.object({
  reason: z.string(),
  perHeadMilli: z.number().int(),
  medianPerHeadMilli: z.number().int(),
  sampleSize: z.number().int(),
  thresholdPct: z.number().int(),
  heads: z.number().int().optional(),
  unit: z.string().optional(),
  isHarvest: z.boolean().optional(),
  normTotalMilli: z.number().int().optional(),
  actualTotalMilli: z.number().int().optional(),
  shortfallMilli: z.number().int().optional(),
  shortfallPct: z.number().int().optional(),
  source: z.enum(['MANUAL', 'MEDIAN']).optional(),
});

/**
 * openapi `DoseDeviationResponseDTO` (R-36): the farm's limit and the materials off the label, each with the fact and
 * the norm in the norm's unit × 1000 and the signed %. `materialName` is the BR-22 extra (the name the line was
 * written with); without it the reader joins the catalogue by id.
 */
const doseDeviationSchema = z.object({
  reason: z.string(),
  thresholdPct: z.number().int(),
  items: z.array(
    z.object({
      materialId: z.string(),
      doseUnit: doseUnitSchema,
      actualMilli: z.number().int(),
      normMilli: z.number().int(),
      pct: z.number().int(),
      materialName: z.string().optional(),
    }),
  ),
});

/** openapi `PhiFlagResponseDTO` (R-30): the safe day and one item per preparation; `materialName` the BR-22 extra. */
const phiFlagSchema = z.object({
  reason: z.string(),
  safeOn: z.string(),
  items: z.array(
    z.object({
      materialId: z.string(),
      appliedOn: z.string(),
      phiDays: z.number().int(),
      safeOn: z.string(),
      materialName: z.string().optional(),
    }),
  ),
  spray: z.object({ workEntryId: z.string().optional(), docNo: z.string().optional() }).nullable(),
  soldSales: z
    .array(z.object({ saleId: z.string().optional(), docNo: z.string().optional() }))
    .optional(),
});

/** openapi `PhiResolutionResponseDTO`: the owner's mark; `resolvedByName` the AN-299 extra. */
const phiResolutionSchema = z.object({
  reason: z.string(),
  resolvedBy: z.string().nullable(),
  resolvedAt: z.string(),
  resolvedByName: z.string().nullable().optional(),
});

/** openapi `ReiFlagResponseDTO` (R-62, Z-26 b): HAND / MACHINE re-entry or the WASH-off wait. */
const reiFlagSchema = z.object({
  kind: reEntryKindSchema,
  safeOn: z.string(),
  items: z.array(z.object({ materialId: z.string(), appliedOn: z.string(), safeOn: z.string() })),
  reason: z.string(),
});

/** openapi `MaterialUsedResponseDTO`; `materialName` / `unit` the BR-22 extras; `value` left out without finance. */
const materialUsedSchema = z.object({
  materialId: z.string(),
  batchId: z.string(),
  quantityMilli: z.number().int(),
  value: z.number().int().nullable().optional(),
  materialName: z.string().optional(),
  unit: z.string().optional(),
});

/** openapi `WorkEntryFuelResponseDTO` (number and litres); `tankName` / `value` the AN-67 extras. */
const entryFuelSchema = z.object({
  id: z.string(),
  docNo: z.string(),
  tankId: z.string(),
  businessDate: z.string(),
  litresMilli: z.number().int(),
  viaWorkEntry: z.boolean(),
  tankName: z.string().nullable().optional(),
  value: z.number().int().nullable().optional(),
});

const harvestLineSchema = z.object({ varietyId: z.string(), quantityGram: z.number().int() });

/**
 * What one of the answers leaves out: every reader shows «—» or joins the catalogue by id. The backend sends the names,
 * the crew, `staffIds` and `wageTotal` on a list row and the detail (`WorkEntryRowResponseDTO`), the full size, the
 * authors, the finance records and `wageDocNo` on the detail only, none of them on a write's plain row; the rest are the
 * mock's extras (owner Q494 a: BR-43 task unit, crew text, plan size of a list row, BR-45 fertigation, AN-299
 * responsible name, AN-62 machine / implement / driver names, AN-64 driver pay).
 */
const entryExtras = {
  taskUnit: z.string().nullable().optional(),
  names: recordNamesSchema.optional(),
  crewText: z.string().optional(),
  crew: z.array(crewLineSchema).optional(),
  staffIds: z.array(z.string()).optional(),
  planLineCount: z.number().int().optional(),
  dayOverReason: z.string().nullable().optional(),
  fertigation: z.boolean().optional(),
  responsibleName: z.string().nullable().optional(),
  fullSize: fullSizeSchema.nullable().optional(),
  createdAt: z.string().optional(),
  createdBy: stampSchema.nullable().optional(),
  completedBy: stampSchema.nullable().optional(),
  financeRecords: z
    .array(
      z.object({
        docNo: z.string(),
        kind: z.enum(['WAGE', 'DRIVER']),
        amount: hiddenMoneySchema,
        party: z.string().nullable(),
        paid: z.boolean(),
        paidByName: z.string().nullable(),
        assignedByName: z.string().nullable(),
      }),
    )
    .optional(),
  wageDocNo: z.string().nullable().optional(),
  machineName: z.string().nullable().optional(),
  implementName: z.string().nullable().optional(),
  driverName: z.string().nullable().optional(),
  driverPay: z
    .object({
      mode: driverPayModeSchema,
      rate: hiddenMoneySchema,
      hoursMilli: z.number().int().nullable(),
      amount: hiddenMoneySchema,
      financeDocNo: z.string().nullable(),
    })
    .nullable()
    .optional(),
};

/** openapi `WorkEntryResponseDTO` (one journal row), checked as it comes, then mapped for the readers. */
const workEntryRowShape = {
  id: z.string(),
  farmId: z.string(),
  planId: z.string(),
  docNo: z.string(),
  /** A row of the journal import and the crew its file named (BR-49). */
  imported: z.boolean(),
  importedCrew: z.object({ name: z.string(), headcount: z.number().int() }).nullable(),
  businessDate: z.string(),
  /** Null only on an imported «köhnə qeyd» without a kvartal (owner Q173 a, BR-49). */
  parcelId: z.string().nullable(),
  parcelNo: z.number().int().nullable(),
  taskTypeId: z.string(),
  /** The task's name when the line was written (R-25). */
  taskName: z.string(),
  varietyId: z.string().nullable(),
  varietyAreas: z.array(z.object({ varietyId: z.string(), areaCm2: z.number() })).nullable(),
  rowRanges: z.array(rowRangeSchema).nullable(),
  planText: z.string().nullable(),
  status: workStatusSchema,
  cancelReason: z.string().nullable(),
  actualMilli: z.number().int().nullable(),
  note: z.string().nullable(),
  noMaterialReason: z.string().nullable(),
  belowNorm: belowNormSchema.nullable(),
  doseDeviation: doseDeviationSchema.nullable(),
  phiFlag: phiFlagSchema.nullable(),
  phiResolution: phiResolutionSchema.nullable(),
  reiFlag: reiFlagSchema.nullable(),
  harvestDoneFlag: z.object({ reason: z.string(), varietyIds: z.array(z.string()) }).nullable(),
  agronomy: agronomyDiffSchema.extend({ reason: z.string() }).nullable(),
  solutionMilli: z.number().int().nullable(),
  tankCount: z.number().int().nullable(),
  wageStatus: wageStatusSchema.nullable(),
  isCapex: z.boolean(),
  assignedById: z.string().nullable(),
  paidById: z.string().nullable(),
  paidByUser: z.boolean(),
  completedAt: z.string().nullable(),
  /** Left out for an Agronomist without the money right (null here; Q120 a). */
  wageShare: hiddenMoneySchema,
  machineId: z.string().nullable(),
  implementId: z.string().nullable(),
  driverId: z.string().nullable(),
  driverWage: z.number().int().nullable().optional(),
  machineHoursMilli: z.number().int().nullable(),
  /** A WATER work's hours (thousandths) and lake, written at the completion (owner Q538 b); null lake = none. */
  waterHoursMilli: z.number().int().nullable(),
  waterLakeId: z.string().nullable(),
  payMode: payModeSchema,
  responsible: z.object({ kind: z.enum(['USER', 'EMPLOYEE']), id: z.string() }).nullable(),
  pieceUnit: z.enum(['TASK', 'TREE']).nullable(),
  pieceRateE4: z.number().int().nullable().optional(),
  pieceQtyMilli: z.number().int().nullable(),
  pieceQtyCalcMilli: z.number().int().nullable(),
  pieceEstimated: z.boolean().nullable(),
  pieceRows: z.array(rowRangeSchema).nullable(),
  pieceRowsDiff: z.number().int().nullable(),
  pieceWage: z.number().int().nullable().optional(),
  pieceSplit: z
    .array(
      z.object({
        label: z.string(),
        quantityMilli: z.number().int(),
        amount: z.number().int().optional(),
      }),
    )
    .nullable(),
  pieceSplitDiff: z.number().int().nullable(),
  ...entryExtras,
  // BR-48 extras of a list row; the detail's own keys below.
  wageTotal: z.number().int().nullable().optional(),
  harvest: z.array(harvestLineSchema).optional(),
  materials: z.array(materialUsedSchema).optional(),
  fuel: z.array(entryFuelSchema).optional(),
  attendeeIds: z.array(z.string()).optional(),
};

/** The backend row; a day wage the reader may not see is null here (`hiddenMoneySchema`). */
type WorkEntryRowDto = Omit<ApiSchemas['WorkEntryResponseDTO'], 'wageShare'> & {
  wageShare: number | null;
};
/** The detail; its crew, staff and names keep the row's optional keys (a write's plain row has none). */
type WorkEntryDetailDto = WorkEntryRowDto &
  Omit<
    ApiSchemas['WorkEntryDetailResponseDTO'],
    | keyof ApiSchemas['WorkEntryResponseDTO']
    | 'wageTotal'
    | 'crew'
    | 'staffIds'
    | 'names'
    | 'createdBy'
    | 'completedBy'
    | 'fullSize'
    | 'financeRecords'
  > & { wageTotal: number | null };

const workEntryRowSchema = z.object(workEntryRowShape) satisfies z.ZodType<WorkEntryRowDto>;

/** openapi `WorkerLineResponseDTO`: a day-paid line (`categoryId`) or a monthly employee (`employeeId`). */
const workerLineSchema = z.object({
  lineNo: z.number().int(),
  categoryId: z.string().nullable(),
  employeeId: z.string().nullable(),
  headcount: z.number().int(),
  gender: genderSchema.nullable(),
  rate: hiddenMoneySchema,
});

/** openapi `WorkEntryDetailResponseDTO`: the row plus the plan size, the wage total, the crew lines and the lines. */
const workEntryDetailSchema = z.object({
  ...workEntryRowShape,
  planSize: z.number().int(),
  wageTotal: hiddenMoneySchema,
  workers: z.array(workerLineSchema),
  attendeeIds: z.array(z.string()),
  harvest: z.array(harvestLineSchema),
  materials: z.array(materialUsedSchema),
  fuel: z.array(entryFuelSchema),
}) satisfies z.ZodType<WorkEntryDetailDto>;

type RowIn = z.output<typeof workEntryRowSchema>;
type DetailIn = z.output<typeof workEntryDetailSchema>;

/**
 * One work line for the readers (list and detail one shape; the detail-only parts empty on a list row). Joins and
 * renames only, no figure: the task name as written (R-25) and its unit when sent, the varieties from `varietyId` /
 * `varietyAreas`, the piece rate in qepik (`pieceRateE4` / 100, a unit change like `taskTypeSchema`), the piece pay
 * from the flat piece keys (`pieceWage` its amount), the crew lines (null: not sent, BR-48), PHI from `phiFlag` and
 * `phiResolution` (its headline the item of the latest safe day), the re-entry flag from `reiFlag`.
 */
function toEntry(row: RowIn, detail: DetailIn | null) {
  const staffFromWorkers = detail?.workers.flatMap((line) =>
    line.employeeId ? [line.employeeId] : [],
  );
  const crewFromWorkers = detail?.workers.flatMap((line) =>
    line.categoryId
      ? [
          {
            categoryId: line.categoryId,
            headcount: line.headcount,
            gender: line.gender,
            rate: line.rate,
            // The line total is not in the backend (AN-58).
            total: null,
          },
        ]
      : [],
  );
  const phiHead =
    row.phiFlag &&
    (row.phiFlag.items.find((item) => item.safeOn === row.phiFlag?.safeOn) ?? row.phiFlag.items[0]);
  const resolution = row.phiResolution;
  return {
    id: row.id,
    planId: row.planId,
    docNo: row.docNo,
    businessDate: row.businessDate,
    farmId: row.farmId,
    parcelId: row.parcelId,
    parcelNo: row.parcelNo,
    taskTypeId: row.taskTypeId,
    taskName: row.taskName,
    taskUnit: row.taskUnit ?? null,
    varietyIds: row.varietyId
      ? [row.varietyId]
      : (row.varietyAreas?.map((item) => item.varietyId) ?? []),
    rowRanges: row.rowRanges,
    planText: row.planText ?? '',
    fertigation: row.fertigation ?? false,
    responsibleId: row.responsible?.id ?? null,
    responsibleKind: row.responsible?.kind ?? null,
    responsibleName: row.responsibleName ?? null,
    status: row.status,
    payMode: row.payMode,
    pieceRate: row.pieceRateE4 == null ? null : row.pieceRateE4 / 100,
    pieceUnit:
      row.pieceUnit === null
        ? null
        : row.pieceUnit === 'TASK'
          ? ('WORK' as const)
          : ('TREE' as const),
    piece:
      row.pieceQtyMilli === null
        ? null
        : {
            mode: row.pieceSplit ? ('EACH' as const) : ('CREW' as const),
            payQuantityMilli: row.pieceQtyMilli,
            rows: (row.pieceSplit ?? []).map((line) => ({
              name: line.label,
              quantityMilli: line.quantityMilli,
              amount: line.amount ?? null,
            })),
            rowRanges: row.pieceRows,
            /** `pieceWage`: the line's piece pay, qepik; null without the finance read. */
            amount: row.pieceWage ?? null,
          },
    crew: row.crew ?? crewFromWorkers ?? null,
    staffIds: row.staffIds ?? staffFromWorkers ?? [],
    names: row.names ?? {},
    crewText: row.crewText ?? null,
    dayOverReason: row.dayOverReason ?? null,
    planLineCount: row.planLineCount ?? detail?.planSize ?? null,
    wageTotal: detail ? detail.wageTotal : (row.wageTotal ?? null),
    wageShare: row.wageShare,
    actualMilli: row.actualMilli,
    fullSize: row.fullSize ?? null,
    harvest: (detail ?? row).harvest ?? [],
    materials: ((detail ?? row).materials ?? []).map((line) => ({
      materialId: line.materialId,
      batchId: line.batchId,
      materialName: line.materialName ?? null,
      unit: line.unit ?? null,
      quantityMilli: line.quantityMilli,
    })),
    solutionMilli: row.solutionMilli,
    tankCount: row.tankCount,
    note: row.note,
    noMaterialReason: row.noMaterialReason,
    belowNorm: row.belowNorm,
    doseDeviation: row.doseDeviation,
    phi: row.phiFlag && {
      reason: row.phiFlag.reason,
      safeFrom: row.phiFlag.safeOn,
      sprayedOn: phiHead?.appliedOn ?? row.phiFlag.safeOn,
      materialId: phiHead?.materialId ?? null,
      materialName: phiHead?.materialName ?? null,
      items: row.phiFlag.items,
      resolved: resolution && {
        reason: resolution.reason,
        byId: resolution.resolvedBy,
        byName: resolution.resolvedByName ?? null,
        at: resolution.resolvedAt,
      },
    },
    reEntry: row.reiFlag && {
      kind: row.reiFlag.kind,
      reason: row.reiFlag.reason,
      safeOn: row.reiFlag.safeOn,
    },
    agronomy: row.agronomy,
    attendeeIds: (detail ?? row).attendeeIds ?? [],
    wageStatus: row.wageStatus,
    wageDocNo: row.wageDocNo ?? null,
    isCapex: row.isCapex,
    assignedById: row.assignedById,
    paidById: row.paidById,
    cancelReason: row.cancelReason,
    imported: row.imported,
    importedCrew: row.importedCrew,
    createdBy: row.createdBy ?? null,
    completedBy: row.completedBy ?? null,
    financeRecords: row.financeRecords ?? [],
    machineId: row.machineId,
    machineName: row.machineName ?? null,
    implementId: row.implementId,
    implementName: row.implementName ?? null,
    machineHoursMilli: row.machineHoursMilli,
    fuel: ((detail ?? row).fuel ?? []).map((line) => ({
      docNo: line.docNo,
      tankName: line.tankName ?? null,
      litresMilli: line.litresMilli,
      value: line.value ?? null,
    })),
    driverId: row.driverId,
    driverName: row.driverName ?? null,
    /**
     * The driver's pay: the extra when sent, else `driverWage` (left out without the finance read) with the hours; the
     * mode and rate are the driver card's (the reader shows «—»).
     */
    driverPay:
      row.driverPay ??
      (row.driverWage == null
        ? null
        : {
            mode: null,
            rate: null,
            hoursMilli: row.machineHoursMilli,
            amount: row.driverWage,
            financeDocNo: null,
          }),
    /** The water fact from the flat keys; the lake's name is joined from `GET /v1/lakes` by the readers. */
    water:
      row.waterHoursMilli === null
        ? null
        : { lakeId: row.waterLakeId, hoursMilli: row.waterHoursMilli },
  };
}

/** `GET /v1/work-entries`: a journal row. */
export const workEntrySchema = workEntryRowSchema.transform((row) => toEntry(row, null));
/** `GET /v1/work-entries/{id}` and the answers of the writes on one line. */
export const entryDetailSchema = workEntryDetailSchema.transform((row) => toEntry(row, row));

type WorkPlanDto = Omit<ApiSchemas['WorkPlanResponseDTO'], 'entries' | 'wageTotal'> & {
  entries: WorkEntryRowDto[];
  wageTotal: number | null;
};

/**
 * 201 of `POST /v1/work-entries` (openapi `WorkPlanResponseDTO`, BW8g2): the plan with its rows as written, the day-over
 * it was saved with and the re-entry warnings of its rows (amber only, R-62; D-g4).
 */
export const workPlanSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  businessDate: z.string(),
  wageTotal: hiddenMoneySchema,
  payMode: payModeSchema,
  responsible: z.object({ kind: z.enum(['USER', 'EMPLOYEE']), id: z.string() }).nullable(),
  dayOver: z
    .object({
      reason: z.string(),
      items: z.array(
        z.object({
          categoryId: z.string(),
          used: z.number().int(),
          need: z.number().int(),
          came: z.number().int(),
        }),
      ),
    })
    .nullable(),
  workers: z.array(workerLineSchema),
  entries: z.array(workEntryRowSchema),
  reiWarnings: z.array(
    z.object({
      kind: reEntryKindSchema,
      safeOn: z.string(),
      items: z.array(
        z.object({ materialId: z.string(), appliedOn: z.string(), safeOn: z.string() }),
      ),
      workEntryId: z.string(),
    }),
  ),
}) satisfies z.ZodType<WorkPlanDto>;

/** POST /v1/work-entries/preview (AN-52): the figures the prototype drawer shows live, computed by the backend. */
export const planPreviewSchema = z.object({
  headcount: z.number().int(),
  /**
   * The first day-wage category whose person-days that day pass those who came (P:7523-7529, AN-52 extension, FW-12):
   * already planned `used` + this plan's `need` = `sum` against `came`; null otherwise.
   */
  dayOver: z
    .object({
      categoryName: z.string(),
      used: z.number(),
      need: z.number(),
      sum: z.number(),
      came: z.number(),
    })
    .nullable()
    .optional(),
  wageTotal: hiddenMoneySchema,
  /** Per parcel line, in request order (largest remainder, S6:73). */
  shares: z.array(z.number().int()).nullable().default(null),
  /** Per daily worker line, in request order: headcount × rate (P:5205, AN-58). */
  lineTotals: z.array(z.number().int()).nullable().default(null),
  /**
   * Pending lines of the farm already using a picked machine or implement (R-58 warning, never a block; AN-65): per
   * unit the first 3 lines and how many more (P:13978-13981).
   */
  machineBusy: z.array(
    z.object({
      unitId: z.string(),
      entries: z.array(
        z.object({
          id: z.string(),
          docNo: z.string(),
          taskTypeName: z.string(),
          businessDate: z.string(),
        }),
      ),
      more: z.number().int(),
    }),
  ),
  /**
   * Parcel lines planned before a completed spray's hand / machine re-entry time ends (P:13937-13949, AN-74): a
   * warning only, the plan is saved; `lineIndex` in request order.
   */
  reEntry: z.array(
    z.object({
      lineIndex: z.number().int(),
      kind: z.enum(['HAND', 'MACHINE']),
      materialName: z.string(),
      sprayedOn: z.string(),
      days: z.number().int(),
      safeFrom: z.string(),
    }),
  ),
});

/**
 * `GET /v1/materials/batches?farmId&state=IN_STOCK` (PLAN-materials M-k): batches with stock left, in FIFO order
 * (M-h). Field names are (inferred) until openapi.json (AN-0, AN-61).
 */
export const stockBatchSchema = z.object({
  id: z.string(),
  materialId: z.string(),
  materialName: z.string(),
  /** Unit symbol of the material («L», «kq»); quantities are this unit × 1000 (M-d). */
  unit: z.string(),
  /** Null = an imported opening batch, the oldest in FIFO (AN-200). */
  receivedOn: z.string().nullable(),
  inStockMilli: z.number().int(),
  /** Price per unit in qepik, a late price included; null when unpriced, both keys left out without the money. */
  unitPrice: hiddenMoneySchema,
  unpriced: z.boolean().optional(),
  /** Saplings are spent only by a NEW planting, never by field work (prototype Task 15, M-o). */
  isSeedling: z.boolean(),
});

/**
 * `GET /v1/materials/stock`: the store category of a material (AN-79), which a batch does not carry; fertigation lists and
 * defaults to «gübrə-dərman» (P:14901, P:11030).
 */
export const stockCategorySchema = z.object({
  materialId: z.string(),
  category: z.enum(['INVENTORY', 'AGROCHEMICAL', 'SEEDLING']),
});

/** One material line of the dose check (R-36, PF F-k); the backend picks the check and every figure. */
export const doseRowSchema = z.object({
  materialId: z.string(),
  /** Null when the line named no batch and the stock ran out before one was found. */
  batchId: z.string().nullable(),
  check: z.enum([
    'OK',
    'DEVIATION',
    'OVER_SOLUTION',
    'NO_NORM',
    'NEEDS_SOLUTION',
    'UNIT_MISMATCH',
    'NO_AREA',
  ]),
  doseUnit: doseUnitSchema.nullable(),
  /** Label norm and the fact in the norm's unit, × 1000. */
  normMilli: z.number().int().nullable(),
  actualMilli: z.number().int().nullable(),
  /** Signed whole percent off the norm. */
  deviationPct: z.number().int().nullable(),
  /** Per hectare norms: the area checked (ha × 1000), whether it is the line's rows, need and use (L or kq × 1000). */
  areaHaMilli: z.number().int().nullable(),
  areaScope: z.enum(['ROWS', 'PARCEL']).nullable(),
  neededMilli: z.number().int().nullable(),
  usedMilli: z.number().int(),
  /** Material per tank, material unit × 1000, when a tank count was given. */
  perTankMilli: z.number().int().nullable(),
});

/** POST /v1/work-entries/{id}/complete-preview (AN-57, AN-61): harvest total, norm, stock and dose before submit. */
export const completePreviewSchema = z.object({
  harvestGram: z.number().int().nullable(),
  norm: z
    .object({
      belowNorm: z.boolean(),
      /** Median output per head and this entry's, unit × 1000 (R-27). */
      medianMilli: z.number().int(),
      actualPerHeadMilli: z.number().int(),
    })
    .nullable(),
  /** Batches whose lines together ask for more than is in stock (PF F-i: the sum per batch is checked). */
  stockShort: z.array(
    z.object({
      materialId: z.string(),
      batchId: z.string().nullable(),
      requestedMilli: z.number().int(),
      availableMilli: z.number().int(),
    }),
  ),
  /** Piece pay of the line (AN-53); null for day-wage lines. Money is null when masked. */
  piece: z
    .object({
      // Every backend shape says TASK / TREE; the app's own word for a task unit is WORK, as on the rows (FF-d-2).
      unit: z
        .enum(['TASK', 'TREE'])
        .transform((unit) => (unit === 'TASK' ? ('WORK' as const) : ('TREE' as const))),
      /** ₼ × 10⁴ per unit: a fraction of a qepik is possible (350 = 3,5 qepik); null when masked (FF-d-1). */
      rateE4: hiddenMoneySchema,
      /** Units paid, × 1000 (fact, trees, or the sum of the per-worker rows). */
      payQuantityMilli: z.number().int(),
      /** What the fact pays for (fact or trees), to compare with the per-worker sum. */
      factQuantityMilli: z.number().int(),
      amount: hiddenMoneySchema,
      headcount: z.number().int(),
      perHead: hiddenMoneySchema,
      /** Rows -> trees for a tree-paid task measured in rows. */
      trees: z
        .object({
          count: z.number().int(),
          exact: z.boolean(),
          rowCount: z.number().int(),
          factRows: z.number().int(),
          avgPerRowMilli: z.number().int(),
          parcelRows: z.number().int(),
          rowsOutside: z.boolean(),
        })
        .nullable(),
      /** Left out when the money is hidden: read as no row amounts. */
      rowAmounts: z.array(z.number().int().nullable()).default([]),
      /** The per-worker rows add up to something else than the fact. */
      mismatch: z.boolean(),
      /** Work was done but the pay comes to 0. */
      zeroPay: z.boolean(),
    })
    .nullable(),
  /** Rows fact not whole, or over the line's rows / the parcel (QS-071, AN-54); null when fine or not in rows. */
  rows: z.object({ issue: z.enum(['WHOLE', 'OVER']), full: fullSizeSchema.nullable() }).nullable(),
  /** Null when the work has no dose check (no material lines). */
  dose: z
    .object({
      /** «hədd ±20%» from the farm settings. */
      thresholdPct: z.number().int(),
      deviation: z.boolean(),
      rows: z.array(doseRowSchema),
    })
    .nullable(),
  /** Tank balance and whether the litres asked for are more than it holds (AN-66); null without a fuel line. */
  fuel: z
    .object({ tankId: z.string(), balanceMilli: z.number().int(), short: z.boolean() })
    .nullable(),
  /**
   * Driver pay of the line for the motor-hours asked (AN-64, C9); `dayAlreadyCharged` = a daily driver whose day rate
   * another line of that day already wrote (P:15000). Money null when masked; null without a driver.
   */
  driverPay: z
    .object({
      mode: driverPayModeSchema,
      rate: hiddenMoneySchema,
      /** Sent for an hourly driver only. */
      hoursMilli: z.number().int().nullable().default(null),
      amount: hiddenMoneySchema,
      dayAlreadyCharged: z.boolean(),
    })
    .nullable(),
  /**
   * Harvest before the latest waiting time of a preparation sprayed on the parcel ended (R-30, AN-71, AN-72): the
   * preparation, spray day, PHI days and the safe day; never a block (Z-11 b).
   */
  phi: z
    .object({
      materialName: z.string(),
      sprayedOn: z.string(),
      phiDays: z.number().int(),
      safeFrom: z.string(),
    })
    .nullable(),
  /** Material use against the line's linked recommendation (AN-71, AN-75); null when it matches or none is linked. */
  agronomy: agronomyDiffSchema.nullable(),
  /**
   * Work before a spray's re-entry time ended (AN-71, AN-74): hand or machine days, or for irrigation the wash hours
   * (`hours`, `days` = whole days); null for a harvest, an observation, the spray group or drip / canal water.
   */
  reEntry: z
    .object({
      kind: reEntryKindSchema,
      materialName: z.string(),
      sprayedOn: z.string(),
      days: z.number().int(),
      /** Sent for a wash only. */
      hours: z.number().int().nullable().default(null),
      safeFrom: z.string(),
    })
    .nullable(),
  /** Split varieties marked «yığım bitdi» in the season (AN-43, AN-76); null when none or not a harvest. */
  harvestDone: z.object({ varietyIds: z.array(z.string()) }).nullable(),
  /** Split varieties whose harvest window does not hold the work date (AN-71); a warning only, no reason. */
  harvestWindow: z.object({ varietyIds: z.array(z.string()) }).nullable(),
  /** The closed season of the parcel's product that holds the work date (R-07f, AN-77); null when open. */
  lateSeason: z
    .object({
      seasonId: z.string(),
      productName: z.string(),
      startOn: z.string(),
      endOn: z.string(),
    })
    .nullable(),
});

// ---- Forms: input shape only. Wages, shares, norms and totals are the backend's. ----

/** «2», «2,5», «2.5»: a typed decimal (surrounding spaces ignored). */
export const isDecimal = (value: string) => /^\d+([.,]\d+)?$/.test(value.trim());

/**
 * «5» or «1-10»: one row range on a parcel line (prototype P:5232); rows start at 1 (openapi `WorkRowRangeDTO`); «05»
 * is row 5 (P:14056-14057 `+m[1]`, gate BG4 G-36).
 */
export const ROW_RANGE = /^(0*[1-9]\d*)(?:\s*[-–]\s*(0*[1-9]\d*))?$/;

export const planFormSchema = z.object({
  farmId: z.string().min(1, { error: VALIDATION_KEYS.required }),
  payMode: payModeSchema,
  /** Task type id -> piece rate as typed (manat) and unit. */
  pieceRates: z.record(z.string(), z.object({ rate: z.string(), unit: pieceUnitSchema })),
  date: z.string().min(1, { error: VALIDATION_KEYS.required }),
  /** One machine and implement per plan, sent on every line (F-39); '' = none. */
  machineId: z.string(),
  implementId: z.string(),
  /** Driver of the machine, sent only with a machine (P:14037); '' = none. */
  driverId: z.string(),
  responsibleId: z.string().min(1, { error: VALIDATION_KEYS.required }),
  workers: z.array(
    z
      .object({
        kind: z.enum(['DAILY', 'MONTHLY']),
        categoryId: z.string(),
        headcount: z.string().trim(),
        gender: genderSchema,
        /** Manat per day as typed; '' = the catalogue rate. */
        rate: z
          .string()
          .trim()
          .refine((value) => value === '' || isDecimal(value), {
            error: VALIDATION_KEYS.positiveNumber,
          }),
        staffIds: z.array(z.string()),
      })
      .superRefine((worker, context) => {
        // A daily line is a category with a head count; a monthly line is a list of named staff (PF F-d).
        if (worker.kind === 'MONTHLY') {
          if (worker.staffIds.length === 0) {
            context.addIssue({
              code: 'custom',
              path: ['staffIds'],
              message: VALIDATION_KEYS.required,
            });
          }
          return;
        }
        if (!worker.categoryId) {
          context.addIssue({
            code: 'custom',
            path: ['categoryId'],
            message: VALIDATION_KEYS.required,
          });
        }
        if (!/^\d+$/.test(worker.headcount) || Number(worker.headcount) < 1) {
          context.addIssue({
            code: 'custom',
            path: ['headcount'],
            message: VALIDATION_KEYS.positiveWhole,
          });
        }
      }),
  ),
  lines: z
    .array(
      z.object({
        parcelId: z.string().min(1, { error: VALIDATION_KEYS.required }),
        taskTypeId: z.string().min(1, { error: VALIDATION_KEYS.required }),
        varietyIds: z.array(z.string()),
        rows: z
          .string()
          .trim()
          .refine((value) => value === '' || ROW_RANGE.test(value), {
            error: VALIDATION_KEYS.rowSpan,
          }),
        planText: z.string(),
      }),
    )
    .min(1),
});

export const completeFormSchema = z.object({
  actual: z
    .string()
    .trim()
    .refine((value) => value === '' || isDecimal(value), {
      error: VALIDATION_KEYS.nonNegativeNumber,
    }),
  outcome: z.enum(['COMPLETED', 'PARTIAL']),
  harvest: z.array(
    z.object({
      varietyId: z.string(),
      kg: z
        .string()
        .trim()
        .refine((value) => value === '' || isDecimal(value), {
          error: VALIDATION_KEYS.positiveNumber,
        }),
    }),
  ),
  materials: z.array(
    z.object({
      batchId: z.string(),
      quantity: z
        .string()
        .trim()
        .refine((value) => value === '' || isDecimal(value), {
          error: VALIDATION_KEYS.positiveNumber,
        }),
    }),
  ),
  noMaterial: z.boolean(),
  noMaterialReason: z.string(),
  solution: z
    .string()
    .trim()
    .refine((value) => value === '' || isDecimal(value), {
      error: VALIDATION_KEYS.nonNegativeNumber,
    }),
  tankCount: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\d+$/.test(value), {
      error: VALIDATION_KEYS.nonNegativeWhole,
    }),
  doseReason: z.string(),
  pieceMode: z.enum(['CREW', 'EACH']),
  pieceRows: z.array(z.object({ name: z.string(), quantity: z.string() })),
  /** Rows of a tree-paid line, «1-2 4-6»; trees as overridden by hand. */
  pieceRowsText: z.string(),
  treesOverride: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\d+$/.test(value), {
      error: VALIDATION_KEYS.nonNegativeWhole,
    }),
  belowNormReason: z.string(),
  harvestDoneReason: z.string(),
  phiReason: z.string(),
  reEntryReason: z.string(),
  agronomyReason: z.string(),
  attendeeIds: z.array(z.string()),
  wageStatus: wageStatusSchema,
  isCapex: z.boolean(),
  assignedById: z.string(),
  paidById: z.string(),
  note: z.string(),
  /** Motor-hours and fuel litres as typed (optional); '' tank = the first tank. The 24 h cap is the backend's. */
  machineHours: z
    .string()
    .trim()
    .refine((value) => value === '' || isDecimal(value), {
      error: VALIDATION_KEYS.nonNegativeNumber,
    }),
  fuelLitres: z
    .string()
    .trim()
    // Typed litres must come to at least 1 ml, the API's unit (× 1000): «0» is refused, not dropped.
    .refine(
      (value) =>
        value === '' ||
        (isDecimal(value) && Math.round(Number(value.replace(',', '.')) * 1000) > 0),
      { error: VALIDATION_KEYS.positiveNumber },
    ),
  fuelTankId: z.string(),
  /** Irrigation water fact: '' lake = the default (serving, else first, else none); hours required (P:14978). */
  waterLakeId: z.string(),
  waterHours: z
    .string()
    .trim()
    .refine((value) => value === '' || isDecimal(value), {
      error: VALIDATION_KEYS.positiveNumber,
    }),
});

/** Detail «Su faktını yaz / düzəlt» (P:4500-4507); the reason is required only when replacing a fact (P:15142). */
export const waterFormSchema = z.object({
  lakeId: z.string(),
  hours: z
    .string()
    .trim()
    .refine((value) => value === '' || isDecimal(value), {
      error: VALIDATION_KEYS.positiveNumber,
    }),
  reason: z.string(),
});

/** openapi `CancelWorkEntryRequestDTO.reason` 3..200, `ResolvePhiRequestDTO.reason` 5..200 (gate BG4 G-17). */
export const REASON_MAX = 200;

export const cancelFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, { error: VALIDATION_KEYS.reasonTooShort })
    .max(REASON_MAX, { error: VALIDATION_KEYS.textTooLong }),
});

// ---- Attendance (N2, PF F-11, F-s..F-w): openapi `AttendanceDayResponseDTO` / `AttendanceResponseDTO` (BW8g5). ----

export const attendanceStatusSchema = z.enum(['CONFIRMED', 'PENDING']);

/** Daily crews of an attendance day: unnamed, category + gender (null: none chosen) + count (PF F-s `crews jsonb`). */
export const attendanceCrewSchema = z.object({
  categoryId: z.string(),
  gender: genderSchema.nullable(),
  count: z.number().int(),
});

/**
 * `GET /v1/attendance-days`: one (farm, day) record; a re-write is a correction, a past day by non-Sahib = PENDING.
 * The backend row plus the mock's extras: the names the record stored (BR-22, AN-280), the writer (the backend has
 * none, AN-298) and the approver's name (the backend has the id only, AN-299); absent they read null («—»).
 */
const attendanceDayDtoSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  day: z.string(),
  staffIds: z.array(z.string()),
  crews: z.array(attendanceCrewSchema),
  note: z.string().nullable(),
  status: attendanceStatusSchema,
  approvedBy: z.string().nullable(),
  approvedAt: z.string().nullable(),
  names: recordNamesSchema.optional(),
  updatedByName: z.string().optional(),
  approvedByName: z.string().nullable().optional(),
}) satisfies z.ZodType<ApiSchemas['AttendanceDayResponseDTO']>;
export const attendanceDaySchema = attendanceDayDtoSchema.transform(
  ({ updatedByName, approvedByName, ...day }) => ({
    ...day,
    updatedByName: updatedByName ?? null,
    approvedByName: approvedByName ?? null,
  }),
);

const crewCountSchema = z.object({
  categoryId: z.string(),
  gender: genderSchema.nullable(),
  count: z.number().int(),
});

const categoryGapSchema = z.object({
  categoryId: z.string(),
  came: z.number().int(),
  worked: z.number().int(),
  /** The surplus the backend found (idle: came − worked; over: worked − came). */
  difference: z.number().int(),
});

/** A line the person worked on, with the task name it was written with (openapi `AttendanceLineDTO`). */
const staffLineSchema = z.object({
  id: z.string(),
  /** The line's orchard: under «Bütün bağlar» it names its task and kvartal (AN-151). */
  farmId: z.string(),
  docNo: z.string(),
  businessDate: z.string(),
  taskTypeId: z.string(),
  taskName: z.string(),
  parcelId: z.string(),
  parcelNo: z.number().int().nullable(),
});

/**
 * `GET /v1/work-entries/attendance?farmId&month` (openapi `AttendanceResponseDTO`): per monthly employee the days and
 * the lines worked, per day-wage category and gender the head-days (`earned` left out without the finance read), per
 * day the staff and crews at work, joined with the attendance days (came, unassigned, idle / over); the names, the
 * staff calendar and the line list (AN-60, AN-275; P:14430-14458).
 */
const attendanceReportDtoSchema = z.object({
  month: z.string(),
  staff: z.array(
    z.object({
      employeeId: z.string(),
      farmId: z.string(),
      name: z.string(),
      position: z.string().nullable(),
      isDriver: z.boolean(),
      days: z.number().int(),
      entries: z.number().int(),
      cameDays: z.number().int(),
      unassignedDays: z.number().int(),
      dayMarks: z.array(z.object({ day: z.string(), came: z.boolean(), worked: z.boolean() })),
      lines: z.array(staffLineSchema),
    }),
  ),
  dayWage: z.array(
    z.object({
      farmId: z.string(),
      categoryId: z.string(),
      gender: genderSchema.nullable(),
      headDays: z.number().int(),
      earned: z.number().int().optional(),
    }),
  ),
  days: z.array(
    z.object({
      date: z.string(),
      employeeIds: z.array(z.string()),
      dayWage: z.array(
        z.object({
          farmId: z.string(),
          categoryId: z.string(),
          gender: genderSchema.nullable(),
          heads: z.number().int(),
        }),
      ),
      came: z.object({ staffIds: z.array(z.string()), crews: z.array(crewCountSchema) }).nullable(),
      unassignedStaffIds: z.array(z.string()),
      idle: z.array(categoryGapSchema),
      over: z.array(categoryGapSchema),
    }),
  ),
  /** Names of every staff id and category id the report names (AN-280). */
  names: recordNamesSchema,
}) satisfies z.ZodType<ApiSchemas['AttendanceResponseDTO']>;

/** The sheet for the readers (their field names kept); hidden money is null, never a frontend figure. */
export const attendanceReportSchema = attendanceReportDtoSchema.transform((report) => ({
  month: report.month,
  names: report.names,
  staff: report.staff.map((row) => ({
    staffId: row.employeeId,
    name: row.name,
    position: row.position,
    isDriver: row.isDriver,
    /** Distinct days with a completed line (one day with 3 lines = 1 day) and the lines (owner Q395 a, AN-275). */
    workDays: row.days,
    workCount: row.entries,
    cameDays: row.cameDays,
    unassignedDays: row.unassignedDays,
    /** Days of the month with a record: came (attendance) and / or worked (completed line). */
    days: row.dayMarks,
    entries: row.lines,
  })),
  /** Daily crews by category and gender: person-days and earned share (qepik; null when left out). */
  crews: report.dayWage.map((row) => ({
    categoryId: row.categoryId,
    gender: row.gender,
    personDays: row.headDays,
    earned: row.earned ?? null,
  })),
  days: report.days.map((row) => ({
    day: row.date,
    came: row.came,
    workedStaffIds: row.employeeIds,
    workedCrews: row.dayWage.map(({ categoryId, gender, heads }) => ({
      categoryId,
      gender,
      count: heads,
    })),
    unassignedStaffIds: row.unassignedStaffIds,
    idle: row.idle,
    over: row.over,
  })),
}));

export const attendanceFormSchema = z.object({
  day: z.string().min(1, { error: VALIDATION_KEYS.required }),
  staffIds: z.array(z.string()),
  crews: z.array(
    z.object({
      categoryId: z.string(),
      /** null: a record written without a gender (openapi «Omitted: no gender chosen»). */
      gender: genderSchema.nullable(),
      count: z
        .string()
        .trim()
        // Rows of 0, negative or text are dropped silently on save (P:14584); a positive decimal head count has no
        // API field yet (owner Q59 / AN-146): it stays an error.
        .refine((value) => Number.isInteger(headsOf(value)), {
          error: VALIDATION_KEYS.nonNegativeWhole,
        }),
    }),
  ),
  note: z.string(),
});

/** The journal import errors a dry-run row can carry (docs/API_NEEDS.md AN-201), each with the raw cell value. */
export const journalImportErrorCodeSchema = z.enum([
  'DATE_FORMAT',
  'DATE_INVALID',
  'LOCKED',
  'COUNT_NOT_NUMBER',
  'COUNT_NOT_WHOLE',
  'QTY_NOT_NUMBER',
  'TASK_EMPTY',
  'UNKNOWN_TASK',
  'UNKNOWN_PARCEL',
  'AMBIGUOUS_PARCEL',
  'DUPLICATE_IN_FILE',
]);

/**
 * openapi `WorkImportCheckResponseDTO` (AN-201): the dry run of `POST /v1/imports/work-entries`: per
 * mapped row its status, the error and the values as they would be stored (the catalogue task, the kvartal's full
 * name, normalised numbers); the counts and `writable` (0 with any error row: all or nothing, owner Q160 b).
 */
export const journalImportDryRunSchema = z.object({
  rows: z.array(
    z.object({
      line: z.number().int(),
      status: z.enum(['NEW', 'UNCHANGED', 'ERROR']),
      error: z.object({ code: journalImportErrorCodeSchema, value: z.string() }).nullable(),
      values: z.record(z.string(), z.string()),
    }),
  ),
  counts: z.object({
    new: z.number().int(),
    unchanged: z.number().int(),
    error: z.number().int(),
    writable: z.number().int(),
  }),
});

/** The refused write's `details` (422 `IM-rows`): every broken line at once. */
export const journalImportRefusalSchema = z.object({
  errors: z.array(z.object({ code: journalImportErrorCodeSchema, value: z.string() })),
});

/** openapi `WorkImportResultResponseDTO`: the write: completed entries created, rows stored before skipped (Q160 b). */
export const journalImportResultSchema = z.object({
  created: z.number().int(),
  skipped: z.number().int(),
});
