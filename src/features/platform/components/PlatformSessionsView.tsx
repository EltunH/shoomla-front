import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PLATFORM_ROUTES } from '@/shared/config/routes';
import { formatDateTime } from '@/shared/lib/format';
import {
  Badge,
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
import { sessionModeLabel } from '../lib/platformFormat';
import { EndSessionButton, SessionCountdown } from './LiveSessionControls';

type LiveField = 'customer' | 'mode' | 'admin' | 'started' | 'left' | 'reason';

const STATE_TONE = {
  LIVE: 'pending',
  ENDED: 'neutral',
  EXPIRED: 'danger',
} as const;

export function PlatformSessionsView() {
  const { t } = useTranslation();

  const meQuery = useQuery({
    queryKey: platformKeys.me,
    queryFn: ({ signal }) => platformApi.me(signal),
  });

  const liveQuery = useQuery({
    queryKey: platformKeys.session,
    queryFn: ({ signal }) => platformApi.liveSession(signal),
  });

  const historyQuery = useQuery({
    queryKey: platformKeys.sessions({ page: 1, limit: 50 }),
    queryFn: ({ signal }) => platformApi.sessions({ page: 1, limit: 50 }, signal),
  });

  if (liveQuery.isPending || historyQuery.isPending) return <ListSkeleton rows={5} />;
  if (liveQuery.isError) {
    return <ErrorState error={liveQuery.error} onRetry={() => void liveQuery.refetch()} />;
  }
  if (historyQuery.isError) {
    return <ErrorState error={historyQuery.error} onRetry={() => void historyQuery.refetch()} />;
  }

  const live = liveQuery.data.session;
  // Live card fields P:356-363 (SA-8); one administrator (Z-30.1 a), so the session's admin is the signed-in one.
  const liveFields: Array<[LiveField, ReactNode]> = live
    ? [
        ['customer', <strong key="v">{live.orgName}</strong>],
        ['mode', <span key="v">{sessionModeLabel(live.mode, t)}</span>],
        ['admin', <strong key="v">{meQuery.data?.name ?? '—'}</strong>],
        [
          'started',
          <strong key="v" className="tnum">
            {formatDateTime(live.startedAt)}
          </strong>,
        ],
        [
          'left',
          <strong key="v" className="tnum">
            <SessionCountdown expiresAt={live.expiresAt} />
          </strong>,
        ],
        ['reason', <span key="v">{live.reason ?? t('platform.sessions.silentReason')}</span>],
      ]
    : [];

  return (
    <div className="space-y-5">
      <PageHeader title={t('platform.sessions.title')} subtitle={t('platform.sessions.subtitle')} />

      <Card className="p-4 sm:p-5">
        <h2 className="mb-2 text-sm font-semibold text-ink">{t('platform.sessions.liveTitle')}</h2>
        {live ? (
          <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950">
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
              {liveFields.map(([key, value]) => (
                <div key={key} className="flex flex-col gap-0.5">
                  <dt className="text-xs text-muted">{t(`platform.sessions.field.${key}`)}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <EndSessionButton
              sessionId={live.sessionId}
              end={() => platformApi.endSession(live.orgId, live.sessionId)}
              className="min-h-11"
            />
          </div>
        ) : (
          <p className="text-sm text-muted">{t('platform.sessions.noLive')}</p>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-ink">{t('platform.sessions.historyTitle')}</h2>
        </div>
        {historyQuery.data.items.length === 0 ? (
          <div className="p-6">
            <EmptyState title={t('platform.sessions.empty')} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <Tr>
                  <Th>{t('platform.audit.col.time')}</Th>
                  <Th>{t('platform.audit.col.admin')}</Th>
                  <Th>{t('platform.audit.col.customer')}</Th>
                  <Th>{t('platform.audit.col.mode')}</Th>
                  <Th>{t('platform.sessions.col.state')}</Th>
                  <Th className="text-end">{t('platform.sessions.col.duration')}</Th>
                  <Th>{t('platform.audit.col.reason')}</Th>
                </Tr>
              </TableHead>
              <tbody>
                {historyQuery.data.items.map((row) => (
                  <Tr key={row.sessionId}>
                    <Td className="text-xs text-muted tnum">{formatDateTime(row.startedAt)}</Td>
                    <Td className="font-medium text-ink">{row.platformAdminName}</Td>
                    <Td>
                      <Link
                        to={PLATFORM_ROUTES.customer(row.orgId)}
                        className="font-medium text-ink hover:text-brand-700"
                      >
                        {row.orgName}
                      </Link>
                    </Td>
                    <Td className="text-xs">{sessionModeLabel(row.mode, t)}</Td>
                    <Td>
                      <Badge tone={STATE_TONE[row.state]}>
                        {t(`platform.sessions.state.${row.state}`)}
                      </Badge>
                    </Td>
                    <Td className="text-end text-xs tnum">
                      {t('platform.sessions.minutes', { count: row.durationMinutes })}
                    </Td>
                    <Td className="text-xs text-muted">{row.reason ?? '—'}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
