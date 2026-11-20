import { z } from 'zod';
import { VALIDATION_KEYS } from '@/shared/i18n';
import type { ApiSchemas } from '@/shared/api';

// Contract for /v1/parties (backend 3.10 + PLAN-registry). Field names marked (inferred) are camelCase forms of
// the documented DB columns and must be confirmed against openapi.json (docs/API_NEEDS.md AN-0). Kept in one
// place so it can be swapped for OpenAPI codegen types.

export const partyTypeSchema = z.enum(['CUSTOMER', 'SUPPLIER', 'LANDOWNER']);
export const legalFormSchema = z.enum(['INDIVIDUAL', 'LEGAL']);

export const partySchema = z.object({
  id: z.string(),
  farmId: z.string(),
  type: partyTypeSchema,
  name: z.string(),
  legalForm: legalFormSchema.nullable(), // (inferred) legal_form
  category: z.string().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  taxId: z.string().nullable(), // (inferred) tax_id
  note: z.string().nullable(),
  active: z.boolean(),
  /**
   * NOT IN BACKEND YET (docs/API_NEEDS.md AN-2): signed balance in qepik for this party in this farm,
   * positive = receivable, negative = payable, null = no movements. Only the MSW mock sends it today.
   */
  balance: z.number().int().nullable().optional(),
  /** Where the record came from (owner Q142 a, AN-3): typed in by a user, or a registry import (AR-16). */
  source: z.enum(['USER', 'IMPORT']).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const tallySchema = z.object({ count: z.number().int(), amount: z.number().int() });

/**
 * NOT IN BACKEND YET (docs/API_NEEDS.md AN-3): the related records of one party on its own orchard (owner Q143 a), live
 * records only, sums in qepik. Customers read `sales`, `openCredit`, `paymentsIn`; suppliers and landowners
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
 * NOT IN BACKEND YET (docs/API_NEEDS.md AN-4): what deleting one party would touch (P:9680-9689). `balance` = its
 * ledger balance on its orchard in qepik (null = no movement); `linkedCount` = live records naming it (customers: sales
 * + payments; suppliers and landowners: purchases + expense / capex + payments).
 */
export const partyDeleteImpactSchema = z.object({
  balance: z.number().int().nullable(),
  linkedCount: z.number().int(),
});

/** The import errors a dry-run row can carry (docs/API_NEEDS.md AN-197), each with the raw cell value. */
export const partyImportErrorCodeSchema = z.enum([
  'NAME_SHORT',
  'NAME_LONG',
  'DUPLICATE_IN_FILE',
  'KIND_INVALID',
  'PHONE_INVALID',
  'NAME_TAKEN',
]);

/**
 * NOT IN BACKEND YET (docs/API_NEEDS.md AN-197): the dry run of `POST /v1/imports/parties`. Per mapped row its status,
 * the error (code + raw value) and the values as they would be stored (customers' «Növ» spelled «Fiziki» /
 * «Hüquqi»); the counts and `writable`, the rows «Yaz» writes (0 with any error row: all or nothing, owner Q160 b).
 */
export const partyImportDryRunSchema = z.object({
  rows: z.array(
    z.object({
      line: z.number().int(),
      status: z.enum(['NEW', 'UNCHANGED', 'ERROR']),
      error: z.object({ code: partyImportErrorCodeSchema, value: z.string() }).nullable(),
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

/** NOT IN BACKEND YET (AN-198): the write: new parties created, existing names skipped (owner Q160 b). */
export const partyImportResultSchema = z.object({
  created: z.number().int(),
  skipped: z.number().int(),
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

/** Party form: input shape only. Uniqueness and balance rules are the backend's (422 3.10.5-*). */
export const partyFormSchema = z.object({
  name: z.string().trim().min(NAME_MIN, { error: VALIDATION_KEYS.nameTooShort }).max(NAME_MAX),
  legalForm: z.union([legalFormSchema, z.literal('')]),
  category: z.string().trim(),
  phone: z.string().trim().max(PHONE_MAX).regex(PHONE_PATTERN, { error: VALIDATION_KEYS.phone }),
  address: z.string().trim(),
  taxId: z.string().trim(),
  // Note and address have no length limit (owner rule 19.10, REGISTRY_SPEC.md 2.7).
  note: z.string().trim(),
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
 * «Reyestr › İşçilər» (AN-245): `GET /v1/employees`, the list the person pickers read too. `name` is the first name in
 * the API (3.10-registry.md:27); the row carries the full name in `name` (every cell, toast and dialog) and the parts
 * for the form. `leftOn` only on a switched-off row (:158, owner Q306 b); money null for a role without it (Q27).
 */
export const staffRowSchema = z
  .object({
    id: z.string(),
    farmId: z.string(),
    farmName: z.string(),
    name: z.string(),
    surname: z.string().nullable(),
    gender: z.enum(['MALE', 'FEMALE']),
    position: z.string().nullable(),
    isDriver: z.boolean(),
    payMode: z.enum(['MONTHLY', 'HOURLY', 'DAILY']),
    salary: z.number().int().nullable(),
    payday: z.string().nullable(),
    hourRate: z.number().int().nullable(),
    dayRate: z.number().int().nullable(),
    hiredOn: z.string().nullable(),
    leftOn: z.string().nullable(),
    active: z.boolean(),
    /** Kassa flags (AN-91 / AN-116); absent = not known. */
    canPayOut: z.boolean().optional(),
    canReceive: z.boolean().optional(),
    systemKey: z.null(),
    /** «Əlaqəli qeydlər — canlı» (P:9860-9862, AN-245): live work lines naming the person, the open balance. */
    workEntryCount: z.number().int(),
    balance: z.number().int().nullable(),
    updatedAt: z.string(),
  })
  .transform((row) => ({
    ...row,
    firstName: row.name,
    name: [row.name, row.surname].filter(Boolean).join(' '),
  }));

/**
 * A day-labour category's pay schedule (AN-254): every N days from a start day, or on weekdays (0 = Sunday .. 6, the
 * prototype `cfgPayCat` P:7808-7824); null = the general schedule of «Tənzimləmələr».
 */
export const payScheduleSchema = z
  .discriminatedUnion('mode', [
    z.object({ mode: z.literal('EVERY_N'), everyDays: z.number().int(), startDate: z.string() }),
    z.object({ mode: z.literal('WEEKDAYS'), weekdays: z.array(z.number().int()) }),
  ])
  .nullable();

/**
 * «Reyestr › Günəmuzd kateqoriyaları» (AN-253): `GET /v1/worker-categories`, the list the crew pickers read too. Every
 * row is the orchard's own (owner Q312 a: the backend seeds none); rates in qepik, null for a role without money; the
 * live relations (P:9896-9899).
 */
export const workerCategoryRowSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  farmName: z.string(),
  name: z.string(),
  kind: z.enum(['DAILY', 'MONTHLY']),
  rate: z.number().int().nullable(),
  rateFemale: z.number().int().nullable(),
  schedule: payScheduleSchema,
  active: z.boolean(),
  systemKey: z.null(),
  entryCount: z.number().int(),
  balance: z.number().int().nullable(),
  updatedAt: z.string(),
});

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
 * One variety row of «Reyestr › Sortlar» (AN-218): a row of `GET /v1/varieties?farmId`, the list the planting pickers
 * read (their `name` is the chip name «Golden»); no `farmId` = the «Bütün bağlar» merge by name. A base sort
 * (`systemKey`) may carry its registry name (`fullName` «Golden Delicious», owner Q225 a, planned): the row shows it.
 * `ripen` / `keep` are this orchard's (over the base defaults, `overridden`, Q229 a); `color` is one of the palette or
 * another colour (AN-40). The row's `name` is the shown name, `chipName` the readers' one.
 */
const varietyFields = {
  id: z.string(),
  name: z.string(),
  fullName: z.string().nullable(),
  product: z.object({ id: z.string(), name: z.string() }),
  ripen: z.string().nullable(),
  keep: z.string().nullable(),
  overridden: z.boolean(),
  color: z.string().nullable(),
  systemKey: z.string().nullable(),
  active: z.boolean(),
  updatedAt: z.string(),
};
const asVarietyRow = <T extends { name: string; fullName: string | null }>({
  fullName,
  ...row
}: T) => ({ ...row, name: fullName ?? row.name, chipName: row.name });

export const varietyRowSchema = z.object(varietyFields).transform(asVarietyRow);

/** A created variety (AN-219): `renamedFrom` = the typed name when the backend added «({product})» (Q232 a). */
export const varietyCreatedSchema = z
  .object({ ...varietyFields, renamedFrom: z.string().nullable() })
  .transform(asVarietyRow);

/** «Əkmə qeydləri» of a variety (AN-221): its plantings and their kvartals, by id (P:9879-9881). */
export const varietyUsageSchema = z.object({
  plantings: z.number().int(),
  parcels: z.number().int(),
});

/** 409 DUPLICATE of a variety write (AN-219): `attempted` = the name tried, suffixed when it was (P:16604). */
export const varietyDuplicateSchema = catalogDuplicateSchema.extend({ attempted: z.string() });

/** A task type's group: what the field-work forms ask (P:7615, P:10853; AN-49). */
export const taskGroupSchema = z.enum(['GENERAL', 'IRRIGATION', 'SPRAY_FERT']);

/**
 * One task type row of «Reyestr › Əməliyyatlar» (AN-224): a row of `GET /v1/task-types?farmId`, the list field work
 * reads too (it strips the registry fields); no `farmId` = the «Bütün bağlar» merge by name. `unit` null = an
 * observation task; `needsMaterial` is this orchard's effective value (a «Dərman-gübrə» group always, P:7631);
 * `statusLocked`: a system row that is never switched off (HARVEST, FERTIGATION; owner Q239 a, planned). The hand norm
 * per head and day is this orchard's (`norm`), else another held orchard's (`inheritedNorm`); in the merge each
 * orchard's (`normByFarm`, AN-225). `median` of the last 10 completed lines (AN-226), `entryCount` = non-cancelled work
 * lines, `completedCount` = completed + partial ones (the unit lock, AN-227).
 */
export const taskTypeRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  unit: z.string().nullable(),
  group: taskGroupSchema,
  needsMaterial: z.boolean(),
  systemKey: z.string().nullable(),
  active: z.boolean(),
  updatedAt: z.string(),
  statusLocked: z.boolean(),
  norm: z.number().nullable(),
  inheritedNorm: z.object({ value: z.number(), farmName: z.string() }).nullable(),
  normByFarm: z.array(z.object({ farmName: z.string(), value: z.number() })),
  median: z.object({ value: z.number(), count: z.number().int() }).nullable(),
  entryCount: z.number().int(),
  completedCount: z.number().int(),
});

/** A created task type (AN-224): `createdUnit` = the «+ Yeni vahid» written with it (owner Q247 a). */
export const taskTypeCreatedSchema = taskTypeRowSchema.extend({
  createdUnit: z.object({ name: z.string(), short: z.string() }).nullable(),
});

export const materialCategorySchema = z.enum(['INVENTORY', 'AGROCHEMICAL', 'SEEDLING']);
export const materialDoseUnitSchema = z.enum([
  'ML_PER_100L',
  'G_PER_100L',
  'L_PER_HA',
  'KG_PER_HA',
]);

/**
 * One material row of «Reyestr › Materiallar» (AN-230): a row of `GET /v1/materials/catalog?farmId`, the list the
 * purchase drawer reads (active rows); no `farmId` = the «Bütün bağlar» merge by name. A base row carries its «Səviyyə»
 * (`level`: the land level and a note, P:7117-7119); the category (AN-79), the crop of a seedling, the prep values
 * (AN-72, AN-74; PHI 0 kept, owner Q254 a), the dose (AN-232) and the minimum are in their own units; `stock` = the
 * orchard's records per state and their quantity, unit × 1000 (AN-235).
 */
export const materialRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  unit: z.string(),
  systemKey: z.string().nullable(),
  active: z.boolean(),
  updatedAt: z.string(),
  level: z.object({ scope: z.enum(['ROW', 'PARCEL']), note: z.string().nullable() }).nullable(),
  category: materialCategorySchema,
  crop: z.object({ id: z.string(), name: z.string() }).nullable(),
  phiDays: z.number().nullable(),
  reEntryHandDays: z.number().nullable(),
  reEntryMachineDays: z.number().nullable(),
  washHours: z.number().nullable(),
  dose: z.object({ norm: z.number(), unit: materialDoseUnitSchema }).nullable(),
  minStock: z.number().nullable(),
  stock: z.object({
    batchCount: z.number().int(),
    totalMilli: z.number().int(),
    states: z.object({
      IN_FIELD: z.number().int(),
      IN_STOCK: z.number().int(),
      UNUSABLE: z.number().int(),
    }),
  }),
});

/** A created material (AN-231): `createdUnit` = the «+ Yeni vahid» written with it (owner Q247 a). */
export const materialCreatedSchema = materialRowSchema.extend({
  createdUnit: z.object({ name: z.string(), short: z.string() }).nullable(),
});

/** The tara type a new inventory name looks like (AN-233, owner Q252 a); null = none. */
export const materialPreviewSchema = z.object({ similarTara: z.string().nullable() });

/** 422 on a number field (AN-232, owner Q253 a): the field and the text that did not read. */
export const materialNumberErrorSchema = z.object({
  field: z.enum(['phi', 'reEntryHand', 'reEntryMachine', 'wash', 'doseNorm', 'minStock']),
  raw: z.string(),
});

/** 409 LOCKED `material-category-clears` (AN-234, owner Q257 a): the stored prep values a category change clears. */
export const materialClearsSchema = z.object({
  fields: z.array(z.enum(['phi', 'reEntryHand', 'reEntryMachine', 'wash', 'doseNorm'])),
});

/** 409 DUPLICATE of a task type write: the existing row with its id (the plan drawer picks it, P:16562). */
export const taskTypeDuplicateSchema = z.object({
  existing: z.object({ id: z.string(), name: z.string(), active: z.boolean() }),
});

/** The tips of «Maliyyə kateqoriyaları» (P:7130-7134): «Kanal» is hidden since 12.A (owner Q263 a). */
export const finCategoryKindSchema = z.enum(['INCOME', 'EXPENSE', 'CAPEX']);

/**
 * A finance category row (AN-239): one orchard's (`farmId` null in the «Bütün bağlar» merge); a base row carries its
 * `systemKey`; `statusLocked` = a system-protected row the switch never turns off (owner Q262 a, vault 3.10-registry
 * .md:33).
 */
export const finCategoryRowSchema = z.object({
  id: z.string(),
  farmId: z.string().nullable(),
  name: z.string(),
  kind: finCategoryKindSchema,
  systemKey: z.string().nullable(),
  statusLocked: z.boolean(),
  active: z.boolean(),
  updatedAt: z.string(),
});

/** «Qeydlər» of the detail (AN-243, owner Q269 a): the orchard's live records of the category, amount in qepik. */
export const finCategoryUsageSchema = z.object({
  recordCount: z.number().int(),
  amount: z.number().int(),
});

/** 409 DUPLICATE of a finance category write: the existing row (vault 3.10-registry.md:93, any tip). */
export const finCategoryDuplicateSchema = z.object({
  existing: z.object({
    id: z.string(),
    name: z.string(),
    kind: z.enum(['INCOME', 'EXPENSE', 'CAPEX', 'CHANNEL', 'SYSTEM']),
    active: z.boolean(),
  }),
});
