import { Map as MapIcon, Package, Trees } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ComingSoon } from '@/shared/ui';

function SoonKpi({ icon, label }: { icon: ReactNode; label: string }) {
  const { t } = useTranslation();
  return (
    <ComingSoon className="min-w-0 *:flex-1">
      <div className="min-w-0 rounded-card border border-border bg-surface px-[14px] py-3">
        <div className="flex items-center gap-2">
          <span className="flex size-[26px] shrink-0 items-center justify-center rounded-chip bg-brand-50 text-brand-600">
            {icon}
          </span>
          <span className="text-badge leading-[1.3] font-semibold text-muted">{label}</span>
        </div>
        <p className="mt-2 text-[19px] font-bold text-ink tnum">—</p>
        <p aria-hidden className="mt-0.5 text-[11px] text-subtle">
          {t('common.soon')}
        </p>
      </div>
    </ComingSoon>
  );
}

/**
 * KPI row V1 (PLANTINGS_SPEC 2.1): planted area, live trees and this season's harvest have no backend rollup yet
 * (P-30..P-32, AN-13), so the cards are shown as «tezliklə» (owner answer Q17). The frontend never sums them.
 */
export function PlantingKpis() {
  const { t } = useTranslation();
  return (
    <div className="mb-[14px] grid grid-cols-3 gap-2 md:gap-[14px]">
      <SoonKpi
        icon={<MapIcon aria-hidden className="size-[14px]" />}
        label={t('plantings.kpi.area')}
      />
      <SoonKpi
        icon={<Trees aria-hidden className="size-[14px]" />}
        label={t('plantings.kpi.trees')}
      />
      <SoonKpi
        icon={<Package aria-hidden className="size-[14px]" />}
        label={t('plantings.kpi.harvest')}
      />
    </div>
  );
}
