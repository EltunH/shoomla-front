import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PLATFORM_ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatNumber } from '@/shared/lib/format';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  ListSkeleton,
  PageHeader,
  Table,
  TableHead,
  Td,
  Th,
  Tr,
} from '@/shared/ui';
import { platformApi, platformKeys } from '../api/platformApi';
import { licencePlanLabel, orgStatusLabel, orgStatusTone } from '../lib/platformFormat';
import type { PlatformOrgSummary } from '../schemas';
import { PlatformPager } from './PlatformPager';
import { FarmLimitDialog } from './ProfileModals';

export function PlatformLicencesView() {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<PlatformOrgSummary | null>(null);
  const [page, setPage] = useState(1);

  // Every customer, page by page from the backend (SA-23), sorted by expiry (P:1000).
  const listParams = { sort: 'expiry' as const, page, limit: 25 };
  const listQuery = useQuery({
    queryKey: platformKeys.organizations(listParams),
    queryFn: ({ signal }) => platformApi.organizations(listParams, signal),
  });

  const statsQuery = useQuery({
    queryKey: platformKeys.statistics,
    queryFn: ({ signal }) => platformApi.statistics(signal),
  });

  if (listQuery.isPending || statsQuery.isPending) return <ListSkeleton rows={6} />;
  if (listQuery.isError) {
    return <ErrorState error={listQuery.error} onRetry={() => void listQuery.refetch()} />;
  }
  if (statsQuery.isError) {
    return <ErrorState error={statsQuery.error} onRetry={() => void statsQuery.refetch()} />;
  }

  const orgs = listQuery.data.items;
  const stats = statsQuery.data;
  // Every figure from the statistics read (BR-183): the app never counts licences itself.
  const kpis = [
    [
      'farmUse',
      `${String(stats.activeFarmCount)} / ${String(stats.farmLimitTotal)}`,
      // A whole percent, as the prototype's `fmt(n, 0)` (P:996, P:604-605; AGV SA-A R2-3).
      t('platform.licences.kpi.farmUseSub', {
        pct: formatNumber(Math.round(stats.farmUseBp / 100)),
      }),
    ],
    ['expiringSoon', String(stats.expiringSoonCount), t('platform.licences.kpi.expiringSoonSub')],
    ['atLimit', String(stats.atLimitCount), t('platform.licences.kpi.atLimitSub')],
  ] as const;

  return (
    <div className="space-y-5">
      <PageHeader title={t('platform.licences.title')} subtitle={t('platform.licences.subtitle')} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {kpis.map(([key, value, sub]) => (
          <Card key={key} className="p-4">
            <div className="text-xs text-muted">{t(`platform.licences.kpi.${key}`)}</div>
            <div className="mt-1 text-xl font-bold text-ink tnum">{value}</div>
            <div className="mt-0.5 text-xs text-muted">{sub}</div>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        {orgs.length === 0 ? (
          <div className="p-6">
            <EmptyState title={t('platform.customers.emptyTitle')} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <Tr>
                  <Th>{t('platform.customers.col.customer')}</Th>
                  <Th>{t('platform.customers.col.status')}</Th>
                  <Th>{t('platform.profile.licence.plan')}</Th>
                  <Th>{t('platform.licences.col.usage')}</Th>
                  <Th>{t('platform.profile.licence.expiresOn')}</Th>
                  <Th className="text-end">{t('platform.profile.users.actions')}</Th>
                </Tr>
              </TableHead>
              <tbody>
                {orgs.map((org) => {
                  const pct =
                    org.farmLimit > 0
                      ? Math.min(100, Math.round((org.activeFarmCount / org.farmLimit) * 100))
                      : 0;
                  const daysLeft = org.licence.daysLeft;
                  return (
                    <Tr key={org.id}>
                      <Td>
                        <Link
                          to={PLATFORM_ROUTES.customer(org.id)}
                          className="font-semibold text-ink hover:text-brand-700"
                        >
                          {org.name}
                        </Link>
                      </Td>
                      <Td>
                        <Badge tone={orgStatusTone(org.status)}>
                          {orgStatusLabel(org.status, t)}
                        </Badge>
                      </Td>
                      <Td className="font-medium text-ink">
                        {licencePlanLabel(org.licence.plan, t)}
                      </Td>
                      <Td>
                        <div className="w-32 space-y-1">
                          <div className="flex justify-between text-xs tnum">
                            <span>
                              {org.activeFarmCount} / {org.farmLimit}
                            </span>
                            <span className="text-muted">{pct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={cn(
                                'h-full rounded-full',
                                pct >= 100 ? 'bg-amber-500' : 'bg-brand-600',
                              )}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </Td>
                      <Td className="text-xs tnum">
                        <div>{org.licence.expiresOn ? formatDate(org.licence.expiresOn) : '—'}</div>
                        {daysLeft !== null && (
                          <div
                            className={cn(
                              'font-medium',
                              daysLeft < 0
                                ? 'text-red-600'
                                : daysLeft <= 30
                                  ? 'text-amber-700'
                                  : 'text-muted',
                            )}
                          >
                            {daysLeft < 0
                              ? t('platform.licences.daysAgo', { days: Math.abs(daysLeft) })
                              : t('platform.licences.daysLeft', { days: daysLeft })}
                          </div>
                        )}
                      </Td>
                      <Td className="text-end">
                        <Button size="sm" variant="secondary" onClick={() => setEditing(org)}>
                          {t('platform.licences.changeBtn')}
                        </Button>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        )}
        <PlatformPager
          page={page}
          limit={listQuery.data.meta.limit}
          total={listQuery.data.meta.total}
          onPage={setPage}
        />
      </Card>

      {/* LIC2a3: the combined plan dialog is gone (Q733); «Dəyiş» opens the farm limit until LIC2b B-16 (Q746 a). */}
      {editing && <FarmLimitDialog org={editing} open onClose={() => setEditing(null)} />}
    </div>
  );
}
