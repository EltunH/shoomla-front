import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PLATFORM_ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatManat, formatNumber } from '@/shared/lib/format';
import {
  Badge,
  Button,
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
import { orgStatusLabel, orgStatusTone } from '../lib/platformFormat';
import type { PlatformOrgSummary } from '../schemas';
import { PlatformPager } from './PlatformPager';
import { FarmLimitDialog, RecordPaymentDialog } from './ProfileModals';

export function PlatformLicencesView() {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<{
    org: PlatformOrgSummary;
    dialog: 'payment' | 'limit';
  } | null>(null);
  const [page, setPage] = useState(1);

  // Every customer, page by page from the backend (SA-23), by paid-until, a trial by its end (P:1000, BR-171).
  const listParams = { sort: 'paidUntil' as const, page, limit: 25 };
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
  // Five cards, Q749 a: the prototype's positions (P:995-998) with the overdue count split out (BR-183).
  // [key, value, sub line, «i»] (LT5): the scopes that are not figures sit in the «i» beside the label.
  const kpis = [
    [
      'received',
      formatManat(stats.receivedThisMonthAmount),
      null,
      t('platform.licences.kpi.receivedSub'),
    ],
    [
      'farmUse',
      `${String(stats.activeFarmCount)} / ${String(stats.farmLimitTotal)}`,
      // A whole percent, as the prototype's `fmt(n, 0)` (P:996, P:604-605; AGV SA-A R2-3).
      t('platform.licences.kpi.farmUseSub', {
        pct: formatNumber(Math.round(stats.farmUseBp / 100)),
      }),
      null,
    ],
    ['dueSoon', String(stats.dueSoonCount), null, t('platform.licences.kpi.endSub')],
    ['overdue', String(stats.overdueCount), null, t('platform.licences.kpi.endSub')],
    ['atLimit', String(stats.atLimitCount), null, null],
  ] as const;

  return (
    <div className="space-y-5">
      <PageHeader title={t('platform.licences.title')} info={t('platform.licences.subtitle')} />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
        {kpis.map(([key, value, sub, info]) => (
          <Card key={key} className="p-4">
            <div className="flex items-center gap-1 text-xs text-muted">
              <span>{t(`platform.licences.kpi.${key}`)}</span>
              {info && <InfoTip>{info}</InfoTip>}
            </div>
            <div className="mt-1 text-xl font-bold text-ink tnum">{value}</div>
            {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        {orgs.length === 0 ? (
          <div className="p-6">
            <EmptyState title={t('platform.licences.empty')} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <Tr>
                  <Th>{t('platform.customers.col.customer')}</Th>
                  <Th>{t('platform.customers.col.status')}</Th>
                  <Th>{t('platform.licences.col.usage')}</Th>
                  <Th>{t('platform.profile.licence.paidUntil')}</Th>
                  <Th className="text-end">{t('platform.profile.users.actions')}</Th>
                </Tr>
              </TableHead>
              <tbody>
                {orgs.map((org) => {
                  const pct =
                    org.farmLimit > 0
                      ? Math.min(100, Math.round((org.activeFarmCount / org.farmLimit) * 100))
                      : 0;
                  // B-14 / B-15: a trial's days come from its alert, never counted in the app (BR-172).
                  const trial = org.status === 'TRIAL';
                  const trialAlert = org.alerts.find(
                    (a) => a.kind === 'TRIAL_EXPIRED' || a.kind === 'TRIAL_EXPIRING',
                  );
                  const daysLeft = trial
                    ? trialAlert?.days === undefined
                      ? null
                      : trialAlert.kind === 'TRIAL_EXPIRED'
                        ? -trialAlert.days
                        : trialAlert.days
                    : org.licence.daysLeft;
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
                        <div>
                          {trial && org.trialUntil
                            ? t('platform.licences.trialOn', { date: formatDate(org.trialUntil) })
                            : org.licence.paidUntil
                              ? formatDate(org.licence.paidUntil)
                              : '—'}
                        </div>
                        {!trial && org.status === 'ACTIVE' && org.licence.paidUntil === null && (
                          <div className="font-medium text-amber-700">
                            {t('platform.licences.noPayment')}
                          </div>
                        )}
                        {daysLeft !== null && (
                          <div
                            className={cn(
                              'font-medium',
                              daysLeft < 0
                                ? 'text-red-600'
                                : daysLeft <= 7
                                  ? 'text-amber-700'
                                  : 'text-ink',
                            )}
                          >
                            {daysLeft < 0
                              ? t('platform.licences.daysAgo', { days: Math.abs(daysLeft) })
                              : t('platform.licences.daysLeft', { days: daysLeft })}
                          </div>
                        )}
                      </Td>
                      <Td className="text-end">
                        {/* B-16 (Q746 a): the record dialog and the farm limit dialog of LIC2a. */}
                        <div className="inline-flex gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            className="min-h-11"
                            onClick={() => setEditing({ org, dialog: 'payment' })}
                          >
                            {t('platform.licences.paymentBtn')}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            className="min-h-11"
                            onClick={() => setEditing({ org, dialog: 'limit' })}
                          >
                            {t('platform.licences.limitBtn')}
                          </Button>
                        </div>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        )}
        {/* Gate B-5: no customers at all, no pager (the page has no filter). */}
        {listQuery.data.meta.total > 0 && (
          <PlatformPager
            page={page}
            limit={listQuery.data.meta.limit}
            total={listQuery.data.meta.total}
            onPage={setPage}
          />
        )}
      </Card>

      {editing?.dialog === 'payment' && (
        <RecordPaymentDialog org={editing.org} open onClose={() => setEditing(null)} />
      )}
      {editing?.dialog === 'limit' && (
        <FarmLimitDialog org={editing.org} open onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
