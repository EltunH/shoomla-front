import { z } from 'zod';
import { hiddenMoneySchema, pageMetaSchema, type ApiSchemas } from '@/shared/api';

// Contract for the finance reads (backend 3.08 / 3.09, PLAN-finance FN-8, M0.4b; FINANCE_SPEC section 4). Names marked
// (inferred) must be confirmed against openapi.json (docs/API_NEEDS.md AN-0). Every figure is computed by the backend.

/**
 * `GET /v1/accounts/cash` (openapi, no query): the cash box of every farm the user covers, derived from records (FN-c).
 * No name: the screens name the farm from the session (BW8j1).
 */
export const cashBalanceSchema = z.object({
  farmId: z.string(),
  balance: hiddenMoneySchema,
  /** The box's last count (OQ2 §49 Y13); null when it was never counted. */
  lastCount: z.object({ businessDate: z.string(), difference: hiddenMoneySchema }).nullable(),
});

/** «Ümumi kassa qalığı» of «Bütün bağlar»: `GET /v1/dashboard/summary?farmId=all` `cash` (owner Q550 a). */
export const cashTotalSchema = z.object({
  /** Left out for a reader without the money. */
  cash: z.number().int().optional(),
}) satisfies z.ZodType<Pick<ApiSchemas['DashboardSummaryResponseDTO'], 'cash'>>;

/** `GET /v1/users/cash-persons`: a system user a payer or receiver list offers (OQ2 §49 Y5). */
export const cashPersonSchema: z.ZodType<ApiSchemas['CashPersonResponseDTO']> = z.object({
  id: z.string(),
  name: z.string(),
});

/**
 * Cashbook kinds for the kind chips (P:9207). The backend filters by `from`, `to`, `q` only: the chips send `kind`
 * (pending, owner Q551 re-decided b, BR-63); a row's kind comes from its `source`, `what` and `direction`
 * (`cashbook.ts`).
 */
export const cashbookKindSchema = z.enum([
  'SALE',
  'EVENT',
  'PURCHASE',
  'TRANSFER',
  'CASH_OP',
  'OWNER_WITHDRAWAL',
  'PAYMENT_IN',
  'PAYMENT_OUT',
]);

/**
 * `GET /v1/accounts/cashbook?farmId&page&limit&q` row (openapi `CashbookLineResponseDTO`): one cash movement of the
 * farm, newest first; `id` is the record behind it (the operation, event, payment or count: the void's id), `what` its
 * kind for the client to name, `description` the backend's words joined by « · » (shown as sent, AN-302). The fields
 * after `description` are the mock's pending extras (BR-63: AN-105, AN-119, AN-169; BR-50 for a tara deposit), absent
 * on the backend: a missing one shows nothing or «—».
 */
export const cashbookRowSchema = z.object({
  source: z.enum(['CASH_OPERATION', 'FIN_EVENT', 'PAYMENT', 'CASH_COUNT']),
  id: z.string(),
  docNo: z.string(),
  businessDate: z.string(),
  what: z.string(),
  /** Left out of a count row for a reader without the money (its side is the sign of the hidden difference). */
  direction: z.enum(['IN', 'OUT']).optional(),
  /** Qepik; left out for a reader without the money or, on a monthly salary's line, without the salaries read. */
  amount: z.number().int().optional(),
  description: z.string(),
  /** The farm whose box moved. */
  farmId: z.string(),
  /** VOID: a void payment receipt or count stays struck in the book (D-22). */
  status: z.enum(['CONFIRMED', 'VOID']),
  voidReason: z.string().nullish(),
  partyName: z.string().nullish(),
  assignedByName: z.string().nullable(),
  executedByName: z.string().nullable(),
  note: z.string().nullish(),
  /**
   * The record a targeted payment receipt covers (P:9383-9388, audit M-5): its number, kind and content, total and
   * date; `remaining` for a nisyə sale only. AN-169 (inferred).
   */
  link: z
    .object({
      docNo: z.string(),
      kind: z.enum(['SALE', 'EXPENSE', 'CAPEX', 'PURCHASE']),
      /** Product (sale), category (expense / capex) or material (purchase). */
      title: z.string(),
      note: z.string().nullable(),
      quantityGram: z.number().int().nullable(),
      quantityMilli: z.number().int().nullable(),
      unit: z.string().nullable(),
      /** Qepik per kq (sale) or per unit (purchase); the money keys are left out for a reader without the money. */
      unitPrice: z.number().int().nullable().optional(),
      total: z.number().int().optional(),
      businessDate: z.string(),
      remaining: z.number().int().nullable().optional(),
    })
    .nullable()
    .default(null),
  /** A beh (advance) receipt: «Növ: Beh» (P:9389). AN-169 (inferred). */
  isDeposit: z.boolean().default(false),
}) satisfies z.ZodType<ApiSchemas['CashbookLineResponseDTO']>;

/**
 * `GET /v1/accounts/cashbook/summary?farmId&kind&q` (AN-105 «sum for payment kinds», inferred): the live (not void)
 * payment receipts the same filters show, summed, for the ÖD strip (P:2217, P:9360).
 */
export const cashbookSummarySchema = z.object({
  /** Left out for a reader without the money. */
  amount: z.number().int().optional(),
  count: z.number().int(),
}) satisfies z.ZodType<ApiSchemas['CashbookSummaryResponseDTO']>;

/** Balance party kinds: registry party types plus wage debts per worker category (`/balances/wages`, W2). */
/** WORKER is a day-wage crew (`/payments/wages`), EMPLOYEE one person on a monthly salary (AN-126). */
export const balancePartyTypeSchema = z.enum([
  'CUSTOMER',
  'SUPPLIER',
  'LANDOWNER',
  'WORKER',
  'EMPLOYEE',
]);
/** Receivable aging buckets (S9:176). */
export const ageBucketSchema = z.enum(['AGE_0_30', 'AGE_31_60', 'AGE_61_90', 'AGE_OVER_90']);
export const payPeriodSchema = z.enum(['WEEKLY', 'BIWEEKLY', 'MONTHLY']);
/**
 * openapi `PayrollWageGroupDTO.schedule` (T-8.3d): a category's own schedule (every N days from a first day, or weekdays
 * 0 = Sunday .. 6) or the farm's general one (`period`, pay `weekday`).
 */
export const payScheduleSchema = z.union([
  z.object({ everyDays: z.number().int(), startOn: z.string() }),
  z.object({ weekdays: z.array(z.number().int()) }),
  z.object({ period: payPeriodSchema, weekday: z.number().int() }),
]);
/** openapi `WageCategoryScheduleDTO` (R-38): a crew's pay period and its next pay day; null = its own days (AN-103). */
const scheduleSchema = z
  .object({ period: payPeriodSchema, nextDue: z.string() })
  .nullable() satisfies z.ZodType<ApiSchemas['WageCategoryScheduleDTO'] | null>;

/**
 * `GET /v1/inter-farm?farmId` (AN-102, inferred): NET debts per farm pair from kassa transfers with `debt` and material
 * transfers `TR-` (P:8142-8150). Refused whole (403) to a reader without the money.
 */
const interFarmPairSchema = z.object({
  creditorFarmId: z.string(),
  creditorName: z.string(),
  debtorFarmId: z.string(),
  debtorName: z.string(),
  amount: z.number().int(),
  lastDate: z.string().nullable(),
  /** Gross sent by the creditor and returned by the debtor; the row shows both once something came back. */
  sent: z.number().int(),
  returned: z.number().int(),
});
export const interFarmSchema = z.object({
  receivable: z.array(interFarmPairSchema),
  payable: z.array(interFarmPairSchema),
});

/**
 * Ziyan chips (P:13578; openapi `DamageJournalCategory`): tree loss, product, material, count difference, machinery,
 * infrastructure, other.
 */
export const writeOffCategorySchema = z.enum([
  'TREE_LOSS',
  'PRODUCT',
  'MATERIAL',
  'STOCKTAKE',
  'MACHINERY',
  'INFRASTRUCTURE',
  'OTHER',
]) satisfies z.ZodType<ApiSchemas['DamageJournalCategory']>;

/**
 * The categories of «+ Yeni qeyd» (P:13547): tree losses and count differences come by themselves. MATERIAL is a store
 * disposal (`POST /v1/stock-disposals`) or a kvartal's field material (pending BR-41); the rest a damage entry.
 */
export const manualWriteOffCategorySchema = writeOffCategorySchema.exclude([
  'TREE_LOSS',
  'STOCKTAKE',
]);

/** Where a Ziyan row lives (openapi `DamageSource`); with `id` the row's key. A closed lot's remainder is `MANUAL`. */
export const damageSourceSchema = z.enum([
  'TREE_LOSS',
  'DISPOSAL',
  'STOCKTAKE',
  'MANUAL',
  'SEASON_NO_HARVEST',
  'TARA_LOSS',
  'TARA_COUNT',
]) satisfies z.ZodType<ApiSchemas['DamageSource']>;

/**
 * `GET /v1/finance/damage-journal` row: ids only, no names (AN-192); the screen names them (D-j3). `value` and `unpriced`
 * are left out for a reader without the money: a null `unpriced` says hidden, a null `value` beside a flag not written.
 */
export const damageJournalRowSchema = z.object({
  farmId: z.string(),
  source: damageSourceSchema,
  category: writeOffCategorySchema,
  id: z.string(),
  businessDate: z.string(),
  createdAt: z.string(),
  writtenBy: z.string().nullable(),
  parcelId: z.string().nullable(),
  plantingId: z.string().nullable(),
  varietyId: z.string().nullable(),
  fromRow: z.number().int().nullable(),
  toRow: z.number().int().nullable(),
  trees: z.number().int().nullable(),
  materialId: z.string().nullable(),
  quantityMilli: z.number().int().nullable(),
  unitId: z.string().nullable(),
  machineId: z.string().nullable(),
  seasonId: z.string().nullable(),
  productId: z.string().nullable(),
  value: hiddenMoneySchema,
  unpriced: z.boolean().nullable().default(null),
  description: z.string().nullable(),
  reason: z.string().nullable(),
  lossReasonId: z.string().nullable(),
  lossReasonSystemKey: z.string().nullable(),
  taraTypeId: z.string().nullable(),
}) satisfies z.ZodType<Masked<ApiSchemas['DamageJournalRowResponseDTO']>>;

/** `GET /v1/finance/damage-journal/summary`: one row per category × source (the chips, owner Q569 a). */
export const damageSummarySchema = z.object({
  category: writeOffCategorySchema,
  source: damageSourceSchema,
  count: z.number().int(),
  valuedCount: hiddenMoneySchema,
  valueTotal: hiddenMoneySchema,
  trees: z.number().int(),
}) satisfies z.ZodType<Masked<ApiSchemas['DamageJournalSummaryResponseDTO']>>;

const damageSumSchema = z.object({
  count: z.number().int(),
  valuedCount: hiddenMoneySchema,
  valueTotal: hiddenMoneySchema,
  trees: z.number().int(),
});
/** `GET /v1/finance/damage-journal/totals`: the stat cards and the month headers, under the list's own filters. */
export const damageTotalsSchema = damageSumSchema.extend({
  manualCount: z.number().int(),
  autoCount: z.number().int(),
  months: z.array(damageSumSchema.extend({ month: z.string() })),
}) satisfies z.ZodType<Masked<ApiSchemas['DamageJournalTotalsResponseDTO']>>;

/**
 * `GET /v1/parcels/{id}/field-materials` (AN-87 field state read, inferred): the kvartal's material «sahədə», one row per
 * name with the quantity left (P:13824-13828, P:13852).
 */
export const fieldMaterialSchema = z.object({
  name: z.string(),
  unit: z.enum(['PIECE', 'METRE', 'KG', 'LITRE', 'SET']),
  quantityMilli: z.number().int(),
});

/**
 * `POST /v1/finance/write-offs/preview` (AN-110): the record modal's figures - the picked material's stock and FIFO value
 * of the typed quantity, and the kvartal's works of the last 14 days (N4b).
 */
export const writeOffPreviewSchema = z.object({
  material: z
    .object({
      availableMilli: z.number().int(),
      /** FIFO value of the quantity; null when unpriced (a field material always) or no quantity yet, left out = hidden. */
      value: z.number().int().nullable().optional(),
      isOver: z.boolean(),
    })
    .nullable(),
  recentWorks: z
    .array(
      z.object({
        id: z.string(),
        docNo: z.string(),
        businessDate: z.string(),
        taskName: z.string(),
        headcount: z.number().int(),
        responsibleName: z.string().nullable(),
        isPending: z.boolean(),
      }),
    )
    .nullable(),
});

/**
 * What «+ Xərc əlavə et» of a load card (P:16014-16015) or a lot card (P:12266-12267), or «Xərc yaz» of a machine card
 * (P:11111, TX2-22: the machine's orchard and the machine), hands the Məsrəf drawer, as router state `{ expenseFor }`;
 * the one definition the cards write and the finance page reads.
 */
export const expenseLinkStateSchema = z.object({
  expenseFor: z.discriminatedUnion('kind', [
    z.object({
      kind: z.enum(['SHIPMENT', 'LOT']),
      id: z.string(),
      farmId: z.string(),
      docNo: z.string(),
      categoryId: z.string().nullable(),
    }),
    z.object({ kind: z.literal('MACHINE'), id: z.string(), farmId: z.string() }),
  ]),
});

const taraPartySchema = z.object({ id: z.string(), name: z.string() }).nullable();

/**
 * A «Tara qəbzi» qaldı with the income toggle (P:11663-11670, P:15713-15725, S3 B11d2): nothing is written yet; the Gəlir
 * drawer opens prefilled with the receipt pending, as router state `{ taraIncome }`. `move` is the receipt request the
 * backend writes together with the income (AN-90); finance passes it on unread.
 */
export const taraIncomeStateSchema = z.object({
  taraIncome: z.object({
    farmId: z.string(),
    party: taraPartySchema,
    amount: z.number().int(),
    note: z.string(),
    move: z.record(z.string(), z.unknown()),
  }),
});

/** Göndərmələr tabs (P:12359): open, closed («Sonlandırılmış»), all. */
export const shipmentStatusSchema = z.enum(['OPEN', 'CLOSED', 'ALL']);

/** A backend answer whose money keys (`Keys`) are left out for a reader without the money, though openapi requires them. */
type Blind<Dto, Keys extends keyof Dto> = Omit<Dto, Keys> & { [Key in Keys]: Dto[Key] | null };
/** A flag read off hidden money (a cost known or not): left out with it, null here. */
const hiddenFlagSchema = z.boolean().nullable().default(null);
/** The open count of a list: the backend's money mask takes every key named `open`, so a reader without it has none. */
const openCountSchema = z.number().int().nullable().default(null);

/**
 * `GET /v1/finance/shipments?farmId&status&season&q&limit` (V6, P:1834-1885, logic P:12296-12371): one load per sale
 * with its full cost, net and margin, frozen once closed. Stats and tab counts are the server's. Without the money every
 * figure is null: a null `revenue` says hidden, a null `net` beside a revenue says the cost is not known.
 */
export const shipmentListSchema = z.object({
  /** Over every row the filters keep, not only the page (P:12364); `count` also pages «Daha çox». */
  stats: z.object({
    count: z.number().int(),
    revenue: hiddenMoneySchema,
    /** Σ net of the complete loads; null when none is complete. */
    net: hiddenMoneySchema,
    completeCount: hiddenMoneySchema,
    incompleteCount: hiddenMoneySchema,
  }),
  /** Tab counts after the season filter (P:12358). */
  counts: z.object({ open: openCountSchema, closed: z.number().int(), all: z.number().int() }),
  /** Season years with loads, newest first (P:12353). */
  seasons: z.array(z.string()),
  rows: z.array(
    z.object({
      /** The sale's id: the load is the sale (SSL:20). */
      id: z.string(),
      docNo: z.string(),
      businessDate: z.string(),
      partyName: z.string().nullable(),
      product: z.string(),
      quantityGram: z.number().int(),
      revenue: hiddenMoneySchema,
      /** The known part when incomplete («X + ?», P:12343). */
      fullCost: hiddenMoneySchema,
      /** Null while the variety has no cost price yet (no harvest fact or season cost): the load is incomplete. */
      net: hiddenMoneySchema,
      /** One decimal (P:12333). */
      marginPercent: z.number().nullable().default(null),
      closedAt: z.iso.datetime({ offset: true }).nullable(),
      ageDays: z.number().int(),
      reminderDays: z.number().int(),
      /** Open past its reminder days (P:12340). */
      isOverdue: z.boolean(),
    }),
  ),
});

/** A linked expense on a load or lot card with that target's weight share (P:16007, P:12260). */
const costExpenseLineSchema = z.object({
  kind: z.literal('EXPENSE'),
  eventId: z.string(),
  docNo: z.string(),
  categoryName: z.string(),
  partyName: z.string().nullable(),
  businessDate: z.string(),
  payment: z.enum(['PAID', 'OWED', 'RETRO']),
  /** The money keys are left out for a reader without the money. */
  recordAmount: z.number().int().optional(),
  /** This load's weight share, one decimal, when the expense covers several loads; null = all of it (or hidden). */
  sharePercent: z.number().nullable().default(null),
  amount: z.number().int().optional(),
  perKgE4: z.number().int().optional(),
});

/** One cost part of a load (P:16005-16008): production, a linked expense (its weight share), unreturned tara. */
const shipmentLineSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('PRODUCTION'),
    /** The live variety cost price, ₼/kq × 10⁴; null = no harvest fact / season cost yet. */
    rateE4: hiddenMoneySchema,
    amount: hiddenMoneySchema,
    /** Of a lot sale (F2-01, P:16214): the kg outside its lots, «İstehsal — anbardan». */
    quantityGram: z.number().int().optional(),
    isRest: z.boolean().default(false),
  }),
  /** One take of a lot sale at its lot's sort maya (production + lot costs, P:12483-12504, AN-171). */
  z.object({
    kind: z.literal('LOT'),
    /** null = the lot is gone («silinmiş lot»). */
    lotDocNo: z.string().nullable(),
    quantityGram: z.number().int(),
    rateE4: hiddenMoneySchema,
    amount: hiddenMoneySchema,
  }),
  costExpenseLineSchema,
  z.object({
    kind: z.literal('TARA'),
    docNos: z.array(z.string()),
    amount: hiddenMoneySchema,
    perKgE4: hiddenMoneySchema,
  }),
]);

/**
 * The openapi cost line by the `kind` the backend sends (BE shipment-line-kind.enum, expense-line-response.dto.ts:6):
 * its discriminator has no mapping, so the generated types name the DTO there instead of the enum value.
 */
type CostLineDto<Dto extends { kind: string }, Kind extends string> = Omit<Dto, 'kind'> & {
  kind: Kind;
};
/** The money keys are left out without finance.SEE_MONEY, though openapi requires them. */
type ExpenseLineDto = CostLineDto<
  Omit<ApiSchemas['ExpenseLineResponseDTO'], 'recordAmount' | 'amount' | 'perKgE4'> &
    Partial<Pick<ApiSchemas['ExpenseLineResponseDTO'], 'recordAmount' | 'amount' | 'perKgE4'>>,
  'EXPENSE'
>;
type ShipmentLineDto =
  | CostLineDto<ApiSchemas['ShipmentCardLotLineDTO'], 'LOT'>
  | CostLineDto<ApiSchemas['ShipmentCardProductionLineDTO'], 'PRODUCTION'>
  | CostLineDto<Blind<ApiSchemas['ShipmentCardTaraLineDTO'], 'amount' | 'perKgE4'>, 'TARA'>
  | ExpenseLineDto;

/** The figures a closing freezes (P:16031). Per-kq values are ₼/kq × 10⁴. */
export const shipmentFiguresSchema = z.object({
  lines: z.array(shipmentLineSchema),
  fullCost: z.number().int(),
  fullPerKgE4: z.number().int().nullable(),
  revenuePerKgE4: z.number().int(),
  net: z.number().int().nullable(),
  netPerKgE4: z.number().int().nullable(),
  marginPercent: z.number().nullable(),
});

/**
 * openapi `GET /v1/finance/sales/{id}/card?farmId` `ShipmentCardResponseDTO` (P:3391-3426, logic P:12313-12334,
 * P:16000-16046): weight, revenue, the production and full cost, net, margin in basis points, the reminder and the
 * closing; close, reopen and the reminder answer it too. The cost lines come on an open card only: a closed one keeps
 * its frozen figures without them.
 */
export const shipmentCardSchema = z.object({
  saleId: z.string(),
  docNo: z.string(),
  businessDate: z.string(),
  weightGram: z.number().int(),
  // The money keys are left out for a reader without the money.
  revenue: hiddenMoneySchema,
  productionCost: hiddenMoneySchema,
  fullCost: hiddenMoneySchema,
  net: hiddenMoneySchema,
  marginBp: hiddenMoneySchema,
  costKnown: hiddenFlagSchema,
  closed: z.boolean(),
  closedAt: z.string().nullable(),
  closedBy: z.string().nullable(),
  reminderDays: z.number().int(),
  ageDays: z.number().int(),
  overdue: z.boolean(),
  lines: z.array(shipmentLineSchema).optional(),
  fullPerKgE4: hiddenMoneySchema,
  revenuePerKgE4: hiddenMoneySchema,
  netPerKgE4: hiddenMoneySchema,
  /** The farm's Logistika category «+ Xərc əlavə et» starts with. */
  costCategoryId: z.string().nullable(),
  closedByName: z.string().nullable(),
}) satisfies z.ZodType<
  Omit<Blind<ApiSchemas['ShipmentCardResponseDTO'], 'revenue' | 'costKnown'>, 'lines'> & {
    lines?: ShipmentLineDto[];
  }
>;

/**
 * `GET /v1/balances/summary?farmId`: section card totals and the receivable aging chips. NOT IN BACKEND YET
 * (docs/API_NEEDS.md AN-104, AN-103; inter-farm AN-102), path and names (inferred).
 */
export const balanceSummarySchema = z.object({
  today: z.object({
    payable: z.number().int(),
    receivable: z.number().int(),
    payableCount: z.number().int(),
    receivableCount: z.number().int(),
  }),
  receivableExternal: z.number().int(),
  payableExternal: z.number().int(),
  /** The open party-less credit debt, inside `payableExternal` (owner Q648 b, OD-g-6, BR-98); absent until it ships. */
  payableNoParty: z.number().int().nonnegative().optional(),
  /** The newest businessDate of those records over the farms answered. */
  payableNoPartyLastDate: z.string().nullable().optional(),
  /**
   * That debt per orchard of the scope with one, for «Bütün bağlar» (owner Q684 b, BR-158); absent until it ships.
   * `lastDate`: the newest businessDate of the orchard's open party-less OWED records (P:8325 `lastIso`).
   */
  payableNoPartyByFarm: z
    .array(
      z.object({
        farmId: z.string(),
        amount: z.number().int().nonnegative(),
        lastDate: z.string().nullable().optional(),
      }),
    )
    .optional(),
  receivableInterFarm: z.number().int(),
  payableInterFarm: z.number().int(),
  receivableAging: z.array(z.object({ bucket: ageBucketSchema, amount: z.number().int() })),
});

/** Receivable aging totals of a party (openapi `AgingTotalsResponseDTO`): what it owes, by the age of each record. */
const agingSchema = z.object({
  age0To30: z.number().int(),
  age31To60: z.number().int(),
  age61To90: z.number().int(),
  ageOver90: z.number().int(),
}) satisfies z.ZodType<ApiSchemas['AgingTotalsResponseDTO']>;
export type Aging = z.infer<typeof agingSchema>;

/**
 * `GET /v1/balances?farmId&side` row (openapi `PartyBalanceListItemResponseDTO`, BW8j2): `balance` positive = the farm
 * owes. `overdueDays` and `dueToday` are left out for a reader without the money (they tell the balance's sign).
 */
export const partyBalanceRowSchema = z.object({
  partyId: z.string(),
  name: z.string(),
  type: z.enum(['CUSTOMER', 'SUPPLIER', 'LANDOWNER']),
  balance: z.number().int(),
  aging: agingSchema.nullable(),
  overdueDays: z.number().int().nullable().optional(),
  dueToday: z.boolean().optional(),
  farmId: z.string(),
  lastMovementDate: z.string().nullable(),
  openCount: z.number().int(),
}) satisfies z.ZodType<ApiSchemas['PartyBalanceListItemResponseDTO']>;

/**
 * `GET /v1/balances/employees` row (openapi `EmployeeBalanceResponseDTO`): positive = the farm owes the salary. Who and
 * how much are left out for a reader without the farm's salaries (OQ2 §77.1).
 */
export const employeeBalanceRowSchema = z.object({
  employeeId: z.string().optional(),
  name: z.string().optional(),
  surname: z.string().nullable().optional(),
  active: z.boolean(),
  balance: z.number().int().optional(),
  farmId: z.string(),
}) satisfies z.ZodType<ApiSchemas['EmployeeBalanceResponseDTO']>;

/**
 * `GET /v1/balances/wages/categories?farmId` (openapi `WageCategoryBalanceResponseDTO`): a crew's open wages per
 * day-labour category, `balance` positive = the farm owes, with the pay schedule's next day (AN-103).
 */
export const crewBalanceRowSchema = z.object({
  categoryId: z.string(),
  name: z.string(),
  balance: z.number().int(),
  overdueDays: z.number().int().nullable(),
  lastMovementDate: z.string().nullable(),
  schedule: scheduleSchema,
  /**
   * The crew's pay period, its own override (owner Q707 a, AN-378, BR-149) or the farm's general one: what the
   * «Verəcək» chip cycles from.
   */
  payPeriod: payPeriodSchema,
  /** Its open wage records («· N qeyd», P:9149). */
  openCount: z.number().int(),
  farmId: z.string(),
}) satisfies z.ZodType<ApiSchemas['WageCategoryBalanceResponseDTO']>;

/** `GET /v1/balances/wages` row (openapi `WageDebtResponseDTO`); with `?categoryId=` the sums are that crew's share. */
export const wageDebtSchema = z.object({
  eventId: z.string(),
  docNo: z.string(),
  businessDate: z.string(),
  amount: z.number().int(),
  open: z.number().int(),
  dueOn: z.string(),
  overdueDays: z.number().int().nullable(),
  categoryId: z.string().optional(),
  description: z.string().optional(),
}) satisfies z.ZodType<ApiSchemas['WageDebtResponseDTO']>;

/** `GET /v1/balances/nisye` row (openapi `OpenCreditResponseDTO`): one open credit owed to the farm. */
export const openCreditSchema = z.object({
  kind: z.enum(['OPENING', 'EVENT']),
  id: z.string(),
  docNo: z.string().nullable(),
  businessDate: z.string(),
  amount: z.number().int(),
  open: z.number().int(),
  dueDate: z.string().nullable(),
  overdueDays: z.number().int().nullable(),
  dueToday: z.boolean(),
  partyId: z.string(),
  partyName: z.string(),
  farmId: z.string().optional(),
});
export type OpenCredit = z.infer<typeof openCreditSchema>;

/** `GET /v1/finance/payroll-today` (openapi `PayrollTodayResponseDTO`, T-8.3d): what is due by the farm's today. */
export const payrollTodaySchema = z.object({
  wages: z.array(
    z.object({
      farmId: z.string(),
      scheduleCategoryId: z.string().nullable(),
      schedule: payScheduleSchema,
      count: z.number().int(),
      open: z.number().int(),
      oldestDueOn: z.string(),
      overdueDays: z.number().int(),
      today: z.boolean(),
    }),
  ),
  /** More groups than the 100 sent; `employeesMore` the same of the people. */
  wagesMore: z.boolean(),
  employees: z.array(
    z.object({
      farmId: z.string(),
      /** Who and how much are left out for a reader without the farm's salaries (OQ2 §77.1). */
      employeeId: z.string().optional(),
      name: z.string().optional(),
      surname: z.string().nullable().optional(),
      open: z.number().int().optional(),
      oldestDueOn: z.string(),
      overdueDays: z.number().int(),
      /** The unpaid salary months due, YYYY-MM oldest first (P:9257; AN-377). */
      months: z.array(z.string()).optional(),
      /** Its other open records due (P:9257 «+ k qeyd»; AN-377). */
      otherCount: z.number().int().optional(),
    }),
  ),
  employeesMore: z.boolean(),
});
export type PayrollToday = z.infer<typeof payrollTodaySchema>;

/**
 * `GET /v1/balances/today?farmId` (owner Q596 b, BR-62): what the farm owes the registry parties (suppliers,
 * landowners) due today or earlier, one row per party and farm, with the party's whole debt; 100 rows, then `more`.
 */
export const partyDuesSchema = z.object({
  payables: z.array(
    z.object({
      partyId: z.string(),
      partyName: z.string(),
      /** Registry parties only (owner Q596 b, FF-f-4): the wages and salaries due have their own reads. */
      partyType: balancePartyTypeSchema.extract(['CUSTOMER', 'SUPPLIER', 'LANDOWNER']),
      farmId: z.string(),
      amount: z.number().int(),
      /** 0 = due today. */
      overdueDays: z.number().int(),
      openCount: z.number().int(),
      partyTotal: z.number().int(),
    }),
  ),
  more: z.boolean(),
});

/** `GET /v1/finance/salaries/pending` row (openapi `SalaryPendingResponseDTO`): a month's salaries not yet booked. */
export const salaryPendingSchema = z.object({
  farmId: z.string(),
  month: z.string(),
  employeeCount: z.number().int(),
  amount: hiddenMoneySchema,
  dueOn: z.string().nullable(),
  /** Days past `dueOn` («gecikib N gün», P:2074-2081); null when it is not past. */
  overdueDays: z.number().int().nullable(),
}) satisfies z.ZodType<ApiSchemas['SalaryPendingResponseDTO']>;
export type SalaryPending = z.infer<typeof salaryPendingSchema>;

/** A debt of the party detail (openapi `DebtCoverResponseDTO` / `ReceivableCoverResponseDTO`) + the mock's extras. */
const coverSchema = z.object({
  kind: z.enum(['OPENING', 'EVENT']),
  id: z.string(),
  docNo: z.string().nullable(),
  businessDate: z.string(),
  amount: z.number().int(),
  covered: z.number().int(),
  open: z.number().int(),
  /** A receivable's age, due day and days late (`ReceivableCoverResponseDTO`); a payable has none. */
  bucket: ageBucketSchema.optional(),
  dueDate: z.string().nullable().optional(),
  overdueDays: z.number().int().nullable().optional(),
  /** Pending extras (AN-104): the record's words and weight. */
  description: z.string().optional(),
  quantityGram: z.number().int().nullable().optional(),
});

/** A party that is not a customer holding our advance (P:12802-12817): pending extra (AN-147). */
const advanceSchema = z.object({
  paidOut: z.number().int(),
  paidOutCount: z.number().int(),
  refunded: z.number().int(),
  refundedCount: z.number().int(),
  owed: z.number().int(),
  owedCount: z.number().int(),
  /** The opening records alone (signed). */
  opening: z.number().int(),
  /** The party's unpaid credit income: paidOut − refunded − owed + opening + creditIncome = the advance left. */
  creditIncome: z.number().int(),
  records: z.array(
    z.object({
      id: z.string(),
      docNo: z.string().nullable(),
      businessDate: z.string(),
      /** Category, or the material of a credit purchase. */
      description: z.string(),
      amount: z.number().int(),
      coverage: z.enum(['FULL', 'PART', 'OPEN']),
    }),
  ),
});

/**
 * `GET /v1/balances/{partyId}?farmId` (openapi `PartyBalanceDetailResponseDTO`): the party's debts with what payments
 * cover. The summary lines the dialog shows beyond them (sales total, payments in, last movement, the advance block)
 * are the mock's pending extras (AN-104, AN-147); the real backend's answer shows «—» there.
 */
export const partyBalanceDetailSchema = z.object({
  partyId: z.string(),
  name: z.string(),
  /** WORKER: a crew's detail by its category, the pending extension of BR-78 (the mock's). */
  type: z.enum(['CUSTOMER', 'SUPPLIER', 'LANDOWNER', 'WORKER']),
  balance: z.number().int(),
  payables: z.array(coverSchema),
  receivables: z.array(coverSchema),
  lastMovementDate: z.string().nullable().optional(),
  salesTotal: z.number().int().optional(),
  paymentsIn: z.number().int().optional(),
  advance: advanceSchema.nullable().optional(),
});

/** `GET /v1/balances/employees/{employeeId}` (openapi `EmployeeBalanceDetailResponseDTO`): its owed salaries. */
export const employeeBalanceDetailSchema = z.object({
  employeeId: z.string().optional(),
  salaries: z.array(
    z.object({
      id: z.string(),
      docNo: z.string(),
      businessDate: z.string(),
      salaryMonth: z.string().nullable(),
      amount: z.number().int(),
      covered: z.number().int(),
      open: z.number().int(),
    }),
  ),
});

/** The rows the screens show for a balance (parties, crews, employees), built from the reads above. */
export type BalanceRow = {
  partyId: string;
  partyName: string;
  partyType: z.infer<typeof balancePartyTypeSchema>;
  farmId: string;
  farmName: string;
  /** What is owed, unsigned (the side says who owes). */
  amount: number;
  lastMovementDate: string | null;
  /** The oldest open part of a receivable (`aging`); null when the backend gives none. */
  ageBucket: z.infer<typeof ageBucketSchema> | null;
  aging: Aging | null;
  overdueDays: number | null;
  openCount: number | null;
  schedule: z.infer<typeof scheduleSchema>;
  /** A crew's pay period the «Verəcək» chip cycles from (Q707 a); absent elsewhere. */
  payPeriod?: z.infer<typeof payPeriodSchema>;
};

/** An open record of a payee: a party's debt, a crew's wage or an employee's salary (the payment picks these). */
export type PayeeItem = {
  id: string;
  kind: 'OPENING' | 'EVENT' | 'SALE' | 'WAGE' | 'SALARY';
  docNo: string | null;
  businessDate: string;
  dueDate: string | null;
  description: string;
  quantityGram: number | null;
  remaining: number;
  overdueDays: number | null;
};

/** The party detail as the dialog shows it. */
export type PartyBalance = {
  partyId: string;
  partyName: string;
  partyType: z.infer<typeof balancePartyTypeSchema>;
  farmId: string;
  farmName: string;
  amount: number;
  lastMovementDate: string | null;
  ageBucket: z.infer<typeof ageBucketSchema> | null;
  opening: { amount: number; remaining: number } | null;
  salesTotal: number | null;
  paymentsIn: number | null;
  /** Open records on the balance's side, the opening among them. */
  items: PayeeItem[];
  advance: z.infer<typeof advanceSchema> | null;
};

export const paymentDirectionSchema = z.enum(['IN', 'OUT']);

/**
 * `POST /v1/payments/preview` answer: what the payment modal shows before the save. Money in of a writer without the
 * money comes without its figures (BE payment-preview.service.ts).
 */
export const paymentPreviewSchema = z.object({
  /** The payee's open balance on the payment's side («Qalıq borc», the prototype `payAsk.max`). */
  open: hiddenMoneySchema,
  /** Sum of the picked records' remaining; null without targets. */
  targetsRemaining: hiddenMoneySchema,
  /** The amount beyond `open`: it becomes an advance / over-receipt on the payee's balance. */
  overpay: hiddenMoneySchema,
  cashBalance: hiddenMoneySchema,
  /** R-01: money out over the farm kassa. */
  overdraft: z.object({ balance: z.number().int() }).nullable(),
  /** B10: the payment may not be dated before the debt it pays. */
  minDate: z.string().nullable(),
});

/** `ÖD-` receipt (openapi `PaymentResponseDTO`): the answer of every payment write and of its void (BW8j2). */
export const paymentSchema = z.object({
  id: z.string(),
  docNo: z.string(),
  farmId: z.string(),
  direction: paymentDirectionSchema,
  payee: z.enum(['PARTY', 'WAGE', 'EMPLOYEE']),
  partyId: z.string().nullable(),
  /** The optional keys are left out for a reader without the money or, on a salary, without the salaries read. */
  employeeId: z.string().nullable().optional(),
  businessDate: z.string(),
  amount: z.number().int().optional(),
  assignedById: z.string().nullable(),
  paidById: z.string().nullable(),
  paidByUser: z.boolean(),
  receivedById: z.string().nullable(),
  receivedByUser: z.boolean(),
  note: z.string().nullable().optional(),
  status: z.enum(['CONFIRMED', 'VOID']),
  voidReason: z.string().nullable().optional(),
  targets: z.array(
    z.object({
      seq: z.number().int(),
      eventId: z.string().nullable(),
      openingId: z.string().nullable(),
      amount: z.number().int().nullable().optional(),
    }),
  ),
});

/** A typed manat amount: digits with up to two decimals, comma or point. */
const MONEY = /^\d+([.,]\d{1,2})?$/;
export function isMoney(value: string) {
  return MONEY.test(value.trim());
}

/** The most a record or the initial investment may be, in qepik (openapi: 1 000 000 000 ₼). */
export const MAX_RECORD_AMOUNT = 100_000_000_000;
/** A typed amount over it: the form says so before the request. */
export const isOverAmount = (value: string) =>
  isMoney(value) && Number(value.trim().replace(',', '.')) * 100 > MAX_RECORD_AMOUNT;
/** A typed loss value the backend takes (openapi `value` ≤ 100 000 000 000 qəpik). */
export const isDamageValue = (value: string) =>
  isMoney(value) && Number(value.trim().replace(',', '.')) * 100 <= MAX_RECORD_AMOUNT;

/** Payment modal fields: typed decimals and ids; the backend decides the rest. */
export const paymentFormSchema = z.object({
  amount: z
    .string()
    .refine(
      (value) => isMoney(value) && Number(value.replace(',', '.')) > 0 && !isOverAmount(value),
    ),
  assignedById: z.string(),
  executedById: z.string().min(1),
  date: z.string().min(1),
  note: z.string(),
});

/**
 * Kassa count F8 figures before the save (C17): the system balance and, once a sum is typed, counted − system. NOT IN
 * BACKEND YET: AN-101 (`POST /v1/cash-counts/preview`, inferred), mocked in MSW.
 */
export const cashCountPreviewSchema = z.object({
  systemBalance: z.number().int(),
  difference: z.number().int().nullable(),
});

/** `POST /v1/cash-counts` answer (openapi): the box holds `countedAmount` from now on; `difference` = counted − system. */
export const cashCountSchema: z.ZodType<ApiSchemas['CashCountResponseDTO']> = z.object({
  id: z.string(),
  farmId: z.string(),
  docNo: z.string(),
  businessDate: z.string(),
  systemAmount: z.number().int(),
  countedAmount: z.number().int(),
  difference: z.number().int(),
  reason: z.string().nullable(),
  status: z.enum(['CONFIRMED', 'VOID']),
  voidReason: z.string().nullable(),
});

export const cashOperationKindSchema = z.enum([
  'TRANSFER',
  'OWNER_WITHDRAWAL',
  'CASH_IN',
  'CASH_OUT',
  'OPENING',
]);

/** `POST /v1/cash-operations/preview` answer: R-01; the balance on the form is `/accounts/cash`. */
export const cashOperationPreviewSchema = z.object({
  overdraft: z.object({ balance: z.number().int() }).nullable(),
});

/**
 * Məsrəf drawer figures (AN-96, inferred path `POST /v1/finance/events/preview`): the line Σ the save sends as the
 * amount (C13), the kassa and its overdraft with the shortfall the «Sahibkar qoyuluşu» prefill takes (C14), the closed
 * seasons the date falls in (R-07f gate), and per-line row errors (R-05).
 */
export const expensePreviewSchema = z.object({
  total: hiddenMoneySchema,
  cashBalance: hiddenMoneySchema,
  /** BALANCE: the kassa now is short; PAST_DATE: a day since the date is, `balance` is that day's closing. */
  overdraft: z
    .object({
      kind: z.enum(['BALANCE', 'PAST_DATE']),
      balance: z.number().int(),
      shortfall: z.number().int(),
    })
    .nullable(),
  lateSeasons: z.array(
    z.object({ productName: z.string(), startOn: z.string(), endOn: z.string() }),
  ),
  lineErrors: z.array(
    z.object({
      index: z.number().int(),
      /** «5» or «1-15» inside the parcel's rows. */
      rowsInvalid: z.boolean(),
      /** Rows of the range where the picked variety is not planted. */
      missingRows: z.array(z.number().int()),
    }),
  ),
  /** The linked loads with the weight share of the amount (P:15636-15640, AN-112, inferred); empty without links. */
  shipments: z
    .array(
      z.object({
        id: z.string(),
        docNo: z.string(),
        businessDate: z.string(),
        partyName: z.string().nullable(),
        quantityGram: z.number().int(),
        /** One decimal. */
        sharePercent: z.number().nullable().default(null),
        amount: hiddenMoneySchema,
        /** A closed load takes no new expense (P:15665). */
        isClosed: z.boolean(),
      }),
    )
    // Only a linked expense has it: a Sərmayə or plain preview without it still parses.
    .default([]),
  /** The linked storage lots with the weight share of the amount (P:15652-15657, AN-111, inferred); empty without. */
  lots: z
    .array(
      z.object({
        id: z.string(),
        docNo: z.string(),
        businessDate: z.string(),
        product: z.string(),
        quantityGram: z.number().int(),
        /** One decimal. */
        sharePercent: z.number().nullable().default(null),
        amount: hiddenMoneySchema,
        /** A closed («YEKUN») lot takes no new expense (R-42, P:15650). */
        isClosed: z.boolean(),
      }),
    )
    .default([]),
});

/** `KS-` operation as `POST /v1/cash-operations` / `/{id}/cancel` answer it (FN-3, FN-5); names (inferred). */
/**
 * «+ İlkin qalıq» (audit F-1): a party debt from before the system, openapi `OpeningBalanceResponseDTO`: RECEIVABLE
 * the party owes us, PAYABLE we owe it.
 */
export const openingBalanceSchema = z.object({
  id: z.string(),
  farmId: z.string(),
  partyId: z.string(),
  partyName: z.string(),
  direction: z.enum(['RECEIVABLE', 'PAYABLE']),
  amount: hiddenMoneySchema,
  businessDate: z.string(),
  note: z.string().nullable(),
  status: z.enum(['CONFIRMED', 'VOID']),
  voidReason: z.string().nullable(),
});

/** `CashOperationResponseDTO`: the fields the kassa screens read (the answer of a write, the opening list). */
export const cashOperationSchema = z.object({
  id: z.string(),
  docNo: z.string(),
  op: cashOperationKindSchema,
  status: z.enum(['CONFIRMED', 'VOID']),
}) satisfies z.ZodType<
  Pick<ApiSchemas['CashOperationResponseDTO'], 'id' | 'docNo' | 'op' | 'status'>
>;

/**
 * Payment state of a money record (FINANCE_SPEC 2.2, P:9003-9008): booked paid, owed, partly or fully closed by
 * payments (R-24 FIFO and targeted), «Köhnə qeyd», void. NOT IN BACKEND YET as a row field (AN-93), names (inferred).
 */
export const expenseStateSchema = z.enum(['PAID', 'OWED', 'PARTIAL', 'SETTLED', 'RETRO', 'VOID']);
/** Where a Məsrəf row comes from: typed in, a material purchase `MA-`, field-work labour `Sİ-`, salary `MW-`. */
export const expenseSourceSchema = z.enum(['MANUAL', 'PURCHASE', 'FIELD_WORK', 'SALARY', 'SALE']);

/**
 * What the mock keeps serving on a record beside `FinEventResponseDTO` (owner rule «frontend logic first», Q494 a): the
 * state with what is left (BR-63, AN-93), the payee's open balance, the stored texts (BR-22) and a sale's covered part.
 * Shown when present; without them the screens show the DTO's own fields, names joined by id (D-j3) and «—».
 */
const recordExtras = {
  source: expenseSourceSchema.optional(),
  state: expenseStateSchema.optional(),
  remaining: z.number().int().optional(),
  partyOwed: z.number().int().nullable().optional(),
  partyType: balancePartyTypeSchema.nullable().optional(),
  categoryName: z.string().nullable().optional(),
  partyName: z.string().nullable().optional(),
  description: z.string().optional(),
  assignedByName: z.string().nullable().optional(),
  paidByName: z.string().nullable().optional(),
  product: z.string().nullable().optional(),
  covered: z.number().int().optional(),
  /** The names the record was written with that differ from today's (AM3, audit F-7; AN-381, BR-152). */
  formerNames: z.array(z.string()).optional(),
};

/**
 * One record of `GET /v1/finance/events` (openapi `FinEventResponseDTO`, the fields the screens read) + the extras. The
 * optional keys of the DTO are left out for a reader without the money or, on a monthly salary, without the salaries.
 */
export const finEventSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  farmId: z.string(),
  docNo: z.string(),
  kind: z.enum(['EXPENSE', 'CAPEX', 'INCOME']),
  businessDate: z.string(),
  categoryId: z.string().nullable(),
  partyId: z.string().nullable(),
  amount: z.number().int().optional(),
  payment: z.enum(['PAID', 'OWED', 'RETRO']),
  sourceModule: z.string().nullable(),
  sourceId: z.string().nullable(),
  assignedById: z.string().nullable(),
  paidById: z.string().nullable(),
  receivedById: z.string().nullable(),
  varietyId: z.string().nullable(),
  employeeId: z.string().nullable().optional(),
  salaryMonth: z.string().nullable(),
  productName: z.string().nullable(),
  quantityGram: z.number().int().nullable(),
  price: z.number().int().nullable().optional(),
  saleType: z.enum(['LOCAL', 'EXPORT']).nullable(),
  destCountry: z.string().nullable(),
  destMarket: z.string().nullable(),
  dueDate: z.string().nullable(),
  note: z.string().nullable().optional(),
  status: z.enum(['CONFIRMED', 'VOID']),
  voidReason: z.string().nullable().optional(),
  machineId: z.string().nullable(),
  ...recordExtras,
}) satisfies z.ZodType<
  Omit<
    ApiSchemas['FinEventResponseDTO'],
    'updatedAt' | 'paidByUser' | 'receivedByUser' | 'seasonId' | 'channelId' | 'phiFlag' | 'lines'
  >
>;

/**
 * The page window of a record list (`/finance/events`, `/finance/other-income`) and its figures in `meta.sum`: the
 * group's card sum (left out for a reader without the money), the rows matching the filters, every row before them.
 */
export const recordListMetaSchema = pageMetaSchema.extend({
  sum: z.object({
    groupTotal: hiddenMoneySchema,
    matchedTotal: z.number().int(),
    scopeTotal: z.number().int(),
  }),
});

/** `GET /v1/finance/summary?farmId&kind=EXPENSE&year`: «Ümumi məsrəf» card. NOT IN BACKEND YET (AN-94), (inferred). */
export const expenseSummarySchema = z.object({
  total: z.number().int(),
  /** Years with records and the current one, newest first. */
  years: z.array(z.string()),
});

/**
 * `GET /v1/finance/capex-summary?farmId`: the Sərmayə cards and the category filter of its rows, which also holds the
 * «… — anbar alışı» names (P:10793). NOT IN BACKEND YET (AN-94, AN-113), (inferred). `grandTotal` = «ilkin sərmayə ilə
 * cəmi» (P:10816).
 */
export const capexSummarySchema = z.object({
  total: hiddenMoneySchema,
  initialCapital: hiddenMoneySchema,
  grandTotal: hiddenMoneySchema,
  categories: z.array(z.object({ name: z.string(), ids: z.string() })),
});

/**
 * `GET /v1/finance/income-summary?farmId` (W4b, S8:208) as «Satış xülasəsi» reads it (owner 2026-10-30, Q54: as the
 * prototype, with the live maya in the note): the farm totals, the Yerli / İxrac cards, the `denominator` warning.
 * `cost` and `margin` are null while no harvest fact exists; every money key is left out for a reader without the money.
 */
export const incomeSummarySchema = z.object({
  salesTotal: hiddenMoneySchema,
  quantityGram: z.number().int(),
  /** Qəpik per kq. */
  averagePrice: hiddenMoneySchema,
  cost: hiddenMoneySchema,
  margin: hiddenMoneySchema,
  /** «Canlı maya» of the note (P:12535), ₼/kq × 10⁴; null while no harvest fact exists. */
  costPerKgE4: hiddenMoneySchema,
  /**
   * The live maya per orchard × fruit (owner Q54 a 2026-11-08, Q71 a 2026-11-09; Decisions.md:32): each sold fruit with
   * harvest facts, its maya ₼/kq × 10⁴ and its sold weight; `farmName` only under «Bütün bağlar».
   */
  costPerKgByFruit: z
    .array(
      z.object({
        farmName: z.string().nullable(),
        productName: z.string(),
        costPerKgE4: hiddenMoneySchema,
        quantityGram: z.number().int(),
      }),
    )
    .default([]),
  /** The sales with no maya (no harvest fact), out of `cost` and `margin` and named on the card (owner Q70 a). */
  uncosted: z
    .object({
      products: z.array(z.string()),
      quantityGram: z.number().int(),
      amount: hiddenMoneySchema,
    })
    .nullable()
    .default(null),
  channels: z.array(
    z.object({
      key: z.enum(['LOCAL', 'EXPORT']),
      amount: hiddenMoneySchema,
      count: z.number().int(),
      averagePrice: hiddenMoneySchema,
      sharePercent: hiddenMoneySchema,
    }),
  ),
  /** Sales far over the harvest facts: the maya ₼/kq is not to be trusted (D4, P:14231). */
  denominator: z
    .object({ harvestedGram: z.number().int(), soldGram: z.number().int(), ratio: z.number() })
    .nullable(),
  writeOffs: z.object({ amount: hiddenMoneySchema, count: z.number().int() }).nullable(),
});

/**
 * F1 figures (`POST /v1/finance/sales/preview`): the amount in SQL (PSl:25), the kassa, the stock line of the picked
 * variety, the PHI gate over the sold weight (P:15460-15469, AN-98) and the due date / beh checks. A writer without the
 * money gets no amount, no kassa and no `hasPrice`.
 */
export const incomePreviewSchema = z.object({
  amount: hiddenMoneySchema,
  cashBalance: hiddenMoneySchema,
  stock: z
    .object({
      harvestedGram: z.number().int(),
      soldGram: z.number().int(),
      remainingGram: z.number().int(),
      overGram: z.number().int(),
      /** Kg of the sort left in the farm's open own lots: line kg less lot sales (P:15577-15578, P:15621, AN-122). */
      inLotsGram: z.number().int(),
      /** The remainder outside those lots, never below 0. */
      freeGram: z.number().int(),
      /** With the lot block on (P:15526-15535): the kg outside the lots, and how far it passes the remainder. */
      nonLotGram: z.number().int().default(0),
      nonLotOverGram: z.number().int().default(0),
      /** Else, with own-lot kg: how far the part outside plus the own lots pass the remainder. */
      withLotsOverGram: z.number().int().default(0),
    })
    .nullable(),
  /** The product's journal harvest against its sales with this one (P:15664-15668, AN-168); null = no warning. */
  journal: z.object({ harvestedGram: z.number().int(), soldGram: z.number().int() }).nullable(),
  /**
   * The lot block of the sort (R-43, P:15566-15625, AN-111, inferred): `CHOICE` = grown with an open purchase lot,
   * `OPTIONAL` = other open lots; the open lots with their rest of this sort; the checks of the sent `lotTake`.
   */
  lots: z
    .object({
      mode: z.enum(['OPTIONAL', 'CHOICE', 'FORCED']),
      options: z.array(
        z.object({
          lotId: z.string(),
          docNo: z.string(),
          businessDate: z.string(),
          place: z.object({ kind: z.enum(['OWN', 'EXTERNAL']), name: z.string() }).nullable(),
          isPurchase: z.boolean(),
          remainingGram: z.number().int(),
        }),
      ),
      /** The farm has more open lots of the sort than the 100 listed. */
      optionsMore: z.boolean(),
      /** One per sent line, in order. */
      lines: z.array(z.object({ isOver: z.boolean() })),
      sumGram: z.number().int(),
      isSumOver: z.boolean(),
      /** Kg the farm's stock gives besides the lots (0 = none). */
      restGram: z.number().int(),
      /** Kg a lot-only sort still misses (0 = none). */
      shortGram: z.number().int(),
    })
    .nullable()
    .default(null),
  phi: z
    .object({
      fromGram: z.number().int(),
      toGram: z.number().int(),
      varietyName: z.string(),
      entries: z.array(
        z.object({
          docNo: z.string(),
          businessDate: z.string(),
          fromGram: z.number().int(),
          toGram: z.number().int(),
          materialName: z.string(),
          safeFrom: z.string(),
          /** AN-383 / BR-154 (owner Q715 a): the spray day and PHI days of the flag; null until the backend sends them. */
          sprayedOn: z.string().nullable().default(null),
          phiDays: z.number().int().nullable().default(null),
        }),
      ),
    })
    .nullable(),
  /**
   * The sale's tara block (P:15561-15565, P:15688-15699; AN-90 / AN-122 extension, inferred), null for other income: the
   * active tara types of the sale's farm with their farm balance (milli-units), and one answer per sent `taraLines`
   * line: the type's balance (null = no such type), over it (the lines of one type add up, no negative balance) and a
   * priced type. A non-returning line books no expense: its residual value reaches maya by depreciation; the line's
   * `residualValueQepik` is that backend figure, shown as sent, «—» while absent (owner Q453 b, Z-07 b, Q464 b, BR-08).
   */
  tara: z
    .object({
      types: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          unit: z.string(),
          inFarmMilli: z.number().int(),
        }),
      ),
      lines: z.array(
        z.object({
          balanceMilli: z.number().int().nullable(),
          isOver: z.boolean(),
          hasPrice: hiddenFlagSchema,
          residualValueQepik: z.number().int().nullable().optional(),
        }),
      ),
    })
    .nullable()
    .default(null),
  dueBeforeSale: z.boolean(),
  /** A due date already past (allowed with a reason, QS-057): how late it starts. */
  dueLateDays: z.number().int().nullable(),
  advanceOver: z.boolean(),
});

const mayaSeasonSchema = z.object({
  id: z.string(),
  productId: z.string(),
  startOn: z.string(),
  endOn: z.string().nullable(),
  status: z.enum(['OPEN', 'CLOSED']),
}) satisfies z.ZodType<ApiSchemas['MayaSeasonDTO']>;

/** openapi `GET /v1/finance/product-balance?farmId&seasonId` (BW8j5): one season, by variety id. */
export const productBalanceSchema = z.object({
  season: mayaSeasonSchema,
  varieties: z.array(
    z.object({
      varietyId: z.string(),
      harvestGram: z.number().int(),
      soldGram: z.number().int(),
      balanceGram: z.number().int(),
    }),
  ),
}) satisfies z.ZodType<ApiSchemas['ProductBalanceResponseDTO']>;

/**
 * openapi `GET /v1/finance/income-summary?farmId&seasonId` (BW8j5): one season's varieties and sale types; the figures
 * across seasons are the farm read (`incomeSummarySchema`).
 */
export const seasonIncomeSchema = z.object({
  season: mayaSeasonSchema,
  varieties: z.array(
    z.object({
      varietyId: z.string(),
      soldGram: z.number().int(),
      revenue: hiddenMoneySchema,
      averagePriceE4: hiddenMoneySchema,
      harvestGram: z.number().int(),
      totalAmount: hiddenMoneySchema,
      costPerKgE4: hiddenMoneySchema,
      costOfSold: hiddenMoneySchema,
      margin: hiddenMoneySchema,
      denominatorSuspect: z.boolean(),
    }),
  ),
  saleTypes: z.array(
    z.object({
      saleType: z.enum(['LOCAL', 'EXPORT']),
      soldGram: z.number().int(),
      revenue: hiddenMoneySchema,
      saleCount: z.number().int(),
    }),
  ),
  revenueAmount: hiddenMoneySchema,
  soldGram: z.number().int(),
}) satisfies z.ZodType<
  Omit<
    Blind<ApiSchemas['IncomeSummaryResponseDTO'], 'revenueAmount'>,
    'varieties' | 'saleTypes'
  > & {
    varieties: Blind<
      ApiSchemas['IncomeSummaryResponseDTO']['varieties'][number],
      'revenue' | 'totalAmount'
    >[];
    saleTypes: Blind<ApiSchemas['IncomeSummaryResponseDTO']['saleTypes'][number], 'revenue'>[];
  }
>;

/** A DTO whose every key may be null: the names and types stay checked where the backend masks some keys. */
type Masked<T> = T extends (infer Item)[]
  ? Masked<Item>[]
  : T extends object
    ? { [Key in keyof T]: Masked<T[Key]> | null }
    : T;

/**
 * openapi `GET /v1/finance/maya?farmId&seasonId` (BW8j5, owner Q565 re-decided a): one season's cells, fruit and
 * varieties, with the young harvest (the plantings sort table) and the R-07g carry out / carry in of a variety. Without
 * «Pul məbləğlərini görür» the backend leaves the money keys and the flags read from them out: null («—») and false.
 */
export const seasonMayaSchema = z.object({
  season: mayaSeasonSchema,
  lines: z.array(
    z.object({
      parcelId: z.string(),
      varietyId: z.string().nullable(),
      young: z.boolean(),
      harvestGram: z.number().int(),
      directAmount: hiddenMoneySchema,
      sharedAmount: hiddenMoneySchema,
      carriedAmount: hiddenMoneySchema,
      totalAmount: hiddenMoneySchema,
      costPerKgE4: hiddenMoneySchema,
      unpriced: z.boolean().default(false),
    }),
  ),
  fruit: z.object({
    harvestGram: z.number().int(),
    totalAmount: hiddenMoneySchema,
    costPerKgE4: hiddenMoneySchema,
    unpriced: z.boolean().default(false),
    youngHarvestGram: z.number().int(),
  }),
  varieties: z.array(
    z.object({
      varietyId: z.string(),
      harvestGram: z.number().int(),
      totalAmount: hiddenMoneySchema,
      costPerKgE4: hiddenMoneySchema,
      unpriced: z.boolean().default(false),
      deviationBp: hiddenMoneySchema,
      deviates: z.boolean().default(false),
      youngHarvestGram: z.number().int(),
      deferredAmount: hiddenMoneySchema,
      carriedInAmount: hiddenMoneySchema,
    }),
  ),
  youngCapitalAmount: hiddenMoneySchema,
  unassignedAmount: hiddenMoneySchema,
  incomplete: z.boolean().default(false),
}) satisfies z.ZodType<Masked<ApiSchemas['MayaResponseDTO']>>;

/** openapi `GET /v1/finance/maya/forecast?farmId&seasonId` (BW8j5); a null `seasonCost` says the money is hidden. */
export const seasonForecastSchema = z.object({
  parcels: z.array(
    z.object({
      parcelId: z.string(),
      expectedGram: z.number().int(),
      expectedPrice: hiddenMoneySchema,
      expectedRevenue: hiddenMoneySchema,
      seasonCost: hiddenMoneySchema,
      margin: hiddenMoneySchema,
      harvestedGram: z.number().int(),
      harvestedBp: z.number().int(),
      forecastCostPerKgE4: hiddenMoneySchema,
    }),
  ),
  expectedRevenue: hiddenMoneySchema,
  actualRevenue: hiddenMoneySchema,
  actualBp: hiddenMoneySchema,
}) satisfies z.ZodType<Masked<ApiSchemas['SeasonForecastResponseDTO']>>;

/** What openapi `PUT /v1/finance/maya/forecast` answers (`ForecastResponseDTO`). */
export const mayaForecastSavedSchema = z.object({
  seasonId: z.string(),
  parcelId: z.string(),
  expectedGram: z.number().int().nullable(),
  expectedPrice: hiddenMoneySchema,
}) satisfies z.ZodType<Masked<ApiSchemas['ForecastResponseDTO']>>;

/**
 * openapi `GET /v1/finance/maya/explain` (BW8j5): one share of a record in the figure, the record key and its amount in
 * the figure, its texts, the share's kvartal, variety and percent, the crew and material lines. The optional keys are
 * left out of a monthly salary's line for a reader without the farm's salaries (OQ2 §77.1).
 */
export const mayaShareSchema = z.object({
  source: z.enum(['EVENT', 'MATERIAL', 'FUEL', 'CARRY_IN', 'CARRY_OUT', 'TARA']),
  eventId: z.string().nullable(),
  workEntryId: z.string().nullable(),
  materialId: z.string().nullable(),
  docNo: z.string().nullable(),
  businessDate: z.string(),
  categoryId: z.string().nullable(),
  basis: z.enum(['VARIETY', 'PARCEL', 'FARM']),
  overNorm: z.boolean(),
  unpriced: z.boolean().default(false),
  amount: z.number().int().optional(),
  itemAmount: z.number().int().optional(),
  recordKey: z.string(),
  recordAmount: z.number().int().optional(),
  /** The category's name now; null without a category. */
  description: z.string().nullable(),
  /** The same in English where the words are the server's; null where the text is data alone. */
  descriptionEn: z.string().nullable(),
  partyName: z.string().nullable().optional(),
  assignedByName: z.string().nullable(),
  paidByName: z.string().nullable(),
  farmId: z.string(),
  /** The kvartal and the sort the figure was asked for; null for the season's figure. */
  parcelId: z.string().nullable(),
  /** The kvartal's name, read when its id is in no list here. */
  parcelName: z.string().nullable(),
  varietyId: z.string().nullable(),
  /** One decimal; null when the record's amount in the figure is 0. */
  sharePercent: z.number().nullable().optional(),
  crew: z.array(z.string()),
  crewEn: z.array(z.string()),
  materialText: z.string().nullable(),
  /** CARRY_IN / CARRY_OUT: the season the cost came from / goes to (Q708 a, BR-151, AN-380). */
  carrySeasonId: z.string().nullable(),
}) satisfies z.ZodType<ApiSchemas['MayaShareResponseDTO']>;

/**
 * `GET /v1/{payments | cash-operations | finance/events}/{id}/void-check?farmId` (audit M-18, BR-150, AN-379):
 * the 409 a void of money that came in would answer (`cash-balance.service.ts:46-56`), read before the save; null when
 * the void goes through.
 */
export const voidCheckSchema = z.object({
  block: z
    .object({
      code: z.enum(['OVERDRAFT', 'HARD_CAP_RETRO']),
      farmId: z.string(),
      balance: z.number().int(),
      amount: z.number().int(),
      day: z.string().optional(),
      closing: z.number().int().optional(),
    })
    .nullable(),
});
/**
 * The page `meta` and, in `sum`, what the head reads: the record count, and with a variety and no kvartal its cost on
 * kvartals without its harvest (P:12518; left out for a reader without the money).
 */
export const mayaShareMetaSchema = pageMetaSchema.extend({
  sum: z.object({ recordCount: z.number().int(), noHarvestCost: hiddenMoneySchema }),
});

/** openapi `GET /v1/finance/maya/categories` (BW8j5); `sharePercent` null when the shares add up to 0. */
export const mayaCategoriesSchema = z.array(
  z.object({
    source: z.enum(['EVENT', 'MATERIAL', 'FUEL', 'CARRY_IN', 'CARRY_OUT', 'TARA']),
    categoryId: z.string().nullable(),
    amount: hiddenMoneySchema,
    sharePercent: z.number().nullable().default(null),
  }) satisfies z.ZodType<Masked<ApiSchemas['MayaCategoryResponseDTO']>>,
);

/** Forecast of one kvartal (P:12049-12053), by the backend: null `margin` until a price is typed. AN-125, (inferred). */
export const mayaForecastFiguresSchema = z.object({
  costPerKgE4: hiddenMoneySchema,
  revenue: hiddenMoneySchema,
  margin: hiddenMoneySchema,
  harvestPercent: z.number().int().nullable(),
});

/**
 * `GET /v1/finance/maya/overview?farmId&season`: the Maya tab of the farm scope. Margin and the maya range are ₼/kq × 10⁴,
 * `salePrice` qəpik per kq. Every money key is left out for a reader without the money; `unpriced` too.
 */
export const mayaOverviewSchema = z.object({
  /** The block over the tables (P:1539-1555), AN-125. `denominator` is the one of the income summary (P:14231). */
  attention: z.object({
    denominator: z
      .object({ harvestedGram: z.number().int(), soldGram: z.number().int(), ratio: z.number() })
      .nullable(),
    young: z
      .object({
        cost: hiddenMoneySchema,
        parcels: z.array(
          z.object({
            name: z.string(),
            cost: hiddenMoneySchema,
            productiveYear: z.number().int(),
            harvestGram: z.number().int(),
          }),
        ),
      })
      .nullable(),
    noHarvest: z.object({ amount: hiddenMoneySchema, parcels: z.array(z.string()) }).nullable(),
  }),
  /** Material uses with no purchase price: the maya is incomplete (P:11995). */
  unpriced: z
    .object({ count: z.number().int(), samples: z.array(z.string()) })
    .nullable()
    .default(null),
  /**
   * Only the keys the screen reads (FF-f-1): the fruit and kvartal rows themselves come from `GET /v1/finance/maya`
   * (`CostPriceView.tsx`); the overview adds the sale price and margin of a farm × product (`key` = `{farmId}|{productId}`)
   * and of its sorts.
   */
  fruits: z.array(
    z.object({
      key: z.string(),
      salePrice: hiddenMoneySchema,
      marginE4: hiddenMoneySchema,
      varieties: z.array(
        z.object({
          id: z.string(),
          salePrice: hiddenMoneySchema,
          marginE4: hiddenMoneySchema,
        }),
      ),
    }),
  ),
  /** The list stops at 100 rows: the rest show «—». */
  fruitsMore: z.boolean(),
  /** A kvartal's name, net totals and maya range (net of `deferred`, P:12179, P:12207, P:12276). */
  parcels: z.array(
    z.object({
      parcelId: z.string(),
      name: z.string(),
      harvestGram: z.number().int(),
      cost: hiddenMoneySchema,
      costMinE4: hiddenMoneySchema,
      costMaxE4: hiddenMoneySchema,
      unassignedHarvestGram: z.number().int(),
    }),
  ),
  parcelsMore: z.boolean(),
  /** Records without a kvartal, written on a day no product with area had a season. */
  unallocated: z.array(z.object({ farmName: z.string(), amount: hiddenMoneySchema })),
}) satisfies z.ZodType<Masked<ApiSchemas['MayaOverviewResponseDTO']>>;

export const mayaLineTypeSchema = z.enum([
  'TARGETED',
  'SHARED',
  'FARM',
  'MATERIAL',
  'OVER_NORM',
  'FUEL',
  'WRITE_OFF',
  'PACKAGING',
  'CARRY_IN',
  'CARRY_OUT',
]);

/** A finance category as `GET /v1/fin-categories` lists it (openapi `FinCategoryResponseDTO`, the fields read). */
export const finCategorySchema = z.object({
  id: z.string(),
  farmId: z.string(),
  systemKey: z.string().nullable(),
  name: z.string(),
  type: z.enum(['INCOME', 'EXPENSE', 'CAPEX', 'CHANNEL']),
  active: z.boolean(),
}) satisfies z.ZodType<
  Pick<
    ApiSchemas['FinCategoryResponseDTO'],
    'id' | 'farmId' | 'systemKey' | 'name' | 'type' | 'active'
  >
>;

/** A sort of `GET /v1/varieties` for the sale rows' names (openapi `VarietyResponseDTO`, the fields read). */
export const recordVarietySchema = z.object({
  id: z.string(),
  name: z.string(),
  systemKey: z.string().nullable(),
}) satisfies z.ZodType<Pick<ApiSchemas['VarietyResponseDTO'], 'id' | 'name' | 'systemKey'>>;

/**
 * A row of `GET /v1/finance/salaries?farmId&month` (openapi `SalaryListItemResponseDTO`, BW8j7): the month's payroll by
 * name with the card salary (`salary`), the balance (positive = the farm owes; negative = an advance it holds) and the
 * month's `MW-` stamp (`booked`: its state, remainder and note), and the open salaries of earlier months (P:11858).
 * The money is left out for a reader without it.
 */
const salaryStampSchema = z.object({
  eventId: z.string(),
  docNo: z.string(),
  amount: hiddenMoneySchema,
  retro: z.boolean(),
  businessDate: z.string(),
  state: expenseStateSchema,
  remaining: hiddenMoneySchema,
  note: z.string().nullable(),
}) satisfies z.ZodType<Blind<ApiSchemas['SalaryStampResponseDTO'], 'amount' | 'remaining'>>;
export const salaryRowSchema = z.object({
  employeeId: z.string(),
  farmId: z.string(),
  name: z.string(),
  surname: z.string().nullable(),
  position: z.string().nullable(),
  salary: hiddenMoneySchema,
  active: z.boolean(),
  leftOn: z.string().nullable(),
  attendanceDays: z.number().int(),
  workDays: z.number().int(),
  balance: hiddenMoneySchema,
  booked: salaryStampSchema.nullable(),
  previous: z.array(
    z.object({
      eventId: z.string(),
      docNo: z.string(),
      month: z.string(),
      remaining: hiddenMoneySchema,
    }),
  ),
}) satisfies z.ZodType<
  Omit<Blind<ApiSchemas['SalaryListItemResponseDTO'], 'salary' | 'balance'>, 'booked' | 'previous'>
>;
/** The month's counts («{n} hesablanıb, {m} qalır», BR-69b, AN-126). */
export const salaryMetaSchema = pageMetaSchema.extend({
  sum: z.object({ calculatedCount: z.number().int(), pendingCount: z.number().int() }),
});

/**
 * F10 figures (AN-126, `POST /v1/finance/salaries/preview`): what leaves the kassa by the rule of S8:214
 * `paidNow ≤ min(amount, max(0, balance + amount))`, the advance used, the debt left, and the kassa check per farm.
 */
export const salaryPreviewSchema = z.object({
  rows: z.array(
    z.object({
      employeeId: z.string(),
      paidNow: z.number().int(),
      maxPaidNow: z.number().int(),
      advanceUsed: z.number().int(),
      debt: z.number().int(),
      isOver: z.boolean(),
    }),
  ),
  total: z.number().int(),
  paidNowTotal: z.number().int(),
  advanceTotal: z.number().int(),
  debtTotal: z.number().int(),
  kassas: z.array(
    z.object({
      farmId: z.string(),
      farmName: z.string(),
      balance: z.number().int(),
      paidNow: z.number().int(),
      isOver: z.boolean(),
    }),
  ),
});

/** `POST /v1/finance/salaries/calculate` answer (openapi `SalaryBookingResponseDTO`): one row per booked employee. */
export const salaryBookingSchema = z.object({
  month: z.string(),
  businessDate: z.string(),
  rows: z.array(
    z.object({
      employeeId: z.string(),
      eventId: z.string(),
      docNo: z.string(),
      paymentDocNo: z.string().nullable(),
    }),
  ),
});

/**
 * `GET /v1/finance/events/{id}?farmId` (FN-4, S8:55): `FinEventResponseDTO` and what the record detail F6 reads beside
 * it (P:15840-15877). Paid and remaining, the targeted / FIFO split, the payments, the labour breakdown, the source and
 * the date fix are the mock's extras (AN-95, BR-63; owner Q494 a), «—» without.
 */
export const expenseDetailSchema = finEventSchema.extend({
  /** A live sale with a weight: one load, its card is `GET /v1/finance/shipments/{id}` (AN-112, inferred). */
  isShipment: z.boolean().optional(),
  /** Category, or the material of a purchase (the stored text, BR-22). */
  title: z.string().optional(),
  /** A purchase paid at the buy: how (P:15842). */
  paidVia: z.enum(['CASH', 'BANK_TRANSFER']).nullable().optional(),
  machineName: z.string().nullable().optional(),
  overdueDays: z.number().int().nullable().optional(),
  paid: z.number().int().optional(),
  /**
   * Paid by payments that named this record after it was written (the sale's beh excluded), and the share of the
   * party's other payments (R-24 FIFO).
   */
  targetedPaid: z.number().int().optional(),
  /** A nisyə sale's beh taken at the sale (R-37, AN-99); 0 for any other record. */
  advancePaid: z.number().int().optional(),
  generalPaid: z.number().int().optional(),
  payments: z
    .array(
      z.object({
        id: z.string(),
        docNo: z.string(),
        businessDate: z.string(),
        amount: z.number().int().optional(),
        farmName: z.string(),
        assignedByName: z.string().nullable(),
        executedByName: z.string().nullable(),
        note: z.string().nullable().optional(),
        /** The sale's beh receipt (R-37). */
        isAdvance: z.boolean(),
      }),
    )
    .optional(),
  /** Stock taken from storage lots by the sale. */
  lotTakes: z
    .array(
      z.object({
        docNo: z.string(),
        sortName: z.string().nullable(),
        quantityGram: z.number().int(),
      }),
    )
    .optional(),
  createdByName: z.string().nullable().optional(),
  /** «TƏRƏFİN AÇILIŞI» of a labour row: crew lines of the source work entry; rate null = monthly or masked. */
  workers: z
    .array(
      z.object({
        name: z.string(),
        headcount: z.number().int(),
        rate: z.number().int().nullable().optional(),
        gender: z.enum(['MALE', 'FEMALE']).nullable(),
        /** Monthly staff of the line: «· aylıq maaşlı» instead of a rate (P:16076). */
        monthly: z.boolean().default(false),
      }),
    )
    .optional(),
  workSource: z
    .object({ docNo: z.string(), taskName: z.string(), parcelLabel: z.string().nullable() })
    .nullable()
    .optional(),
  /**
   * «TARİXİ DÜZƏLT» (AN-108 extension, inferred): a finance record that is not void takes a date fix (`fdCanEdit`
   * P:16090, D-19); null for a void record or a purchase. Backend figures for the two refusal lines: the farm lock
   * (R-52, old and new date) and the earliest outgoing payment that names this record (the new date may not be later).
   */
  dateFix: z
    .object({ lockedThrough: z.string().nullable(), latestAllowed: z.string().nullable() })
    .nullable()
    .optional(),
  /** openapi `FinEventResponseDTO.updatedAt`: the party write's stale check (BR-98). */
  updatedAt: z.string().optional(),
  /**
   * NOT IN BACKEND YET (BR-98, owner Q631 a, Q639 a): a credit record written without a party that no payment names
   * takes its party once, `PATCH /v1/finance/events/{id}/party`. Absent = no.
   */
  partyFix: z.boolean().optional(),
});

/**
 * Answer of an event cancel (`FinEventResponseDTO`), a purchase void (`PurchaseResponseDTO`) or a bought lot's cancel
 * (`LotResponseDTO`): the fields the void dialog reads.
 */
export const voidedRecordSchema = z.object({
  id: z.string(),
  docNo: z.string(),
  status: z.literal('VOID'),
}) satisfies z.ZodType<
  Pick<ApiSchemas['FinEventResponseDTO'] & ApiSchemas['PurchaseResponseDTO'], 'id' | 'docNo'>
>;

/** Lot status (P:12229): open, or closed «YEKUN» by the Sahib (R-42). */
export const storageLotStatusSchema = z.enum(['OPEN', 'CLOSED']);

/**
 * One lot row (P:12224-12230); figures are the server's (AN-111, inferred). A purchase lot read from the backend
 * (`LotResponseDTO`) lacks its place, totals over several sorts, cost and age: null there shows «—» (BR-59).
 */
const storageLotRowSchema = z.object({
  id: z.string(),
  docNo: z.string(),
  farmId: z.string(),
  farmName: z.string(),
  businessDate: z.string(),
  product: z.string(),
  varieties: z.array(z.string()),
  /** A bought lot (trade goods, «ALIŞ»). */
  isPurchase: z.boolean(),
  /** Our own place (the farm's name) or another party's. */
  location: z.object({ kind: z.enum(['OWN', 'EXTERNAL']), name: z.string() }).nullable(),
  quantityGram: z.number().int().nullable(),
  soldGram: z.number().int().nullable(),
  remainingGram: z.number().int().nullable(),
  /** The known part while incomplete («X + ?», P:12227). */
  fullCost: hiddenMoneySchema,
  /** False while a variety has no cost price yet; null = the money is hidden. */
  isComplete: hiddenFlagSchema,
  costPerKgE4: hiddenMoneySchema,
  ageDays: z.number().int().nullable(),
  warnDays: z.number().int().nullable(),
  /** Open past its warning days (P:12228). */
  isOverdue: z.boolean(),
  /** VOID: a bought lot whose purchase was voided; it is in no list, its own card still answers. */
  status: z.enum([...storageLotStatusSchema.options, 'VOID']),
});

/**
 * `GET /v1/finance/storage-lots?farmId&status&q` (V7, P:1887-1938, logic P:12219-12235): the own-harvest lots with
 * their remainder, full cost and age.
 */
export const storageLotListSchema = z.object({
  /** Over the farm's lots, bought ones too, before the filters («N lot · M açıq», P:12233). */
  counts: z.object({ all: z.number().int(), open: openCountSchema }),
  rows: z.array(storageLotRowSchema),
});

/** `GET /v1/finance/storage-lots/{id}` (P:4250-4323, logic P:12238-12265): the lot card. */
export const storageLotCardSchema = storageLotRowSchema.extend({
  /** The farm's Logistika category, the one «+ Xərc əlavə et» picks (P:12267); null = none. */
  costCategoryId: z.string().nullable(),
  /** The unsold remainder at the varieties' lot cost, for the closing's Ziyan row (P:12274); 0 = nothing valued. */
  remainderValue: hiddenMoneySchema,
  note: z.string().nullable(),
  createdByName: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }).nullable(),
  closed: z
    .object({ closedAt: z.iso.datetime({ offset: true }), closedByName: z.string().nullable() })
    .nullable(),
  reopened: z.array(
    z.object({
      at: z.iso.datetime({ offset: true }),
      byName: z.string().nullable(),
      reason: z.string(),
    }),
  ),
  /** The purchase record of a bought lot, with what is left to pay (P:12245-12247). */
  purchase: z
    .object({
      docNo: z.string(),
      partyName: z.string().nullable(),
      /** The money and the state are left out for a reader without the money. */
      amount: hiddenMoneySchema,
      /** Paid at the buy, or nisyə: owed / partly / fully settled (the record's state, R-24 FIFO). */
      state: expenseStateSchema.optional(),
      remaining: hiddenMoneySchema,
      dueDate: z.string().nullable(),
    })
    .nullable(),
  /** Per variety: lines, sold, left, its production and its cost per kq with its share of the lot costs (R-41). */
  varietyRows: z.array(
    z.object({
      varietyName: z.string(),
      quantityGram: z.number().int(),
      soldGram: z.number().int(),
      remainingGram: z.number().int(),
      /** Live variety cost price, or the purchase price, ₼/kq × 10⁴. */
      rateE4: hiddenMoneySchema,
      production: hiddenMoneySchema,
      amount: hiddenMoneySchema,
      costPerKgE4: hiddenMoneySchema,
    }),
  ),
  /** Linked expenses with this lot's weight share (same shape as a load card's expense line). */
  expenses: z.array(costExpenseLineSchema),
});

/**
 * `GET /v1/finance/storage-lots/options?farmId` (P:12159-12166): the products and the sorts
 * the farm grows, by catalogue id, for an own-harvest lot. A purchase lot picks from the farm catalogue.
 */
export const storageLotOptionsSchema = z.object({
  /** The settings' default warning days (P:12142); the lot keeps its own (R-45). */
  defaultWarnDays: z.number().int(),
  products: z.array(
    z.object({
      id: z.string(),
      varieties: z.array(z.object({ id: z.string() })),
    }),
  ),
});

/** openapi `LotLineResponseDTO`: one sort of a purchase lot, bought, sold by live sales, left. */
const purchaseLotLineSchema = z.object({
  id: z.string(),
  varietyId: z.string(),
  quantityGram: z.number().int(),
  price: hiddenMoneySchema,
  amount: hiddenMoneySchema,
  soldGram: z.number().int(),
  remainingGram: z.number().int(),
}) satisfies z.ZodType<Blind<ApiSchemas['LotLineResponseDTO'], 'price' | 'amount'>>;

/**
 * openapi `GET /v1/finance/lots` (+ `/{id}`) `LotResponseDTO` (owner Q567 a): a purchased lot with its lines and the lot
 * card's other keys (place, totals, cost, age, the closing, the purchase record's state, the linked costs).
 */
export const purchaseLotSchema = z
  .object({
    id: z.string(),
    farmId: z.string(),
    docNo: z.string(),
    businessDate: z.string(),
    source: z.literal('PURCHASE'),
    productId: z.string(),
    partyId: z.string(),
    payMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CREDIT']),
    dueDate: z.string().nullable(),
    amount: hiddenMoneySchema,
    note: z.string().nullable(),
    lines: z.array(purchaseLotLineSchema),
  })
  .extend(
    storageLotCardSchema
      .omit({
        id: true,
        docNo: true,
        farmId: true,
        farmName: true,
        businessDate: true,
        product: true,
        varieties: true,
        isPurchase: true,
        note: true,
      })
      .partial().shape,
  )
  .extend({
    // Left out of a write's answer, never null (the screen's own card keeps null for «—»).
    location: storageLotCardSchema.shape.location.unwrap().optional(),
    quantityGram: z.number().int().optional(),
    soldGram: z.number().int().optional(),
    remainingGram: z.number().int().optional(),
    ageDays: z.number().int().optional(),
    warnDays: z.number().int().optional(),
    createdAt: z.iso.datetime({ offset: true }).optional(),
  }) satisfies z.ZodType<
  Omit<
    ApiSchemas['LotResponseDTO'],
    | 'expenses'
    | 'amount'
    | 'lines'
    | 'fullCost'
    | 'isComplete'
    | 'costPerKgE4'
    | 'remainderValue'
    | 'purchase'
    | 'varietyRows'
  >
>;

/**
 * `POST /v1/finance/storage-lots/preview` (P:12168-12206): the free remainder per own-harvest line (harvested − sold −
 * open lots), the total, the 30-day date note and a purchase's sum with the kassa check (left out without the money).
 */
export const storageLotPreviewSchema = z.object({
  totalGram: z.number().int(),
  isOldDate: z.boolean(),
  lines: z.array(
    z.object({
      index: z.number().int(),
      /** Null for a purchase line or a line without its variety yet. */
      harvestedGram: z.number().int().nullable(),
      freeGram: z.number().int().nullable(),
      isOver: z.boolean(),
    }),
  ),
  /** A line over its free remainder: the lot needs a reason (QS-054). */
  isOver: z.boolean(),
  purchase: z
    .object({
      amount: hiddenMoneySchema,
      cashBalance: hiddenMoneySchema,
      overdraft: z.object({ balance: hiddenMoneySchema, shortfall: hiddenMoneySchema }).nullable(),
    })
    .nullable(),
});
