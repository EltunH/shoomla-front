import { z } from 'zod';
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
 * has but the spray did not use (`missing`) and used ones it does not name (`extra`). `NO_RECOMMENDATION` waits for
 * the agronomy module (Q34).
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
 * GET /v1/employees: monthly staff, name list for the forms (3.10 note 2). The driver fields are R-39's and NOT IN
 * BACKEND YET (docs/API_NEEDS.md AN-63; names (inferred)): the drawer's «Sürücü» options are the employees with
 * `isDriver` (P:13971), so they extend this lookup instead of a second endpoint.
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
    /** Qepik per motor-hour (HOURLY) and per day (DAILY); null when not set or masked for the role (Q27). */
    hourRate: z.number().int().nullable(),
    dayRate: z.number().int().nullable(),
    /**
     * May pay out of the farm kassa (R-53, prototype «kassadan ödəyə bilər», P:15230): only these are payers. NOT IN
     * BACKEND YET (docs/API_NEEDS.md AN-91), name (inferred); absent = not known, the person stays a payer option.
     */
    canPayOut: z.boolean().optional(),
    /**
     * May take money into the farm kassa (R-53 «in», prototype `kassaCan(n,'in',farm)`, P:15428): only these receive a
     * sale's cash or beh. NOT IN BACKEND YET (AN-116), name (inferred); absent = not known, the person stays an option.
     */
    canReceive: z.boolean().optional(),
  })
  // «{name} {surname}» (P:9776): every picker, journal and report shows the full name.
  .transform(({ surname, ...person }) => ({
    ...person,
    name: [person.name, surname].filter(Boolean).join(' '),
  }));

/**
 * `GET /v1/machines/options?farmId` (backend branch `w5a-machinery`, S12:228; names (inferred), AN-62): live machines
 * of the farm, no money. Self-propelled machines give motor-hours; an implement is towed by one (S12:263).
 */
export const machineOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  class: z.enum(['SELF_PROPELLED', 'IMPLEMENT']),
  /** Machine type label («Traktor», «Çiləyici»). */
  typeName: z.string(),
  /** Driver on the machine card: the plan drawer's default driver (S12:196, AN-63). */
  driverId: z.string().nullable(),
});

/** `GET /v1/fuel-tanks/options?farmId` (branch `w5b-fuel`, S12:243; names (inferred), AN-62): balance L × 1000. */
export const fuelTankOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  balanceMilli: z.number().int(),
});

/**
 * `GET /v1/lakes/options?farmId`: live, non-archived lakes of the farm for the water fact. NOT IN BACKEND YET
 * (docs/API_NEEDS.md AN-69; names (inferred)): `/v1/lakes` has no Operator read (PL:42), who completes irrigation.
 */
export const lakeOptionSchema = z.object({ id: z.string(), name: z.string() });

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
  rate: z.number().int().nullable(),
  /** Headcount × rate of this line, qepik; null when masked (prototype line total P:5205, AN-58). */
  total: z.number().int().nullable(),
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
 * Below-norm figures stored at completion (P:15242 `normaAlti`, P:15332-15357; AN-163, inferred): heads (the stored
 * head count, else the crew's), per-head norm and fact, their totals, the shortfall and its whole percent (0 when the
 * norm is 0), all unit × 1000 and the backend's. A legacy flag carries the reason only (P:4620 `detailNormNums`).
 */
const belowNormSchema = z.union([
  z.object({
    reason: z.string(),
    heads: z.number().int(),
    unit: z.string(),
    isHarvest: z.boolean(),
    normPerHeadMilli: z.number().int(),
    actualPerHeadMilli: z.number().int(),
    normTotalMilli: z.number().int(),
    actualTotalMilli: z.number().int(),
    shortfallMilli: z.number().int(),
    shortfallPct: z.number().int(),
    source: z.enum(['MANUAL', 'MEDIAN']),
    sampleCount: z.number().int(),
  }),
  z.object({ reason: z.string() }),
]);

/**
 * Dose deviation stored at completion (P:15242 `dozaKen`, `tankN`; AN-163, inferred): the farm's limit, the tank count
 * (0 = none) and the materials off the norm with the fact and the norm in the norm's unit × 1000 and the signed %.
 */
const doseDeviationSchema = z.object({
  reason: z.string(),
  limitPct: z.number().int(),
  tankCount: z.number().int(),
  items: z.array(
    z.object({
      materialName: z.string(),
      doseUnit: doseUnitSchema.nullable(),
      actualMilli: z.number().int(),
      normMilli: z.number().int(),
      deviationPct: z.number().int(),
    }),
  ),
});

/**
 * One journal line (`Sİ-№`). List and detail share this shape until openapi.json (AN-55); names are (inferred) from
 * the columns in 3.06 (S6:27) except where PLAN-field-work names them.
 */
export const workEntrySchema = z.object({
  id: z.string(),
  planId: z.string(),
  docNo: z.string(),
  businessDate: z.string(),
  farmId: z.string(),
  /** Null = an imported «köhnə qeyd» without a kvartal, shown «—» (owner Q173 a, AN-201). */
  parcelId: z.string().nullable(),
  /** Parcel position snapshot at planning time (`parcel_no`, PF F-r): the label survives a renumber or delete. */
  parcelNo: z.number().int().nullable(),
  taskTypeId: z.string(),
  /**
   * The task type's name when the line was written (R-25, backend vault 3.10-registry.md:73; owner Q249 a, AN-238): a
   * later rename leaves it. Every history reader shows it; the pickers, the unit and the rules go by `taskTypeId`.
   */
  taskName: z.string(),
  /** The task's unit when the line was written (null = observation); read when the task was deleted (AN-280). */
  taskUnit: z.string().nullable(),
  /** Several varieties per line is the prototype's (AN-56); the backend has one `varietyId`. */
  varietyIds: z.array(z.string()),
  rowRanges: z.array(rowRangeSchema).nullable(),
  planText: z.string(),
  fertigation: z.boolean(),
  /** «Məsul şəxs»: a user or an employee of the farm (P:13808-13815); not in the backend (AN-51). */
  responsibleId: z.string().nullable(),
  responsibleName: z.string().nullable(),
  status: workStatusSchema,
  /** Piece pay (AN-53): rate in qepik per unit (null when masked), unit, and the paid split once completed. */
  payMode: payModeSchema,
  pieceRate: z.number().int().nullable(),
  pieceUnit: pieceUnitSchema.nullable(),
  piece: z
    .object({
      mode: z.enum(['CREW', 'EACH']),
      payQuantityMilli: z.number().int(),
      /** Per-worker rows; `amount` (qepik) is the backend's (AN-145, inferred), null when masked or not sent. */
      rows: z.array(
        z.object({
          name: z.string(),
          quantityMilli: z.number().int(),
          amount: z.number().int().nullable().default(null),
        }),
      ),
      /** Rows typed at completion (P:15278 `pieceTreesRows`; AN-145, inferred). */
      rowRanges: z.array(rowRangeSchema).nullable().default(null),
    })
    .nullable(),
  crew: z.array(crewLineSchema),
  staffIds: z.array(z.string()),
  /** Names of the crew categories, the staff and the sorts (`varietyIds`, harvest split) of the line (AN-280). */
  names: recordNamesSchema,
  /** The stored crew text (`w.crew`, P:14185; AN-190): «{name} {n} nəfər» or «{A} + {B} · {n} nəfər», '' with none. */
  crewText: z.string(),
  /** The day-over reason of the plan (P:14185, FW-12); null without a day-over. */
  dayOverReason: z.string().nullable().optional(),
  /** Parcels the same brigade worked that day (the wage is split between them). */
  planLineCount: z.number().int(),
  /** Day wage of the whole brigade and this line's share, qepik; null when masked. */
  wageTotal: z.number().int().nullable(),
  wageShare: z.number().int().nullable(),
  actualMilli: z.number().int().nullable(),
  /**
   * The whole parcel, or the line's rows, in the task's unit × 1000, for the «tam ölçü» fill (P:14697, AN-54); null
   * when the unit has no size (kq, metr) or rows were named for a unit other than rows.
   */
  fullSize: fullSizeSchema.nullable(),
  harvest: z.array(z.object({ varietyId: z.string(), quantityGram: z.number().int() })),
  /** Material spent at completion, by batch (PF F-i); names joined by the backend (inferred, AN-61). */
  materials: z.array(
    z.object({
      materialId: z.string(),
      batchId: z.string(),
      materialName: z.string(),
      unit: z.string(),
      quantityMilli: z.number().int(),
    }),
  ),
  /** Working solution of a spray, litre × 1000 (PF F-k). */
  solutionMilli: z.number().int().nullable(),
  note: z.string().nullable(),
  noMaterialReason: z.string().nullable(),
  belowNorm: belowNormSchema.nullable(),
  doseDeviation: doseDeviationSchema.nullable(),
  /**
   * Harvest before a preparation's waiting time ended (R-30), stored with the reason; `resolved` = the Sahib marked the
   * lot handled, so sales stop warning (P:15123-15132). NOT IN BACKEND YET (AN-72, AN-73).
   */
  phi: z
    .object({
      reason: z.string(),
      materialName: z.string(),
      sprayedOn: z.string(),
      safeFrom: z.string(),
      resolved: z.object({ reason: z.string(), byName: z.string(), at: z.string() }).nullable(),
    })
    .nullable(),
  /** Work done before a spray's re-entry / wash time ended, with the reason; its own flag, not PHI (AN-74, Q33). */
  reEntry: z.object({ kind: reEntryKindSchema, reason: z.string() }).nullable(),
  /** Spray that differed from its linked recommendation, with the reason (AN-75, P:15060 `agDiff`). */
  agronomy: agronomyDiffSchema.extend({ reason: z.string() }).nullable(),
  attendeeIds: z.array(z.string()),
  wageStatus: wageStatusSchema.nullable(),
  /** Finance doc of the wage («MS-079»; AN-145, inferred), null when none or masked. */
  wageDocNo: z.string().nullable().default(null),
  isCapex: z.boolean(),
  assignedById: z.string().nullable(),
  paidById: z.string().nullable(),
  cancelReason: z.string().nullable(),
  createdAt: z.string(),
  /** A journal import line («köhnə qeyd», S3 IM4): completed, no plan, no money, stock or attendance (AN-201). */
  imported: z.boolean().optional(),
  /** An imported line's crew as its file names it, with the head count and no wage (P:9553, owner Q191 a; AN-201). */
  importedCrew: z.object({ name: z.string(), headcount: z.number().int() }).nullable().optional(),
  /**
   * «Səhər yazan» / «Tamamlayan» of the detail (P:15262-15266): who wrote the plan and who completed it, with the
   * server time; null when unknown (legacy, import) or not completed. NOT IN BACKEND YET (AN-162, inferred).
   */
  createdBy: stampSchema.nullable(),
  completedBy: stampSchema.nullable(),
  /**
   * The live finance records the line wrote, wage first, then the driver's (P:15263, P:15269-15270); a cancelled record
   * is left out (owner Q129 a). `amount` (qepik) null when masked; a DRIVER amount is kept (Q27 b). `paidByName` is the
   * payer, else who wrote the record (P:15270). NOT IN BACKEND YET (AN-162, inferred).
   */
  financeRecords: z.array(
    z.object({
      docNo: z.string(),
      kind: z.enum(['WAGE', 'DRIVER']),
      amount: z.number().int().nullable(),
      party: z.string().nullable(),
      paid: z.boolean(),
      paidByName: z.string().nullable(),
      assignedByName: z.string().nullable(),
    }),
  ),
  /** Machine and towed implement of the plan, names joined by the backend (S6:193, AN-62). */
  machineId: z.string().nullable(),
  machineName: z.string().nullable(),
  implementId: z.string().nullable(),
  implementName: z.string().nullable(),
  /** Motor-hours written at completion, hours × 1000 (S12:264). */
  machineHoursMilli: z.number().int().nullable(),
  /** Fuel issues linked to the line (`YN-№`, S12:252); FIFO value in qepik, null when masked (AN-67). */
  fuel: z.array(
    z.object({
      docNo: z.string(),
      tankName: z.string(),
      litresMilli: z.number().int(),
      value: z.number().int().nullable(),
    }),
  ),
  /** Driver of the plan's machine (P:14037); NOT IN BACKEND YET (AN-63), the card holds the only driver in W5. */
  driverId: z.string().nullable(),
  driverName: z.string().nullable(),
  /**
   * Driver pay written at completion as an unpaid labour debt with its own finance doc (R-39, AN-64): hours × hour
   * rate, the day rate once per driver and day, nothing for a monthly driver. Money null when masked; null while
   * pending or without a driver.
   */
  driverPay: z
    .object({
      mode: driverPayModeSchema,
      rate: z.number().int().nullable(),
      hoursMilli: z.number().int().nullable(),
      amount: z.number().int().nullable(),
      financeDocNo: z.string().nullable(),
    })
    .nullable(),
  /**
   * Water fact of an irrigation line (P:4822-4830): the lake (null = «göl yoxdur», tank or canal), its name joined by
   * the backend, and the hours × 1000. Hours only, no m³ (owner N5, Q26). NOT IN BACKEND YET (AN-68).
   */
  water: z
    .object({
      lakeId: z.string().nullable(),
      lakeName: z.string().nullable(),
      hoursMilli: z.number().int(),
    })
    .nullable(),
});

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
  wageTotal: z.number().int().nullable(),
  /** Per parcel line, in request order (largest remainder, S6:73). */
  shares: z.array(z.number().int()).nullable(),
  /** Per daily worker line, in request order: headcount × rate (P:5205, AN-58). */
  lineTotals: z.array(z.number().int()).nullable(),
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
  /** Effective price per unit in qepik (M-l); null when unpriced or masked for the role (§4.5.1). */
  effectivePrice: z.number().int().nullable(),
  unpriced: z.boolean(),
  /** Saplings are spent only by a NEW planting, never by field work (prototype Task 15, M-o). */
  isSeedling: z.boolean(),
  /** Store category (AN-79): fertigation lists and defaults to «gübrə-dərman» (P:14901, P:11030). */
  category: z.enum(['INVENTORY', 'AGROCHEMICAL', 'SEEDLING']).nullable().default(null),
});

/** One material line of the dose check (R-36, PF F-k); the backend picks the check and every figure. */
export const doseRowSchema = z.object({
  materialId: z.string(),
  batchId: z.string(),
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
      batchId: z.string(),
      requestedMilli: z.number().int(),
      availableMilli: z.number().int(),
    }),
  ),
  /** Piece pay of the line (AN-53); null for day-wage lines. Money is null when masked. */
  piece: z
    .object({
      unit: pieceUnitSchema,
      rate: z.number().int().nullable(),
      /** Units paid, × 1000 (fact, trees, or the sum of the per-worker rows). */
      payQuantityMilli: z.number().int(),
      /** What the fact pays for (fact or trees), to compare with the per-worker sum. */
      factQuantityMilli: z.number().int(),
      amount: z.number().int().nullable(),
      headcount: z.number().int(),
      perHead: z.number().int().nullable(),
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
      rowAmounts: z.array(z.number().int().nullable()),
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
      rate: z.number().int().nullable(),
      hoursMilli: z.number().int().nullable(),
      amount: z.number().int().nullable(),
      dayAlreadyCharged: z.boolean(),
    })
    .nullable(),
  /**
   * Harvest before the latest waiting time of a preparation sprayed on the parcel ended (R-30, AN-71, AN-72): the
   * preparation, spray day, PHI days and the safe day. `BLOCK` = the farm refuses such a harvest (423).
   */
  phi: z
    .object({
      materialName: z.string(),
      sprayedOn: z.string(),
      phiDays: z.number().int(),
      safeFrom: z.string(),
      mode: z.enum(['WARN', 'BLOCK']),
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
      hours: z.number().int().nullable(),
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

/** «5» or «1-10»: one row range on a parcel line (prototype P:5232). */
export const ROW_RANGE = /^(\d+)(?:\s*[-–]\s*(\d+))?$/;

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
        fertigation: z.boolean(),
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

export const cancelFormSchema = z.object({
  reason: z.string().trim().min(3, { error: VALIDATION_KEYS.reasonTooShort }),
});

// ---- Attendance (N2, PF F-11, F-s..F-w). Names are (inferred) until openapi.json (AN-0, AN-60). ----

export const attendanceStatusSchema = z.enum(['CONFIRMED', 'PENDING']);

/** Daily crews of an attendance day: unnamed, category + gender + count (PF F-s `crews jsonb`). */
export const attendanceCrewSchema = z.object({
  categoryId: z.string(),
  gender: genderSchema,
  count: z.number().int(),
});

/** `GET /v1/attendance-days`: one (farm, day) record; a re-write is a correction, a past day by non-Sahib = PENDING. */
export const attendanceDaySchema = z.object({
  id: z.string(),
  farmId: z.string(),
  day: z.string(),
  staffIds: z.array(z.string()),
  crews: z.array(attendanceCrewSchema),
  /** Names of the day's staff and crew categories (AN-280). */
  names: recordNamesSchema,
  note: z.string().nullable(),
  status: attendanceStatusSchema,
  updatedByName: z.string(),
  updatedAt: z.string(),
  approvedByName: z.string().nullable(),
  approvedAt: z.string().nullable(),
});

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

/**
 * `GET /v1/work-entries/attendance?farmId&month`: the 3 cards, all derived by the backend (PF F-11). The joins with
 * the attendance days (came, unassigned, idle / over per category) are the prototype's (P:14430-14458) and are not
 * in the built report yet (AN-60).
 */
export const attendanceReportSchema = z.object({
  month: z.string(),
  /** Names of every staff id and category id the report names (AN-280). */
  names: recordNamesSchema,
  staff: z.array(
    z.object({
      staffId: z.string(),
      name: z.string(),
      position: z.string().nullable(),
      /** A driver shows «Sürücü» instead of the position (P:14539, AN-275). */
      isDriver: z.boolean(),
      /**
       * Distinct days with a completed line as attendee or driver (one day with 3 lines = 1 day) and the number of
       * lines, each once per person (owner Q395 a, AN-275).
       */
      workDays: z.number().int(),
      workCount: z.number().int(),
      cameDays: z.number().int(),
      unassignedDays: z.number().int(),
      /** Days of the month with a record: came (attendance) and / or worked (completed line). */
      days: z.array(z.object({ day: z.string(), came: z.boolean(), worked: z.boolean() })),
      entries: z.array(
        z.object({
          id: z.string(),
          /** The line's orchard: under «Bütün bağlar» it names its task and kvartal (AN-151). */
          farmId: z.string(),
          docNo: z.string(),
          businessDate: z.string(),
          taskTypeId: z.string(),
          /** The line's stored task name (R-25, owner Q249 a, AN-238). */
          taskName: z.string(),
          parcelId: z.string().nullable(),
          parcelNo: z.number().int().nullable(),
        }),
      ),
    }),
  ),
  /** Daily crews by category and gender: person-days and earned share (qepik; null when masked). */
  crews: z.array(
    z.object({
      categoryId: z.string(),
      gender: genderSchema.nullable(),
      personDays: z.number().int(),
      earned: z.number().int().nullable(),
    }),
  ),
  days: z.array(
    z.object({
      day: z.string(),
      came: z.object({ staffIds: z.array(z.string()), crews: z.array(crewCountSchema) }).nullable(),
      workedStaffIds: z.array(z.string()),
      workedCrews: z.array(crewCountSchema),
      unassignedStaffIds: z.array(z.string()),
      idle: z.array(categoryGapSchema),
      over: z.array(categoryGapSchema),
    }),
  ),
});

export const attendanceFormSchema = z.object({
  day: z.string().min(1, { error: VALIDATION_KEYS.required }),
  staffIds: z.array(z.string()),
  crews: z.array(
    z.object({
      categoryId: z.string(),
      gender: genderSchema,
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
 * NOT IN BACKEND YET (docs/API_NEEDS.md AN-201): the dry run of `POST /v1/imports/work-entries`, the AN-197 shape: per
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

/** NOT IN BACKEND YET (AN-201): the write: completed entries created, rows stored before skipped (Q160 b). */
export const journalImportResultSchema = z.object({
  created: z.number().int(),
  skipped: z.number().int(),
});
