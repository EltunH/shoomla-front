import type { z } from 'zod';
import type { cashAccountsSchema, cashbookKindSchema, cashbookRowSchema } from './schemas';

export type CashAccounts = z.infer<typeof cashAccountsSchema>;
export type CashbookKind = z.infer<typeof cashbookKindSchema>;
export type CashbookRow = z.infer<typeof cashbookRowSchema>;

export type CashbookFilters = { q: string; kind: CashbookKind | null };
