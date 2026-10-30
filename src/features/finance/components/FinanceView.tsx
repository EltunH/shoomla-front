import { FileOutput, Plus } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useFarmLockDates, useSelectedFarm } from '@/features/farm-scope';
import { formatDate } from '@/shared/lib/format';
import { Button, ComingSoon, EmptyState, PageHeader } from '@/shared/ui';
import { financePermissions } from '../permissions';
import { toFinanceTab, type FinanceTab } from '../tabs';
import { CashOperationDrawer } from './CashOperationDrawer';
import { CashView } from './CashView';
import { ExpenseView } from './ExpenseView';
import { FinanceTabs } from './FinanceTabs';

/** Header primary per sub-tab (P:8562); Maya has only «İxrac» and Ziyan has no entry in the map. */
const PRIMARY = {
  income: 'finance.tabs.income.action',
  opex: 'finance.tabs.opex.action',
  cash: 'finance.tabs.cash.action',
  'cost-price': null,
  capex: 'finance.tabs.capex.action',
  shipments: 'finance.tabs.shipments.action',
  'storage-lots': 'finance.tabs.storage-lots.action',
  'write-offs': null,
} as const satisfies Record<FinanceTab, string | null>;

/** Subtitle per sub-tab (P:8536-8559); Ziyan has none in the prototype's title map (FINANCE_SPEC 1.1). */
const SUBTITLE = {
  income: 'finance.tabs.income.subtitle',
  opex: 'finance.tabs.opex.subtitle',
  cash: 'finance.tabs.cash.subtitle',
  'cost-price': 'finance.tabs.cost-price.subtitle',
  capex: 'finance.tabs.capex.subtitle',
  shipments: 'finance.tabs.shipments.subtitle',
  'storage-lots': 'finance.tabs.storage-lots.subtitle',
  'write-offs': null,
} as const satisfies Record<FinanceTab, string | null>;

/**
 * «Maliyyə» screen (FINANCE_SPEC 8.1, sub-phase 17b): header per sub-tab, the sticky sub-tab strip with the period-lock
 * chip, and the sub-tab bodies, which come in 17c-17s. The tab lives in the URL so a reload or a shared link keeps it;
 * switching replaces the entry, like the prototype, which keeps no tab history.
 */
export function FinanceView() {
  const { t } = useTranslation();
  const { role, farms } = useCurrentUser();
  const { farmId } = useSelectedFarm();
  const permissions = financePermissions(role);
  const [params, setParams] = useSearchParams();
  const tab = toFinanceTab(params.get('tab'));
  const primary = PRIMARY[tab];
  const [isCashOpOpen, setIsCashOpOpen] = useState(false);
  const subtitle = SUBTITLE[tab];

  // «Bütün bağlar»: one date when every farm has the same lock, else «Kilid: bağ-bağ» (P:15937).
  const lockDates = useFarmLockDates(farmId ? [farmId] : farms.map((farm) => farm.id));
  const first = lockDates?.[0] ?? null;
  const differ = lockDates?.some((date) => date !== first) ?? false;
  const lockText = differ
    ? t('finance.lockPerFarm')
    : first
      ? t('finance.lockedUntil', { date: formatDate(first) })
      : t('finance.lock');

  return (
    <>
      <PageHeader
        title={t('shell.nav.finance')}
        {...(subtitle ? { subtitle: t(subtitle) } : {})}
        actions={
          <>
            {/* Finance export is not built in the backend (AN-115). */}
            <ComingSoon className="*:flex-1">
              <Button variant="secondary" disabled>
                <FileOutput aria-hidden className="size-[15px]" />
                {t('finance.export')}
              </Button>
            </ComingSoon>
            {permissions.canWrite && tab === 'cash' && (
              <Button size="page" onClick={() => setIsCashOpOpen(true)}>
                <Plus aria-hidden className="size-[15px]" />
                {t('finance.tabs.cash.action')}
              </Button>
            )}
            {permissions.canWrite && primary && tab !== 'cash' && (
              // Each sub-tab's form comes with its sub-phase (FINANCE_SPEC 8).
              <ComingSoon className="*:flex-1">
                <Button size="page" disabled>
                  <Plus aria-hidden className="size-[15px]" />
                  {t(primary)}
                </Button>
              </ComingSoon>
            )}
          </>
        }
      />
      <FinanceTabs
        tab={tab}
        onSelect={(next) => setParams(next === 'income' ? {} : { tab: next }, { replace: true })}
        // A failed lock read shows no chip: an unlocked look would be a wrong claim.
        lockText={lockDates === null ? null : lockText}
        isLocked={differ || first !== null}
      />
      {tab === 'cash' ? (
        // key: another farm (or «Bütün bağlar») starts with a fresh search and chip.
        <CashView key={farmId ?? 'all'} farmId={farmId} canCount={permissions.canWrite} />
      ) : tab === 'opex' ? (
        <ExpenseView key={farmId ?? 'all'} farmId={farmId} />
      ) : (
        <EmptyState title={t(`finance.tabs.${tab}.label`)} description={t('finance.notBuilt')} />
      )}
      {isCashOpOpen && (
        <CashOperationDrawer activeFarmId={farmId} onClose={() => setIsCashOpOpen(false)} />
      )}
    </>
  );
}
