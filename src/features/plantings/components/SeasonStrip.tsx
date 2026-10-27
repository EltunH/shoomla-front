import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProductName } from '@/features/land';
import { formatDate } from '@/shared/lib/format';
import { ErrorState, Skeleton } from '@/shared/ui';
import { useSeasonsQuery } from '../api/usePlantingQueries';
import { SeasonsPanel } from './SeasonsPanel';

type SeasonStripProps = {
  farmId: string;
  farmName: string;
  varietiesOf: (productId: string) => string[];
  varietyName: (varietyId: string) => string;
  canManage: boolean;
};

/**
 * Season strip V2 (PLANTINGS_SPEC 2.2): one card per open (orchard, product) season from GET /v1/seasons; «İdarə et ›»
 * opens the «Sezonlar» panel V3 below it. «N/M sort bitdi» needs the per-variety harvest mark (P-36, AN-43).
 */
export function SeasonStrip({
  farmId,
  farmName,
  varietiesOf,
  varietyName,
  canManage,
}: SeasonStripProps) {
  const { t } = useTranslation();
  const productName = useProductName(farmId);
  const seasons = useSeasonsQuery(farmId);
  const [isPanelOpen, setPanelOpen] = useState(false);

  if (seasons.isPending) return <Skeleton className="mb-[14px] h-[52px]" />;
  if (seasons.isError) {
    return (
      <div className="mb-[14px]">
        <ErrorState error={seasons.error} onRetry={() => void seasons.refetch()} />
      </div>
    );
  }
  const open = seasons.data.filter((season) => season.status === 'OPEN');
  if (open.length === 0) return null;

  return (
    <>
      <div className="mb-[14px] flex flex-wrap items-stretch gap-2">
        {open.map((season) => (
          <div
            key={season.id}
            className="min-w-0 flex-[1_1_220px] rounded-[11px] border border-brand-200 bg-brand-50 px-3 py-[9px]"
          >
            <p className="truncate text-compact font-bold text-ink tnum">
              {t('plantings.season.open', {
                farm: farmName,
                product: productName(season.productId),
                start: formatDate(season.startOn),
              })}
            </p>
            <p className="text-badge text-ink-3">{t('plantings.season.statusOpen')}</p>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setPanelOpen(!isPanelOpen)}
          aria-expanded={isPanelOpen}
          className="min-h-11 flex-none rounded-[11px] border border-brand-200 bg-surface px-4 py-2 text-compact font-bold text-brand-700 hover:bg-brand-50"
        >
          {isPanelOpen ? t('plantings.season.hide') : t('plantings.season.manage')}
        </button>
      </div>
      {isPanelOpen && (
        <SeasonsPanel
          farmId={farmId}
          farmName={farmName}
          seasons={seasons.data}
          varietiesOf={varietiesOf}
          varietyName={varietyName}
          canManage={canManage}
        />
      )}
    </>
  );
}
