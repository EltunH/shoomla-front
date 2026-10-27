import { z } from 'zod';
import { VALIDATION_KEYS } from '@/shared/i18n';

// Contract for /v1/farms, /v1/parcels, /v1/products, /v1/lakes (backend 3.03 + PLAN-land; docs/design/LAND_SPEC.md
// section 4). Backend names: Bağ = farm, Kvartal = parcel, Seksiya = section, Cərgə = row. Units: lengths integer cm,
// areas integer m². Names marked (inferred) must be confirmed against openapi.json (docs/API_NEEDS.md AN-0).

export const irrigationSchema = z.enum(['DRIP', 'TANK', 'CANAL']);
export const parcelStatusSchema = z.enum(['ACTIVE', 'ARCHIVED']);
export const tenureTypeSchema = z.enum(['OWNED', 'LEASE', 'SHARE_LEASE', 'SUBLEASE']);
export const leasePaySchema = z.enum(['ANNUAL', 'QUARTERLY']);

export const rowGroupSchema = z.object({
  rowCount: z.number().int(),
  lengthCm: z.number().int(),
  treesPerRow: z.number().int().nullable().optional(),
});

export const parcelSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  productId: z.string(),
  position: z.number().int().nullable(), // (inferred) null after a delete leaves a gap
  rowSpacingCm: z.number().int(),
  treeSpacingCm: z.number().int(),
  rowGroups: z.array(rowGroupSchema),
  sectionLengthsCm: z.array(z.number().int()).nullable(), // (inferred) null = seksiyasız
  sectionGapCm: z.number().int(), // (inferred)
  irrigation: irrigationSchema.nullable(),
  lakeId: z.string().nullable(),
  startPoint: z.string(),
  materialNote: z.string().nullable(), // (inferred)
  status: parcelStatusSchema,
  /** Derived by the backend in SQL (parcel_figures). */
  areaM2: z.number().int(),
  /** Derived: geometric capacity, recorded treesPerRow overriding; NOT planted trees (LAND_SPEC L-5). */
  treeCount: z.number().int(),
  /** NOT IN BACKEND YET (docs/API_NEEDS.md AN-14): total rows; the frontend must not sum rowGroups itself. */
  rowCount: z.number().int(),
  /** NOT IN BACKEND YET (docs/API_NEEDS.md AN-24): tenure type for the list's Mülkiyyət column. */
  tenure: tenureTypeSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** GET /v1/farms/{id}: orchard with backend rollups over its active parcels (PL:47). */
export const farmRollupSchema = z.object({
  id: z.string(),
  name: z.string(),
  parcelCount: z.number().int(),
  areaM2: z.number().int(),
  treeCount: z.number().int(),
});

/** GET /v1/parcels/{id}/rows: one item per row group (`fromRow…toRow`); field names (inferred) beyond those. */
export const parcelRowGroupSchema = z.object({
  fromRow: z.number().int(),
  toRow: z.number().int(),
  lengthCm: z.number().int(),
  treesPerRow: z.number().int(),
  /** true = trees per row recorded by the user, false = geometric estimate. */
  recorded: z.boolean(),
  sections: z.array(
    z.object({ index: z.number().int(), lengthCm: z.number().int(), trees: z.number().int() }),
  ),
});

/** GET /v1/parcels/{id}/history: land audit rows, newest first. (inferred) names. */
export const parcelHistoryEntrySchema = z.object({
  id: z.string(),
  action: z.string(),
  at: z.string(),
  actorName: z.string(),
});

export const productSchema = z.object({ id: z.string(), farmId: z.string(), name: z.string() });
export const lakeSchema = z.object({ id: z.string(), farmId: z.string(), name: z.string() });

// ---- Wizard form: input shape only. R-29, section sums and positions are the backend's rules (422). ----

export const TEXT_MAX = 200; // backend provisional limit for every text (PL:48)
export const ARRAY_MAX = 100; // backend cap for row groups and sections (PL:38)

const toNumber = (value: string) => Number(value.replace(',', '.'));

/** Positive decimal in metres typed with a comma or a point («2,2» = 2.2). Kept as text for the input. */
const metres = z
  .string()
  .trim()
  .min(1, { error: VALIDATION_KEYS.required })
  .refine((value) => toNumber(value) > 0, { error: VALIDATION_KEYS.positiveNumber });

/** Optional metres that may be 0 (the gap between sections). */
const optionalMetres = z
  .string()
  .trim()
  .refine((value) => value === '' || toNumber(value) >= 0, {
    error: VALIDATION_KEYS.nonNegativeNumber,
  });

const wholeNumber = z
  .string()
  .trim()
  .refine((value) => /^\d+$/.test(value) && Number(value) >= 1, {
    error: VALIDATION_KEYS.positiveWhole,
  });

const optionalWholeNumber = z
  .string()
  .trim()
  .refine((value) => value === '' || (/^\d+$/.test(value) && Number(value) >= 1), {
    error: VALIDATION_KEYS.positiveWhole,
  });

export const parcelFormSchema = z
  .object({
    productId: z.string().min(1, { error: VALIDATION_KEYS.required }),
    rowSpacing: metres,
    treeSpacing: metres,
    irrigation: z.union([irrigationSchema, z.literal('')]),
    startPoint: z.string().trim().min(1, { error: VALIDATION_KEYS.startPoint }).max(TEXT_MAX),
    lakeId: z.string(),
    rowGroups: z
      .array(
        z.object({
          rowCount: wholeNumber,
          treesPerRow: optionalWholeNumber,
          length: metres,
        }),
      )
      .min(1)
      .max(ARRAY_MAX),
    hasSections: z.boolean(),
    // Checked only when the parcel is divided (below), so hidden inputs never block saving.
    sections: z.array(z.object({ length: z.string() })).max(ARRAY_MAX),
    sectionGap: optionalMetres,
    materialNote: z.string().trim().max(TEXT_MAX),
    // Tenure (step 1). SUBLEASE awaits owner confirmation (LAND_SPEC L-10): kept only if already stored.
    tenure: tenureTypeSchema,
    ownerPartyId: z.string(),
    leaseFee: optionalMetres, // the same non-negative decimal rule: manat per hectare per year
    leasePay: z.union([leasePaySchema, z.literal('')]),
    contractNo: z.string().trim().max(TEXT_MAX),
    leaseStart: z.string(),
    leaseEnd: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.tenure !== 'OWNED' && values.ownerPartyId === '') {
      ctx.addIssue({ code: 'custom', path: ['ownerPartyId'], message: VALIDATION_KEYS.required });
    }
    if (values.leaseStart && values.leaseEnd && values.leaseStart > values.leaseEnd) {
      ctx.addIssue({ code: 'custom', path: ['leaseEnd'], message: VALIDATION_KEYS.dateOrder });
    }
  })
  .superRefine((values, ctx) => {
    if (!values.hasSections) return;
    values.sections.forEach((section, index) => {
      const result = metres.safeParse(section.length);
      if (result.success) return;
      ctx.addIssue({
        code: 'custom',
        path: ['sections', index, 'length'],
        message: result.error.issues[0]?.message ?? VALIDATION_KEYS.positiveNumber,
      });
    });
  });

// ---- Tenure (backend 3.04 / PLAN-mvp2 W3b; LAND_SPEC 4.3) ----

/** GET /v1/parcels/{id}/tenure. No stored row = OWNED with `updatedAt: null`. */
export const parcelTenureSchema = z.object({
  tenure: tenureTypeSchema,
  ownerPartyId: z.string().nullable(), // (inferred) owner_party_id
  /** qəpik per hectare per year. */
  leaseFee: z.number().int().nullable(),
  leasePay: leasePaySchema.nullable(),
  contractNo: z.string().nullable(),
  leaseStart: z.string().nullable(),
  leaseEnd: z.string().nullable(),
  /** Derived by the backend in the farm time zone (PM:159). */
  remainingDays: z.number().int().nullable().optional(),
  banner: z.enum(['EXPIRING', 'EXPIRED']).nullable().optional(), // (inferred) name
  updatedAt: z.string().nullable(),
});

/** GET /v1/parcels/{id}/lease-schedule: the backend's annual amount (qəpik, half-up). (inferred) names. */
export const leaseScheduleSchema = z.object({
  annualAmount: z.number().int().nullable(),
});
