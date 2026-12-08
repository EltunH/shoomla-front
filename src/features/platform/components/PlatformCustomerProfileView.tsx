import { useState, type SyntheticEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Copy,
  CreditCard,
  LogIn,
  Pencil,
  ShieldAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { PLATFORM_ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import {
  formatDate,
  formatDateTime,
  formatHectares,
  formatManat,
  formatPerKg,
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
import {
  cropLabel,
  formatPlatformAlertText,
  licencePlanLabel,
  orgStatusLabel,
  orgStatusTone,
} from '../lib/platformFormat';
import {
  EditOrganizationDialog,
  EnterSessionDialog,
  LicenceDialog,
  OrgStatusDialog,
} from './ProfileModals';

type ProfileTab = 'summary' | 'farms' | 'users' | 'activity' | 'licence' | 'notes' | 'history';

export function PlatformCustomerProfileView() {
  const { t } = useTranslation();
  const { orgId = '' } = useParams();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<ProfileTab>('summary');
  const [modal, setModal] = useState<'enter' | 'licence' | 'status' | 'edit' | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteClientUuid, setNoteClientUuid] = useState(() => crypto.randomUUID());
  const [noteError, setNoteError] = useState<string | null>(null);
  const [refreshedInvite, setRefreshedInvite] = useState<{ userId: string; link: string } | null>(
    null,
  );
  const [invitingUserId, setInvitingUserId] = useState<string | null>(null);
  const noteSubmit = useInFlight();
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
        { orgId, action: tab === 'licence' ? 'lic' : undefined, page: 1, limit: 50 },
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

  const tabs: Array<{ id: ProfileTab; label: string }> = [
    { id: 'summary', label: t('platform.profile.tabs.summary') },
    { id: 'farms', label: t('platform.profile.tabs.farms') },
    { id: 'users', label: t('platform.profile.tabs.users') },
    { id: 'activity', label: t('platform.profile.tabs.activity') },
    { id: 'licence', label: t('platform.profile.tabs.licence') },
    { id: 'notes', label: t('platform.profile.tabs.notes') },
    { id: 'history', label: t('platform.profile.tabs.history') },
  ];

  function onAddNote(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setNoteError(null);
    const trimmed = noteText.trim();
    if (trimmed.length < 3) {
      setNoteError(t('platform.profile.notes.tooShort'));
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
        setNoteError(t('platform.profile.notes.failed'));
      }
    });
  }

  function onResendInvite(userId: string) {
    setInvitingUserId(userId);
    inviteSubmit.run(async () => {
      try {
        const res = await platformApi.resendInvite(org.id, userId);
        setRefreshedInvite({ userId, link: res.inviteLink });
        await queryClient.invalidateQueries({ queryKey: ['platform', 'audit'] });
        toast.success(t('platform.profile.users.inviteGenerated'));
      } catch {
        toast.error(t('platform.profile.users.inviteFailed'));
      } finally {
        setInvitingUserId(null);
      }
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          to={PLATFORM_ROUTES.customers}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {t('platform.profile.backToList')}
        </Link>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-ink">{org.name}</h1>
              <Badge tone={orgStatusTone(org.status)}>{orgStatusLabel(org.status, t)}</Badge>
            </div>
            <p className="text-sm text-muted">
              {[org.owner.name, org.region, org.owner.email, org.phone].filter(Boolean).join(' · ')}
            </p>
            <p className="text-xs text-muted tnum">
              {t('platform.profile.metaLine', {
                since: formatDate(org.createdAt),
                plan: licencePlanLabel(org.licence.plan, t),
                active: org.activeFarmCount,
                limit: org.farmLimit,
              })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setModal('edit')}>
              <Pencil aria-hidden className="size-3.5" />
              {t('platform.profile.actions.edit')}
            </Button>
            <Button size="sm" disabled={liveSession !== null} onClick={() => setModal('enter')}>
              <LogIn aria-hidden className="size-3.5" />
              {liveSession !== null
                ? t('platform.profile.actions.sessionActive')
                : t('platform.profile.actions.enter')}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setModal('licence')}>
              <CreditCard aria-hidden className="size-3.5" />
              {t('platform.profile.actions.licence')}
            </Button>
            <Button variant="dangerOutline" size="sm" onClick={() => setModal('status')}>
              <ShieldAlert aria-hidden className="size-3.5" />
              {t('platform.profile.actions.status')}
            </Button>
          </div>
        </div>

        {org.alerts.length > 0 && (
          <div className="mt-4 space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-3">
            {org.alerts.map((alert, idx) => (
              <div
                key={`${alert.kind}-${idx}`}
                className="flex items-center gap-2 text-xs text-amber-950"
              >
                <AlertTriangle aria-hidden className="size-3.5 shrink-0 text-amber-600" />
                <span>{formatPlatformAlertText(alert, t)}</span>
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
              'shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors',
              tab === item.id
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'summary' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Card className="p-4">
              <div className="text-xs text-muted">{t('platform.overview.kpi.area')}</div>
              <div className="mt-1 text-lg font-bold text-ink tnum">
                {formatHectares(org.figures.areaM2)} ha
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-muted">{t('platform.overview.kpi.planted')}</div>
              <div className="mt-1 text-lg font-bold text-ink tnum">
                {formatHectares(org.figures.plantedM2)} ha (
                {formatUpTo(org.figures.plantedBp / 100, 1)}%)
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-muted">{t('platform.overview.kpi.harvest')}</div>
              <div className="mt-1 text-lg font-bold text-ink tnum">
                {formatTons(org.figures.harvestGram)}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-muted">{t('platform.overview.kpi.sales')}</div>
              <div className="mt-1 text-lg font-bold text-ink tnum">
                {formatManat(org.figures.salesAmount)}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-muted">{t('platform.overview.col.avgPrice')}</div>
              <div className="mt-1 text-lg font-bold text-ink tnum">
                {org.figures.avgPricePerKgE4 !== null
                  ? formatPerKg(org.figures.avgPricePerKgE4)
                  : '—'}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-muted">{t('platform.profile.tabs.users')}</div>
              <div className="mt-1 text-lg font-bold text-ink tnum">{org.userCount}</div>
            </Card>
          </div>

          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold text-ink">
              {t('platform.overview.cropTableTitle')}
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
                    </Tr>
                  </TableHead>
                  <tbody>
                    {org.byCrop.map((c) => (
                      <Tr key={c.crop}>
                        <Td className="font-medium text-ink">{cropLabel(c.crop, t)}</Td>
                        <Td className="text-end tnum">{formatHectares(c.areaM2)} ha</Td>
                        <Td className="text-end tnum">{formatHectares(c.plantedM2)} ha</Td>
                        <Td className="text-end tnum">{formatTons(c.harvestGram)}</Td>
                        <Td className="text-end tnum">{formatManat(c.salesAmount)}</Td>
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
                      <Td className="text-muted">{farm.location}</Td>
                      <Td className="text-xs text-muted">
                        {farm.crops.map((c) => cropLabel(c, t)).join(', ') || '—'}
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
              <code className="min-w-0 flex-1 truncate text-ink">{refreshedInvite.link}</code>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  void navigator.clipboard.writeText(refreshedInvite.link).then(() => {
                    toast.success(t('platform.customers.create.copied'));
                  });
                }}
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
                      : u.farmIds
                          .map((fid) => org.farms.find((f) => f.id === fid)?.name ?? fid)
                          .join(', ');
                    return (
                      <Tr key={u.id}>
                        <Td className="font-medium text-ink">{u.name}</Td>
                        <Td className="text-muted">{u.email}</Td>
                        <Td>{u.role}</Td>
                        <Td className="text-xs text-muted">{scopeNames}</Td>
                        <Td className="text-xs text-muted tnum">
                          {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—'}
                        </Td>
                        <Td className="text-end">
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={invitingUserId === u.id}
                            disabled={inviteSubmit.pending && invitingUserId !== u.id}
                            onClick={() => onResendInvite(u.id)}
                          >
                            {t('platform.profile.users.resendInvite')}
                          </Button>
                        </Td>
                      </Tr>
                    );
                  })}
                </tbody>
              </Table>
            </div>
          )}
        </Card>
      )}

      {tab === 'activity' && (
        <Card className="p-4">
          {activityQuery.isPending ? (
            <ListSkeleton rows={4} />
          ) : activityQuery.isError ? (
            <ErrorState error={activityQuery.error} onRetry={() => void activityQuery.refetch()} />
          ) : activityQuery.data.items.length === 0 ? (
            <EmptyState title={t('platform.profile.activity.empty')} />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHead>
                  <Tr>
                    <Th>{t('platform.audit.col.time')}</Th>
                    <Th>{t('platform.profile.activity.actor')}</Th>
                    <Th>{t('platform.profile.activity.module')}</Th>
                    <Th>{t('platform.audit.col.action')}</Th>
                    <Th>{t('platform.audit.col.reason')}</Th>
                  </Tr>
                </TableHead>
                <tbody>
                  {activityQuery.data.items.map((row) => (
                    <Tr key={row.id}>
                      <Td className="text-xs text-muted tnum">{formatDateTime(row.at)}</Td>
                      <Td className="font-medium text-ink">{row.actorName}</Td>
                      <Td className="text-xs text-muted">{row.sourceModule}</Td>
                      <Td className="text-xs">{row.operation}</Td>
                      <Td className="text-xs text-muted">{row.reason ?? '—'}</Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card>
      )}

      {tab === 'licence' && (
        <div className="space-y-4">
          <Card className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
            <div>
              <div className="text-xs text-muted">{t('platform.profile.licence.plan')}</div>
              <div className="mt-1 font-semibold text-ink">
                {licencePlanLabel(org.licence.plan, t)}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted">{t('platform.profile.licence.farmLimit')}</div>
              <div className="mt-1 font-semibold text-ink tnum">
                {org.activeFarmCount} / {org.farmLimit}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted">{t('platform.profile.licence.startsOn')}</div>
              <div className="mt-1 font-semibold text-ink tnum">
                {org.licence.startsOn ? formatDate(org.licence.startsOn) : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted">{t('platform.profile.licence.expiresOn')}</div>
              <div className="mt-1 font-semibold text-ink tnum">
                {org.licence.expiresOn ? formatDate(org.licence.expiresOn) : '—'}
              </div>
            </div>
          </Card>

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
                      <span>{row.platformAdminName}</span>
                      <span className="tnum">{formatDateTime(row.at)}</span>
                    </div>
                    {row.reason && <p className="mt-1 text-ink">{row.reason}</p>}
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
            {noteError !== null && (
              <div
                role="alert"
                className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              >
                {noteError}
              </div>
            )}
            <form onSubmit={onAddNote} className="space-y-3" noValidate>
              <Field label={t('platform.profile.notes.newLabel')}>
                {(props) => (
                  <Textarea
                    {...props}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    rows={3}
                  />
                )}
              </Field>
              <Button type="submit" size="sm" loading={noteSubmit.pending}>
                {t('platform.profile.notes.addBtn')}
              </Button>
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
                  <li key={note.id} className="py-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-muted">
                      <span className="font-medium text-ink">{note.platformAdminName}</span>
                      <span className="tnum">{formatDateTime(note.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-sm text-ink">{note.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === 'history' && (
        <Card className="p-4">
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
                    <Th>{t('platform.audit.col.reason')}</Th>
                  </Tr>
                </TableHead>
                <tbody>
                  {historyQuery.data.items.map((row) => (
                    <Tr key={row.id}>
                      <Td className="text-xs text-muted tnum">{formatDateTime(row.at)}</Td>
                      <Td className="font-medium text-ink">{row.platformAdminName}</Td>
                      <Td className="text-xs">
                        {t(`platform.audit.actions.${row.action}`, { defaultValue: row.action })}
                      </Td>
                      <Td className="text-xs">{row.mode ?? '—'}</Td>
                      <Td className="text-xs text-muted">{row.reason ?? '—'}</Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card>
      )}

      {modal === 'enter' && <EnterSessionDialog org={org} open onClose={() => setModal(null)} />}
      {modal === 'licence' && <LicenceDialog org={org} open onClose={() => setModal(null)} />}
      {modal === 'status' && <OrgStatusDialog org={org} open onClose={() => setModal(null)} />}
      {modal === 'edit' && <EditOrganizationDialog org={org} open onClose={() => setModal(null)} />}
    </div>
  );
}
