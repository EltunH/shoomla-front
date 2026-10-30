import type { z } from 'zod';
import type {
  ageBucketSchema,
  balanceListSchema,
  balancePartyTypeSchema,
  balancesTodaySchema,
  balanceSummarySchema,
  cashAccountsSchema,
  cashbookKindSchema,
  cashbookRowSchema,
  cashOperationKindSchema,
  cashOperationPreviewSchema,
  cashOperationSchema,
  partyBalanceSchema,
  paymentDirectionSchema,
  paymentFormSchema,
  paymentPreviewSchema,
  paymentSchema,
} from './schemas';

export type CashAccounts = z.infer<typeof cashAccountsSchema>;
export type CashbookKind = z.infer<typeof cashbookKindSchema>;
export type CashbookRow = z.infer<typeof cashbookRowSchema>;

export type CashbookFilters = { q: string; kind: CashbookKind | null };
export type AgeBucket = z.infer<typeof ageBucketSchema>;
export type BalancePartyType = z.infer<typeof balancePartyTypeSchema>;
export type BalanceSummary = z.infer<typeof balanceSummarySchema>;
export type BalanceList = z.infer<typeof balanceListSchema>;
export type BalanceRow = BalanceList['items'][number];
export type BalancesToday = z.infer<typeof balancesTodaySchema>;
export type DueRow = BalancesToday['payables'][number];
export type PartyBalance = z.infer<typeof partyBalanceSchema>;

/** Filters of `GET /v1/balances` (AN-104). */
export type BalanceFilters = {
  side: 'RECEIVABLE' | 'PAYABLE';
  bucket?: AgeBucket | null;
  type?: BalancePartyType | null;
  sort?: 'amount' | 'date';
  from?: string;
  to?: string;
};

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
  /** The payee's open balance on that side, as the row read it. */
  open: number;
};

/** `POST /v1/payments/preview` body (AN-96): a wage debt names its category instead of a party. */
export type PaymentPreviewRequest = {
  farmId: string;
  partyId?: string;
  categoryId?: string;
  direction: PaymentDirection;
  amount?: number;
  targets: string[];
};

/** `POST /v1/payments` (party) or `/payments/wages` (category, `direction` implied OUT) body (AC-4, AC-7). */
export type PaymentRequest = {
  farmId: string;
  amount: number;
  businessDate: string;
  targets: string[];
  assignedById?: string;
  executedById: string;
  note?: string;
  clientUuid: string;
} & ({ partyId: string; direction: PaymentDirection } | { categoryId: string });

export type CashOperationKind = z.infer<typeof cashOperationKindSchema>;
export type CashOperationPreview = z.infer<typeof cashOperationPreviewSchema>;
export type CashOperation = z.infer<typeof cashOperationSchema>;

/** `POST /v1/cash-operations/preview` body (AN-96): `farmId` is the kassa the money leaves (or enters). */
export type CashOperationPreviewRequest = {
  op: CashOperationKind;
  farmId: string;
  counterFarmId?: string;
  amount?: number;
};

/**
 * `POST /v1/cash-operations` body (FN-3, PFn:89): a transfer goes from `farmId` to `counterFarmId`; `debt` (Q51) and
 * `counterparty` are AN-102 / AN-119.
 */
export type CashOperationRequest = CashOperationPreviewRequest & {
  amount: number;
  businessDate: string;
  debt?: boolean;
  counterparty?: string;
  assignedById?: string;
  executedById?: string;
  note?: string;
  clientUuid: string;
};
