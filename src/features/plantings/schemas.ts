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
  /** Variety colour «#16a34a» for the squares and the row map (AN-40, inferred name); null = grey. */
  color: z.string().nullable().default(null),
});

/**
 * `POST /v1/varieties`: the created variety; `renamedFrom` = the typed name the backend suffixed (AN-219, Q232 a);
 * `existing` = an active sort the name already answers to, nothing created (`reuseExisting`, Q275 a).
 */
export const createdVarietySchema = varietySchema.extend({
  renamedFrom: z.string().nullable().default(null),
  existing: z.boolean().default(false),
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
  /**
   * NOT IN BACKEND YET (docs/API_NEEDS.md AN-280, owner Q450 a): the variety's name when the planting was written
   * (R-25); a deleted variety is no longer listed, so every reader of the planting shows this one. (inferred)
   */
  varietyName: z.string().nullable().optional(),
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
  /** Trees lost (losses only, moves not counted: P:8993). */
  lostCount: z.number().int(),
  /** Trees moved to another parcel (AN-36, inferred name). */
  movedCount: z.number().int().default(0),
  liveCount: z.number().int(),
  // Figures the backend derives for the planting card (inferred names; null when the backend does not send them):
  /** Current tree age in years, this year − plant year (AN-28). */
  currentAge: z.number().int().nullable().default(null),
  /** Productive life stage of the current age (AN-28, P:8848-8851). */
  lifeStage: z.enum(['YOUNG', 'RISING', 'PEAK', 'DECLINING']).nullable().default(null),
  /** Current age / lifespan, whole percent capped at 100 (AN-28). */
  lifePercent: z.number().int().nullable().default(null),
  /** Planted area in m² (AN-27). */
  areaM2: z.number().int().nullable().default(null),
  /** Rows this planting covers (AN-19). */
  rowsCount: z.number().int().nullable().default(null),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/**
 * GET /v1/plantings/parcel-summary?farmId=: per-parcel figures of the panel header and the list (AN-13 live trees,
 * AN-29 variety count, AN-44 maturity, AN-30 this season's harvest). (inferred) shape.
 */
export const parcelPlantingSummarySchema = z.object({
  parcelId: z.string(),
  liveTrees: z.number().int(),
  varietyCount: z.number().int(),
  /** null = no planting on the parcel. */
  maturity: z.enum(['MATURE', 'YOUNG']).nullable(),
  /** First productive season year (default from the plant year, or the Sahib's override). */
  matureFrom: z.number().int().nullable(),
  /** Harvest of the open season, grams: maya harvest on a mature parcel, capitalised harvest on a young one. */
  harvestGram: z.number().int(),
  varietyHarvest: z.array(z.object({ varietyId: z.string(), harvestGram: z.number().int() })),
});

/**
 * GET /v1/plantings/kpis?farmId=: the three KPI cards (AN-29, AN-30; P:16687-16692). Without `farmId` every farm of
 * the user's scope («Bütün bağlar»). Only parcels with a planting count; varieties are counted by name. (inferred) shape.
 */
export const plantingKpisSchema = z.object({
  plantedAreaM2: z.number().int(),
  plantedParcelCount: z.number().int(),
  liveTrees: z.number().int(),
  varietyCount: z.number().int(),
  /** This season's harvest on mature parcels (goes into the maya) and on young ones (capitalised), grams. */
  harvestMatureGram: z.number().int(),
  harvestYoungGram: z.number().int(),
});

/**
 * GET /v1/plantings/{id}/seasons: the planting's season history for «Tarixçə» (AN-134, P:1172-1181). The prototype
 * prints a seed plan; the backend has no `planting_seasons` table (PLANTINGS_SPEC P-38), so this is a new need.
 */
export const plantingSeasonSchema = z.object({
  year: z.number().int(),
  status: z.enum(['DONE', 'ONGOING']),
  harvestGram: z.number().int(),
  /** Tons per hectare × 10 (one decimal). */
  yieldPerHaE1: z.number().int().nullable(),
  incomeQepik: z.number().int().nullable(),
  /** Margin from the season's maya; null with `marginState` saying why. */
  marginQepik: z.number().int().nullable(),
  marginState: z.enum(['VALUE', 'NO_COST', 'PENDING']),
});

/** GET /v1/plantings/{id}/row-trees?farmId=&fromRow=&toRow=: live trees of this planting on those rows (AN-19). */
export const rowTreesSchema = z.object({
  liveTrees: z.number().int(),
  /** Another planting also has trees on these rows (P:13597). */
  sharedWithOther: z.boolean(),
});

/**
 * POST /v1/plantings/preview (AN-26, inferred shape): the drawer's «Canlı hesablama» from the parcel geometry, as the
 * user types (P:13318-13440). The backend reads the rows as the prototype does: one side typed = that row, a reversed,
 * 0 or out-of-parcel range counts nothing, a row in two ranges counts once, «ağac/cərgə» wins over the geometry.
 * `sapling` only in NEW mode (AN-32): the orchard's in-stock saplings of the product and what is missing.
 */
export const plantingPreviewSchema = z.object({
  selectedRows: z.number().int(),
  treeCount: z.number().int(),
  areaM2: z.number().int(),
  sapling: z.object({ stock: z.number().int(), shortage: z.number().int() }).nullable(),
  /**
   * Per request range, in order (slice D3, P:13296-13299, P:13404-13408): the geometric trees of one row of its rows
   * (min and max; null = nothing to count), and whether one of its rows holds another sort and needs a typed count.
   */
  ranges: z
    .array(
      z.object({
        autoTreesMin: z.number().int().nullable(),
        autoTreesMax: z.number().int().nullable(),
        needsCount: z.boolean(),
      }),
    )
    .default([]),
  /**
   * The row strip (P:13429-13436): runs of rows with one state and colour. SELECTED = the form's rows, CONFLICT = form
   * rows the save refuses (same sort there, a count missing, or two ranges claiming them differently), TAKEN = rows
   * of other plantings, FREE = empty. `color` = the variety colour (null = grey).
   */
  strip: z
    .array(
      z.object({
        fromRow: z.number().int(),
        toRow: z.number().int(),
        state: z.enum(['FREE', 'TAKEN', 'SELECTED', 'CONFLICT']),
        color: z.string().nullable(),
      }),
    )
    .default([]),
  /**
   * The pre-save banners (slice D4, P:13341-13417): runs of rows with their figures for needCount (sort names, live /
   * planted / lost trees, capacity, free room) and overCap (live + added = sum over the capacity), row lists for the
   * rest; `sameZeroLive` = a «same» row whose trees are all lost; `rangeBad` = a range out of 1..rows or reversed.
   */
  checks: z
    .object({
      needCount: z.array(
        z.object({
          fromRow: z.number().int(),
          toRow: z.number().int(),
          sorts: z.array(z.string()),
          live: z.number().int(),
          planted: z.number().int(),
          lost: z.number().int(),
          capacity: z.number().int(),
          free: z.number().int(),
        }),
      ),
      same: z.array(z.number().int()),
      sameZeroLive: z.boolean(),
      rangeBad: z.boolean(),
      mix: z.array(z.number().int()),
      add: z.array(z.number().int()),
      overCap: z.array(
        z.object({
          fromRow: z.number().int(),
          toRow: z.number().int(),
          live: z.number().int(),
          added: z.number().int(),
          sum: z.number().int(),
          capacity: z.number().int(),
        }),
      ),
      carve: z.array(z.number().int()),
      clip: z.array(z.number().int()),
    })
    .nullable()
    .default(null),
});

/** GET /v1/plantings/{id}/delete-check: what blocks or follows a delete (AN-39, P:13553-13565). */
export const deleteCheckSchema = z.object({
  /**
   * Work entries on the parcel after the plant date, newest first (the dialog names the first three, P:13561-13563): a
   * delete is refused while any exists.
   */
  workEntries: z.array(z.object({ id: z.string(), docNo: z.string() })),
  seasonCount: z.number().int(),
});

/**
 * GET /v1/plantings/{id}/losses/{lossId}/replant-check (AN-31, inferred): free places on the loss rows, the replant
 * maximum min(loss, free) and whether nothing is free (P:13677-13688), read when the dialog opens.
 */
export const replantCheckSchema = z.object({
  freeTrees: z.number().int(),
  maxTrees: z.number().int(),
  blocked: z.boolean(),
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
  /**
   * «Yeri doldurulub»: set by replant (the new planting) or by a manual fill (PP:73-74). (inferred) names, so a
   * missing key reads as "not filled" instead of failing the whole card.
   */
  filledByPlantingId: z.string().nullable().default(null),
  filledOn: z.string().nullable().default(null),
  /** Set when the trees were moved, not lost (AN-36, inferred name): no Ziyan, not in `lostCount`. */
  movedToParcelId: z.string().nullable().default(null),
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
  /** NOT IN BACKEND YET (AN-280): the product's name when the season was written (R-25). (inferred) */
  productName: z.string().nullable().optional(),
  startOn: z.string(),
  endOn: z.string().nullable(),
  status: seasonStatusSchema,
  // Closed-season audit fields (AN-42, inferred names).
  closedBy: z.string().nullable().default(null),
  closedAt: z.string().nullable().default(null),
  closeReason: z.string().nullable().default(null),
  /** The maya denominator looked wrong at close («məxrəc şübhəli», P:990). */
  denominatorSuspect: z.boolean().default(false),
  updatedAt: z.string(),
});

/**
 * GET /v1/seasons/{id}/status: per-variety harvest marks and windows (AN-43) and the parcels' maturity (AN-44) of an
 * open season. (inferred) shape.
 */
export const seasonStatusDetailSchema = z.object({
  readyToClose: z.boolean(),
  doneCount: z.number().int(),
  varietyCount: z.number().int(),
  varieties: z.array(
    z.object({
      varietyId: z.string(),
      /** «yığım bitdi» date; null = still harvesting. */
      doneOn: z.string().nullable(),
      /** Harvest window as MM-DD, null = not set. */
      windowFrom: z.string().nullable(),
      windowTo: z.string().nullable(),
      windowEnded: z.boolean(),
      outOfWindowCount: z.number().int(),
    }),
  ),
  parcels: z.array(
    z.object({
      parcelId: z.string(),
      plantYear: z.number().int().nullable(),
      maturity: z.enum(['MATURE', 'YOUNG']),
      matureFrom: z.number().int().nullable(),
      /** MANUAL = the Sahib set the year («əl ilə»). */
      matureSource: z.enum(['AUTO', 'MANUAL']),
      /** Cost capitalised on a young parcel this season, qepik. */
      youngCostQepik: z.number().int(),
      youngHarvestGram: z.number().int(),
    }),
  ),
  youngCount: z.number().int(),
  youngCostQepik: z.number().int(),
});

const mayaFiguresSchema = z.object({
  /** Harvest that enters the maya (mature parcels), grams. */
  harvestGram: z.number().int(),
  /** Harvest on young parcels («cavan», capitalised, not in the maya), grams. */
  youngHarvestGram: z.number().int(),
  /** Cost that enters the maya, qepik. */
  costQepik: z.number().int(),
});

/**
 * GET /v1/finance/maya?farmId=&seasonId= (W4b, PM:229): orchard × variety figures of one season. Only `costPerKgE4`
 * (₼/kq × 10⁴, null when nothing was harvested) is named in the sources; the other names are (inferred) (AN-0).
 */
export const seasonMayaSchema = z.object({
  varieties: z.array(
    mayaFiguresSchema.extend({
      varietyId: z.string(),
      costPerKgE4: z.number().int().nullable(),
      /** R-07g carry-over (AN-135, inferred names): cost moved to the next season / brought from the last one. */
      deferredQepik: z.number().int().default(0),
      carriedInQepik: z.number().int().default(0),
    }),
  ),
  totals: mayaFiguresSchema,
});

/**
 * GET /v1/seasons/{id}/close-checks?farmId=&endOn= (AN-140, inferred shape): the six `season_close_checks` (PM:239)
 * with their figures, before the save (P:14490-14503). `ok` is the backend's verdict; the dialog only words it.
 * `lateSales` reads the end date asked (no `endOn` = ok).
 */
export const closeChecksSchema = z.object({
  harvest: z.object({
    ok: z.boolean(),
    harvestGram: z.number().int(),
    /** Season cost on parcels with no harvest (stays out of the maya). */
    noHarvestCostQepik: z.number().int(),
    seasonCostQepik: z.number().int(),
  }),
  varieties: z.object({ ok: z.boolean(), unfinished: z.array(z.string()) }),
  openWork: z.object({
    ok: z.boolean(),
    count: z.number().int(),
    /** The first three «gözləyir» entries in the season. */
    entries: z.array(
      z.object({
        id: z.string(),
        docNo: z.string(),
        taskName: z.string(),
        businessDate: z.string(),
      }),
    ),
  }),
  lateSales: z.object({
    ok: z.boolean(),
    count: z.number().int(),
    sales: z.array(
      z.object({
        docNo: z.string(),
        product: z.string(),
        quantityGram: z.number().int(),
        businessDate: z.string(),
      }),
    ),
  }),
  /** R-07g cost moved to the next season; null when none. */
  carry: z.object({ costQepik: z.number().int() }).nullable(),
  denominator: z.object({
    ok: z.boolean(),
    harvestGram: z.number().int(),
    saleGram: z.number().int(),
  }),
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

const optionalWhole = z
  .string()
  .trim()
  .refine((value) => value === '' || isWhole(value), { error: VALIDATION_KEYS.nonNegativeWhole });

/** «Digər sort…» in the variety picker (prototype `__custom`, P:13282): the variety is typed by name. */
export const CUSTOM_VARIETY = '__custom';

export const plantingFormSchema = z
  .object({
    /** «Mövcud əkinin qeydi» / «Yeni əkin» (P:4989-4998); NEW takes the saplings out of the stock (AN-32). */
    mode: z.enum(['RETROSPECTIVE', 'NEW']),
    /** «Bağ» (P:5002): the orchard the planting goes to; read-only on edit (owner OQ-31). */
    farmId: z.string().min(1, { error: VALIDATION_KEYS.required }),
    parcelId: z.string().min(1, { error: VALIDATION_KEYS.required }),
    /** '' = the whole row, otherwise the 1-based section number. */
    sectionIndex: z.string(),
    /** Picker filter only: the backend derives the product from the variety. */
    productId: z.string(),
    varietyId: z.string().min(1, { error: VALIDATION_KEYS.required }),
    /** The typed name when `varietyId` is «Digər sort…» (P:5016-5018), trimmed on save (P:13284). */
    customVarietyName: z.string(),
    ranges: z
      .array(
        z
          .object({
            // Owner OQ-34 a (P:13320-13325): an empty range is skipped, one side typed is that row, 0 a row = automatic.
            fromRow: optionalPositiveWhole,
            toRow: optionalPositiveWhole,
            treesPerRow: optionalWhole,
            /** «sort/tarix fərqləndir» (P:5039-5048): this range has its own sort, date or age; '' = the base one. */
            diff: z.boolean(),
            varietyId: z.string(),
            customVarietyName: z.string(),
            plantDate: z.string(),
            treeAge: optionalWhole,
          })
          .refine(
            (range) =>
              !range.fromRow || !range.toRow || Number(range.toRow) >= Number(range.fromRow),
            {
              path: ['toRow'],
              error: VALIDATION_KEYS.rangeOrder,
            },
          )
          .refine(
            (range) =>
              !range.diff ||
              range.varietyId !== CUSTOM_VARIETY ||
              range.customVarietyName.trim() !== '',
            { path: ['customVarietyName'], error: VALIDATION_KEYS.required },
          ),
      )
      .min(1)
      .superRefine((ranges, context) => {
        // Nothing to save when every range is empty (P:13427 `plantSelRows.length > 0`).
        if (ranges.some((range) => range.fromRow.trim() || range.toRow.trim())) return;
        context.addIssue({
          code: 'custom',
          path: [0, 'fromRow'],
          message: VALIDATION_KEYS.required,
        });
      }),
    plantDate: z.string().min(1, { error: VALIDATION_KEYS.required }),
    /** Empty = 0 (P:13459 `parseInt(v) || 0`). */
    treeAge: optionalWhole,
    lifespanYears: optionalPositiveWhole,
  })
  .refine(
    (values) => values.varietyId !== CUSTOM_VARIETY || values.customVarietyName.trim() !== '',
    {
      path: ['customVarietyName'],
      error: VALIDATION_KEYS.required,
    },
  );

const reason = z.string().trim().min(3, { error: VALIDATION_KEYS.reasonTooShort });

/** F7 close (P:987-1009). The reason is required only after the backend answers with warnings (R-07a-checks). */
export const closeSeasonFormSchema = z.object({
  endOn: z.string().min(1, { error: VALIDATION_KEYS.required }),
  reason: z.string(),
});

/** F8 reopen (P:1011-1023): reason ≥ 3 (PM:241). */
export const reopenSeasonFormSchema = z.object({ reason });

/** F5 replant (P:6552-6585). */
export const replantFormSchema = z.object({
  qty: positiveWhole,
  plantDate: z.string().min(1, { error: VALIDATION_KEYS.required }),
});

/** «61» or «60-68»: group 1 = first row, group 2 = last row. */
export const ROW_SPAN = /^(\d+)(?:\s*[-–]\s*(\d+))?$/;

const rowSpan = z
  .string()
  .trim()
  .refine((value) => value === '' || ROW_SPAN.test(value), { error: VALIDATION_KEYS.rowSpan })
  .refine(
    (value) => {
      const match = ROW_SPAN.exec(value);
      return !match?.[2] || Number(match[2]) >= Number(match[1]);
    },
    { error: VALIDATION_KEYS.rangeOrder },
  );

/**
 * F2 loss / move (P:6557-6612). Input shape only; the limits that need the planting (rows it covers, live trees on
 * them, the target's row count) are checked in the dialog against API figures, and again by the backend.
 */
export const lossFormSchema = z
  .object({
    mode: z.enum(['LOSS', 'MOVE']),
    qty: positiveWhole,
    lossDate: z.string().min(1, { error: VALIDATION_KEYS.required }),
    reason: z.string().trim(),
    /** Optional row or range as the prototype takes it: «61» or «60-68» (P:13404). */
    rows: rowSpan,
    targetParcelId: z.string(),
    targetRows: rowSpan,
  })
  .superRefine((values, context) => {
    if (values.mode === 'LOSS' && values.reason.length < 3) {
      context.addIssue({
        code: 'custom',
        path: ['reason'],
        message: VALIDATION_KEYS.reasonTooShort,
      });
    }
    if (values.mode !== 'MOVE') return;
    if (!values.targetParcelId) {
      context.addIssue({
        code: 'custom',
        path: ['targetParcelId'],
        message: VALIDATION_KEYS.required,
      });
    }
    if (!values.targetRows) {
      context.addIssue({ code: 'custom', path: ['targetRows'], message: VALIDATION_KEYS.required });
    }
  });
