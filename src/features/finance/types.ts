import type { z } from 'zod';
import type { ApiBody, ApiSchemas } from '@/shared/api';
import type {
  ageBucketSchema,
  balancePartyTypeSchema,
  balanceSummarySchema,
  cashBalanceSchema,
  cashPersonSchema,
  cashbookKindSchema,
  cashbookRowSchema,
  cashOperationKindSchema,
  cashOperationPreviewSchema,
  payPeriodSchema,
  payScheduleSchema,
  expensePreviewSchema,
  cashOperationSchema,
  openingBalanceSchema,
  cashCountPreviewSchema,
  cashCountSchema,
  interFarmSchema,
  purchaseLotSchema,
  shipmentFiguresSchema,
  expenseLinkStateSchema,
  taraIncomeStateSchema,
  storageLotCardSchema,
  storageLotOptionsSchema,
  storageLotPreviewSchema,
  storageLotListSchema,
  storageLotStatusSchema,
  shipmentListSchema,
  shipmentStatusSchema,
  writeOffCategorySchema,
  damageJournalRowSchema,
  damageSourceSchema,
  damageSummarySchema,
  writeOffPreviewSchema,
  manualWriteOffCategorySchema,
  paymentDirectionSchema,
  paymentFormSchema,
  paymentPreviewSchema,
  paymentSchema,
  expenseDetailSchema,
  expenseSourceSchema,
  finEventSchema,
  recordListMetaSchema,
  expenseStateSchema,
  fieldMaterialSchema,
  expenseSummarySchema,
  capexSummarySchema,
  incomePreviewSchema,
  salaryPreviewSchema,
  mayaForecastFiguresSchema,
  mayaLineTypeSchema,
  mayaOverviewSchema,
  mayaShareMetaSchema,
  mayaShareSchema,
  incomeSummarySchema,
  productBalanceSchema,
  seasonForecastSchema,
  seasonIncomeSchema,
  seasonMayaSchema,
  salaryRowSchema,
  BalanceRow,
} from './schemas';

export type CashBalance = z.infer<typeof cashBalanceSchema>;
export type CashPerson = z.infer<typeof cashPersonSchema>;
export type CashbookKind = z.infer<typeof cashbookKindSchema>;
export type CashbookRow = z.infer<typeof cashbookRowSchema>;

export type CashbookFilters = { q: string; kind: CashbookKind | null };
export type AgeBucket = z.infer<typeof ageBucketSchema>;
export type BalancePartyType = z.infer<typeof balancePartyTypeSchema>;
export type PayPeriod = z.infer<typeof payPeriodSchema>;
export type PaySchedule = z.infer<typeof payScheduleSchema>;
export type BalanceSummary = z.infer<typeof balanceSummarySchema>;
export type {
  Aging,
  BalanceRow,
  OpenCredit,
  PartyBalance,
  PayeeItem,
  PayrollToday,
  SalaryPending,
} from './schemas';

/**
 * What the balance lists ask for. Only `side` reaches `GET /v1/balances`; the type and age chips and the sort run over
 * the rows read (owner Q555 a: picking rows is not a figure), the first `limit` rows for the Veriləcəklər strip.
 */
export type BalanceFilters = {
  side: 'RECEIVABLE' | 'PAYABLE';
  bucket?: AgeBucket | null;
  /** The types kept; none or empty = all. */
  types?: readonly BalancePartyType[];
  sort?: 'amount' | 'date';
  limit?: number;
};

/** A balance list: its rows; `more` when `limit` left rows out (their count and sum are «—», BR-62). */
export type BalanceList = { items: BalanceRow[]; types: BalancePartyType[]; more: boolean };

export type PaymentDirection = z.infer<typeof paymentDirectionSchema>;
export type PaymentPreview = z.infer<typeof paymentPreviewSchema>;
export type Payment = z.infer<typeof paymentSchema>;
export type PaymentFormValues = z.infer<typeof paymentFormSchema>;

/** Who the payment modal pays or collects from: a party row, or a worker category (wage debt, `partyType` WORKER). */
export type PaymentPayee = {
  partyId: string;
  partyName: string;
  partyType: BalancePartyType;
  farmId: string;
  direction: PaymentDirection;
  /** The payee's open balance on that side, as the row read it; null when it is hidden or not known. */
  open: number | null;
  /** A record the payment closes first (a Məsrəf row's «Ödə», P:9012); the modal opens with it picked. */
  target?: string;
  /** An opening goes as `{openingId}`, every other record as `{eventId}` (openapi `PaymentTargetRequestDTO`). */
  targetKind?: 'OPENING' | 'EVENT';
  /** The target's number: the head names it until a pick changes the picks (P:3265, P:16024). */
  targetDocNo?: string;
  /** The record's «tapşıran»: the modal opens with it (owner Q63 b). */
  assignedById?: string;
};

/** `POST /v1/payments/preview` body (AN-96): a wage debt names its category instead of a party. */
export type PaymentPreviewRequest = {
  farmId: string;
  /** One of: a registry party, a crew (day-labour category), a monthly employee (FF-g-1). */
  partyId?: string;
  categoryId?: string;
  employeeId?: string;
  direction: PaymentDirection;
  amount?: number;
  targets: string[];
  /** The record the payment was opened from: `open` is its remaining, capped by the party balance (P:9145). */
  recordId?: string;
};

/**
 * A payment body (BW8j2): a party on `POST /v1/payments`, a crew by its day-labour category on `/payments/wages`
 * (`categoryId` pending BR-78, owner Q556 re-decided b; `eventIds` when records are picked), a monthly employee on
 * `/payments/employees`.
 */
export type PaymentRequest =
  | ApiBody<'/v1/payments', 'post'>
  | (Omit<ApiBody<'/v1/payments/wages', 'post'>, 'eventIds'> & {
      eventIds?: string[];
      categoryId: string;
    })
  | ApiBody<'/v1/payments/employees', 'post'>;

export type CashOperationKind = z.infer<typeof cashOperationKindSchema>;
export type CashOperationPreview = z.infer<typeof cashOperationPreviewSchema>;
export type CashOperation = z.infer<typeof cashOperationSchema>;
export type OpeningBalance = z.infer<typeof openingBalanceSchema>;
export type OpeningBalanceRequest = ApiBody<'/v1/finance/opening-balances', 'post'>;
export type OpeningBalanceCancel = ApiBody<'/v1/finance/opening-balances/{id}/cancel', 'post'>;
export type CashCountPreview = z.infer<typeof cashCountPreviewSchema>;
export type CashCount = z.infer<typeof cashCountSchema>;
export type WriteOffCategory = z.infer<typeof writeOffCategorySchema>;
export type DamageSource = z.infer<typeof damageSourceSchema>;
export type DamageJournalRow = z.infer<typeof damageJournalRowSchema>;
export type DamageSummaryRow = z.infer<typeof damageSummarySchema>;
/** A Ziyan row as the journal shows it: the backend row with its ids named from the catalogues (D-j3). */
export type WriteOffRow = {
  id: string;
  source: DamageSource;
  category: WriteOffCategory;
  businessDate: string;
  /** «HH:MM» of the writing, for the rows written by hand or by a tara move. */
  time: string | null;
  /** The row's orchard: the texts with its term (owner Q147 b; AN-192) and the write of its value. */
  farmId: string;
  /** What was lost and where («Qızıl əhmədi — Alma bağı · 4-cü kvartal · cərgə 60–62»). */
  object: string;
  /** The typed description, when it is not already the object. */
  description: string | null;
  reason: string | null;
  treeCount: number | null;
  quantityMilli: number | null;
  unit: string | null;
  /** Qəpik; null = not known. */
  value: number | null;
  /** The reader has no money right: `value` is neither known nor «not written». */
  isValueHidden: boolean;
  /** Part of the value has no price yet. */
  unpriced: boolean;
  createdByName: string | null;
  /** A record by hand only: the others are undone where they were written (J8-13). */
  canDelete: boolean;
  parcelId: string | null;
  /** A material loss from a kvartal's field material: that kvartal's name (P:13870 `matSrcStr`, AN-87). */
  fromParcelName: string | null;
  /** A record's typed description, the delete label «{category} · {title}» (P:13883). */
  title: string | null;
};
export type WriteOffPreview = z.infer<typeof writeOffPreviewSchema>;
export type WriteOffPreviewRequest = {
  farmId: string;
  businessDate: string;
  parcelId?: string;
  materialId?: string;
  /** A kvartal's field material by name (with `parcelId`, AN-87). */
  fieldMaterial?: string;
  unit?: z.infer<typeof fieldMaterialSchema>['unit'];
  quantityMilli?: number;
};
export type ManualWriteOffCategory = z.infer<typeof manualWriteOffCategorySchema>;
/**
 * «+ Yeni qeyd»: a record by hand (`POST /v1/finance/damage-entries`), a store material (`POST /v1/stock-disposals`) or a
 * kvartal's field material (`POST /v1/finance/write-offs`; its `unit` is the code).
 */
export type WriteOffRequest =
  | { kind: 'entry'; body: ApiBody<'/v1/finance/damage-entries', 'post'> }
  | { kind: 'disposal'; body: ApiBody<'/v1/stock-disposals', 'post'> }
  | {
      kind: 'field';
      body: {
        clientUuid: string;
        farmId: string;
        businessDate: string;
        category: 'MATERIAL';
        parcelId: string;
        fieldMaterial: string;
        description: string;
        quantityMilli: number;
        unit?: string;
        value?: number;
        reason: string;
      };
    };
export type DamageCancel = ApiBody<'/v1/finance/damage-entries/{id}/cancel', 'post'>;
export type DamageValueBody = ApiBody<'/v1/finance/write-offs/{id}/value', 'put'>;
export type WriteOffFilters = {
  category: WriteOffCategory | null;
  q: string;
  from: string;
  to: string;
};
export type InterFarmPair = z.infer<typeof interFarmSchema>['receivable'][number];
export type StorageLotStatus = z.infer<typeof storageLotStatusSchema>;
export type StorageLotList = z.infer<typeof storageLotListSchema>;
export type StorageLotRow = StorageLotList['rows'][number];
export type StorageLotCard = z.infer<typeof storageLotCardSchema>;
export type StorageLotOptions = z.infer<typeof storageLotOptionsSchema>;
export type StorageLotPreview = z.infer<typeof storageLotPreviewSchema>;
/** A lot form line by catalogue id; a purchase line carries its price in qəpik a kq. */
export type StorageLotLineRequest = {
  varietyId: string;
  quantityGram: number;
  price?: number;
};
/** `POST /v1/finance/storage-lots/preview` body (pending BR-08): own harvest or a purchase, by ids. */
export type StorageLotPreviewRequest = {
  farmId: string;
  businessDate: string;
  isPurchase: boolean;
  productId: string;
  lines: StorageLotLineRequest[];
  payment?: 'PAID' | 'OWED';
};
type LotLocation = { kind: 'OWN' } | { kind: 'EXTERNAL'; partyName: string };
/** `POST /v1/finance/storage-lots` (pending BR-59): an own-harvest lot by product and sort ids. */
export type StorageLotRequest = Omit<StorageLotPreviewRequest, 'payment' | 'isPurchase'> & {
  location: LotLocation;
  warnDays: number;
  note?: string;
  overReason?: string;
  clientUuid: string;
};
/**
 * openapi `POST /v1/finance/lots` `CreateLotRequestDTO` (owner Q567 a) and the keys kept beside it (pending BR-59, rule
 * «frontend logic first»): another party's place and the lot's own warning days, each sent only when set.
 */
export type PurchaseLotRequest = ApiBody<'/v1/finance/lots', 'post'> & {
  location?: Extract<LotLocation, { kind: 'EXTERNAL' }>;
  warnDays?: number;
};
export type PurchaseLot = z.infer<typeof purchaseLotSchema>;
export type StorageLotFilters = { status: StorageLotStatus | null; q: string };
export type ExpenseLinkState = z.infer<typeof expenseLinkStateSchema>;
export type ExpenseLink = ExpenseLinkState['expenseFor'];
export type TaraIncomeState = z.infer<typeof taraIncomeStateSchema>;
export type TaraIncomePending = TaraIncomeState['taraIncome'];
export type ShipmentStatus = z.infer<typeof shipmentStatusSchema>;
export type ShipmentList = z.infer<typeof shipmentListSchema>;
export type ShipmentRow = ShipmentList['rows'][number];
export type ShipmentFigures = z.infer<typeof shipmentFiguresSchema>;
export type ShipmentLine = ShipmentFigures['lines'][number];
/**
 * A load card as the screen shows it: the backend card (`ShipmentCardResponseDTO`) with the pending keys it reads when
 * sent (BR-61, AN-305); a figure not sent is null («—»).
 */
export type ShipmentCard = {
  id: string;
  farmId: string;
  docNo: string;
  quantityGram: number;
  /** Null = the money is hidden from this reader, and with it every figure below. */
  revenue: number | null;
  fullCost: number | null;
  net: number | null;
  /** `marginBp / 100`, a format of the backend's figure. */
  marginPercent: number | null;
  /** `costKnown`: the cost is known, the load can be closed; null = the money is hidden. */
  isComplete: boolean | null;
  lines: ShipmentLine[];
  fullPerKgE4: number | null;
  revenuePerKgE4: number | null;
  netPerKgE4: number | null;
  costCategoryId: string | null;
  reminderDays: number;
  ageDays: number;
  isOverdue: boolean;
  closed: { closedAt: string | null; closedByName: string | null } | null;
};
export type ShipmentFilters = { status: ShipmentStatus; season: string; q: string };
/**
 * `CreateCashCountRequestDTO`: openapi types `reason` as an object (a swagger quirk of `string | null`); the backend DTO
 * is a string of 5 .. 200 (BE create-cash-count-request.dto.ts:22-28).
 */
export type CashCountRequest = Omit<ApiBody<'/v1/cash-counts', 'post'>, 'reason'> & {
  reason?: string;
};
/** `{farmId, reason}` of a void (`VoidFinanceRequestDTO`; the count void is pending BR-68 with the same body). */
export type VoidRequest = ApiBody<'/v1/cash-operations/{id}/cancel', 'post'>;
export type CashDirection = ApiSchemas['CashDirection'];

/** `POST /v1/cash-operations/preview` body (AN-96): `farmId` is the kassa the money leaves (or enters). */
export type CashOperationPreviewRequest = {
  op: CashOperationKind;
  farmId: string;
  counterFarmId?: string;
  amount?: number;
};

/**
 * `POST /v1/cash-operations` body (openapi): a transfer goes from `farmId` to `counterFarmId`; money out names
 * `assignedById` + `paidById`, money in `receivedById`. `debt` on a transfer is pending (owner Q51 a, Q554 re-decided b,
 * BR-62a) and goes only as `true` with the switch on (Q594 b).
 */
export type CashOperationRequest = ApiBody<'/v1/cash-operations', 'post'> & { debt?: boolean };

export type ExpensePayment = 'PAID' | 'OWED' | 'RETRO';
/** The money records of `/v1/finance/events` the Məsrəf and Sərmayə tabs list. */
export type FinanceKind = 'EXPENSE' | 'CAPEX';

/**
 * One parcel line of a split expense (openapi `FinEventLineDTO`, PFn:78): variety and rows narrow the target; amounts
 * are qəpik. A group line names `objectGroup` instead of the kvartal (pending BR-60, AN-170).
 */
export type ExpenseLineRequest = Omit<ApiSchemas['FinEventLineDTO'], 'parcelId'> & {
  /** One kvartal, or instead `objectGroup`. */
  parcelId?: string;
  /** A group of kvartals (AN-170, extends AN-120): `ALL` or a product id; no rows on such a line. */
  objectGroup?: string;
};

export type ExpensePreviewRequest = {
  farmId: string;
  businessDate: string;
  payment: ExpensePayment;
  /** Farm-level expense: the one amount; a split sends lines instead. */
  amount?: number;
  lines?: ExpenseLineRequest[];
  /** The loads (sales) this is a shipment cost of (`gsLinks`, AN-112): shared by weight, out of the cost price. */
  shipmentIds?: string[];
  /** The storage lots this is a lot cost of (`lotLinks`, AN-111): exclusive with `shipmentIds` (R-41a). */
  lotIds?: string[];
};

/**
 * `POST /v1/finance/events` (openapi `CreateFinEventRequestDTO`) and the keys the owner keeps beside it (rule «frontend
 * logic first»): a split leaves `amount` out while the preview has not given its total (Q561 re-decided b, BR-79);
 * the Sərmayə object group and the load / lot links are sent when filled (Q562 b, BR-60).
 */
export type ExpenseRequest = Omit<ApiBody<'/v1/finance/events', 'post'>, 'amount' | 'lines'> & {
  amount?: number;
  lines?: ExpenseLineRequest[];
  /** «Obyekt» of a Sərmayə over several kvartals: `ALL`, or a product id. */
  objectGroup?: string;
  /** AN-112: see `ExpensePreviewRequest`. */
  shipmentIds?: string[];
  /** AN-111: see `ExpensePreviewRequest`. */
  lotIds?: string[];
};

export type ExpensePreview = z.infer<typeof expensePreviewSchema>;
export type ExpenseState = z.infer<typeof expenseStateSchema>;
/** A record as `GET /v1/finance/events` answers it, with the mock's extras when present (BR-63). */
export type FinEvent = z.infer<typeof finEventSchema>;
export type RecordListMeta = z.infer<typeof recordListMetaSchema>;
export type ExpenseSource = z.infer<typeof expenseSourceSchema>;
/**
 * One Məsrəf / Sərmayə / Gəlir row as the lists show it: the DTO with its names joined by id (D-j3; an unknown id «—»)
 * and the state, what is left and the payee's balance from the mock's extras (BR-63, AN-93); `remaining` null = not
 * known, `partyOwed` left out = not known.
 */
export type ExpenseRow = {
  id: string;
  kind: FinEvent['kind'];
  farmId: string;
  farmName: string;
  docNo: string | null;
  source: ExpenseSource;
  /** The purchase or work entry behind an auto row (`sourceId`, S8:26); its void goes there. */
  sourceId: string | null;
  /** The backend module of that document: a tara purchase (`tara`) is voided on the record itself. */
  sourceModule: string | null;
  businessDate: string;
  categoryName: string;
  /** A registry party, or the worker category of a labour row (`partyType` WORKER). */
  partyId: string | null;
  partyName: string | null;
  partyType: BalancePartyType | null;
  description: string;
  assignedById: string | null;
  assignedByName: string | null;
  paidByName: string | null;
  /** Null when the backend leaves the money out for this reader. */
  amount: number | null;
  state: ExpenseState;
  /** Left to pay on an OWED / PARTIAL row; null when the backend does not say (AN-93). */
  remaining: number | null;
  /** The payee's whole open balance; null when nothing is owed to it; left out when not known. */
  partyOwed?: number | null;
  voidReason: string | null;
  /** «qeyddə köhnə ad: …» (AM3): the names it was written with that differ from today's; empty when not sent. */
  formerNames: string[];
};
/** A list's rows shown so far and its backend counts; null = not sent (BR-62 / BR-63). */
export type ExpenseList = {
  items: ExpenseRow[];
  total: number;
  groupTotal: number | null;
  matchedTotal: number | null;
  scopeTotal: number | null;
};
export type ExpenseSummary = z.infer<typeof expenseSummarySchema>;
export type CapexSummary = z.infer<typeof capexSummarySchema>;
export type IncomeSummary = z.infer<typeof incomeSummarySchema>;
/** One season's variety line of `GET /v1/finance/product-balance` with the season it belongs to. */
export type ProductBalanceRow = z.infer<typeof productBalanceSchema>['varieties'][number] & {
  farmId: string;
  seasonId: string;
};
export type SeasonIncome = z.infer<typeof seasonIncomeSchema>;
export type SeasonMaya = z.infer<typeof seasonMayaSchema>;
export type SeasonForecast = z.infer<typeof seasonForecastSchema>;
export type MayaShare = z.infer<typeof mayaShareSchema>;
export type MayaShareMeta = z.infer<typeof mayaShareMetaSchema>;
/** A season the Maya / Gəlir blocks read (owner Q565 re-decided a): its orchard, product and dates. */
export type MayaScopeSeason = {
  farmId: string;
  seasonId: string;
  productId: string;
  productName: string;
  /** The name the backend keeps (a system product in English). */
  storedProductName: string | undefined;
  startOn: string;
  endOn: string | null;
  status: 'OPEN' | 'CLOSED';
};
export type SaleRow = ExpenseRow & {
  product: string | null;
  /** What payments closed of it: a void turns that into the customer's advance (F-S3); null when not sent (AN-93). */
  covered: number | null;
  quantityGram: number | null;
  /** Qəpik per kq (`price`). */
  unitPrice: number | null;
  /** Null on other income: the list holds it too, and it has no goods. */
  saleType: FinEvent['saleType'];
  payment: FinEvent['payment'];
  note: string | null;
};
export type MayaOverview = z.infer<typeof mayaOverviewSchema>;
/**
 * A farm × fruit row: one season's `fruit` and `varieties` (owner Q565 re-decided a); the sale price and margin are the
 * overview's (BR-64), null with `saleKnown` false when it did not answer or the money is hidden.
 */
export type MayaFruit = {
  key: string;
  seasonId: string;
  farmId: string;
  farmName: string;
  productName: string;
  harvestGram: number;
  /** null = hidden (no «Pul məbləğlərini görür»). */
  cost: number | null;
  costPerKgE4: number | null;
  salePrice: number | null;
  marginE4: number | null;
  saleKnown: boolean;
  varieties: {
    id: string;
    name: string;
    harvestGram: number;
    cost: number | null;
    costPerKgE4: number | null;
    salePrice: number | null;
    marginE4: number | null;
    /** Set only past ±20 % of the fruit average (owner 2026-10-19). */
    deviationPercent: number | null;
  }[];
};
/**
 * A kvartal row: the season's cells of that kvartal (`lines`); its totals and range are the pending overview's
 * (BR-64), null when it did not answer; the forecast is `GET /v1/finance/maya/forecast`'s.
 */
export type MayaParcel = Omit<MayaOverview['parcels'][number], 'harvestGram'> & {
  /** The row's orchard: its texts name that orchard's term (owner Q147 b). */
  farmId: string;
  seasonId: string;
  productName: string;
  varietiesText: string;
  harvestGram: number | null;
  forecast:
    | (z.infer<typeof mayaForecastFiguresSchema> & {
        expectedGram: number;
        price: number | null;
        /** The money is hidden: the stored price is unknown here, not empty. */
        isPriceHidden: boolean;
      })
    | null;
  /** The stored forecast is read and the season is open: a closed season takes none (422 `3.8.5-forecast`). */
  canForecast: boolean;
  varieties: {
    id: string;
    name: string;
    harvestGram: number;
    /** The four amounts are null when hidden (no «Pul məbləğlərini görür»). */
    direct: number | null;
    share: number | null;
    /**
     * Net of `deferred` (direct + share − deferred, P:12176-12178); the kvartal `cost`, its maya range and the fruit card
     * figures are net too (P:12179, P:12207, P:12276), the Xərc-izahat stays gross (P:12682-12683).
     */
    total: number | null;
    /** R-07g: cost carried to the next season; 0 when none. */
    deferred: number | null;
    costPerKgE4: number | null;
  }[];
  /** Cost on it and no harvest yet («məhsulsuz»): only cells without a variety. */
  isPoolOnly: boolean;
};
/** Preview of unsaved tons and price; `price` in qəpik per kq. */
export type MayaForecastRequest = {
  /** The kvartal's farm and its product's open season there, as the save (FF-g-3). */
  farmId: string;
  seasonId: string;
  parcelId: string;
  expectedGram: number;
  price: number | null;
};
export type SalaryRow = z.infer<typeof salaryRowSchema>;
export type SalaryPreview = z.infer<typeof salaryPreviewSchema>;
export type SalaryPreviewRequest = {
  /** The dialog's farm, as the booking (FF-g-2). */
  farmId: string;
  month: string;
  rows: { employeeId: string; amount: number; isPaid: boolean; paidNow: number | null }[];
};
/** openapi `BookSalariesRequestDTO`: an undeclared key fails typecheck. */
export type SalaryRequest = ApiBody<'/v1/finance/salaries/calculate', 'post'>;
export type MayaLineType = z.infer<typeof mayaLineTypeSchema>;
/** A share of a record in the explained figure; the kvartal, variety and percent when the backend sends them (BR-64). */
export type MayaLine = {
  farmId: string | null;
  parcelId: string | null;
  parcelName: string;
  varietyId: string | null;
  varietyName: string;
  type: MayaLineType;
  sharePercent: number | null;
  amount: number | null;
  /** Its batch has no price yet: the amount is too low, not final. */
  unpriced: boolean;
  crew: string[];
  materialText: string | null;
};
/** The shares of one record, grouped in the browser by its key (owner Q566 re-decided b), no sums. */
export type MayaRecord = {
  key: string;
  /** What «Tam qeydə bax» opens (audit Y-8): the record, the work entry, Texnika, Tara or the carry's season. */
  source: MayaShare['source'];
  eventId: string | null;
  workEntryId: string | null;
  /** Q708 a: the season a carry line came from / goes to (pending BR-151). */
  carrySeasonId: string | null;
  businessDate: string;
  docNo: string;
  description: string;
  partyName: string | null;
  assignedByName: string | null;
  paidByName: string | null;
  fullAmount: number | null;
  /** The record's part in the figure: one share as sent, several only from the backend (pending BR-64). */
  amount: number | null;
  lines: MayaLine[];
};
export type MayaCategory = {
  key: string;
  /** Null: a bar by its source alone (material, tara, a carry), which the backend cannot filter by. */
  categoryId: string | null;
  name: string;
  amount: number | null;
  sharePercent: number | null;
};
/** Xərc-izahat filters; an empty string is «all» (P:12441). */
export type MayaFilters = {
  parcelId: string;
  varietyId: string;
  type: MayaLineType | '';
  q: string;
  categoryId: string;
};
export type IncomePreview = z.infer<typeof incomePreviewSchema>;
export type IncomePayment = ExpensePayment;
/** `POST /v1/finance/sales/preview` body (AN-96): a sale, or the `amount` of income without a product. */
export type IncomePreviewRequest = {
  farmId: string;
  businessDate: string;
  payment: IncomePayment;
  varietyId?: string;
  productName?: string;
  quantityGram?: number;
  price?: number;
  amount?: number;
  isExport?: boolean;
  dueDate?: string;
  advance?: number;
  /** R-43 (AN-111): sent while the lot block is on, one line per lot. */
  lotTake?: { lotId: string; quantityGram: number }[];
  /** The answer to «Öz yığımı» / «Lotdan» when the sort is grown and an open purchase lot exists. */
  lotSource?: 'OWN' | 'LOT';
  /**
   * The tara that went with the load (P:15711-15720, AN-90): the backend writes one `TA-` receipt per line with the
   * sale (`gonder` when it returns, else `satis`) and no expense record (owner Q453 b, BR-54).
   */
  taraLines?: { typeId: string; quantityMilli: number; returns: boolean }[];
};
/**
 * `POST /v1/finance/sales` (openapi `CreateSaleRequestDTO`) and the keys the owner keeps inside the sale (rule «frontend
 * logic first»): the beh with its receiver and the reminder days (Q563 b, BR-67), the tara lines (Q564 b, BR-53).
 */
export type SaleRequest = ApiBody<'/v1/finance/sales', 'post'> & {
  advance?: { amount: number; receivedById: string };
  shipReminderDays?: number;
  taraLines?: NonNullable<IncomePreviewRequest['taraLines']>;
};
/**
 * `POST /v1/finance/other-income` (pending BR-65, AN-97): income without a product, its amount typed. `advance` is the
 * beh of a credit income (AN-99).
 */
export type IncomeRequest = Omit<IncomePreviewRequest, 'amount'> & {
  categoryId: string;
  amount: number;
  partyId: string;
  dueLateReason?: string;
  receivedById?: string;
  note?: string;
  clientUuid: string;
  /** A pending «qaldı» tara receipt (S3 B11d2, AN-90): the backend writes it together with this income. */
  taraMove?: Record<string, unknown>;
};
export type SaleList = Omit<ExpenseList, 'items'> & { items: SaleRow[] };
/** Table columns the backend sorts by (P:8937). */
export type SaleSortKey =
  'party' | 'date' | 'product' | 'qty' | 'price' | 'channel' | 'pay' | 'amount';
export type SaleSort = { key: SaleSortKey; order: 'asc' | 'desc' } | null;
/** Sales list filters (P:1475-1490); all but the dates are AN-93 on the backend's list. */
export type SaleFilters = {
  q: string;
  channel: 'LOCAL' | 'EXPORT' | null;
  payment: ExpensePayment | null;
  status: 'CONFIRMED' | 'VOID' | null;
  from: string;
  to: string;
};
/** A picker option of `GET /v1/fin-categories`: `name` is the label (a system row by `finCategoryName`). */
export type FinanceCategory = { id: string; farmId: string; name: string };
/** The month's payroll (every page): the staff count is `meta.total`, the booked / left counts `meta.sum` (BR-69b). */
export type SalaryMonth = {
  staffCount: number;
  calculatedCount: number;
  pendingCount: number;
  rows: SalaryRow[];
};

/**
 * Məsrəf list filters (P:1774-1792): search, state, category ids (several when «Bütün bağlar» joins one name of every
 * farm), date range. `q`, `state` and the comma list are AN-93.
 */
export type ExpenseFilters = {
  q: string;
  state: ExpenseState | null;
  categoryIds: string;
  from: string;
  to: string;
};
/** «Ödəniləsilər» (rows still to pay, oldest first), the rest (newest first), or every row (read-only roles). */
export type ExpenseGroup = 'PAYABLE' | 'REST' | 'ALL';
type RawDetail = z.infer<typeof expenseDetailSchema>;
export type ExpenseDetailRaw = RawDetail;
/**
 * The record detail as F6 shows it: the DTO, names joined by id (D-j3), and the mock's extras (AN-95); a figure the
 * backend does not send is null («—»), a list empty.
 */
export type ExpenseDetail = {
  id: string;
  farmId: string;
  isShipment: boolean;
  kind: FinEvent['kind'];
  docNo: string | null;
  source: ExpenseSource;
  title: string;
  partyName: string | null;
  businessDate: string;
  /** Null when the backend leaves the money out for this reader. */
  amount: number | null;
  state: ExpenseState;
  paidVia: 'CASH' | 'BANK_TRANSFER' | null;
  machineName: string | null;
  note: string | null;
  assignedByName: string | null;
  paidByName: string | null;
  dueDate: string | null;
  overdueDays: number | null;
  paid: number | null;
  targetedPaid: number | null;
  advancePaid: number | null;
  generalPaid: number | null;
  remaining: number | null;
  payments: NonNullable<RawDetail['payments']>;
  farmName: string;
  quantityGram: number | null;
  unitPrice: number | null;
  destination: { country: string; market: string | null } | null;
  lotTakes: NonNullable<RawDetail['lotTakes']>;
  createdByName: string | null;
  createdAt: string;
  workers: NonNullable<RawDetail['workers']>;
  workSource: RawDetail['workSource'] | null;
  dateFix: RawDetail['dateFix'] | null;
  /** The party write's stale check (BR-98); null when the backend sends none. */
  updatedAt: string | null;
  /** The record takes its party once (BR-98, owner Q631 a, Q639 a). */
  partyFix: boolean;
  /** A fuel purchase's expense: the stock reaches the maya when it is used (R-46, P:16057). */
  fuelStock: boolean;
};
