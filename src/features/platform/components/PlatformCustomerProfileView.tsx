import { useState, type ReactNode, type SyntheticEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Copy, CreditCard, LogIn, Pencil, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { useSessionStore } from '@/features/auth';
import { isApiError } from '@/shared/api';
import { MODULE_PATHS, PLATFORM_ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import {
  formatDate,
  formatDateTime,
  formatHectares,
  formatManat,
  formatTons,
  formatUpTo,
} from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  ListSkeleton,
  Table,
  TableHead,
  Td,
  Textarea,
  Th,
  Tr,
  toast,
} from '@/shared/ui';
import { platformApi, platformKeys } from '../api/platformApi';
import { NOTE_MAX } from '../lib/limits';
import {
  auditActionTone,
  cropLabel,
  formatOrgAuditAction,
  formatOrgAuditActor,
  formatOrgAuditChange,
  formatPlatformAlertSub,
  formatPlatformAuditDetailWithReason,
  formatPlatformPerKg,
  orgStatusLabel,
  orgStatusTone,
  sessionModeLabel,
} from '../lib/platformFormat';
import type { PlatformAlert, PlatformInviteLink } from '../schemas';
import {
  EditOrganizationDialog,
  FarmLimitDialog,
  OrgStatusDialog,
  RecordPaymentDialog,
} from './ProfileModals';
import { LicenceTab } from './LicenceTab';
import { usePlatformAuthStore } from '../store/usePlatformAuthStore';

type ProfileTab = 'summary' | 'farms' | 'users' | 'activity' | 'licence' | 'notes' | 'history';

/** Alert box colours by the backend's tone (P:731, P:966): box and dot. */
const ALERT_TONE: Record<PlatformAlert['tone'], { box: string; dot: string }> = {
  RED: { box: 'border-red-200 bg-red-50 text-red-800', dot: 'bg-red-500' },
  AMBER: { box: 'border-amber-200 bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
  BLUE: { box: 'border-blue-200 bg-blue-50 text-blue-800', dot: 'bg-blue-500' },
};

function Kpi({ label, value, sub }: { label: string; value: ReactNode; sub: string }) {
  return (
    <Card className="flex flex-col gap-0.5 p-4">
      <div className="text-xs font-semibold text-muted">{label}</div>
      <div className="text-lg font-bold text-ink tnum">{value}</div>
      <div className="text-xs text-muted tnum">{sub}</div>
    </Card>
  );
}

/** Keyed by the customer, so a route change to another customer starts with a fresh tab, note and invite box (SI-B8). */
export function PlatformCustomerProfileView() {
  const { orgId = '' } = useParams();
  return <CustomerProfile key={orgId} orgId={orgId} />;
}

function CustomerProfile({ orgId }: { orgId: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<ProfileTab>('summary');
  const navigate = useNavigate();
  const setEntryToken = usePlatformAuthStore((s) => s.setEntryToken);
  const startTenantSession = useSessionStore((s) => s.startSession);
  const [modal, setModal] = useState<'payment' | 'limit' | 'status' | 'edit' | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteClientUuid, setNoteClientUuid] = useState(() => crypto.randomUUID());
  const [refreshedInvite, setRefreshedInvite] = useState<PlatformInviteLink | null>(null);
  const [invitingUserId, setInvitingUserId] = useState<string | null>(null);
  const noteSubmit = useInFlight();
  const enterSubmit = useInFlight();
  const inviteSubmit = useInFlight();

  const orgQuery = useQuery({
    queryKey: platformKeys.organization(orgId),
    queryFn: ({ signal }) => platformApi.organization(orgId, signal),
    enabled: Boolean(orgId),
  });

  const liveSessionQuery = useQuery({
    queryKey: platformKeys.session,
    queryFn: ({ signal }) => platformApi.liveSession(signal),
  });

  const usersQuery = useQuery({
    queryKey: platformKeys.orgUsers(orgId),
    queryFn: ({ signal }) => platformApi.orgUsers(orgId, signal),
    enabled: Boolean(orgId) && tab === 'users',
  });

  const activityQuery = useQuery({
    queryKey: platformKeys.orgAudit(orgId),
    queryFn: ({ signal }) => platformApi.orgAudit(orgId, signal),
    enabled: Boolean(orgId) && tab === 'activity',
  });

  const notesQuery = useQuery({
    queryKey: platformKeys.orgNotes(orgId),
    queryFn: ({ signal }) => platformApi.orgNotes(orgId, signal),
    enabled: Boolean(orgId) && tab === 'notes',
  });

  const historyQuery = useQuery({
    queryKey: platformKeys.audit({ orgId, action: tab === 'licence' ? 'lic' : undefined }),
    queryFn: ({ signal }) =>
      platformApi.audit(
        // The prototype lists the last 60 rows (P:987).
        { orgId, action: tab === 'licence' ? 'lic' : undefined, page: 1, limit: 60 },
        signal,
      ),
    enabled: Boolean(orgId) && (tab === 'history' || tab === 'licence'),
  });

  if (orgQuery.isPending) return <ListSkeleton rows={6} />;
  if (orgQuery.isError) {
    return <ErrorState error={orgQuery.error} onRetry={() => void orgQuery.refetch()} />;
  }

  const org = orgQuery.data;
  const liveSession = liveSessionQuery.data?.session ?? null;
  // The pill only on the session's own customer; elsewhere the button stays and refuses with a toast (P:953, P:963).
  const sessionHere = liveSession?.orgId === org.id;

  const tabs: Array<{ id: ProfileTab; label: string }> = [
    { id: 'summary', label: t('platform.profile.tabs.summary') },
    { id: 'farms', label: t('platform.profile.tabs.farms') },
    { id: 'users', label: t('platform.profile.tabs.users') },
    { id: 'activity', label: t('platform.profile.tabs.activity') },
    { id: 'licence', label: t('platform.profile.tabs.licence') },
    { id: 'notes', label: t('platform.profile.tabs.notes') },
    { id: 'history', label: t('platform.profile.tabs.history') },
  ];

  function onEnter() {
    if (liveSession !== null) {
      toast.error(t('platform.profile.actions.sessionElsewhere'));
      return;
    }
    // Owner 2026-12-17: silent entry only (mode B), no dialog, no reason; straight into the customer's panel. The
    // customer's own journal gets nothing; the platform audit records the session and every change.
    enterSubmit.run(async () => {
      try {
        const res = await platformApi.startSession(org.id, { mode: 'B' });
        setEntryToken(res.accessToken);
        await queryClient.invalidateQueries({ queryKey: platformKeys.session });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'sessions'] });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
        startTenantSession(res.accessToken, { platformEntry: true });
        void navigate(MODULE_PATHS.dashboard);
      } catch (err) {
        toast.error(
          t(
            isApiError(err) && err.rule === 'platform-session-active'
              ? 'platform.profile.enter.alreadyActive'
              : 'platform.profile.enter.failed',
          ),
        );
      }
    });
  }

  function onAddNote(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = noteText.trim();
    // The prototype answers in a toast and keeps the text (P:1107).
    if (trimmed.length < 3) {
      toast.error(t('platform.profile.notes.tooShort'));
      return;
    }
    if (trimmed.length > NOTE_MAX) {
      toast.error(t('platform.profile.notes.tooLong'));
      return;
    }
    noteSubmit.run(async () => {
      try {
        await platformApi.addNote(org.id, { clientUuid: noteClientUuid, text: trimmed });
        setNoteText('');
        setNoteClientUuid(crypto.randomUUID());
        await queryClient.invalidateQueries({ queryKey: platformKeys.orgNotes(org.id) });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
        toast.success(t('platform.profile.notes.added'));
      } catch {
        toast.error(t('platform.profile.notes.failed'));
      }
    });
  }

  function onResendInvite(userId: string) {
    setInvitingUserId(userId);
    setRefreshedInvite(null);
    inviteSubmit.run(async () => {
      try {
        setRefreshedInvite(await platformApi.resendInvite(org.id, userId));
        await queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
        toast.success(t('platform.profile.users.inviteGenerated'));
      } catch (err) {
        const rule = isApiError(err) ? err.rule : undefined;
        toast.error(
          t(
            rule === '3.2.4-9'
              ? 'platform.profile.users.inviteAccepted'
              : rule === '3.2.5-inactive'
                ? 'platform.profile.users.inviteInactive'
                : 'platform.profile.users.inviteFailed',
          ),
        );
        // The row was older than the account's state.
        await queryClient.invalidateQueries({ queryKey: platformKeys.orgUsers(org.id) });
      } finally {
        setInvitingUserId(null);
      }
    });
  }

  function onCopyInvite(link: string) {
    // A refused clipboard says so; the link stays on screen in full for a manual copy (SA-32).
    navigator.clipboard.writeText(link).then(
      () => toast.success(t('platform.customers.create.copied')),
      () => toast.error(t('platform.customers.create.copyFailed')),
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          to={PLATFORM_ROUTES.customers}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          <ArrowLeft aria-hidden className="size-4 rtl:-scale-x-100" />
          {t('platform.profile.backToList')}
        </Link>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[21px] font-bold tracking-[-0.02em] text-ink">{org.name}</h1>
              <Badge tone={orgStatusTone(org.status)}>{orgStatusLabel(org.status, t)}</Badge>
            </div>
            <p className="text-sm text-muted">
              {[org.owner?.name, org.region, org.owner?.email, org.phone]
                .map((part) => part ?? '—')
                .join(' · ')}
            </p>
            <p className="text-xs text-muted tnum">
              {/* A-23 (Q733, Q748 a): since the customer was made, then the trial end or the paid-until. */}
              {t('platform.profile.metaLine', {
                since: formatDate(org.createdAt),
                licence:
                  org.status === 'TRIAL' && org.trialUntil
                    ? t('platform.profile.metaTrial', { date: formatDate(org.trialUntil) })
                    : org.licence.paidUntil
                      ? t('platform.profile.licence.paidUntilShort', {
                          date: formatDate(org.licence.paidUntil),
                        })
                      : t('platform.profile.metaNoPayment'),
              })}
            </p>
          </div>

          {/* One row beside the text from lg, also with the extra «Redaktə et» (P:210, gate SA-B G-10). */}
          <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap">
            <Button
              variant="secondary"
              size="sm"
              className="min-h-11"
              onClick={() => setModal('edit')}
            >
              <Pencil aria-hidden className="size-3.5" />
              {t('platform.profile.actions.edit')}
            </Button>
            {sessionHere ? (
              <span className="inline-flex min-h-11 items-center rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-800">
                {t('platform.profile.actions.sessionActive')}
              </span>
            ) : (
              <Button
                size="sm"
                className="min-h-11"
                loading={enterSubmit.pending}
                onClick={onEnter}
              >
                <LogIn aria-hidden className="size-3.5" />
                {t('platform.profile.actions.enter')}
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              className="min-h-11"
              onClick={() => setModal('payment')}
            >
              <CreditCard aria-hidden className="size-3.5" />
              {t('platform.profile.actions.licence')}
            </Button>
            {/* «Dondur» / «Aktivləşdir» by the current state (P:961-962, SA-12). */}
            <Button
              variant={org.status === 'SUSPENDED' ? 'secondary' : 'dangerOutline'}
              size="sm"
              className={cn(
                'min-h-11',
                org.status === 'SUSPENDED' && 'border-brand-200 text-brand-800',
              )}
              onClick={() => setModal('status')}
            >
              <ShieldAlert aria-hidden className="size-3.5" />
              {org.status === 'SUSPENDED'
                ? t('platform.profile.actions.activate')
                : t('platform.profile.actions.suspend')}
            </Button>
          </div>
        </div>

        {org.alerts.length > 0 && (
          <div className="mt-4 space-y-2">
            {org.alerts.map((alert, idx) => (
              <div
                key={`${alert.kind}-${idx}`}
                className={cn(
                  'flex items-center gap-2 rounded-lg border px-3 py-2 text-xs',
                  ALERT_TONE[alert.tone].box,
                )}
              >
                <span
                  aria-hidden
                  className={cn('size-2 shrink-0 rounded-full', ALERT_TONE[alert.tone].dot)}
                />
                <span className="flex-1">
                  <strong>{t(`platform.alerts.title.${alert.kind}`)}</strong> ·{' '}
                  {formatPlatformAlertSub(alert, t)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div
        role="tablist"
        aria-label={t('platform.profile.tabsLabel')}
        className="flex gap-1 overflow-x-auto border-b border-border pb-px"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              // P:967: 13 px, 600 / active 700 green-800.
              'min-h-11 shrink-0 border-b-2 px-3 py-2 text-[13px] transition-colors',
              tab === item.id
                ? 'border-brand-600 font-bold text-brand-800'
                : 'border-transparent font-semibold text-muted hover:text-ink',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'summary' && (
        <div className="space-y-4">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3">
            <Kpi
              label={t('platform.profile.kpi.area')}
              value={`${formatHectares(org.figures.areaM2)} ha`}
              sub={t('platform.profile.kpi.areaSub', { count: org.activeFarmCount })}
            />
            <Kpi
              label={t('platform.profile.kpi.planted')}
              value={`${formatHectares(org.figures.plantedM2)} ha`}
              sub={
                org.figures.areaM2 > 0
                  ? t('platform.profile.kpi.plantedSub', {
                      pct: formatUpTo(org.figures.plantedBp / 100, 1),
                    })
                  : '—'
              }
            />
            <Kpi
              label={t('platform.profile.kpi.harvest')}
              value={formatTons(org.figures.harvestGram)}
              sub={t('platform.profile.kpi.harvestSub', {
                sold: formatTons(org.figures.soldGram),
              })}
            />
            <Kpi
              label={t('platform.profile.kpi.sales')}
              value={formatManat(org.figures.salesAmount)}
              sub={t('platform.profile.kpi.salesSub', {
                avg:
                  org.figures.avgPricePerKgE4 !== null
                    ? formatPlatformPerKg(org.figures.avgPricePerKgE4)
                    : '—',
              })}
            />
            <Kpi
              label={t('platform.profile.kpi.users')}
              value={String(org.userCount)}
              sub={t('platform.profile.kpi.usersSub', {
                date: org.lastLoginAt ? formatDate(org.lastLoginAt) : '—',
              })}
            />
          </div>

          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold text-ink">
              {t('platform.profile.cropsTitle')}
            </h2>
            {org.byCrop.length === 0 ? (
              <EmptyState title={t('platform.overview.cropsEmpty')} />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHead>
                    <Tr>
                      <Th>{t('platform.overview.col.crop')}</Th>
                      <Th className="text-end">{t('platform.overview.col.area')}</Th>
                      <Th className="text-end">{t('platform.overview.col.planted')}</Th>
                      <Th className="text-end">{t('platform.overview.col.harvest')}</Th>
                      <Th className="text-end">{t('platform.overview.col.sales')}</Th>
                      <Th className="text-end">{t('platform.overview.col.avgPrice')}</Th>
                    </Tr>
                  </TableHead>
                  <tbody>
                    {org.byCrop.map((c) => (
                      <Tr key={c.crop}>
                        <Td className="font-medium text-ink">
                          {cropLabel(c.crop, t, org.cropNames)}
                        </Td>
                        <Td className="text-end tnum">{formatHectares(c.areaM2)} ha</Td>
                        <Td className="text-end tnum">{formatHectares(c.plantedM2)} ha</Td>
                        <Td className="text-end tnum">{formatTons(c.harvestGram)}</Td>
                        <Td className="text-end tnum">{formatManat(c.salesAmount)}</Td>
                        <Td className="text-end text-muted tnum">
                          {c.avgPricePerKgE4 !== null
                            ? formatPlatformPerKg(c.avgPricePerKgE4)
                            : '—'}
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'farms' && (
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-ink">{t('platform.profile.tabs.farms')}</h2>
            <span className="text-xs text-muted tnum">
              {t('platform.profile.farms.licenceUse', {
                active: org.activeFarmCount,
                limit: org.farmLimit,
              })}
            </span>
          </div>
          {org.farms.length === 0 ? (
            <div className="p-6">
              <EmptyState title={t('platform.profile.farms.empty')} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHead>
                  <Tr>
                    <Th>{t('platform.profile.farms.name')}</Th>
                    <Th>{t('platform.profile.farms.location')}</Th>
                    <Th>{t('platform.customers.col.crops')}</Th>
                    <Th className="text-end">{t('platform.profile.farms.parcels')}</Th>
                    <Th className="text-end">{t('platform.customers.col.area')}</Th>
                  </Tr>
                </TableHead>
                <tbody>
                  {org.farms.map((farm) => (
                    <Tr key={farm.id}>
                      <Td className="font-medium text-ink">{farm.name}</Td>
                      <Td className="text-muted">{farm.location ?? '—'}</Td>
                      <Td className="text-xs text-muted">
                        {farm.crops.map((c) => cropLabel(c, t, org.cropNames)).join(', ') || '—'}
                      </Td>
                      <Td className="text-end tnum">{farm.parcelCount}</Td>
                      <Td className="text-end tnum">{formatHectares(farm.areaM2)} ha</Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card>
      )}

      {tab === 'users' && (
        <Card className="space-y-3 p-4">
          {refreshedInvite && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-200 bg-brand-50 p-3 text-xs">
              <code className="min-w-0 flex-1 break-all text-ink">{refreshedInvite.url}</code>
              <span className="text-muted tnum">
                {t('platform.customers.create.inviteUntil', {
                  date: formatDateTime(refreshedInvite.expiresAt),
                })}
              </span>
              <Button
                size="sm"
                variant="secondary"
                className="min-h-11"
                onClick={() => onCopyInvite(refreshedInvite.url)}
              >
                <Copy aria-hidden className="size-3.5" />
                {t('platform.customers.create.copyLink')}
              </Button>
            </div>
          )}

          {usersQuery.isPending ? (
            <ListSkeleton rows={3} />
          ) : usersQuery.isError ? (
            <ErrorState error={usersQuery.error} onRetry={() => void usersQuery.refetch()} />
          ) : (
            <>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-ink">
                  {t('platform.profile.tabs.users')}
                </h2>
                <span className="text-xs text-muted tnum">
                  {t('platform.profile.users.count', { n: usersQuery.data.meta.total })}
                </span>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHead>
                    <Tr>
                      <Th>{t('platform.profile.users.name')}</Th>
                      <Th>{t('platform.profile.users.email')}</Th>
                      <Th>{t('platform.profile.users.role')}</Th>
                      <Th>{t('platform.profile.users.scope')}</Th>
                      <Th>{t('platform.customers.col.lastLogin')}</Th>
                      <Th className="text-end">{t('platform.profile.users.actions')}</Th>
                    </Tr>
                  </TableHead>
                  <tbody>
                    {usersQuery.data.items.map((u) => {
                      const scopeNames = u.allFarms
                        ? t('platform.profile.users.allFarms')
                        : (u.farmIds ?? [])
                            .map((fid) => org.farms.find((f) => f.id === fid)?.name ?? fid)
                            .join(', ');
                      return (
                        <Tr key={u.id}>
                          <Td className="font-medium text-ink">{u.name}</Td>
                          <Td className="text-muted">{u.email}</Td>
                          <Td>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold">
                                {t(`shell.roles.${u.role}`, { defaultValue: u.role })}
                              </span>
                              {u.status === 'INVITE_PENDING' && (
                                <Badge tone="pending">{t('platform.profile.users.pending')}</Badge>
                              )}
                              {u.status === 'LOCKED' && (
                                <Badge tone="danger">{t('platform.profile.users.locked')}</Badge>
                              )}
                              {!u.active && (
                                <Badge tone="neutral">{t('platform.profile.users.inactive')}</Badge>
                              )}
                            </div>
                          </Td>
                          <Td className="text-xs text-muted">{scopeNames}</Td>
                          <Td className="text-xs text-muted tnum">
                            {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—'}
                          </Td>
                          <Td className="text-end">
                            {/* Only an invitation not yet taken is renewed (SA-19, Q727 c). */}
                            {u.status === 'INVITE_PENDING' && (
                              <Button
                                size="sm"
                                variant="secondary"
                                className="min-h-11"
                                loading={invitingUserId === u.id}
                                disabled={inviteSubmit.pending && invitingUserId !== u.id}
                                onClick={() => onResendInvite(u.id)}
                              >
                                {t('platform.profile.users.resendInvite')}
                              </Button>
                            )}
                          </Td>
                        </Tr>
                      );
                    })}
                  </tbody>
                </Table>
              </div>
            </>
          )}
        </Card>
      )}

      {tab === 'activity' && (
        <Card className="p-4">
          {activityQuery.isPending ? (
            <ListSkeleton rows={4} />
          ) : activityQuery.isError ? (
            <ErrorState error={activityQuery.error} onRetry={() => void activityQuery.refetch()} />
          ) : (
            <>
              <div className="mb-3 space-y-0.5">
                <h2 className="text-sm font-semibold text-ink">
                  {t('platform.profile.tabs.activity')}
                </h2>
                <p className="text-xs text-muted">
                  {t('platform.profile.activity.note', { total: activityQuery.data.meta.total })}
                </p>
              </div>
              {activityQuery.data.items.length === 0 ? (
                <EmptyState title={t('platform.profile.activity.empty')} />
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHead>
                      <Tr>
                        <Th>{t('platform.audit.col.time')}</Th>
                        <Th>{t('platform.profile.activity.actor')}</Th>
                        <Th>{t('platform.audit.col.action')}</Th>
                        <Th>{t('platform.profile.activity.change')}</Th>
                      </Tr>
                    </TableHead>
                    <tbody>
                      {activityQuery.data.items.map((row) => (
                        <Tr key={row.id}>
                          <Td className="text-xs text-muted tnum">
                            {formatDateTime(row.occurredAt)}
                          </Td>
                          <Td className="font-medium text-ink">{formatOrgAuditActor(row, t)}</Td>
                          <Td className="text-xs">{formatOrgAuditAction(row, t)}</Td>
                          <Td className="text-xs text-muted">
                            {formatOrgAuditChange(row, t, org.farms)}
                          </Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </>
          )}
        </Card>
      )}

      {tab === 'licence' && (
        <div className="space-y-4">
          {/* «Ödəniş qeyd et» opens the record dialog, «Limiti dəyiş» the farm limit dialog (A-8, A-21). */}
          <LicenceTab
            org={org}
            onRecordPayment={() => setModal('payment')}
            onChangeLimit={() => setModal('limit')}
          />

          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold text-ink">
              {t('platform.profile.licence.historyTitle')}
            </h2>
            {historyQuery.isPending ? (
              <ListSkeleton rows={3} />
            ) : historyQuery.isError ? (
              <ErrorState error={historyQuery.error} onRetry={() => void historyQuery.refetch()} />
            ) : historyQuery.data.items.length === 0 ? (
              <EmptyState title={t('platform.profile.licence.historyEmpty')} />
            ) : (
              <ul className="divide-y divide-border text-sm">
                {historyQuery.data.items.map((row) => (
                  <li key={row.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-muted">
                      <span className="font-semibold text-ink">{row.platformAdminName}</span>
                      <span className="tnum">{formatDateTime(row.occurredAt)}</span>
                    </div>
                    <p className="mt-1 text-ink">{formatPlatformAuditDetailWithReason(row, t)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === 'notes' && (
        <div className="space-y-4">
          <Card className="p-4">
            <p className="mb-3 text-xs text-muted">{t('platform.profile.notes.privateHint')}</p>
            <form onSubmit={onAddNote} className="space-y-3" noValidate>
              <Field label={t('platform.profile.notes.newLabel')}>
                {(props) => (
                  <Textarea
                    {...props}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder={t('platform.profile.notes.placeholder')}
                    rows={3}
                  />
                )}
              </Field>
              <div className="flex justify-end">
                <Button type="submit" size="sm" className="min-h-11" loading={noteSubmit.pending}>
                  {t('platform.profile.notes.addBtn')}
                </Button>
              </div>
            </form>
          </Card>

          <Card className="p-4">
            {notesQuery.isPending ? (
              <ListSkeleton rows={3} />
            ) : notesQuery.isError ? (
              <ErrorState error={notesQuery.error} onRetry={() => void notesQuery.refetch()} />
            ) : notesQuery.data.items.length === 0 ? (
              <EmptyState title={t('platform.profile.notes.empty')} />
            ) : (
              <ul className="divide-y divide-border">
                {notesQuery.data.items.map((note) => (
                  // Text first, «who · when» under it (P:314).
                  <li key={note.id} className="space-y-1 py-3">
                    <p className="text-sm whitespace-pre-wrap text-ink">{note.text}</p>
                    <p className="text-xs text-subtle tnum">
                      {note.platformAdminName} · {formatDateTime(note.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === 'history' && (
        <Card className="p-4">
          <div className="mb-3 space-y-0.5">
            <h2 className="text-sm font-semibold text-ink">{t('platform.profile.tabs.history')}</h2>
            <p className="text-xs text-muted">{t('platform.profile.history.hint')}</p>
          </div>
          {historyQuery.isPending ? (
            <ListSkeleton rows={4} />
          ) : historyQuery.isError ? (
            <ErrorState error={historyQuery.error} onRetry={() => void historyQuery.refetch()} />
          ) : historyQuery.data.items.length === 0 ? (
            <EmptyState title={t('platform.profile.history.empty')} />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHead>
                  <Tr>
                    <Th>{t('platform.audit.col.time')}</Th>
                    <Th>{t('platform.audit.col.admin')}</Th>
                    <Th>{t('platform.audit.col.action')}</Th>
                    <Th>{t('platform.audit.col.mode')}</Th>
                    <Th>{t('platform.audit.col.detail')}</Th>
                  </Tr>
                </TableHead>
                <tbody>
                  {historyQuery.data.items.map((row) => (
                    <Tr key={row.id}>
                      <Td className="text-xs text-muted tnum">{formatDateTime(row.occurredAt)}</Td>
                      <Td className="font-medium text-ink">{row.platformAdminName}</Td>
                      <Td>
                        <Badge tone={auditActionTone(row.action)}>
                          {t(`platform.audit.actions.${row.action}`, { defaultValue: row.action })}
                        </Badge>
                      </Td>
                      <Td className="text-xs">{row.mode ? sessionModeLabel(row.mode, t) : '—'}</Td>
                      <Td className="text-xs text-muted">
                        {formatPlatformAuditDetailWithReason(row, t)}
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card>
      )}

      {modal === 'payment' && <RecordPaymentDialog org={org} open onClose={() => setModal(null)} />}
      {modal === 'limit' && <FarmLimitDialog org={org} open onClose={() => setModal(null)} />}
      {modal === 'status' && <OrgStatusDialog org={org} open onClose={() => setModal(null)} />}
      {modal === 'edit' && <EditOrganizationDialog org={org} open onClose={() => setModal(null)} />}
    </div>
  );
}
