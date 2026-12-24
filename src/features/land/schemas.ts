import { z } from 'zod';
import { pageMetaSchema, type ApiSchemas } from '@/shared/api';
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
  /**
   * AN-280, owner Q450 a: the product's name when the parcel was written (R-25);
   * a deleted product is no longer listed, so the readers show this one after a delete; while the product is listed they
   * show its current name (owner Q463 b). (inferred)
   */
  productName: z.string().nullable().optional(),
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
  /**
   * The planted live trees (plantings minus losses and moves, P:7979-7981; AN-274).
   */
  liveTreeCount: z.number().int().optional(),
  /**
   * NOT IN BACKEND YET (request R-2 of slice B1): the live trees are under the capacity (live < round(capacity × 0.98),
   * P:10680; owner Q394 b shows «tutum ≈N» then).
   */
  isBelowCapacity: z.boolean().optional(),
  /** Total rows (AN-14); the frontend must not sum rowGroups itself. */
  rowCount: z.number().int(),
  /**
   * NOT IN BACKEND YET (request R-2 of slice B1; AN-138): the longest row, cm (prototype `rowLenOf`, P:7226); absent =
   * «—» (owner Q494 a).
   */
  rowLengthCm: z.number().int().optional(),
  /**
   * AN-153: sections each row group's length spans (`clipSegs`, P:7231), in
   * `rowGroups` order; null without sections.
   */
  groupSectionCounts: z.array(z.number().int()).nullable().default(null),
  /** Tenure type for the list's Mülkiyyət column (AN-24); left out without the land read. */
  tenure: tenureTypeSchema.optional(),
  /**
   * AN-41: list only, names of the sorts that still have live trees, in planting
   * record order (creation order; owner Q101 open, default a), each once (prototype `kvSortsL`, P:10595). (inferred)
   */
  liveVarieties: z.array(z.string()).optional(),
  /** BR-22: the system key of each `liveVarieties` name (same order), null for a user sort (FF-b-4). */
  liveVarietySystemKeys: z.array(z.string().nullable()).optional(),
  /**
   * AN-19, AN-40: list only, the variety band: runs of rows of one sort colour in
   * row order, `color` null = no planting (P:10869-10871). (inferred)
   */
  varietyBand: z
    .array(
      z.object({
        fromRow: z.number().int(),
        toRow: z.number().int(),
        color: z.string().nullable(),
      }),
    )
    .optional(),
  /**
   * Single parcel read only. `densityPerHa` (trees per ha from the spacings, null when a spacing is 0, AN-127) is NOT IN
   * BACKEND YET (request R-2 of slice B1; only the preview has it), absent = «—». The first productive year, the Sahib's override or the earliest planting year + 2, null
   * without a planting (AN-44); the names of the lakes that water the parcel, archived ones left out (AN-180). «Bu
   * sezon su» is the irrigation read `seasonWaterSchema` (backend `cdf4568`, C 2.11).
   */
  densityPerHa: z.number().int().nullable().optional(),
  /** AN-17: when, by whom and why an archived parcel was archived (P:865-866). */
  archivedAt: z.string().nullish(),
  archivedBy: z.string().nullish(),
  archiveReason: z.string().nullish(),
  matureFrom: z.number().int().nullable().optional(),
  waterSources: z.array(z.string()).optional(),
  /** AN-132: who created the parcel; null for old records. (inferred) */
  createdBy: z.object({ name: z.string(), at: z.string() }).nullish(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** GET /v1/farms/{id}: openapi `FarmResponseDTO` (rollups over the active parcels). */
export const farmRollupSchema: z.ZodType<ApiSchemas['FarmResponseDTO']> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  name: z.string(),
  location: z.string().nullable(),
  status: z.enum(['ACTIVE', 'ARCHIVED']),
  parcelCount: z.number().int(),
  areaM2: z.number().int(),
  treeCount: z.number().int(),
  /** Planted live trees of the active parcels (AN-13, AN-274). */
  liveTreeCount: z.number().int(),
  /** The active area by tenure, m²; the two add up to `areaM2`. */
  ownedAreaM2: z.number().int(),
  leasedAreaM2: z.number().int(),
});

/**
 * GET /v1/parcels/groups?farmId= - totals of the active parcels per
 * fruit group, over every parcel of the group (not one page); same RBAC as the parcel list (owner LND-27). (inferred)
 */
export const parcelGroupTotalsSchema = z.object({
  productId: z.string(),
  parcelCount: z.number().int(),
  areaM2: z.number().int(),
  treeCount: z.number().int(),
  /** Planted live trees of the group (AN-274). */
  liveTreeCount: z.number().int(),
});

/**
 * `GET /v1/parcels/variety-finder?farmId&variety`, the land sort
 * finder. `varieties`: the live sorts of every parcel of the orchard (archived included), first-seen order, one per
 * name; `hits` (`[]` without `variety`): one item per parcel whose rows hold the sort, `rows` merged runs ascending,
 * `rowCount` the number of rows (never summed by the app). (inferred)
 */
export const varietyFinderSchema = z.object({
  varieties: z.array(z.object({ name: z.string(), color: z.string().nullable() })),
  hits: z.array(
    z.object({
      parcelId: z.string(),
      farmId: z.string(),
      productId: z.string(),
      position: z.number().int().nullable(),
      status: parcelStatusSchema,
      rows: z.array(z.object({ fromRow: z.number().int(), toRow: z.number().int() })),
      rowCount: z.number().int(),
    }),
  ),
});

/** GET /v1/parcels/{id}/rows: one item per row group (`fromRow…toRow`). */
export const parcelRowGroupSchema = z.object({
  fromRow: z.number().int(),
  toRow: z.number().int(),
  lengthCm: z.number().int(),
  /** The length with the gaps between the sections: what the area counts. */
  landLengthCm: z.number().int(),
  treesPerRow: z.number().int(),
  /** true = trees per row recorded by the user, false = geometric estimate. */
  recorded: z.boolean(),
  sections: z.array(
    z.object({ index: z.number().int(), lengthCm: z.number().int(), trees: z.number().int() }),
  ),
});

/**
 * GET /v1/parcels/{id}/row-list (AN-19, inferred, mocked): the rows card «Cərgələr → sort» one line per row, the
 * empty-row count of the banner and the sections no planting touches. Every figure and state is the backend's.
 */
export const parcelRowListSchema = z.object({
  emptyRowCount: z.number().int(),
  emptySections: z.array(z.number().int()),
  rows: z.array(
    z.object({
      row: z.number().int(),
      lengthCm: z.number().int(),
      /** EMPTY: no planting touches the row; CLEARED: planted, every tree lost. */
      state: z.enum(['PLANTED', 'EMPTY', 'CLEARED']),
      varieties: z.array(z.object({ name: z.string(), color: z.string().nullable() })),
      /** The sorts a CLEARED row had. */
      previous: z.array(z.string()),
      liveTrees: z.number().int(),
      capacity: z.number().int(),
      lossTotal: z.number().int(),
    }),
  ),
});

const rowVarietySchema = z.object({
  name: z.string(),
  color: z.string().nullable(),
  trees: z.number().int(),
});

/**
 * GET /v1/parcels/{id}/rows/{n} (AN-188, inferred, mocked): the row card «Cərgə N». Live trees after losses and
 * whether the figure is a geometric estimate, the row's capacity, length, the sections the row reaches (null without
 * sections) with their live sorts, and the sort split. Every figure is the backend's.
 */
export const parcelRowDetailSchema = z.object({
  row: z.number().int(),
  lengthCm: z.number().int(),
  trees: z.number().int(),
  approximate: z.boolean(),
  /** false: no planting touches the row; the card shows the capacity instead. */
  planted: z.boolean(),
  capacity: z.number().int(),
  sections: z
    .array(
      z.object({
        index: z.number().int(),
        lengthCm: z.number().int(),
        trees: z.number().int(),
        approximate: z.boolean(),
        capacity: z.number().int(),
        varieties: z.array(rowVarietySchema),
      }),
    )
    .nullable(),
  split: z.array(rowVarietySchema),
  /**
   * «İTKİ TARİXÇƏSİ» (P:716-727, P:10750-10758): the losses of this kvartal's plantings whose rows cover the row, in
   * record order, moves included (AN-36). The planting loss shape (S5:37) plus the sort name and the recorder.
   */
  losses: z.array(
    z.object({
      id: z.string(),
      plantingId: z.string(),
      varietyName: z.string(),
      qty: z.number().int(),
      reason: z.string(),
      lossDate: z.string(),
      fromRow: z.number().int().nullable(),
      toRow: z.number().int().nullable(),
      filledByPlantingId: z.string().nullable(),
      filledOn: z.string().nullable(),
      movedToParcelId: z.string().nullable(),
      /** The recorder's name; null when the backend has none. */
      who: z.string().nullable(),
      createdAt: z.string(),
    }),
  ),
});

/**
 * GET /v1/parcels/{id}/links (AN-17, inferred, mocked): the records that keep a kvartal from a hard delete (P:13225-13229).
 * All zero: «Sil» deletes; else it archives with a reason. A DELETE that meets a record linked since is a 409 rule
 * `3.3.5-linked` with the same counts.
 */
export const parcelLinksSchema = z.object({
  plantings: z.number().int(),
  workEntries: z.number().int(),
  materials: z.number().int(),
  financeRecords: z.number().int(),
});

/** Land audit row (backend `parcel_history`, inferred names): the structure events of the AN-183 timeline. */
export const parcelHistoryEntrySchema = z.object({
  id: z.string(),
  action: z.string(),
  at: z.string(),
  actorName: z.string(),
  /** NOT IN BACKEND YET (docs/API_NEEDS.md AN-133): the change summary («20 cərgə · 0,66 ha · seksiyasız»). */
  note: z.string().nullish(),
});

/** Filter of the kvartal timeline (AN-183): every event, field work, plantings with their losses, structure. */
export const timelineGroupSchema = z.enum(['ALL', 'FIELD_WORK', 'PLANTING', 'STRUCTURE']);

const timelineBase = {
  id: z.string(),
  /** ISO date, or a timestamp for land audit rows. */
  date: z.string(),
  who: z.string().nullable(),
};
const timelineRows = z.array(z.object({ fromRow: z.number().int(), toRow: z.number().int() }));

/**
 * One event of `GET /v1/parcels/{id}/timeline` (AN-183). The
 * backend builds, orders and counts the events; the app formats them (P:10724-10732).
 */
export const timelineItemSchema = z.discriminatedUnion('kind', [
  z.object({
    ...timelineBase,
    kind: z.enum(['STRUCTURE_CREATED', 'STRUCTURE_UPDATED']),
    /** AN-133 change note, Azerbaijani and English. */
    note: z.string().nullable(),
    noteEn: z.string().nullish(),
  }),
  z.object({
    ...timelineBase,
    kind: z.literal('PLANTING'),
    varietyName: z.string(),
    rows: timelineRows,
    /** Trees of the ranges with a typed count; null = none typed. */
    typedTrees: z.number().int().nullable(),
  }),
  z.object({
    ...timelineBase,
    kind: z.literal('LOSS'),
    varietyName: z.string(),
    quantity: z.number().int(),
    fromRow: z.number().int().nullable(),
    toRow: z.number().int().nullable(),
    reason: z.string().nullable(),
    refilledOn: z.string().nullable(),
  }),
  z.object({
    ...timelineBase,
    kind: z.literal('FIELD_WORK'),
    docNo: z.string(),
    workType: z.string(),
    status: z.enum(['PENDING', 'COMPLETED', 'PARTIAL', 'CANCELLED']),
    isHarvest: z.boolean(),
    /** Actual of a completed line, unit × 1000 in `unit`. */
    actualMilli: z.number().int().nullable(),
    unit: z.string().nullable(),
    planText: z.string().nullable(),
    /** Harvest split by sort of a completed harvest line (P:15238). */
    harvest: z.array(z.object({ varietyName: z.string(), quantityGram: z.number().int() })),
    /** Fact note and «Materialsız tamamla» reason of a completed line (P:15232-15233). */
    note: z.string().nullable(),
    noMaterialReason: z.string().nullable(),
    /** The entry's stored crew text (`w.crew`, P:10730-10732; AN-190), '' with none. */
    crewText: z.string(),
    crewTextEn: z.string().optional(),
    materials: z.array(
      z.object({ name: z.string(), quantityMilli: z.number().int(), unit: z.string() }),
    ),
  }),
]);

export const parcelTimelineSchema = z.object({
  /** Over every event of the kvartal, whatever the filter. */
  counts: z.object({
    all: z.number().int(),
    fieldWork: z.number().int(),
    planting: z.number().int(),
    structure: z.number().int(),
  }),
  items: z.array(timelineItemSchema),
  meta: pageMetaSchema,
});

/** A product of `GET /v1/products` (the fields the land and plantings readers use of openapi `ProductResponseDTO`). */
export const productSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  /** A system product, stored in English: the readers show its label (owner Q449 a, BW8b2). */
  systemKey: z.string().nullable(),
  name: z.string(),
  /** Default productive life in years (PLANTINGS_SPEC 6 `GET /v1/products`); null = none set. */
  lifespanYears: z.number().int().nullable(),
  /**
   * AN-136, AN-214: switched off in «Reyestr › Məhsullar». A picker leaves it
   * out (P:7957-7959); a record that holds it keeps its name.
   */
  active: z.boolean(),
});
/** `LakeResponseDTO` (BW8e4); `active` false = kept for history, offered to no new parcel (R-25). */
const lakeSourceSchema = z.enum(['CANAL', 'WELL', 'RAIN', 'PUMP_FROM_LAKE']);
export const lakeSchema: z.ZodType<ApiSchemas['LakeResponseDTO']> = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  name: z.string(),
  capacity: z.string().nullable(),
  /** Water source text, e.g. «Kanal / çay» (AN-131). */
  source: z.string().nullable(),
  status: z.enum(['PLANNED', 'UNDER_CONSTRUCTION', 'ACTIVE']),
  active: z.boolean(),
  // W12 lake card (backend `cdf4568`, C 2.10): parsed, not shown yet (the irrigation module's «Göllər»).
  volumeMilli: z.number().int().nullable(),
  dimensions: z
    .object({ widthCm: z.number(), lengthCm: z.number(), depthCm: z.number() })
    .nullable(),
  note: z.string().nullable(),
  archiveReason: z.string().nullable(),
  archivedAt: z.string().nullable(),
  archivedById: z.string().nullable(),
  /**
   * The kinds of «Necə dolur» (P:3623, P:10311), in the order chosen; the irrigation module's lake card and form (IR3).
   * Empty: the free `source` text stands for them.
   */
  sources: z.array(lakeSourceSchema),
});

/**
 * «Bu sezon su»: `GET /v1/irrigation/parcels/{parcelId}/season-water?farmId` (openapi `SeasonWaterDTO`, land read): the
 * water facts since the open season of the parcel's product began; no open season = `seasonStartOn` null and zeros.
 */
export const seasonWaterSchema = z.object({
  seasonStartOn: z.string().nullable(),
  count: z.number().int(),
  hoursMilli: z.number().int(),
}) satisfies z.ZodType<ApiSchemas['SeasonWaterDTO']>;

// ---- Wizard preview: POST /v1/parcels/preview (AN-15, AN-127, AN-128). ----
// Every figure the wizard shows while typing comes from here; the frontend only formats it. Names (inferred).

export const materialUnitSchema = z.enum(['PIECE', 'METRE', 'KG', 'LITRE', 'SET']);

const trellisIntervalPreviewSchema = z.object({
  /** null = the interval is outside the rows or overlaps another one (it is not counted). */
  totalMilli: z.number().int().nullable(),
});

const trellisLinePreviewSchema = z.object({
  key: z.string(),
  name: z.string(),
  nameEn: z.string().optional(),
  unit: materialUnitSchema,
  isOn: z.boolean(),
  /** Norm quantity for the whole group, the input's value until the user types another. */
  normQuantityMilli: z.number().int(),
  /** Norm per row, the placeholder of an interval's per-row input. */
  normPerRowMilli: z.number().int(),
  /** Quantity counted in the totals (typed, norm or the intervals' sum). */
  quantityMilli: z.number().int(),
  /** «≈ N /cərgə»; null while the line is split into intervals. */
  perRowMilli: z.number().int().nullable(),
  intervals: z.array(trellisIntervalPreviewSchema),
  intervalsValid: z.boolean(),
});

const trellisCustomPreviewSchema = z.object({
  totalMilli: z.number().int(),
  /** Rows the line covers; null when its quantity is empty. */
  rowCount: z.number().int().nullable(),
  rowsValid: z.boolean(),
  intervals: z.array(trellisIntervalPreviewSchema),
  intervalsValid: z.boolean(),
});

export const trellisPreviewSchema = z.object({
  groups: z.array(
    z.object({
      rowCount: z.number().int(),
      lengthCm: z.number().int(),
      fromRow: z.number().int(),
      toRow: z.number().int(),
      lines: z.array(trellisLinePreviewSchema),
    }),
  ),
  custom: z.array(trellisCustomPreviewSchema),
  totals: z.array(
    z.object({
      name: z.string(),
      nameEn: z.string().optional(),
      unit: materialUnitSchema,
      quantityMilli: z.number().int(),
    }),
  ),
  /** false = an interval or a custom row range is wrong; the create is refused. */
  isValid: z.boolean(),
});

export const parcelPreviewSchema = z.object({
  /** Position the new parcel gets in its fruit group (the edited parcel's own position on edit). */
  position: z.number().int().nullable(),
  /** Positions offered on create: 1..positionCount, the last one = append. */
  positionCount: z.number().int(),
  /** Trees per hectare from the spacing (LAND_SPEC L-32); null until both spacings are set. AN-127. */
  densityPerHa: z.number().int().nullable(),
  rowCount: z.number().int(),
  areaM2: z.number().int(),
  treeCount: z.number().int(),
  longestRowCm: z.number().int(),
  groups: z.array(
    z.object({
      /** null while the group has no row count. */
      fromRow: z.number().int().nullable(),
      toRow: z.number().int().nullable(),
      /** «≈ N ağac/cərgə»: typed or estimated from the length. */
      treesPerRow: z.number().int(),
      /** Trees per row × tree spacing: the length used when none is typed (AN-21). */
      autoLengthCm: z.number().int().nullable(),
      /** R-29: the typed length is shorter than the trees need (the minimum is `autoLengthCm`). */
      isTooShort: z.boolean(),
      /** The auto length is unusually long (trees typed as a total, not per row). */
      isLongAuto: z.boolean(),
    }),
  ),
  sections: z.object({
    sumCm: z.number().int(),
    /** Rule 3.3.5: the sections add up to the longest row (true when the parcel is not divided). */
    isValid: z.boolean(),
    /** «Avtomatik böl»: the longest row cut into ~105 m sections. */
    autoCm: z.array(z.number().int()),
    split: z.array(
      z.object({
        rowCount: z.number().int(),
        lengthCm: z.number().int(),
        piecesCm: z.array(z.number().int()),
      }),
    ),
  }),
  trellis: trellisPreviewSchema.nullable(),
});

const rowSpanSchema = z.object({ fromRow: z.number().int(), toRow: z.number().int() });

/**
 * 423 LOCKED rule R-19 `details` of a parcel edit that reaches its plantings (BE
 * src/modules/plantings/utils/parcel-impact.helper.ts:20-31, the openapi PATCH description; error details have no DTO).
 * `blocks` cannot be confirmed: another fruit while plantings stand, a section planting whose section is gone or no
 * longer reached, rows cut off a planting a loss is tied to. `clips`: the rows fewer rows cut off each planting and what
 * it keeps (nothing kept = the planting goes), confirmed with `applyImpact: true` (owner §12 B7, Q525 a).
 */
export const parcelImpactSchema = z.object({
  blocks: z.array(
    z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('PRODUCT'), plantingCount: z.number().int() }),
      z.object({
        kind: z.literal('SECTION'),
        plantingId: z.string(),
        rows: z.array(rowSpanSchema),
      }),
      z.object({
        kind: z.literal('ANCHORED'),
        plantingId: z.string(),
        rows: z.array(rowSpanSchema),
      }),
    ]),
  ),
  clips: z.array(
    z.object({
      plantingId: z.string(),
      cut: z.array(rowSpanSchema),
      keep: z.array(rowSpanSchema.extend({ treesPerRow: z.number().int().optional() })),
    }),
  ),
});

// ---- Wizard form: input shape only. R-29, section sums and positions are the backend's rules (422). ----

export const TEXT_MAX = 200; // backend provisional limit for every text (PL:48)
export const ARRAY_MAX = 100; // backend cap for row groups and sections (PL:38)
/**
 * The backend's size limits (`PARCEL_LIMIT`, `TENURE_LIMIT`, `TRELLIS_LIMIT`), in the units typed. `rows` is also the cap
 * of a kvartal's groups together (backend branch `final-fix-b`).
 */
export const PARCEL_LIMIT = {
  rows: 10_000,
  treesPerRow: 100_000,
  lengthM: 10_000,
  spacingM: 100,
  leaseFee: 450_000,
  perRowCount: 100,
  customRowsText: 50,
} as const;

/** Digits with one optional decimal comma or point («2,2», «15», «0.5»): no sign, exponent, hex or «Infinity». */
const DECIMAL_TEXT = /^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;

/** A typed decimal («2,2» = 2.2); NaN for any other text (owner OQ-19 a). */
export const parseDecimal = (text: string) => {
  const trimmed = text.trim();
  return DECIMAL_TEXT.test(trimmed) ? Number(trimmed.replace(',', '.')) : Number.NaN;
};

/** Typed metres hold at least one whole centimetre. */
const isPositiveMetres = (value: string) => Math.round(parseDecimal(value) * 100) >= 1;
const isUpTo = (max: number) => (value: string) => !(parseDecimal(value) > max);

/** Positive decimal in metres typed with a comma or a point («2,2» = 2.2). Kept as text for the input. */
const metres = (max: number) =>
  z
    .string()
    .trim()
    .min(1, { error: VALIDATION_KEYS.required })
    .refine(isPositiveMetres, { error: VALIDATION_KEYS.positiveNumber })
    .refine(isUpTo(max), { error: VALIDATION_KEYS.overLimit });

/** An optional decimal that may be 0 (the gap between sections, the lease figures). */
const optionalDecimal = (max = Infinity) =>
  z
    .string()
    .trim()
    .refine((value) => value === '' || parseDecimal(value) >= 0, {
      error: VALIDATION_KEYS.nonNegativeNumber,
    })
    .refine(isUpTo(max), { error: VALIDATION_KEYS.overLimit });

/** Optional metres above 0 (a row length left empty is derived by the backend, AN-21). */
const optionalPositiveMetres = z
  .string()
  .trim()
  .refine((value) => value === '' || isPositiveMetres(value), {
    error: VALIDATION_KEYS.positiveNumber,
  })
  .refine(isUpTo(PARCEL_LIMIT.lengthM), { error: VALIDATION_KEYS.overLimit });

const optionalWholeNumber = (max: number) =>
  z
    .string()
    .trim()
    .refine((value) => value === '' || (/^\d+$/.test(value) && Number(value) >= 1), {
      error: VALIDATION_KEYS.positiveWhole,
    })
    .refine(isUpTo(max), { error: VALIDATION_KEYS.overLimit });

/** A row group the user has not started; it is left out of the parcel (prototype drops it, P:12941). */
export const isEmptyGroup = (group: { rowCount: string; treesPerRow: string; length: string }) =>
  group.rowCount.trim() === '' && group.treesPerRow.trim() === '' && group.length.trim() === '';

export const parcelFormSchema = z
  .object({
    /** Create picks the orchard in the wizard (P:5381); edit keeps the parcel's. */
    farmId: z.string().min(1, { error: VALIDATION_KEYS.required }),
    productId: z.string().min(1, { error: VALIDATION_KEYS.required }),
    /** Position in the fruit group on create; '' = append (P:5442). */
    position: z.string(),
    rowSpacing: metres(PARCEL_LIMIT.spacingM),
    treeSpacing: metres(PARCEL_LIMIT.spacingM),
    irrigation: z.union([irrigationSchema, z.literal('')]),
    startPoint: z.string().trim().min(1, { error: VALIDATION_KEYS.startPoint }).max(TEXT_MAX),
    lakeId: z.string(),
    rowGroups: z
      .array(
        z.object({
          rowCount: optionalWholeNumber(PARCEL_LIMIT.rows),
          treesPerRow: optionalWholeNumber(PARCEL_LIMIT.treesPerRow),
          length: optionalPositiveMetres,
        }),
      )
      .min(1)
      .max(ARRAY_MAX),
    hasSections: z.boolean(),
    // Checked only when the parcel is divided (below), so hidden inputs never block saving.
    sections: z.array(z.object({ length: z.string() })).max(ARRAY_MAX),
    sectionGap: optionalDecimal(PARCEL_LIMIT.spacingM),
    materialNote: z.string().trim().max(TEXT_MAX),
    // Tenure (step 1): all four kinds are offered (owner Z-21.1 a, BW5).
    tenure: tenureTypeSchema,
    ownerPartyId: z.string(),
    // Lease values are checked only off «Mülkiyyət» (below): hidden inputs never block step 1 (P:13057).
    leaseFee: z.string().trim(), // manat per hectare per year
    leaseArea: z.string().trim(), // contract hectares (AN-130)
    leasePay: z.union([leasePaySchema, z.literal('')]),
    contractNo: z.string().trim().max(TEXT_MAX),
    leaseStart: z.string(),
    leaseEnd: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.tenure === 'OWNED') return;
    if (values.ownerPartyId === '') {
      ctx.addIssue({ code: 'custom', path: ['ownerPartyId'], message: VALIDATION_KEYS.required });
    }
    for (const [field, max] of [
      ['leaseFee', PARCEL_LIMIT.leaseFee],
      ['leaseArea', Infinity],
    ] as const) {
      const result = optionalDecimal(max).safeParse(values[field]);
      if (result.success) continue;
      ctx.addIssue({
        code: 'custom',
        path: [field],
        message: result.error.issues[0]?.message ?? VALIDATION_KEYS.nonNegativeNumber,
      });
    }
    if (values.leaseStart && values.leaseEnd && values.leaseStart > values.leaseEnd) {
      ctx.addIssue({ code: 'custom', path: ['leaseEnd'], message: VALIDATION_KEYS.dateOrder });
    }
  })
  .superRefine((values, ctx) => {
    // A started group needs its row count and a length or a tree count (the length is derived then, AN-21).
    values.rowGroups.forEach((group, index) => {
      if (isEmptyGroup(group)) return;
      if (group.rowCount.trim() === '') {
        ctx.addIssue({
          code: 'custom',
          path: ['rowGroups', index, 'rowCount'],
          message: VALIDATION_KEYS.required,
        });
      }
      if (group.length.trim() === '' && group.treesPerRow.trim() === '') {
        ctx.addIssue({
          code: 'custom',
          path: ['rowGroups', index, 'length'],
          message: VALIDATION_KEYS.required,
        });
      }
    });
    const counts = values.rowGroups.map((group) => Number(group.rowCount) || 0);
    if (
      Math.max(...counts) <= PARCEL_LIMIT.rows &&
      counts.reduce((sum, count) => sum + count, 0) > PARCEL_LIMIT.rows
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['rowGroups', counts.findLastIndex((count) => count > 0), 'rowCount'],
        message: VALIDATION_KEYS.rowsLimit,
      });
    }
    if (values.rowGroups.every(isEmptyGroup)) {
      ctx.addIssue({ code: 'custom', path: ['rowGroups'], message: VALIDATION_KEYS.required });
    }
  })
  .superRefine((values, ctx) => {
    if (!values.hasSections) return;
    values.sections.forEach((section, index) => {
      const result = metres(PARCEL_LIMIT.lengthM).safeParse(section.length);
      if (result.success) return;
      ctx.addIssue({
        code: 'custom',
        path: ['sections', index, 'length'],
        message: result.error.issues[0]?.message ?? VALIDATION_KEYS.positiveNumber,
      });
    });
  });

// ---- Tenure (backend 3.04 / PLAN-mvp2 W3b; LAND_SPEC 4.3) ----

const areaBasisSchema = z.enum(['CONTRACT', 'SYSTEM']);

/**
 * GET /v1/parcels/{id}/tenure: openapi `ParcelTenureResponseDTO` (BW8e2). No stored row = OWNED with `updatedAt: null`;
 * `ownerName` is the landowner as the registry has it now; `areaBasis` and `contractAreaDiff` are the backend's
 * (Z-21 3 b: the yearly amount is on `contractAreaM2` when the contract names one).
 */
export const parcelTenureSchema: z.ZodType<ApiSchemas['ParcelTenureResponseDTO']> = z.object({
  parcelId: z.string(),
  farmId: z.string(),
  tenure: tenureTypeSchema,
  ownerPartyId: z.string().nullable(),
  ownerName: z.string().nullable(),
  /**
   * qəpik per hectare per year. `leaseFee` / `leasePay` are absent for a role without the finance read (backend
   * `cdf4568`, C 2.1): hidden, not «no fee».
   */
  leaseFee: z.number().int().nullable().optional(),
  leasePay: leasePaySchema.nullable().optional(),
  contractNo: z.string().nullable(),
  leaseStart: z.string().nullable(),
  leaseEnd: z.string().nullable(),
  areaM2: z.number().int(),
  contractAreaM2: z.number().int().nullable(),
  areaBasis: areaBasisSchema,
  contractAreaDiff: z.boolean(),
  /** Derived by the backend from the farm's calendar day (K-16); null with no end. */
  remainingDays: z.number().int().nullable(),
  banner: z.enum(['EXPIRING', 'EXPIRED']).nullable(),
  updatedAt: z.string().nullable(),
});

/**
 * GET /v1/parcels/{id}/lease-schedule: openapi `LeaseScheduleResponseDTO` (BW8e2). The backend's annual amount (qəpik,
 * half up; null without a fee), the area it is on (`areaBasis`: `contractAreaM2` when CONTRACT, else `areaM2`), the
 * contract / system difference over 2 % (`contractAreaDiff`) and the first year's installments (parsed, not shown).
 */
export const leaseScheduleSchema: z.ZodType<ApiSchemas['LeaseScheduleResponseDTO']> = z.object({
  parcelId: z.string(),
  tenure: tenureTypeSchema,
  areaM2: z.number().int(),
  contractAreaM2: z.number().int().nullable(),
  areaBasis: areaBasisSchema,
  contractAreaDiff: z.boolean(),
  leaseFee: z.number().int().nullable(),
  leasePay: leasePaySchema.nullable(),
  leaseStart: z.string().nullable(),
  annualAmount: z.number().int().nullable(),
  installments: z.array(z.object({ dueDate: z.string(), amount: z.number().int() })),
});
