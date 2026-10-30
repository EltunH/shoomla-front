import { Lock } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { ComingSoon } from '@/shared/ui';
import { DAILY_TABS, isMoreTab, MORE_TABS, type FinanceTab } from '../tabs';

const TAB =
  'inline-flex min-h-9 flex-none items-center rounded-control px-[15px] py-2 text-body font-semibold whitespace-nowrap';
const tabClasses = (isOn: boolean) =>
  cn(TAB, isOn ? 'bg-brand-600 text-white' : 'border border-border bg-surface text-ink-3');

type FinanceTabsProps = {
  tab: FinanceTab;
  onSelect: (tab: FinanceTab) => void;
  /** Chip text: «Dövr kilidi», «Kilid: {tarix}» or «Kilid: bağ-bağ» (P:15937); null hides the chip. */
  lockText: string | null;
  isLocked: boolean;
};

/**
 * Sticky sub-tab strip under the top bar (FINANCE_SPEC 1.3, P:1392-1396, logic P:16742-16747): the four daily tabs,
 * the «Daha çox» ones when opened (an active hidden tab stays in the row), and the period-lock chip on the right.
 */
export function FinanceTabs({ tab, onSelect, lockText, isLocked }: FinanceTabsProps) {
  const { t } = useTranslation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const shown = [...DAILY_TABS, ...(isMoreOpen ? MORE_TABS : isMoreTab(tab) ? [tab] : [])];

  return (
    <div className="sticky top-[60px] z-25 bg-canvas shadow-[0_8px_8px_-8px_rgb(15_23_42/0.08)]">
      <nav
        aria-label={t('finance.tabsLabel')}
        className="flex gap-[9px] overflow-x-auto pt-[6px] pb-2"
      >
        {shown.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === tab}
            onClick={() => {
              onSelect(id);
              setIsMoreOpen(false);
            }}
            className={tabClasses(id === tab)}
          >
            {t(`finance.tabs.${id}.label`)}
          </button>
        ))}
        <button
          type="button"
          aria-expanded={isMoreOpen}
          onClick={() => setIsMoreOpen((open) => !open)}
          className={cn(tabClasses(false), 'border-dashed')}
        >
          {t(isMoreOpen ? 'finance.less' : 'finance.more')}
        </button>
        {/* The lock modal F9 is 17n; until then the chip only shows the backend's lock date. */}
        {lockText !== null && (
          <ComingSoon className="ml-auto flex-none">
            <button
              type="button"
              disabled
              className={cn(
                'inline-flex items-center gap-[6px] rounded-control px-[13px] py-2 text-label font-bold whitespace-nowrap',
                isLocked
                  ? 'border border-warning-border bg-warning-tint text-warning'
                  : 'border border-dashed border-disabled bg-surface text-muted',
              )}
            >
              <Lock aria-hidden className="size-3 flex-none" />
              {lockText}
            </button>
          </ComingSoon>
        )}
      </nav>
    </div>
  );
}
