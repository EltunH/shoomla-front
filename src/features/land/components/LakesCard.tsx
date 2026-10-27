import { Waves } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { MODULE_PATHS } from '@/shared/config/routes';
import { Card, ErrorState, Skeleton } from '@/shared/ui';
import { useLakesQuery } from '../api/useLandQueries';

/**
 * «Göllər & Suvarma» card under the land screens (P:840-862): a read-only pointer to the irrigation module, where
 * lakes are managed. Lake tiles with fill and status need the irrigation data model (LAND_SPEC L-52).
 */
export function LakesCard({ farmId }: { farmId: string }) {
  const { t } = useTranslation();
  const lakes = useLakesQuery(farmId);

  return (
    <Card className="mt-[18px]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-divider px-5 py-4">
        <Waves aria-hidden className="size-[18px] text-info" />
        <h2 className="text-card-title font-bold text-ink">{t('land.lakes.title')}</h2>
        <span className="text-compact text-muted">{t('land.lakes.subtitle')}</span>
        <Link
          to={MODULE_PATHS.irrigation}
          className="ml-auto rounded-control border border-info-border bg-info-tint px-[14px] py-[9px] text-body font-semibold text-info hover:bg-info-soft"
        >
          {t('land.lakes.link')}
        </Link>
      </div>
      <div className="px-5 py-4 text-body text-ink-3">
        {lakes.isPending && <Skeleton className="h-5 w-1/2" />}
        {lakes.isError && <ErrorState error={lakes.error} onRetry={() => void lakes.refetch()} />}
        {lakes.isSuccess &&
          (lakes.data.length === 0 ? (
            <p className="max-w-[300px]">{t('land.lakes.empty')}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {lakes.data.map((lake) => (
                <li key={lake.id} className="rounded-chip bg-canvas px-[10px] py-1 font-semibold">
                  {lake.name}
                </li>
              ))}
            </ul>
          ))}
      </div>
    </Card>
  );
}
