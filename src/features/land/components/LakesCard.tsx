import { useQueries } from '@tanstack/react-query';
import { Waves } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { MODULE_PATHS } from '@/shared/config/routes';
import { Card, ErrorState, Skeleton } from '@/shared/ui';
import { lakesQueryOptions } from '../api/useLandQueries';

/**
 * «Göllər & Suvarma» card under the land screens (P:840-862): a read-only pointer to the irrigation module, where
 * lakes are managed. Lake tiles with fill and status need the irrigation data model (LAND_SPEC L-52). One orchard,
 * or every orchard of «Bütün bağlar» (lakes of the active scope, P:10582).
 */
export function LakesCard({ farmIds }: { farmIds: string[] }) {
  const { t } = useTranslation();
  const queries = useQueries({ queries: farmIds.map((farmId) => lakesQueryOptions(farmId)) });
  const failed = queries.filter((query) => query.isError);
  const isPending = queries.some((query) => query.isPending);
  const lakes = queries.flatMap((query) => query.data ?? []);

  return (
    <Card className="mt-[18px]">
      <div className="flex items-center gap-[9px] border-b border-divider px-5 py-[15px]">
        <Waves aria-hidden className="size-[18px] shrink-0 text-info-accent" />
        <h2 className="text-card-title font-semibold text-ink">{t('land.lakes.title')}</h2>
        <span className="text-label text-muted">{t('land.lakes.subtitle')}</span>
        <Link
          to={MODULE_PATHS.irrigation}
          className="ms-auto flex min-h-9 items-center rounded-lg border border-info-border bg-info-tint px-3 text-label font-bold text-info hover:bg-info-soft"
        >
          {t('land.lakes.link')}
        </Link>
      </div>
      <div className="px-5 py-4 text-compact text-ink-3">
        {failed[0] ? (
          <ErrorState
            error={failed[0].error}
            onRetry={() => failed.forEach((query) => void query.refetch())}
          />
        ) : isPending ? (
          <Skeleton className="h-5 w-1/2" />
        ) : lakes.length === 0 ? (
          // Prototype body is a 230px tile grid, so the empty note wraps at the first column's width.
          <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))]">
            <p>{t('land.lakes.empty')}</p>
          </div>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {lakes.map((lake) => (
              <li key={lake.id} className="rounded-chip bg-canvas px-[10px] py-1 font-semibold">
                {lake.name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
