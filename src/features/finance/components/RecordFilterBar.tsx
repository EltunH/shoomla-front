import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Input, Select } from '@/shared/ui';
import { EMPTY_FILTERS } from '../records';
import type { ExpenseFilters, ExpenseState } from '../types';

/** Status filter in prototype order (P:9036, P:10792): veriləcək · qismən · ödənilib · ləğv · köhnə qeyd. */
const STATES: ExpenseState[] = ['OWED', 'PARTIAL', 'PAID', 'VOID', 'RETRO'];
/** The prototype filter controls (P:1776-1789) on the shared control base: 12.5px, 8px 10px, 9px radius. */
const FILTER = 'min-h-0 w-auto rounded-control px-[10px] py-2 text-compact text-ink-2';

type RecordFilterBarProps = {
  filters: ExpenseFilters;
  onChange: (patch: Partial<ExpenseFilters>) => void;
  /** One option per name; `ids` is the comma list of the backend's category filter (AN-93). */
  categories: { name: string; ids: string }[];
  searchPlaceholder: string;
  searchLabel: string;
  /** The tabs' bars differ only in these minimum widths (P:1777-1782, P:3144-3146). */
  searchClass: string;
  stateClass: string;
  categoryClass: string;
  stateName: (state: ExpenseState) => string;
  results: string;
};

/** Filter bar of the Məsrəf and Sərmayə records (P:1774-1792, P:3142-3155): text, status, category, dates. */
export function RecordFilterBar({
  filters,
  onChange,
  categories,
  searchPlaceholder,
  searchLabel,
  searchClass,
  stateClass,
  categoryClass,
  stateName,
  results,
}: RecordFilterBarProps) {
  const { t } = useTranslation();
  const isOn = Object.values(filters).some((value) => value !== '' && value !== null);
  return (
    <div className="mb-[14px] rounded-card border border-border bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="text"
          value={filters.q}
          onChange={(event) => onChange({ q: event.target.value })}
          aria-label={searchLabel}
          placeholder={searchPlaceholder}
          className={cn(FILTER, searchClass, 'flex-[2]')}
        />
        <Select
          value={filters.state ?? ''}
          onChange={(event) => {
            const value = event.target.value;
            onChange({ state: STATES.find((state) => state === value) ?? null });
          }}
          aria-label={t('finance.expenses.stateLabel')}
          className={cn(FILTER, stateClass, 'flex-1')}
        >
          <option value="">{t('finance.expenses.stateAll')}</option>
          {STATES.map((state) => (
            <option key={state} value={state}>
              {stateName(state)}
            </option>
          ))}
        </Select>
        <Select
          value={filters.categoryIds}
          onChange={(event) => onChange({ categoryIds: event.target.value })}
          aria-label={t('finance.expenses.categoryLabel')}
          className={cn(FILTER, categoryClass, 'flex-1')}
        >
          <option value="">{t('finance.expenses.categoryAll')}</option>
          {categories.map((option) => (
            <option key={option.ids} value={option.ids}>
              {option.name}
            </option>
          ))}
        </Select>
        <Input
          type="date"
          value={filters.from}
          onChange={(event) => onChange({ from: event.target.value })}
          title={t('finance.expenses.from')}
          aria-label={t('finance.expenses.from')}
          className={FILTER}
        />
        <span aria-hidden className="flex-none text-label text-muted">
          —
        </span>
        <Input
          type="date"
          value={filters.to}
          onChange={(event) => onChange({ to: event.target.value })}
          title={t('finance.expenses.to')}
          aria-label={t('finance.expenses.to')}
          className={FILTER}
        />
        {isOn && (
          <>
            <span className="flex-none rounded-chip border border-brand-100 bg-brand-50 px-[10px] py-1.5 text-badge font-bold text-brand-700 tnum">
              {results}
            </span>
            <button
              type="button"
              onClick={() => onChange(EMPTY_FILTERS)}
              className="flex-none rounded-control border border-border bg-surface px-3 py-[7px] text-label font-semibold text-ink-3 hover:bg-canvas pointer-coarse:min-h-11"
            >
              {t('finance.expenses.clear')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
