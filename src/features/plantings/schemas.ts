import { z } from 'zod';
import { VALIDATION_KEYS } from '@/shared/i18n';

// Contract for /v1/plantings, /v1/seasons, /v1/varieties (backend 3.05 + PLAN-plantings; docs/design/PLANTINGS_SPEC.md
// section 4). Names marked (inferred) must be confirmed against openapi.json (docs/API_NEEDS.md AN-0).

export const plantingModeSchema = z.enum(['RETROSPECTIVE', 'NEW']);
export const seasonStatusSchema = z.enum(['OPEN', 'CLOSED']);

/** GET /v1/varieties: registry varieties of the orchard (S10:57). */
export const varietySchema = z.object({
  id: z.string(),
  farmId: z.string(),
  productId: z.string(),
  name: z.string(),
  active: z.boolean(),
});

export const rowRangeSchema = z.object({
  fromRow: z.number().int(),
  toRow: z.number().int(),
  /** Recorded trees per row; overrides the geometric estimate everywhere (R-16). */
  treesPerRow: z.number().int().nullable().optional(),
});

export const plantingSchema = z.object({
  id: z.string(),
  parcelId: z.string(),
  varietyId: z.string(),
  /** 1-based; null = the whole row. */
  sectionIndex: z.number().int().nullable(),
  rowRanges: z.array(rowRangeSchema),
  plantDate: z.string(),
  /** Age at purchase, not the current age (PLANTINGS_SPEC P-21). */
  treeAge: z.number().int(),
  lifespanYears: z.number().int().nullable(),
  /** Product default, returned by the backend (PP:77). */
  lifespanDefault: z.number().int().nullable(),
  mode: plantingModeSchema,
  /** Gross trees, derived by the backend (`planting_tree_count`). (inferred) name. */
  treeCount: z.number().int(),
  lostCount: z.number().int(),
  liveCount: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** Loss row on the planting card (S5:37). (inferred) names: lossDate, fromRow, toRow. */
export const plantingLossSchema = z.object({
  id: z.string(),
  plantingId: z.string(),
  qty: z.number().int(),
  reason: z.string(),
  lossDate: z.string(),
  fromRow: z.number().int().nullable(),
  toRow: z.number().int().nullable(),
  createdAt: z.string(),
});

/** GET /v1/plantings/{id}: the planting with its losses (PP:70). */
export const plantingCardSchema = plantingSchema.extend({
  losses: z.array(plantingLossSchema),
});

/** GET /v1/seasons: one season per (orchard, product); endOn null = open (PP:52). */
export const seasonSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  productId: z.string(),
  startOn: z.string(),
  endOn: z.string().nullable(),
  status: seasonStatusSchema,
  updatedAt: z.string(),
});

// ---- Forms: input shape only. R-15 overlap, R-17 dates and live counts are the backend's rules (409 / 422). ----

const isWhole = (value: string) => /^\d+$/.test(value);

const positiveWhole = z
  .string()
  .trim()
  .refine((value) => isWhole(value) && Number(value) >= 1, {
    error: VALIDATION_KEYS.positiveWhole,
  });

const optionalPositiveWhole = z
  .string()
  .trim()
  .refine((value) => value === '' || (isWhole(value) && Number(value) >= 1), {
    error: VALIDATION_KEYS.positiveWhole,
  });

export const plantingFormSchema = z.object({
  parcelId: z.string().min(1, { error: VALIDATION_KEYS.required }),
  /** '' = the whole row, otherwise the 1-based section number. */
  sectionIndex: z.string(),
  /** Picker filter only: the backend derives the product from the variety. */
  productId: z.string(),
  varietyId: z.string().min(1, { error: VALIDATION_KEYS.required }),
  ranges: z
    .array(
      z
        .object({
          fromRow: positiveWhole,
          toRow: positiveWhole,
          treesPerRow: optionalPositiveWhole,
        })
        .refine((range) => Number(range.toRow) >= Number(range.fromRow), {
          path: ['toRow'],
          error: VALIDATION_KEYS.rangeOrder,
        }),
    )
    .min(1),
  plantDate: z.string().min(1, { error: VALIDATION_KEYS.required }),
  treeAge: z
    .string()
    .trim()
    .refine((value) => isWhole(value), { error: VALIDATION_KEYS.nonNegativeWhole }),
  lifespanYears: optionalPositiveWhole,
});

/** «61» or «60-68»: group 1 = first row, group 2 = last row. */
export const ROW_SPAN = /^(\d+)(?:\s*[-–]\s*(\d+))?$/;

export const lossFormSchema = z.object({
  qty: positiveWhole,
  lossDate: z.string().min(1, { error: VALIDATION_KEYS.required }),
  reason: z.string().trim().min(3, { error: VALIDATION_KEYS.reasonTooShort }),
  /** Optional row or range as the prototype takes it: «61» or «60-68» (P:13404). */
  rows: z
    .string()
    .trim()
    .refine((value) => value === '' || ROW_SPAN.test(value), { error: VALIDATION_KEYS.rowSpan })
    .refine(
      (value) => {
        const match = ROW_SPAN.exec(value);
        return !match?.[2] || Number(match[2]) >= Number(match[1]);
      },
      { error: VALIDATION_KEYS.rangeOrder },
    ),
});
