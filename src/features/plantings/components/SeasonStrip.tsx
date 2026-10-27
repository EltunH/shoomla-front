import { useTranslation } from 'react-i18next';
import { useProductName } from '@/features/land';
import { formatDate } from '@/shared/lib/format';
import { Button, ComingSoon, ErrorState, Skeleton } from '@/shared/ui';
import { useSeasonsQuery } from '../api/usePlantingQueries';

/**
 * Season strip V2 (PLANTINGS_SPEC 2.2), read-only: one card per (orchard, product) from GET /v1/seasons. «N/M sort
 * bitdi» needs the per-variety harvest mark (P-36); the «Sezonlar» panel (close / reopen) comes in iteration 2.
 */
export function SeasonStrip({ farmId, farmName }: { farmId: string; farmName: string }) {
  const { t } = useTranslation();
  const productName = useProductName(farmId);
  const seasons = useSeasonsQuery(farmId);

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
      <ComingSoon>
        <Button
          variant="secondary"
          disabled
          className="min-h-11 rounded-[11px] border-brand-200 px-4 py-2 text-compact font-bold text-brand-700"
        >
          {t('plantings.season.manage')}
        </Button>
      </ComingSoon>
    </div>
  );
}
