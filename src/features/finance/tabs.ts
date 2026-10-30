// Sub-tabs of «Maliyyə» (FINANCE_SPEC 1.3, P:16742-16747): four daily ones always, the rest behind «Daha çox».
// URL values are the English domain terms (docs/GLOSSARY.md).
export const DAILY_TABS = ['income', 'opex', 'cash', 'cost-price'] as const;
export const MORE_TABS = ['capex', 'shipments', 'storage-lots', 'write-offs'] as const;

export type FinanceTab = (typeof DAILY_TABS)[number] | (typeof MORE_TABS)[number];

const ALL: readonly FinanceTab[] = [...DAILY_TABS, ...MORE_TABS];
const isFinanceTab = (value: string | null): value is FinanceTab =>
  ALL.some((tab) => tab === value);

/** The tab of the `tab` search param; Gəlir by default, like the prototype (`finTab || 'gelir'`, P:8555). */
export const toFinanceTab = (value: string | null): FinanceTab =>
  isFinanceTab(value) ? value : 'income';

export const isMoreTab = (tab: FinanceTab) => MORE_TABS.some((item) => item === tab);
