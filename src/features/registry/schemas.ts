import { z } from 'zod';
import { VALIDATION_KEYS } from '@/shared/i18n';
import type { ApiSchemas } from '@/shared/api';

// Contract for /v1/parties: openapi `PartyResponseDTO` (api/openapi.json at 82533ed, BW8c1). The rows carry no
// balance and no source («No balances: they come with finance»): the mock still sends both as BR-30 extras.

export const partyTypeSchema = z.enum(['CUSTOMER', 'SUPPLIER', 'LANDOWNER']);
export const legalFormSchema = z.enum(['INDIVIDUAL', 'LEGAL']);

export const partySchema: z.ZodType<
  ApiSchemas['PartyResponseDTO'] & {
    balance?: number | null | undefined;
    source?: 'USER' | 'IMPORT' | undefined;
  }
> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  name: z.string(),
  type: partyTypeSchema,
  legalForm: legalFormSchema.nullable(),
  category: z.string().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  taxId: z.string().nullable(),
  note: z.string().nullable(),
  active: z.boolean(),
  /**
   * NOT IN BACKEND (BR-30 extension, AN-2; owner Q510 a): signed balance in qepik for this party in this farm, positive
   * = receivable, negative = payable, null = no movements. Only the MSW mock sends it; absent = «—» (Q494 a).
   */
  balance: z.number().int().nullable().optional(),
  /** Where the record came from (owner Q142 a, AN-3; BR-30): typed in by a user, or a registry import (AR-16). */
  source: z.enum(['USER', 'IMPORT']).optional(),
});

const tallySchema = z.object({ count: z.number().int(), amount: z.number().int() });

/**
 * NOT IN BACKEND YET (docs/API_NEEDS.md AN-3, BR-30; its 404 shows «—», owner Q494 a): the related records of one party
 * on its own orchard (owner Q143 a), live records only, sums in qepik. Customers read `sales`, `openCredit`, `paymentsIn`; suppliers and landowners
 * `purchases`, `expenses` (expense + capex), `paymentsOut` (P:9843-9854).
 */
export const partySummarySchema = z.object({
  sales: tallySchema,
  openCredit: z.number().int(),
  paymentsIn: tallySchema,
  purchases: tallySchema,
  expenses: tallySchema,
  paymentsOut: tallySchema,
});

/**
 * NOT IN BACKEND YET (docs/API_NEEDS.md AN-4, BR-25; its 404 asks the plain confirm, owner Q494 a): what deleting one
 * party would touch (P:9680-9689). `balance` = its
 * ledger balance on its orchard in qepik (null = no movement); `linkedCount` = live records naming it (customers: sales
 * + payments; suppliers and landowners: purchases + expense / capex + payments).
 */
export const partyDeleteImpactSchema = z.object({
  balance: z.number().int().nullable(),
  linkedCount: z.number().int(),
});

/**
 * `POST /v1/imports/parties` answer (openapi `ImportResultDTO`): the rows written (on a dry run: the rows it would write)
 * and the lines skipped, a name the farm holds of any type (EXISTS) or an earlier line holds (REPEATED). Lines count in
 * the CSV sent, the header is line 1.
 */
export const partyImportResultSchema: z.ZodType<ApiSchemas['ImportResultDTO']> = z.object({
  dryRun: z.boolean(),
  created: z.number().int(),
  skipped: z.array(
    z.object({
      line: z.number().int(),
      name: z.string(),
      reason: z.enum(['EXISTS', 'REPEATED']),
    }),
  ),
});

/**
 * `details` of the import's 422: `IM-rows` lists every broken row (the column when one is to blame, the reason in
 * English until AN-289), `IM-format` the line where the file stops being the template
 * (BE:src/modules/imports/utils/import.helper.ts:14-35).
 */
export const importRefusalSchema = z.object({
  errors: z.array(
    z.object({ line: z.number().int(), column: z.string().optional(), message: z.string() }),
  ),
});

/**
 * NOT IN BACKEND YET (BR-96, BR-99, BR-101, BR-103; owner Q651 a): a catalogue import's answer, `ImportResultDTO` with one
 * more skip reason: OTHER_FARM, a line whose «Bağ» names another orchard of the organisation.
 */
export const catalogImportResultSchema = z.object({
  dryRun: z.boolean(),
  created: z.number().int(),
  skipped: z.array(
    z.object({
      line: z.number().int(),
      name: z.string(),
      reason: z.enum(['EXISTS', 'REPEATED', 'OTHER_FARM']),
    }),
  ),
});

/**
 * NOT IN BACKEND YET (BR-96): the 422 `IM-rows` of the materials import also names the lines a held name skips, so a
 * refused file lists them DƏYİŞİKSİZ; with their reason (OTHER_FARM: owner Q651 a).
 */
export const materialImportRefusalSchema = importRefusalSchema.extend({
  skipped: z.array(z.object({ line: z.number().int(), reason: z.string().optional() })).default([]),
});

/**
 * NOT IN BACKEND YET (AN-199): the party list file of one tab, built by the backend (name, BOM, quoting, columns,
 * «Mənbə», «Status»), the shape of the export drawer's files (AN-115).
 */
export const partyExportFileSchema = z.object({
  fileName: z.string(),
  content: z.string(),
  rowCount: z.number().int(),
});

/**
 * The party that already holds the name, in the 422 `3.10.5-unique` answer (NOT IN BACKEND YET, AN-278): a same-type
 * hit is selected, another type is a clash (owner Q422 a, P:16525-16531); a switched-off same-type hit is named, not
 * selected (owner Q505 a).
 */
export const partyDuplicateSchema = z.object({
  existing: z.object({
    id: z.string(),
    name: z.string(),
    type: partyTypeSchema,
    active: z.boolean(),
  }),
});

/** Characters the phone field keeps while typing (P:16423); the form schema checks the same set. */
export const PHONE_DROP = /[^\d+\s()-]/g;
const PHONE_PATTERN = /^[\d+\s()-]*$/;
export const NAME_MIN = 2;
export const NAME_MAX = 120;
export const PHONE_MAX = 20;
/** The backend's cap on every party text (openapi `CreatePartyRequestDTO` maxLength 200; owner Q509 a, AN-287 asks
 * more for the note and the address, owner rule 19.10). */
export const PARTY_TEXT_MAX = 200;
const partyText = z.string().trim().max(PARTY_TEXT_MAX, { error: VALIDATION_KEYS.textTooLong });

/** Party form: input shape only. Uniqueness and balance rules are the backend's (422 3.10.5-*). */
export const partyFormSchema = z.object({
  name: z.string().trim().min(NAME_MIN, { error: VALIDATION_KEYS.nameTooShort }).max(NAME_MAX),
  legalForm: z.union([legalFormSchema, z.literal('')]),
  category: partyText,
  phone: z.string().trim().max(PHONE_MAX).regex(PHONE_PATTERN, { error: VALIDATION_KEYS.phone }),
  address: partyText,
  taxId: partyText,
  note: partyText,
});

// Registry catalogue (group RC). NOT IN BACKEND YET: one row shape for every catalogue tab (AN-202), the units
// catalogue (AN-203), the delete impact (AN-204), the detail usage (AN-205), the duplicate rule (AN-206).

/**
 * One unit of «Reyestr › Vahidlər», shared by every orchard (P:7645): openapi `UnitResponseDTO` (BW8b1; the type is the
 * generated one, this is only the response check of the api client). A system row is stored in English with its
 * `systemKey` and shown through the label map (systemLabels.ts, owner Q449 a); «Tip» is display only (vault 3.10:30).
 */
export const unitSchema: z.ZodType<ApiSchemas['UnitResponseDTO']> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  systemKey: z.string().nullable(),
  name: z.string(),
  shortName: z.string(),
  active: z.boolean(),
});

/**
 * One reason of «Reyestr › İtki səbəbləri»: openapi `LossReasonResponseDTO` (BW8b2), a row of one orchard; a system row
 * (`systemKey`, P:7111-7112) is stored in English and shown through the label map (owner Q449 a), switchable but never
 * renamed or deleted; `active` drives the tree-loss list (Q210 a).
 */
export const lossReasonSchema: z.ZodType<ApiSchemas['LossReasonResponseDTO']> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  systemKey: z.string().nullable(),
  name: z.string(),
  active: z.boolean(),
});

/**
 * A product category of «Reyestr › Məhsullar»: openapi `ProductCategoryResponseDTO` (BW8b2), one orchard's row (owner
 * Q223 b): the ten system rows (`systemKey`, shown through the label map) and the orchard's own. The backend row has no
 * `active` (the chips have no switch); the catalogue frame's row needs one, so the parse marks every listed category
 * live.
 */
export const productCategorySchema = z
  .object({
    id: z.string(),
    createdAt: z.string(),
    updatedAt: z.string(),
    farmId: z.string(),
    systemKey: z.string().nullable(),
    name: z.string(),
  } satisfies Record<keyof ApiSchemas['ProductCategoryResponseDTO'], z.ZodType>)
  .transform((row) => ({ ...row, active: true }));

/**
 * One product row of «Reyestr › Məhsullar»: openapi `ProductResponseDTO` (BW8b2), the same list the pickers read (owner
 * Q216 a, Q217 a); category and unit come by id (the tab joins them, Q224 b), a system product (`systemKey`) is stored
 * in English and shown through the label map (Q449 a).
 */
export const productRowSchema: z.ZodType<ApiSchemas['ProductResponseDTO']> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  systemKey: z.string().nullable(),
  name: z.string(),
  categoryId: z.string(),
  unitId: z.string().nullable(),
  lifespanYears: z.number().int().nullable(),
  active: z.boolean(),
});

/** «Əlaqəli qeydlər — canlı» of a product (AN-215): kvartals of that product name in every orchard (P:9906). */
export const productUsageSchema = z.object({ parcels: z.number().int() });

/**
 * The records a catalogue delete leaves with the old name (AN-204): units count stock lines (owner Q205 a, planned).
 * Owner B3 (OWNER-QERARLAR.md:482): records → a warning with the count, then a soft delete; `blocked` only for an open
 * balance: a material's stock or a seedling in a live planting (3.07-materials.md:34, AN-236).
 */
export const catalogDeleteImpactSchema = z.object({
  linkedCount: z.number().int(),
  blocked: z.boolean().optional(),
  /** A material's stock left in its orchard, unit × 1000 (AN-236, owner Q258 a): the block names it. */
  stock: z.object({ milli: z.number().int(), unit: z.string() }).nullable().optional(),
  /** An employee's open balance in qepik (AN-249, 3.10-registry.md:158): the block names it. */
  balance: z.number().int().nullable().optional(),
});

/**
 * «Reyestr › İşçilər»: openapi `EmployeeResponseDTO` (BW8c3), the list the person pickers read too. The money keys are
 * left out for a role without the finance read (null here, «—»). The live relations (`workEntryCount`, `balance`,
 * P:9860-9862) are not in the backend yet (BR-30, BR-25): the mock keeps sending them, a row without them shows «—»
 * (owner Q494 a).
 */
const employeeDtoSchema: z.ZodType<
  ApiSchemas['EmployeeResponseDTO'] & { workEntryCount?: number; balance?: number | null }
> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  name: z.string(),
  surname: z.string().nullable(),
  position: z.string().nullable(),
  salary: z.number().int().nullish(),
  isDriver: z.boolean(),
  payMode: z.enum(['MONTHLY', 'HOURLY', 'DAILY']),
  dayRate: z.number().int().nullish(),
  hourRate: z.number().int().nullish(),
  payday: z.string().nullable(),
  gender: z.enum(['MALE', 'FEMALE']),
  active: z.boolean(),
  leftOn: z.string().nullable(),
  hiredOn: z.string().nullable(),
  payModeSince: z.string().nullish(),
  employmentBreaks: z.array(z.object({ leftOn: z.string(), returnedOn: z.string() })),
  cashPay: z.boolean(),
  cashReceive: z.boolean(),
  workEntryCount: z.number().int().optional(),
  balance: z.number().int().nullable().optional(),
});

/**
 * The staff row as the tab reads it: `name` is the first name in the API (3.10-registry.md:27), the row carries the
 * full name in `name` (every cell, toast and dialog) and the parts for the form; the kassa grants keep the readers'
 * names (`cashPay` → `canPayOut`, `cashReceive` → `canReceive`); `systemKey` null for the catalogue frame. The orchard's
 * name is not in the row: the readers join the session farms by `farmId`.
 */
export const staffRowSchema = employeeDtoSchema.transform(
  ({ salary, dayRate, hourRate, cashPay, cashReceive, ...row }) => ({
    ...row,
    salary: salary ?? null,
    dayRate: dayRate ?? null,
    hourRate: hourRate ?? null,
    canPayOut: cashPay,
    canReceive: cashReceive,
    systemKey: null,
    firstName: row.name,
    name: [row.name, row.surname].filter(Boolean).join(' '),
  }),
);

/**
 * A day-labour category's pay schedule (AN-254; openapi `PayEveryDaysDTO` | `PayWeekdaysDTO`, BW8b4): every N days
 * from a first day, or on weekdays (0 = Sunday .. 6, the prototype `cfgPayCat` P:7808-7824); null = the general
 * schedule of «Tənzimləmələr».
 */
export const payScheduleSchema = z
  .union([
    z.object({ everyDays: z.number().int(), startOn: z.string() }),
    z.object({ weekdays: z.array(z.number().int()) }),
  ])
  .nullable();

/**
 * «Reyestr › Günəmuzd kateqoriyaları» (AN-253): openapi `WorkerCategoryResponseDTO` (BW8b4), the list the crew pickers
 * read too. Every row is the orchard's own (owner Q312 a: the backend seeds none, no `systemKey`); rates in qepik, left
 * out for a role without the finance read. The live relations (`entryCount`, `balance`, P:9896-9899) are not in the
 * backend yet (BR-30, BR-25): the mock keeps sending them, a row without them shows «—» (owner Q494 a).
 */
export const workerCategoryRowSchema: z.ZodType<
  ApiSchemas['WorkerCategoryResponseDTO'] & {
    entryCount?: number;
    balance?: number | null;
    /** The catalogue frame's base-row key: a category never has one (`CatalogRow`). */
    systemKey: null;
  }
> = z
  .object({
    id: z.string(),
    createdAt: z.string(),
    updatedAt: z.string(),
    farmId: z.string(),
    name: z.string(),
    payType: z.enum(['DAILY', 'MONTHLY']),
    rate: z.number().int().nullable().optional(),
    rateFemale: z.number().int().nullable().optional(),
    active: z.boolean(),
    paySchedule: payScheduleSchema,
    entryCount: z.number().int().optional(),
    balance: z.number().int().nullable().optional(),
  })
  .transform((row) => ({ ...row, systemKey: null }));

/** «Əlaqəli qeydlər — canlı» of a unit (AN-205): stock lines of every orchard by name or short (Q205 a, planned). */
export const unitUsageSchema = z.object({ stockLines: z.number().int() });

/** 409 DUPLICATE of a catalogue create / rename (AN-206): the row whose folded name is taken. */
export const catalogDuplicateSchema = z.object({
  existing: z.object({
    id: z.string().optional(),
    name: z.string(),
    active: z.boolean(),
    /** A day-labour category's clash names a category or a person (AN-255, owner Q318 a). */
    kind: z.enum(['CATEGORY', 'PERSON']).optional(),
  }),
});

/**
 * One variety row of «Reyestr › Sortlar»: openapi `VarietyResponseDTO` (BW8b3), the list the planting pickers read
 * too; a base sort (`systemKey`) is stored in English and shown through the label map, its registry name and its chip
 * name (owner Q449 a, Q225 a); ripening is the season, storage two whole months (resolved Q234 b); the product comes by
 * id. `color` is not in the backend yet (BR-34, AN-222): the mock keeps sending it (owner Q494 a). `overridesBase`: a
 * system sort this farm changed (BR-75, owner Q499 b, Q229 a), optional until the backend sends it.
 */
export const varietyRowSchema: z.ZodType<
  ApiSchemas['VarietyResponseDTO'] & { color?: string | null; overridesBase?: boolean }
> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  systemKey: z.string().nullable(),
  name: z.string(),
  productId: z.string(),
  ripening: z.enum(['SUMMER', 'LATE_SUMMER', 'AUTUMN']).nullable(),
  storageMonthsMin: z.number().int().nullable(),
  storageMonthsMax: z.number().int().nullable(),
  active: z.boolean(),
  color: z.string().nullable().optional(),
  overridesBase: z.boolean().optional(),
});

/** «Əkmə qeydləri» of a variety (AN-221): its plantings and their kvartals, by id (P:9879-9881). */
export const varietyUsageSchema = z.object({
  plantings: z.number().int(),
  parcels: z.number().int(),
});

/** A task type's group (openapi `workGroup`, W8 T-8.5a): what the field-work forms ask (P:7615, P:10853; AN-49). */
export const taskGroupSchema = z.enum(['GENERAL', 'WATER', 'CHEMICAL']);

/**
 * One task type row of «Reyestr › Əməliyyatlar»: openapi `TaskTypeResponseDTO` (BW8b4), the list field work reads too
 * (its own schema); `farmId=all` = the «Bütün bağlar» merge. The unit comes by id (null = an observation task);
 * `locked` = a base row that is never switched off (HARVEST; FERTIGATION, always with material: owner decision 3a,
 * 2026-11-30, replaces Q493 a). A
 * base row (`systemKey`) is stored in English and shown through the label map (owner Q449 a). `normMilli` is the
 * orchard's hand norm × 1000 (BR-29, owner Q494 re-decided: optional until the backend sends it); the median and the
 * work-line counts are not in the backend (BR-30): «—» (owner Q494 a). BR-29 also asks (AN-225, P:9950-9951; absent
 * until then): `inheritedNorm`, another orchard's hand norm while this one has none, and on the «Bütün bağlar» row
 * `normByFarm`, each orchard's; `value` in the unit of `normMilli` (× 1000).
 */
const farmNormSchema = z.object({ farmName: z.string(), value: z.number().int() });
export const taskTypeRowSchema: z.ZodType<
  ApiSchemas['TaskTypeResponseDTO'] & {
    normMilli?: number | null;
    inheritedNorm?: z.infer<typeof farmNormSchema> | null;
    normByFarm?: z.infer<typeof farmNormSchema>[];
  }
> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  systemKey: z.string().nullable(),
  name: z.string(),
  unitId: z.string().nullable(),
  needsMaterial: z.boolean(),
  workGroup: taskGroupSchema,
  active: z.boolean(),
  locked: z.boolean(),
  pieceRateE4: z.number().int().nullable().optional(),
  pieceUnit: z.enum(['TASK', 'TREE']).nullable(),
  normMilli: z.number().int().nullable().optional(),
  inheritedNorm: farmNormSchema.nullable().optional(),
  normByFarm: z.array(farmNormSchema).optional(),
});

export const materialDoseUnitSchema = z.enum([
  'ML_PER_100L',
  'G_PER_100L',
  'L_PER_HA',
  'KG_PER_HA',
]);

/** The orchard's records of a material per state and their quantity, unit × 1000 (AN-235): not in the backend (BR-56). */
const materialStockSchema = z.object({
  batchCount: z.number().int(),
  totalMilli: z.number().int(),
  states: z.object({
    IN_FIELD: z.number().int(),
    IN_STOCK: z.number().int(),
    UNUSABLE: z.number().int(),
  }),
});

/**
 * One material row of «Reyestr › Materiallar»: openapi `MaterialResponseDTO` (BW8b5), the list the purchase drawer reads
 * too (its own schema); `farmId=all` = the «Bütün bağlar» merge (AN-5). The unit comes by id; «Gübrə-dərman» is
 * `isPreparation`, «Ting» a `seedlingProductId` (the form's category, AN-79); quantities are thousandths of the unit; a
 * base row (`systemKey`) is stored in English and shown through the label map, its «Səviyyə» too (owner Q449 a). The
 * stock relations are not in the backend (BR-56): the mock keeps sending `stock`, a row without it shows «—» (owner
 * Q494 a).
 */
export const materialRowSchema: z.ZodType<
  ApiSchemas['MaterialResponseDTO'] & { stock?: z.infer<typeof materialStockSchema> }
> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  systemKey: z.string().nullable(),
  name: z.string(),
  unitId: z.string(),
  minQuantityMilli: z.number().int().nullable(),
  isPreparation: z.boolean(),
  phiDays: z.number().int().nullable(),
  activeIngredient: z.string().nullable(),
  doseNormMilli: z.number().int().nullable(),
  doseUnit: materialDoseUnitSchema.nullable(),
  reiHandDays: z.number().int().nullable(),
  reiMachineDays: z.number().int().nullable(),
  washHours: z.number().int().nullable(),
  seedlingProductId: z.string().nullable(),
  active: z.boolean(),
  stock: materialStockSchema.optional(),
});

/** The tara type a new inventory name looks like (AN-233, owner Q252 a: a warning only); null = none. */
export const materialPreviewSchema = z.object({ similarTara: z.string().nullable() });

/**
 * The details of a task type's 422 `3.10.5-unique`: the existing row with its id (the plan drawer picks it, P:16562).
 * The backend sends none yet (BR-26): without them the field error names the typed text.
 */
export const taskTypeDuplicateSchema = z.object({
  existing: z.object({ id: z.string(), name: z.string(), active: z.boolean() }),
});

/** The tips of «Maliyyə kateqoriyaları» (P:7130-7134): «Kanal» is hidden since 12.A (owner Q263 a). */
export const finCategoryKindSchema = z.enum(['INCOME', 'EXPENSE', 'CAPEX']);

/**
 * A finance category row: openapi `FinCategoryResponseDTO` (BW8b3), one orchard's; a base row carries its `systemKey`
 * (stored in English, shown through the label map, owner Q449 a); `locked` = a system row the switch never turns off
 * (owner Q262 a; BE registry.constant.ts:57-60).
 */
export const finCategoryRowSchema: z.ZodType<ApiSchemas['FinCategoryResponseDTO']> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  systemKey: z.string().nullable(),
  name: z.string(),
  type: z.enum(['INCOME', 'EXPENSE', 'CAPEX', 'CHANNEL']),
  active: z.boolean(),
  locked: z.boolean(),
  machineCostClass: z.enum(['FUEL', 'REPAIR']).nullable(),
});

/** «Qeydlər» of the detail (AN-243, owner Q269 a): the orchard's live records of the category, amount in qepik. */
export const finCategoryUsageSchema = z.object({
  recordCount: z.number().int(),
  amount: z.number().int(),
});

/**
 * 422 `3.10.5-unique` of a finance category write: the existing row (vault 3.10-registry.md:93, any tip); `kind` is the
 * row's `type` (FF-b-2: the backend has no SYSTEM type).
 */
export const finCategoryDuplicateSchema = z.object({
  existing: z.object({
    id: z.string(),
    name: z.string(),
    kind: z.enum(['INCOME', 'EXPENSE', 'CAPEX', 'CHANNEL']),
    active: z.boolean(),
  }),
});
