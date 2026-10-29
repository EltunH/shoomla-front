import { Lock } from 'lucide-react';
import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { farmSettingsQuery } from '@/features/farm-scope';
import { formatDate } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { MAIN_TABS, MORE_TABS } from '../tabs';
import type { FinanceTab } from '../types';

/** Tab chip (P:16744): green when picked, white with a border otherwise. */
const chipClasses = (isOn: boolean) =>
  cn(
    'inline-flex min-h-9 flex-none items-center rounded-control px-[15px] py-2 text-body font-semibold whitespace-nowrap',
    isOn ? 'bg-brand-600 text-white' : 'border border-border bg-surface text-ink-3 hover:bg-canvas',
  );

type FinanceTabBarProps = {
  tab: FinanceTab;
  onSelect: (tab: FinanceTab) => void;
  /** The farms whose period lock the chip reports: the picked one, or every farm in «Bütün bağlar». */
  farmIds: readonly string[];
};

/**
 * Sticky sub-tab bar (P:1389-1397): the main tabs, a picked «more» tab after them while the menu is closed, the dashed
 * «Daha çox ▾ / Daha az ▴» toggle and the period-lock chip on the right.
 */
export function FinanceTabBar({ tab, onSelect, farmIds }: FinanceTabBarProps) {
  const { t } = useTranslation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const shown = [...MAIN_TABS, ...(isMoreOpen ? MORE_TABS : MORE_TABS.filter((id) => id === tab))];

  return (
    <div className="sticky top-[60px] z-25 -mx-1 mb-[14px] bg-canvas px-1 shadow-[0_8px_8px_-8px_rgb(15_23_42/0.08)]">
      <nav
        aria-label={t('finance.tabsLabel')}
        className="flex gap-[9px] overflow-x-auto pt-[6px] pb-2"
      >
        {shown.map((id) => (
          <button
            key={id}
            type="button"
            aria-current={id === tab ? 'page' : undefined}
            onClick={() => {
              onSelect(id);
              setIsMoreOpen(false);
            }}
            className={chipClasses(id === tab)}
          >
            {t(`finance.tabs.${id}`)}
          </button>
        ))}
        <button
          type="button"
          aria-expanded={isMoreOpen}
          onClick={() => setIsMoreOpen((open) => !open)}
          className={cn(chipClasses(false), 'border-dashed')}
        >
          {t(isMoreOpen ? 'finance.less' : 'finance.more')}
        </button>
        <LockChip farmIds={farmIds} />
      </nav>
    </div>
  );
}

/**
 * «Dövr kilidi» chip (P:1395, text and style P:15937-15938): the lock date of the farm, «bağ-bağ» when the farms in
 * view differ. The lock modal (F10, Sahib) is phase 17m; until then the chip only reports.
 */
function LockChip({ farmIds }: { farmIds: readonly string[] }) {
  const { t } = useTranslation();
  // One read per farm until the backend returns every farm's lock in one call (AN-105).
  const settings = useQueries({ queries: farmIds.map((farmId) => farmSettingsQuery(farmId)) });
  // Shown only once every lock is known: a missing answer must not read as «no lock».
  if (!settings.every((query) => query.isSuccess)) return null;
  const dates = settings.map((query) => query.data.lockDate ?? null);
  const differ = new Set(dates).size > 1;
  const lockDate = dates[0] ?? null;
  const isLocked = differ || lockDate !== null;
  const text = differ
    ? t('finance.lock.perFarm')
    : lockDate
      ? t('finance.lock.date', { date: formatDate(lockDate) })
      : t('finance.lock.none');

  return (
    <span
      title={t('finance.lock.title')}
      className={cn(
        'ml-auto inline-flex flex-none items-center gap-[6px] rounded-control px-[13px] py-2 text-label font-bold whitespace-nowrap',
        isLocked
          ? 'border border-warning-border bg-warning-tint text-warning'
          : 'border border-dashed border-disabled bg-surface text-muted',
      )}
    >
      <Lock aria-hidden className="size-3 flex-none" />
      {text}
    </span>
  );
}
