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
  partyBalanceSchema,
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
