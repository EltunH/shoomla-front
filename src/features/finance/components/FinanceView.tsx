import { FileOutput, Landmark, Plus } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useSelectedFarm } from '@/features/farm-scope';
import { Button, Callout, ComingSoon, EmptyState, PageHeader } from '@/shared/ui';
import { financePermissions } from '../permissions';
import { CREATE_LABELS, isTab, SUBTITLES } from '../tabs';
import type { FinanceTab } from '../types';
import { ExpensesTab } from './ExpensesTab';
import { FinanceTabBar } from './FinanceTabBar';

/** «Maliyyə» screen (FINANCE_SPEC 1.2, sub-phase 17b): header, sticky tab bar with the lock chip, the tab in the URL. */
export function FinanceView() {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const { farmId, farms } = useSelectedFarm();
  const permissions = financePermissions(role);
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab');
  const tab: FinanceTab = isTab(raw) ? raw : 'gelir';
  const subtitleKey = SUBTITLES[tab];
  const createKey = CREATE_LABELS[tab];
  const select = (next: FinanceTab) =>
    // A view state, not a page: Back leaves Maliyyə instead of stepping through the tabs.
    setParams(
      (current) => {
        current.set('tab', next);
        return current;
      },
      { replace: true },
    );

  return (
    <>
      <PageHeader
        title={t('shell.nav.finance')}
        {...(subtitleKey ? { subtitle: t(subtitleKey) } : {})}
        actions={
          <>
            {/* Finance CSV exports are not built in the backend (AN-108; Q17). */}
            <ComingSoon className="*:flex-1">
              <Button variant="secondary" size="page" disabled>
                <FileOutput aria-hidden className="size-[15px]" />
                {t('finance.export')}
              </Button>
            </ComingSoon>
            {permissions.canWrite && createKey && (
              // The forms are phases 17f-17n (FINANCE_SPEC 8).
              <ComingSoon className="*:flex-1">
                <Button size="page" disabled>
                  <Plus aria-hidden className="size-[15px]" />
                  {t(createKey)}
                </Button>
              </ComingSoon>
            )}
          </>
        }
      />
      {!permissions.canWrite && !permissions.canPayWages && (
        <Callout className="mb-[14px]">{t('common.readOnlyRole')}</Callout>
      )}
      <FinanceTabBar
        tab={tab}
        onSelect={select}
        farmIds={farmId ? [farmId] : farms.map((farm) => farm.id)}
      />
      {tab === 'xerc' ? (
        // key: another farm (or «Bütün bağlar») starts with fresh lists.
        <ExpensesTab key={farmId ?? 'all'} farmId={farmId} canWrite={permissions.canWrite} />
      ) : (
        <div className="mt-[14px]">
          <EmptyState
            icon={<Landmark aria-hidden className="size-[22px]" />}
            title={t(`finance.tabs.${tab}`)}
            description={t('common.comingSoon')}
          />
        </div>
      )}
    </>
  );
}
