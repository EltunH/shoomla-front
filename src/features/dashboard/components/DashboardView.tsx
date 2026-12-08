import { Download } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { allowsToggle } from '@/features/auth';
import { ExportDrawer } from '@/features/exports';
import { useAccess, useSelectedFarm } from '@/features/farm-scope';
import { farmScopeQuery } from '@/shared/api';
import { Button, PageHeader } from '@/shared/ui';
import { DebtsYearRow } from './DebtsYearRow';
import { HeroCards } from './HeroCards';
import { IncomeExpenseChart } from './IncomeExpenseChart';
import { RecentOperations } from './RecentOperations';
import { SeasonYieldCard } from './SeasonYieldCard';
import { SignalStrip } from './SignalStrip';

/**
 * İdarə paneli `/` (map `wiki/prototype/Dashboard Logic.md`): the page head with «İxrac» (P:262-283, P:16620), then the
 * blocks top to bottom. Each block reads its own route and fails on its own. No read-only banner here, not even for
 * the Baxış (P:16791 `roBannerHas`).
 */
export function DashboardView() {
  const { t } = useTranslation();
  const access = useAccess();
  const { farm, farmId } = useSelectedFarm();
  const [isExportOpen, setIsExportOpen] = useState(false);

  return (
    <>
      <PageHeader
        title={t('shell.nav.dashboard')}
        subtitle={t('dashboard.subtitle')}
        actions={
          // P:277-279: the export views show one green «İxrac» (R.pagePrimaryBtn); «Hesabat» is dead code (P:8672).
          <Button size="page" onClick={() => setIsExportOpen(true)}>
            <Download aria-hidden className="size-[15px]" />
            {t('dashboard.export')}
          </Button>
        }
      />
      <HeroCards farmId={farmId} />
      <SignalStrip farmId={farmId} />
      <DebtsYearRow farmId={farmId} />
      {/* `R.dashRow` (P:8557): margin-top 18, `1.55fr 1fr` gap 18, phone one column. */}
      <div className="mt-[18px] grid grid-cols-1 gap-[18px] md:grid-cols-[1.55fr_1fr]">
        <IncomeExpenseChart farmId={farmId} seesMoney={allowsToggle(access, 'finance.SEE_MONEY')} />
        <SeasonYieldCard farmId={farmId} />
      </div>
      <RecentOperations farmId={farmId} />
      {isExportOpen && (
        <ExportDrawer
          // No type asked: the drawer starts at `fin` (P:14232-14233).
          initialType="fin"
          farmName={farm?.name ?? null}
          query={farmScopeQuery(farmId)}
          // Q131 b: the money files only with «Pul məbləğlərini görür» (P:14231), as on Maliyyə.
          seesMoney={allowsToggle(access, 'finance.SEE_MONEY')}
          onClose={() => setIsExportOpen(false)}
        />
      )}
    </>
  );
}
