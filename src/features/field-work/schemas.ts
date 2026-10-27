import { z } from 'zod';
import { VALIDATION_KEYS } from '@/shared/i18n';

// Contract for /v1/work-entries and the registry catalogues it reads (backend 3.06 + PLAN-field-work;
// docs/design/FIELD_WORK_SPEC.md section 4). Request names come from PLAN-field-work; response names marked (inferred)
// must be confirmed against openapi.json (docs/API_NEEDS.md AN-0). Every figure here is computed by the backend.

export const workStatusSchema = z.enum(['PENDING', 'COMPLETED', 'PARTIAL', 'CANCELLED']);
export const genderSchema = z.enum(['MALE', 'FEMALE']);
export const wageStatusSchema = z.enum(['PAID', 'PAYABLE']);
/** Prototype work groups «Adi işlər · Suvarma · Dərman-gübrə» (P:10853); not in the backend (AN-49). */
export const taskGroupSchema = z.enum(['GENERAL', 'IRRIGATION', 'SPRAY_FERT']);

/** GET /v1/task-types: unit null = observation (scouting); systemKey HARVEST = «Məhsul yığımı» (PF F-h). */
export const taskTypeSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  name: z.string(),
  unit: z.string().nullable(),
  needsMaterial: z.boolean(),
  systemKey: z.string().nullable(),
  group: taskGroupSchema,
  active: z.boolean(),
});

/** GET /v1/worker-categories: rates in qepik; null for roles without finance read (PF F-12). */
export const workerCategorySchema = z.object({
  id: z.string(),
  farmId: z.string(),
  name: z.string(),
  kind: z.enum(['DAILY', 'MONTHLY']),
  rate: z.number().int().nullable(),
  rateFemale: z.number().int().nullable(),
  active: z.boolean(),
});

/** GET /v1/employees: monthly staff, name list only for the forms (3.10 note 2). */
export const employeeSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  name: z.string(),
  position: z.string().nullable(),
  active: z.boolean(),
});

const rowRangeSchema = z.object({ fromRow: z.number().int(), toRow: z.number().int() });

export const crewLineSchema = z.object({
  categoryId: z.string(),
  headcount: z.number().int(),
  gender: genderSchema.nullable(),
  /** Qepik per day; null when masked. */
  rate: z.number().int().nullable(),
  /** Headcount × rate of this line, qepik; null when masked (prototype line total P:5205, AN-58). */
  total: z.number().int().nullable(),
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
  parcelId: z.string(),
  /** Parcel position snapshot at planning time (`parcel_no`, PF F-r): the label survives a renumber or delete. */
  parcelNo: z.number().int().nullable(),
  taskTypeId: z.string(),
  /** Several varieties per line is the prototype's (AN-56); the backend has one `varietyId`. */
  varietyIds: z.array(z.string()),
  rowRanges: z.array(rowRangeSchema).nullable(),
  planText: z.string(),
  fertigation: z.boolean(),
  /** «Məsul şəxs»: a user or an employee of the farm (P:13808-13815); not in the backend (AN-51). */
  responsibleId: z.string().nullable(),
  responsibleName: z.string().nullable(),
  status: workStatusSchema,
  crew: z.array(crewLineSchema),
  staffIds: z.array(z.string()),
  /** Parcels the same brigade worked that day (the wage is split between them). */
  planLineCount: z.number().int(),
  /** Day wage of the whole brigade and this line's share, qepik; null when masked. */
  wageTotal: z.number().int().nullable(),
  wageShare: z.number().int().nullable(),
  actualMilli: z.number().int().nullable(),
  harvest: z.array(z.object({ varietyId: z.string(), quantityGram: z.number().int() })),
  note: z.string().nullable(),
  noMaterialReason: z.string().nullable(),
  belowNorm: z.object({ reason: z.string() }).nullable(),
  doseDeviation: z.object({ reason: z.string() }).nullable(),
  attendeeIds: z.array(z.string()),
  wageStatus: wageStatusSchema.nullable(),
  isCapex: z.boolean(),
  assignedById: z.string().nullable(),
  paidById: z.string().nullable(),
  cancelReason: z.string().nullable(),
  createdAt: z.string(),
});

/** POST /v1/work-entries/preview (AN-52): the figures the prototype drawer shows live, computed by the backend. */
export const planPreviewSchema = z.object({
  headcount: z.number().int(),
  wageTotal: z.number().int().nullable(),
  /** Per parcel line, in request order (largest remainder, S6:73). */
  shares: z.array(z.number().int()).nullable(),
  /** Per daily worker line, in request order: headcount × rate (P:5205, AN-58). */
  lineTotals: z.array(z.number().int()).nullable(),
});

/** POST /v1/work-entries/{id}/complete-preview (AN-57): harvest total and the norm check before submit. */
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
});

// ---- Forms: input shape only. Wages, shares, norms and totals are the backend's. ----

/** «2», «2,5», «2.5»: a typed decimal (surrounding spaces ignored). */
export const isDecimal = (value: string) => /^\d+([.,]\d+)?$/.test(value.trim());

/** «5» or «1-10»: one row range on a parcel line (prototype P:5232). */
export const ROW_RANGE = /^(\d+)(?:\s*[-–]\s*(\d+))?$/;

export const planFormSchema = z.object({
  farmId: z.string().min(1, { error: VALIDATION_KEYS.required }),
  date: z.string().min(1, { error: VALIDATION_KEYS.required }),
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
  noMaterial: z.boolean(),
  noMaterialReason: z.string(),
  belowNormReason: z.string(),
  attendeeIds: z.array(z.string()),
  wageStatus: wageStatusSchema,
  isCapex: z.boolean(),
  assignedById: z.string(),
  paidById: z.string(),
  note: z.string(),
});

export const cancelFormSchema = z.object({
  reason: z.string().trim().min(3, { error: VALIDATION_KEYS.reasonTooShort }),
});
