import { Ban } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { ConfirmDialog, Switch, toast } from '@/shared/ui';
import { useUserCashFarms } from '../api/cashPermissionsApi';
import { scopeFarmsOf, useSetPeriodLockDelegate, type UserRow } from '../api/usersApi';
import { kassaSummary } from '../kassaText';
import { KassaPermissionDialog } from './KassaPermissionDialog';

/**
 * «Dövr kilidini idarə edir» (P:4432-4438, P:9612-9613; Z-20, `PUT /v1/users/{id}/period-lock-delegate`): the amber
 * box of a system user's kassa modal. Granting is one click; taking it away asks first, like a kassa permission (owner Q328 b).
 */
function LockBox({ row }: { row: UserRow }) {
  const { t } = useTranslation();
  const setLock = useSetPeriodLockDelegate();
  const inFlight = useInFlight();
  const [isAsking, setAsking] = useState(false);
  const save = (enabled: boolean) =>
    setLock.mutateAsync(
      { id: row.id, enabled },
      {
        onSuccess: () => {
          toast.success(
            t(enabled ? 'registry.kassa.lock.granted' : 'registry.kassa.lock.revoked', {
              name: row.name,
            }),
          );
          setAsking(false);
        },
        onError: (error) =>
          toast.error(
            // A deactivated person is granted nothing (422 3.2.5-inactive): no retry can pass (BG1b G-21).
            isApiError(error) && error.rule === '3.2.5-inactive'
              ? t('registry.kassa.lock.inactive')
              : t(errorMessageKey(error)),
          ),
      },
    );
  return (
    // P:4432: border #fde68a, background #fffbeb, radius 12.
    <div className="rounded-[12px] border border-warning-border bg-warning-tint px-[14px] py-3">
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-warning-border bg-surface px-3 text-body font-semibold text-ink-2">
        {t('registry.kassa.lock.label')}
        <Switch
          checked={row.periodLockDelegate}
          label={t('registry.kassa.lock.label')}
          loading={inFlight.pending || setLock.isPending}
          onCheckedChange={(enabled) => {
            if (inFlight.pending || setLock.isPending) return;
            if (enabled) inFlight.run(() => save(true));
            else setAsking(true);
          }}
        />
      </label>
      <p className="mt-2 text-badge leading-normal text-warning-strong">
        {t('registry.kassa.lock.note')}
      </p>
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setAsking}
        title={t('registry.kassa.lock.ask', { name: row.name })}
        confirmLabel={t('registry.kassa.lock.confirm')}
        onConfirm={() => save(false)}
        isPending={setLock.isPending}
        icon={<Ban aria-hidden className="size-4" />}
      >
        <p>{t('registry.kassa.lock.askText')}</p>
      </ConfirmDialog>
    </div>
  );
}

/**
 * «Kassa icazəsi» of a users row (P:9596-9602, P:10088): the summary as a text button (the tab is the Sahib's only,
 * owner Q322 a). A Sahib row toasts «Sahib həmişə icazəlidir — dəyişdirilmir.» (R-53: the Sahib role is always
 * allowed); any other opens the modal with a box per scope orchard and the lock box. The modal's flags are the
 * backend's per orchard (`GET /v1/users/{id}/cash-permission`, BW8c4); the row's summary is the BR-71 extra («—»
 * without it).
 */
export function UserKassaCell({ row }: { row: UserRow }) {
  const { t } = useTranslation();
  const [isOpen, setOpen] = useState(false);
  const isOwner = row.role === 'OWNER';
  const text = kassaSummary(
    { farms: row.cash, isOwner, periodLockDelegate: row.periodLockDelegate },
    t,
  );
  const none =
    !isOwner &&
    !row.periodLockDelegate &&
    (row.cash ?? []).every((farm) => !farm.canPayOut && !farm.canReceive);
  return (
    <>
      <button
        type="button"
        title={t('registry.kassa.hint')}
        aria-label={t('registry.kassa.hint')}
        onClick={() => (isOwner ? toast.success(t('registry.users.ownerKassa')) : setOpen(true))}
        className={cn(
          'min-h-8 cursor-pointer py-[6px] text-start text-compact font-semibold underline underline-offset-3',
          none ? 'text-subtle' : 'text-brand-700',
        )}
      >
        {text}
      </button>
      {isOpen && <UserKassaDialog row={row} onClose={() => setOpen(false)} />}
    </>
  );
}

/** The modal of a system user: one box per scope orchard (names from the session), its flags read when it opens. */
function UserKassaDialog({ row, onClose }: { row: UserRow; onClose: () => void }) {
  const session = useCurrentUser();
  const { farms, loading, failed } = useUserCashFarms(row.id, scopeFarmsOf(row, session.farms));
  return (
    <KassaPermissionDialog
      personType="USER"
      personId={row.id}
      name={row.name}
      farms={farms}
      loading={loading}
      failed={failed}
      lock={<LockBox row={row} />}
      onClose={onClose}
    />
  );
}
