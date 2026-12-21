import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Banknote,
  Building2,
  Coins,
  CreditCard,
  LandPlot,
  Sprout,
  Wheat,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { PLATFORM_ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatHectares, formatManat, formatTons, formatUpTo } from '@/shared/lib/format';
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  InfoTip,
  ListSkeleton,
  PageHeader,
  Table,
  TableHead,
  Td,
  Th,
  Tr,
} from '@/shared/ui';
import { platformApi, platformKeys } from '../api/platformApi';
import {
  cropLabel,
  formatBareManat as bareManat,
  formatBareTons as bareTons,
  formatPlatformAlertSub,
  formatPlatformAlertTitle,
  formatPlatformPerKg,
} from '../lib/platformFormat';

function StatCard({
  icon,
  label,
  value,
  sub,
  info,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  /** A scope that is not a figure (LT5): in the «i» beside the label instead of the sub line. */
  info?: string;
}) {
  return (
    <div className="rounded-[13px] border border-border bg-surface px-[15px] py-[13px]">
      <div className="flex items-center gap-2">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          {icon}
        </span>
        <span className="text-badge font-medium text-muted">{label}</span>
        {info && <InfoTip>{info}</InfoTip>}
      </div>
      <p className="mt-2 text-[20px] leading-6 font-bold text-ink tnum">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted tnum">{sub}</p>}
    </div>
  );
}

const TONE_DOT = {
  RED: 'bg-red-500',
  AMBER: 'bg-amber-500',
  BLUE: 'bg-blue-500',
} as const;

export function PlatformOverviewView() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const statsQuery = useQuery({
    queryKey: platformKeys.statistics,
    queryFn: ({ signal }) => platformApi.statistics(signal),
  });

  const alertsQuery = useQuery({
    queryKey: platformKeys.alerts(8),
    queryFn: ({ signal }) => platformApi.alerts(8, signal),
  });

  if (statsQuery.isPending || alertsQuery.isPending) {
    return <ListSkeleton rows={6} />;
  }

  if (statsQuery.isError) {
    return <ErrorState error={statsQuery.error} onRetry={() => void statsQuery.refetch()} />;
  }

  if (alertsQuery.isError) {
    return <ErrorState error={alertsQuery.error} onRetry={() => void alertsQuery.refetch()} />;
  }

  const stats = statsQuery.data;
  const alerts = alertsQuery.data;
  const plantedPct = formatUpTo(stats.plantedBp / 100, 1);
  const maxCropArea = Math.max(1, ...stats.byCrop.map((c) => c.areaM2));

  return (
    <div className="space-y-6">
      <PageHeader title={t('platform.overview.title')} />

      {/* P:89 (B-6): auto-fit columns of min 150 px, gap 10: 6 + 1 cards at 1280, 2 columns at 390. */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5">
        <StatCard
          icon={<Building2 aria-hidden className="size-4" />}
          label={t('platform.overview.kpi.customers')}
          value={String(stats.organizations.total)}
          sub={t('platform.overview.kpi.customersSub', {
            active: stats.organizations.active,
            trial: stats.organizations.trial,
            suspended: stats.organizations.suspended,
          })}
        />
        <StatCard
          icon={<LandPlot aria-hidden className="size-4" />}
          label={t('platform.overview.kpi.area')}
          value={`${formatHectares(stats.areaM2)} ha`}
          sub={t('platform.overview.kpi.areaSub', { count: stats.activeFarmCount })}
        />
        <StatCard
          icon={<Sprout aria-hidden className="size-4" />}
          label={t('platform.overview.kpi.planted')}
          value={`${formatHectares(stats.plantedM2)} ha`}
          sub={t('platform.overview.kpi.plantedSub', { pct: plantedPct })}
        />
        <StatCard
          icon={<Wheat aria-hidden className="size-4" />}
          label={t('platform.overview.kpi.harvest')}
          value={formatTons(stats.harvestGram)}
          sub={t('platform.overview.kpi.harvestSub', { sold: formatTons(stats.soldGram) })}
        />
        <StatCard
          icon={<Coins aria-hidden className="size-4" />}
          label={t('platform.overview.kpi.sales')}
          value={formatManat(stats.salesAmount)}
          sub={t('platform.overview.kpi.salesSub', {
            avg: stats.avgPricePerKgE4 !== null ? formatPlatformPerKg(stats.avgPricePerKgE4) : '—',
          })}
        />
        {/* B-19 (Q740 b, BR-183): the money received, at the prototype's «Aylıq gəlir» place (P:885). */}
        <StatCard
          icon={<Banknote aria-hidden className="size-4" />}
          label={t('platform.licences.kpi.received')}
          value={formatManat(stats.receivedThisMonthAmount)}
          info={t('platform.licences.kpi.receivedSub')}
        />
        <StatCard
          icon={<CreditCard aria-hidden className="size-4" />}
          label={t('platform.overview.kpi.licenceUse')}
          value={`${stats.activeFarmCount} / ${stats.farmLimitTotal}`}
          sub={t('platform.overview.kpi.licenceUseSub', { count: stats.atLimitCount })}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle aria-hidden className="size-4 text-amber-600" />
              <h2 className="text-base font-semibold text-ink">
                {t('platform.overview.alertsTitle')}
              </h2>
            </div>
            <Badge tone={alerts.total > 0 ? 'pending' : 'neutral'}>{alerts.total}</Badge>
          </div>

          {alerts.items.length === 0 ? (
            <EmptyState
              title={t('platform.overview.alertsEmpty')}
              description={t('platform.overview.alertsEmptySub')}
            />
          ) : (
            <ul className="divide-y divide-border">
              {alerts.items.map((item, index) => (
                <li key={`${item.orgId}-${item.kind}-${index}`}>
                  <button
                    type="button"
                    onClick={() => void navigate(PLATFORM_ROUTES.customer(item.orgId))}
                    className="flex w-full items-start gap-3 py-2.5 text-start transition-colors hover:bg-slate-50"
                  >
                    <span
                      className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', TONE_DOT[item.tone])}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">
                        {formatPlatformAlertTitle(item, item.orgName, t)}
                      </span>
                      <span className="block text-xs text-muted">
                        {formatPlatformAlertSub(item, t)}
                      </span>
                    </span>
                    <span aria-hidden className="text-muted">
                      ›
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4 sm:p-5">
          <h2 className="mb-4 text-base font-semibold text-ink">
            {t('platform.overview.cropAreaTitle')}
          </h2>

          {stats.byCrop.length === 0 ? (
            <EmptyState title={t('platform.overview.cropsEmpty')} />
          ) : (
            <div className="space-y-3">
              {stats.byCrop.map((row) => {
                const totalPct = Math.round((row.areaM2 / maxCropArea) * 100);
                const plantedRatio =
                  row.areaM2 > 0 ? Math.round((row.plantedM2 / row.areaM2) * 100) : 0;
                return (
                  <div key={row.crop} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">
                        {cropLabel(row.crop, t, stats.cropNames)}
                      </span>
                      <span className="text-muted tnum">
                        {formatHectares(row.plantedM2)} / {formatHectares(row.areaM2)} ha
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-slate-300"
                        style={{ width: `${Math.max(4, totalPct)}%` }}
                      >
                        <div
                          className="h-full rounded-full bg-brand-600"
                          style={{ width: `${plantedRatio}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
              {/* SA P:119-122 (SA-14): the swatches are the bars' own colours. */}
              <div className="flex flex-wrap gap-3.5 text-xs text-muted">
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="size-2.5 rounded-sm bg-brand-600" />
                  {t('platform.overview.legendPlanted')}
                </span>
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="size-2.5 rounded-sm bg-slate-300" />
                  {t('platform.overview.legendUnplanted')}
                </span>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card className="p-4 sm:p-5">
        {/* LT (lt-platform.md PL-2): the figure rule (SA P:158) once, in the «i». */}
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-base font-semibold text-ink">
            {t('platform.overview.cropTableTitle')}
          </h2>
          <InfoTip>{t('platform.overview.rule')}</InfoTip>
        </div>

        {stats.byCrop.length === 0 ? (
          <EmptyState title={t('platform.overview.cropsEmpty')} />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <Tr>
                  <Th>{t('platform.overview.col.crop')}</Th>
                  <Th className="text-end">{t('platform.overview.col.customers')}</Th>
                  {/* P:146: the unit sits in the header, the cells are bare numbers (AGV G-9). */}
                  <Th className="text-end">{t('platform.overview.cropCol.area')}</Th>
                  <Th className="text-end">{t('platform.overview.cropCol.planted')}</Th>
                  <Th className="text-end">{t('platform.overview.cropCol.harvest')}</Th>
                  <Th className="text-end">{t('platform.overview.cropCol.sold')}</Th>
                  <Th className="text-end">{t('platform.overview.cropCol.sales')}</Th>
                  <Th className="text-end">{t('platform.overview.cropCol.avgPrice')}</Th>
                </Tr>
              </TableHead>
              <tbody>
                {stats.byCrop.map((row) => (
                  <Tr key={row.crop}>
                    <Td className="font-medium text-ink">
                      {cropLabel(row.crop, t, stats.cropNames)}
                    </Td>
                    <Td className="text-end tnum">{row.organizationCount ?? '—'}</Td>
                    <Td className="text-end tnum">{formatHectares(row.areaM2)}</Td>
                    <Td className="text-end tnum">{formatHectares(row.plantedM2)}</Td>
                    <Td className="text-end tnum">{bareTons(row.harvestGram)}</Td>
                    <Td className="text-end tnum">{bareTons(row.soldGram)}</Td>
                    <Td className="text-end tnum">{bareManat(row.salesAmount)}</Td>
                    <Td className="text-end tnum">
                      {row.avgPricePerKgE4 !== null
                        ? formatPlatformPerKg(row.avgPricePerKgE4, { unit: false })
                        : '—'}
                    </Td>
                  </Tr>
                ))}
              </tbody>
              <tfoot>
                <Tr className="border-t-2 border-border bg-slate-50 font-semibold">
                  <Td>{t('platform.overview.total')}</Td>
                  <Td className="text-end tnum">{stats.organizations.total}</Td>
                  <Td className="text-end tnum">{formatHectares(stats.areaM2)}</Td>
                  <Td className="text-end tnum">{formatHectares(stats.plantedM2)}</Td>
                  <Td className="text-end tnum">{bareTons(stats.harvestGram)}</Td>
                  <Td className="text-end tnum">{bareTons(stats.soldGram)}</Td>
                  <Td className="text-end tnum">{bareManat(stats.salesAmount)}</Td>
                  <Td className="text-end tnum">
                    {stats.avgPricePerKgE4 !== null
                      ? formatPlatformPerKg(stats.avgPricePerKgE4, { unit: false })
                      : '—'}
                  </Td>
                </Tr>
              </tfoot>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
