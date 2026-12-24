import { z } from 'zod';
import { isDecimal, MILLI, QEPIK_PER_MANAT, QUANTITY_MAX, toScaled } from '@/features/field-work';
import type { ApiSchemas } from '@/shared/api';
import { VALIDATION_KEYS } from '@/shared/i18n';

// Contract for /v1/materials, /v1/purchases and /v1/stock-disposals (backend 3.07 + PLAN-materials M-1..M-16;
// docs/design/MATERIALS_SPEC.md section 4). Request names come from PLAN-materials; response names marked (inferred)
// must be confirmed against openapi.json (docs/API_NEEDS.md AN-0, AN-80). Every figure here is computed by the backend.
// Money keys are `.nullish()`: the backend omits them for roles without finance read (CONVENTIONS K-10), the repo
// mocks send null (MATERIALS_SPEC D-25).

const money = z.number().int().nullish();

/**
 * Store category «İnventar · Gübrə-dərman · Ting» (P:7945-7951), on the stock rows (`StockLineResponseDTO`,
 * docs/API_NEEDS.md AN-79).
 */
export const materialCategorySchema = z.enum(['INVENTORY', 'AGROCHEMICAL', 'SEEDLING']);
/** Purchase «Məsrəf · Sərmayə» (PMt:40). */
export const purchaseKindSchema = z.enum(['EXPENSE', 'CAPEX']);
/** «Nağd · Köçürmə · Nisyə»; a «Köhnə qeyd» purchase has no pay method (`retro`, PMt:40). */
export const payMethodSchema = z.enum(['CASH', 'BANK_TRANSFER', 'CREDIT']);
export const purchaseStatusSchema = z.enum(['CONFIRMED', 'VOID']);
/** Machinery mirror kinds «Özügedən · Aqreqat» (P:10973), the machinery module's machine class. */
export const machineClassSchema = z.enum(['SELF_PROPELLED', 'IMPLEMENT']);

/**
 * `GET /v1/materials/catalog?farmId` (openapi `MaterialResponseDTO`, BW8b5): the purchase drawer's and the trellis
 * step's material options, the keys they read; a base row (`systemKey`) is named through the registry's label map
 * (owner Q449 a). A purchase takes an active row only (422 `3.10.5-fk`).
 */
export const catalogMaterialSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  systemKey: z.string().nullable(),
  name: z.string(),
  active: z.boolean(),
  /** The stock rows' category (AN-79, `materialCategory`). */
  isPreparation: z.boolean(),
  seedlingProductId: z.string().nullable(),
} satisfies Partial<Record<keyof ApiSchemas['MaterialResponseDTO'], z.ZodType>>);

/**
 * `GET /v1/materials/stock?farmId` (openapi `StockLineResponseDTO`, BW8h1): one row per live material of the farm, a
 * never-received one at 0 (cmp M18); `farmId=all` = every farm of the user's scope (owner Q446 a / Q47 b, BR-05). A base
 * material comes by its English name with `systemKey`, the unit by `unitId`: the readers join both (`useStockQuery`).
 */
export const stockRowSchema = z.object({
  farmId: z.string(),
  materialId: z.string(),
  name: z.string(),
  systemKey: z.string().nullable(),
  unitId: z.string(),
  active: z.boolean(),
  /** Quantities are the unit × 1000 (PMt:35). */
  inStockMilli: z.number().int(),
  unusableMilli: z.number().int(),
  minQuantityMilli: z.number().int().nullable(),
  /** R-31, a signal only; the Anbar tab shows none (the low-stock alert is another screen, P:14704-14712). */
  belowMinimum: z.boolean(),
  /** Batches with stock and no price; left out without the finance read. */
  unpricedBatchCount: z.number().int().optional(),
  /** Qepik, priced batches only (PMt:36); left out without the finance read. */
  valueInStock: z.number().int().optional(),
  /**
   * The material has had a stock batch (spent ones too), so «Anbarda» lists it at 0 for a count (P:10282, owner Q399 a).
   */
  hasBatches: z.boolean(),
  farmName: z.string(),
  /** The material's own store category (owner Q585 b). */
  category: materialCategorySchema,
}) satisfies z.ZodType<ApiSchemas['StockLineResponseDTO']>;

/** Records per stock state as the groups list them: batches with stock left (IN_STOCK), disposal rows (UNUSABLE). */
const stateCountsSchema = z.object({
  /** «Sahədə işlək» records (AN-87); null from a backend without the field state. */
  IN_FIELD: z.number().int().nullable(),
  IN_STOCK: z.number().int(),
  UNUSABLE: z.number().int(),
});

/**
 * `GET /v1/materials/field?farmId` (AN-87, inferred, owner Q42 a): the «Sahədə işlək» rows, field material of the
 * kvartals and one tree row per planting (P:7506-7516); `unitPrice` null = unpriced or no money role.
 */
export const fieldRowSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  /** «Bütün bağlar» only (AN-92): rows stay per farm. */
  farmName: z.string().optional(),
  name: z.string(),
  unit: z.string(),
  /** The row total of its places (backend sum). */
  quantityMilli: z.number().int(),
  /** Field records behind the row. */
  records: z.number().int(),
  /** A place points to rows the kvartal no longer has (P:7972). */
  isOrphan: z.boolean().default(false),
  /** One line per stored record (owner Q40 a). */
  places: z.array(
    z.object({
      recordId: z.string(),
      /** The record's rows are past the kvartal's row count (P:7972): return / loss are offered. */
      isOrphan: z.boolean().default(false),
      /** The full qty × the stored price, for the loss text (P:10295-10296); null without a price or money. */
      lossValue: money,
      /** «{product} · {n}-ci kvartal[ · cərgə a–b][ · {n}-ci seksiya]». */
      location: z.string(),
      unitPrice: money,
      quantityMilli: z.number().int(),
      /** The place in English, for the English UI. */
      locationEn: z.string(),
    }),
  ),
});

/**
 * One stored «sahədə» record of a kvartal (AN-182, inferred `GET /v1/parcels/{id}/field-records`): rows null when it
 * covers the whole kvartal; `location` is the backend's place text for the dialogs.
 */
export const parcelFieldRecordSchema = z.object({
  recordId: z.string(),
  name: z.string(),
  unit: z.string(),
  quantityMilli: z.number().int(),
  fromRow: z.number().int().nullable(),
  toRow: z.number().int().nullable(),
  location: z.string(),
  locationEn: z.string(),
  /** The full qty × the stored price; null without a price or money. */
  lossValue: money.default(null),
});

/**
 * One line of the row card «MATERİALLAR — cərgənin payı» (AN-189, inferred `GET /v1/parcels/{id}/rows/{n}/materials`,
 * P:10792-10826): the stored record (the dialogs move the WHOLE record, P:10807) with the backend's row share.
 * `shareMilli` is already rounded (whole for «ədəd» and from 100 up, else to 0.1); `approximate` is the «≈»;
 * rows null = a whole-kvartal record («kvartalda …»), else the record's own range («cərgə a–b: …»).
 */
export const parcelRowMaterialSchema = parcelFieldRecordSchema.extend({
  shareMilli: z.number().int(),
  approximate: z.boolean(),
  note: z.string().nullable(),
});

/** `POST /v1/materials/field/{id}/return|write-off` (AN-87, inferred): what moved. */
export const fieldMoveSchema = z.object({ quantityMilli: z.number().int(), unit: z.string() });

/**
 * `GET /v1/materials/stock-summary`: figures of the cards and the value strip (V1, V3, V4). «Bütün bağlar» is the org
 * total of the user's farms (owner Q47 b, AN-92), `farmId` null.
 */
export const stockSummarySchema = z.object({
  farmId: z.string().nullable(),
  states: stateCountsSchema,
  categories: z.array(
    z.object({
      category: materialCategorySchema,
      count: z.number().int(),
      valueInStock: money,
      /** The state cards and group counts while a category card is picked (P:10061, AN-78). */
      states: stateCountsSchema,
    }),
  ),
  /**
   * Texnika / Aqreqat mirror cards: machines of the machinery module and their purchase price sum (C13); left out when no
   * farm of the answer grants the caller the machinery read.
   */
  machines: z
    .array(
      z.object({
        class: machineClassSchema,
        count: z.number().int(),
        purchaseTotal: money,
      }),
    )
    .optional(),
  valueInStock: money,
  pricedBatchCount: z.number().int().nullish(),
  /** The strip: unpriced batches in stock (P:10206-10212). */
  unpricedBatchCount: z.number().int().nullish(),
  /** The banner: unpriced rows in stock and in the field (P:11941-11943, AN-172, inferred). */
  pricelessCount: z.number().int().nullish(),
});

/** openapi `BatchResponseDTO` (BW8h1): every key of it, so a renamed or dropped backend key fails the typecheck. */
const batchDtoShape = {
  id: z.string(),
  farmId: z.string(),
  materialId: z.string(),
  materialName: z.string(),
  /** The unit's short name. */
  unit: z.string(),
  isSeedling: z.boolean(),
  /** The FIFO key; an opening batch is dated its import day and is first in FIFO by its source (Q171 a). */
  receivedOn: z.string(),
  /** `TRANSFER` (BR-57) and `FIELD` (an orphan field record back in stock, BR-41) are the mock's pending sources. */
  source: z.enum(['PURCHASE', 'STOCKTAKE', 'OPENING', 'TRANSFER', 'FIELD']),
  purchaseId: z.string().nullable(),
  /** `MA-` (purchase), `TR-` (the mock's transfer); null for an opening or a stocktake batch. */
  docNo: z.string().nullable(),
  inStockMilli: z.number().int(),
  unusableMilli: z.number().int(),
  /** Left out with the price: whether a batch has one is money. */
  unpriced: z.boolean().optional(),
  /** Qepik per whole unit, a late price included; null when unpriced, left out without the finance read. */
  unitPrice: money,
  valueInStock: money,
  /**
   * AN-88: the document that took from this unpriced batch in a locked period (R-52); a late price for it is refused
   * (423). `docNo` null = a document with no number (a disposal, a stocktake, a planting).
   */
  lockedBy: z.object({ docNo: z.string().nullable(), date: z.string() }).nullish(),
} satisfies Record<keyof ApiSchemas['BatchResponseDTO'], z.ZodType>;

/**
 * `GET /v1/materials/batches?farmId&materialId&unpriced` (openapi, BW8h1): no state filter, spent batches are listed
 * too (the readers keep the lines with stock, D-h5); the field-work complete modal reads the same endpoint with its own
 * subset (`stockBatchSchema` in features/field-work).
 */
export const materialBatchSchema = z.object(batchDtoShape);

/**
 * `POST /v1/price-overrides` answer (openapi `PriceOverrideResponseDTO[]`, PMt:43): one row per batch priced; the
 * dialog's count is the rows answered (a row count, Q398 a).
 */
export const priceOverrideResultSchema = z.array(
  z.object({
    id: z.string(),
    batchId: z.string(),
    /** Left out for a reader without the money. */
    unitPrice: z.number().int().optional(),
    createdAt: z.string(),
  } satisfies Record<keyof ApiSchemas['PriceOverrideResponseDTO'], z.ZodType>),
);

/** openapi `DisposalResponseDTO` (BW8h1): `IN_STOCK → UNUSABLE`, no void (PMt:44). */
const disposalDtoShape = {
  id: z.string(),
  farmId: z.string(),
  businessDate: z.string(),
  materialId: z.string(),
  quantityMilli: z.number().int(),
  reason: z.string(),
  unpricedBatchCount: z.number().int().optional(),
  /** Each taken batch at its price; `valueOverride` wins (cmp M21); both left out without the finance read. */
  derivedValue: z.number().int().optional(),
  valueOverride: money,
  createdAt: z.string(),
  /**
   * Where the line came from (AN-166): MOVE a field record moved to unusable (its place is the reason), WRITE_OFF a
   * Ziyan record («Ziyan — {reason} · {date} · anbar | sahə: {kvartal}», P:13866).
   */
  origin: z.enum(['MOVE', 'WRITE_OFF']),
  /** The kvartal of a Ziyan from the field (AN-87, AN-166); null from stock. */
  parcelName: z.string().nullable(),
  /** The unit price a MOVE line shows («7 ₼/ədəd», P:2997); null for a Ziyan line, left out without the finance read. */
  unitPrice: money,
} satisfies Record<keyof ApiSchemas['DisposalResponseDTO'], z.ZodType>;

/** `GET /v1/stock-disposals?farmId`; the line's material and unit come from its stock row. */
export const disposalSchema = z.object(disposalDtoShape);

/**
 * openapi `PurchaseResponseDTO` (BW8h2): every key of it, so a renamed or dropped backend key fails the typecheck. The
 * optional keys are left out for a reader without the money.
 */
const purchaseDtoShape = {
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  farmId: z.string(),
  docNo: z.string(),
  businessDate: z.string(),
  materialId: z.string(),
  batchId: z.string(),
  quantityMilli: z.number().int(),
  /** Null on an unpriced «Köhnə qeyd». */
  unitPrice: money,
  amount: money,
  kind: purchaseKindSchema,
  retro: z.boolean(),
  payMethod: payMethodSchema.nullish(),
  partyId: z.string().nullable(),
  dueDate: z.string().nullish(),
  assignedById: z.string().nullish(),
  paidById: z.string().nullish(),
  /** The payer is a system user, not an employee (OQ2 §49 Y5). */
  paidByUser: z.boolean().optional(),
  status: purchaseStatusSchema,
  voidReason: z.string().nullable(),
  voidedAt: z.string().nullable(),
  /**
   * The beh of a credit purchase, paid out of the kassa at once as an `ÖD-` receipt against this purchase's debt (owner
   * Q548 a, BR-73, AN-83); null without one.
   */
  advance: z
    .object({
      amount: z.number().int().optional(),
      paidById: z.string().optional(),
      docNo: z.string(),
    })
    .nullable(),
} satisfies Record<keyof ApiSchemas['PurchaseResponseDTO'], z.ZodType>;

/** `POST /v1/purchases` answer and `GET /v1/purchases` row (PMt:40-41). */
export const purchaseSchema = z.object(purchaseDtoShape);

/**
 * `POST /v1/purchases/preview`: «Xərc», the kassa line and the overdraft box of the purchase drawer (C6, C7). The kassa
 * figures are left out for a caller without the money.
 */
export const purchasePreviewSchema = z.object({
  /** Quantity × price, half up (PMt:36); null while either is missing. */
  amount: z.number().int().nullable(),
  /** Farm kassa balance now. */
  cashBalance: z.number().int().optional(),
  /**
   * R-01 for the cash this purchase takes out (the amount, or the beh on credit): `BALANCE` = over the balance now;
   * `PAST_DATE` = a day after the business date would close below zero, `balance` is that first day's closing before this
   * purchase. Null for retro, a credit without a beh, or a covered amount.
   */
  overdraft: z
    .object({
      kind: z.enum(['BALANCE', 'PAST_DATE']),
      balance: z.number().int().optional(),
    })
    .nullable(),
  /**
   * Beh check (AN-83, inferred): `OVER_AMOUNT` = the beh is the whole amount or more (that is a cash purchase). A beh
   * over the kassa is `overdraft`, like any cash out. Null when fine or no beh.
   */
  advanceIssue: z.enum(['OVER_AMOUNT']).nullish(),
});

/** Stocktake line outcome: counted = system, below it (FIFO `STOCKTAKE −`), above it (`STOCKTAKE +`) (PMt:45). */
export const stocktakeDirectionSchema = z.enum(['EQUAL', 'SHORTAGE', 'SURPLUS']);

/**
 * `POST /v1/stocktakes/preview`: the difference text of the F2 modal (C9). `differenceMilli` is the size of the
 * difference (≥ 0), `direction` its side; measured against the live stock (`systemMilli`), like the write.
 */
export const stocktakePreviewSchema = z.object({
  lines: z.array(
    z.object({
      materialId: z.string(),
      systemMilli: z.number().int(),
      differenceMilli: z.number().int(),
      direction: stocktakeDirectionSchema,
    }),
  ),
});

/**
 * `POST /v1/stocktakes` answer (openapi `StocktakeResponseDTO`, BW8h3; PMt:45): the stocktake the server dated today, each
 * line with its signed `differenceMilli` (counted − system); `shortfallValue` left out without the finance read.
 */
export const stocktakeSchema: z.ZodType<ApiSchemas['StocktakeResponseDTO']> = z.object({
  id: z.string(),
  farmId: z.string(),
  businessDate: z.string(),
  createdAt: z.string(),
  lines: z.array(
    z.object({
      materialId: z.string(),
      systemMilli: z.number().int(),
      countedMilli: z.number().int(),
      differenceMilli: z.number().int(),
      reason: z.string().nullable(),
      unpricedBatchCount: z.number().int().optional(),
      shortfallValue: z.number().int().optional(),
    }),
  ),
});

/**
 * One FIFO share of a transfer: the source batch, its price (null = unpriced) and the share's value. The money keys of a
 * transfer are left out, never null, for a caller without the money.
 */
const transferShareSchema = z.object({
  batchId: z.string(),
  docNo: z.string(),
  unitPrice: money,
  quantityMilli: z.number().int(),
  value: money,
});

/**
 * `POST /v1/stock-transfers/preview`: availability, FIFO split, value, unpriced quantity and inter-farm debt of the
 * transfer modal (C10).
 */
export const transferPreviewSchema = z.object({
  /** Live `IN_STOCK` of the material at the sending farm. */
  availableMilli: z.number().int(),
  /** The quantity is more than `availableMilli` (409 `STOCK_INSUFFICIENT` at save). */
  insufficient: z.boolean(),
  lines: z.array(transferShareSchema),
  value: money,
  unpricedMilli: z.number().int().optional(),
  /** Debt of the receiving farm to the sender; null when the shares are unpriced (value 0, R-34). */
  debt: money,
});

/** `POST /v1/stock-transfers` answer (R-34, `TR-`). */
export const transferSchema = z.object({
  id: z.string(),
  docNo: z.string(),
  fromFarmId: z.string(),
  toFarmId: z.string(),
  materialId: z.string(),
  quantityMilli: z.number().int(),
  businessDate: z.string(),
  lines: z.array(transferShareSchema),
  value: money,
  debt: money,
  createdAt: z.string(),
});

/** A typed decimal still above zero at the API scale: «0,0004» L is 0 milli and would go out as 0. */
export const isQuantity = (value: string) => isDecimal(value) && toScaled(value, MILLI) > 0;
/** A typed quantity within what the backend stores. */
export const isQuantityWithin = (value: string) =>
  !isDecimal(value) || toScaled(value, MILLI) <= QUANTITY_MAX;
/** A price in whole qepik (as finance `isMoney`): a third decimal is an error, not rounded. */
export const isPrice = (value: string) =>
  /^\d+([.,]\d{1,2})?$/.test(value.trim()) && toScaled(value, QEPIK_PER_MANAT) > 0;

/**
 * F4 transfer modal (MATERIALS_SPEC 3.4): which fields are required (P:15270-15273). Whether the quantity fits the
 * stock is the backend's answer (preview `insufficient`, 409 at save).
 */
export const transferFormSchema = z.object({
  toFarmId: z.string().min(1, { error: VALIDATION_KEYS.required }),
  quantity: z.string().refine(isQuantity, { error: VALIDATION_KEYS.positiveNumber }),
  date: z.string().min(1, { error: VALIDATION_KEYS.required }),
  /** «İstəyən»: an employee of the receiving farm. */
  requestedById: z.string().min(1, { error: VALIDATION_KEYS.required }),
  /** «Təhvil verən»: an employee of the sending farm. */
  handedOverById: z.string().min(1, { error: VALIDATION_KEYS.required }),
  note: z.string(),
});

/** Drawer «Ödəniş»: the three pay methods plus «Köhnə qeyd» (`retro`, no money moves, PMt:40). */
export const purchasePaySchema = z.enum(['CASH', 'BANK_TRANSFER', 'CREDIT', 'RETRO']);

/**
 * F1 purchase drawer (MATERIALS_SPEC 3.1). Which fields a pay method needs (R-26, PMt:40); the backend checks the
 * same and the dates against its own day (3.0.9-3, R-28).
 */
export const purchaseFormSchema = z
  .object({
    materialId: z.string().min(1, { error: VALIDATION_KEYS.required }),
    quantity: z
      .string()
      .refine(isQuantity, { error: VALIDATION_KEYS.positiveNumber })
      .refine(isQuantityWithin, { error: VALIDATION_KEYS.overLimit }),
    /** Manat per whole unit as typed; required unless «Köhnə qeyd» (Q44). */
    price: z.string(),
    kind: purchaseKindSchema,
    pay: purchasePaySchema,
    assignedById: z.string(),
    paidById: z.string(),
    partyId: z.string(),
    dueDate: z.string(),
    /** Beh (manat) on a credit purchase, optional (AN-83). */
    advance: z.string(),
    date: z.string().min(1, { error: VALIDATION_KEYS.required }),
  })
  .superRefine((values, context) => {
    const require = (path: string, message: string = VALIDATION_KEYS.required) =>
      context.addIssue({ code: 'custom', path: [path], message });
    if (values.price.trim() !== '' && !isPrice(values.price)) {
      require('price', VALIDATION_KEYS.positiveNumber);
    }
    if (values.pay === 'RETRO') return;
    if (values.price.trim() === '') require('price');
    if (!values.assignedById) require('assignedById');
    if (values.pay === 'CREDIT') {
      if (!values.partyId) require('partyId');
      // A beh moves cash: then «Ödəyən» is required (P:13776).
      if (values.advance.trim() !== '' && !isPrice(values.advance)) {
        require('advance', VALIDATION_KEYS.positiveNumber);
      }
      if (isPrice(values.advance) && !values.paidById) require('paidById');
    } else if (!values.paidById) {
      require('paidById');
    }
  });

/**
 * F2 stocktake modal (MATERIALS_SPEC 3.2): a count ≥ 0; a count other than the shown system stock needs a reason of
 * 3+ characters (P:14656). Comparing the two is an equality check that only decides the reason field (owner Q43 a).
 */
export const stocktakeFormSchema = (systemMilli: number) =>
  z
    .object({
      counted: z
        .string()
        .refine(isDecimal, { error: VALIDATION_KEYS.nonNegativeNumber })
        .refine(isQuantityWithin, { error: VALIDATION_KEYS.overLimit }),
      reason: z.string(),
    })
    .superRefine((values, context) => {
      if (toScaled(values.counted, MILLI) !== systemMilli && values.reason.trim().length < 3) {
        context.addIssue({
          code: 'custom',
          path: ['reason'],
          message: VALIDATION_KEYS.reasonTooShort,
        });
      }
    });

/**
 * `POST /v1/imports/opening-stock` answer (openapi `ImportResultDTO`, BW8h3): the opening batches written (on a dry run:
 * the ones it would write) and the lines skipped, a material / quantity / price an opening batch already carries
 * (EXISTS), an earlier line holds (REPEATED) or another orchard's «Bağ» names (OTHER_FARM). Lines count in the CSV sent, the header is line 1.
 */
export const stockImportResultSchema = z.object({
  dryRun: z.boolean(),
  created: z.number().int(),
  skipped: z.array(
    z.object({
      line: z.number().int(),
      name: z.string(),
      reason: z.enum(['EXISTS', 'REPEATED', 'OTHER_FARM']),
    }),
  ),
  /**
   * Pending BR-82 (owner Q591 c): the catalogue material each line matched, so the preview names it as the catalogue
   * spells it; absent today, then the line shows the name as typed (FF-e-7).
   */
  matched: z
    .array(
      z.object({
        line: z.number().int(),
        materialId: z.string(),
        materialName: z.string(),
        systemKey: z.string().nullable(),
      }),
    )
    .default([]),
}) satisfies z.ZodType<ApiSchemas['ImportResultDTO']>;

/**
 * `details` of the import's 422: `IM-rows` lists every broken row (the column to blame, the reason in English until
 * AN-289), `IM-format` the line where the file stops being the template (BE:src/modules/imports/utils/import.helper.ts).
 */
export const stockImportRefusalSchema = z.object({
  errors: z.array(
    z.object({ line: z.number().int(), column: z.string().optional(), message: z.string() }),
  ),
});
