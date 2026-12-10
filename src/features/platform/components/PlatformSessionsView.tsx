import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/lib/format';
import { Card, EmptyState, ErrorState, ListSkeleton, PageHeader } from '@/shared/ui';
import { platformApi, platformKeys } from '../api/platformApi';
import { SESSION_ACTIONS, sessionModeLabel } from '../lib/platformFormat';
import { EndSessionButton, SessionCountdown } from './LiveSessionControls';
import { PlatformAuditTable } from './PlatformAuditTable';

type LiveField = 'customer' | 'mode' | 'admin' | 'started' | 'left' | 'reason';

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

  // The history is the journal's imp_* rows, newest 50 (P:1019-1020; SI-10, BR-163 amended): one row per event.
  const historyParams = { action: SESSION_ACTIONS, page: 1, limit: 50 };
  const historyQuery = useQuery({
    queryKey: platformKeys.audit(historyParams),
    queryFn: ({ signal }) => platformApi.audit(historyParams, signal),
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
            {/* P:356 minmax(150px) on a 324 px grid gives two columns at 390; the amber box leaves 294 px, so 140 px
                keeps the prototype's two-by-three layout (AGV G-14). */}
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3">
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
          <PlatformAuditTable rows={historyQuery.data.items} />
        )}
      </Card>
    </div>
  );
}
