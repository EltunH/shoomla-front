import { Ban } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Badge, ConfirmDialog, Switch, toast } from '@/shared/ui';
import { useUserAction, type UserRow } from '../api/usersApi';

const TONES = {
  ACTIVE: 'success',
  INACTIVE: 'neutral',
  LOCKED: 'pending',
  INVITE_PENDING: 'info',
} as const;

/** The backend's four statuses (openapi `UserStatus`, 3.02-users.md:102, owner Q323 b) as the prototype badge (`statusBadge`, P:8345-8347). */
export function UserStatusBadge({ status }: { status: UserRow['status'] }) {
  const { t } = useTranslation();
  return <Badge tone={TONES[status]}>{t(`registry.users.status.${status}`)}</Badge>;
}

/**
 * «Status» of a users row (P:10080-10085): the signed-in user's own row the badge only (owner Q324 a, the backend's
 * last-Sahib guard 3.02-users.md:77); every other row the switch with the prototype titles, and the badge beside it
 * when the account is locked or its invite pending (the switch cannot show those). Switching off asks first (owner
 * rule 2026-10-29; the prototype is one click), switching on is one click. One request at a time.
 */
export function UserStatusCell({ row, isOwn }: { row: UserRow; isOwn: boolean }) {
  const { t } = useTranslation();
  const action = useUserAction();
  const activate = useInFlight();
  const [isAsking, setAsking] = useState(false);
  if (isOwn) return <UserStatusBadge status={row.status} />;
  const isActive = row.status !== 'INACTIVE';

  const save = (active: boolean) =>
    action.mutateAsync(
      { id: row.id, action: active ? 'activate' : 'deactivate' },
      {
        onSuccess: () => {
          toast.success(
            t(active ? 'registry.users.toast.activated' : 'registry.users.toast.deactivated', {
              name: row.name,
            }),
          );
          setAsking(false);
        },
        onError: (error) => toast.error(t(errorMessageKey(error))),
      },
    );

  return (
    <span className="inline-flex items-center gap-[10px]">
      <Switch
        checked={isActive}
        onCheckedChange={(active) => {
          if (active) activate.run(() => save(true));
          else if (!activate.pending) setAsking(true);
        }}
        loading={activate.pending || action.isPending}
        label={t('registry.toggleActive', { name: row.name })}
        title={t(isActive ? 'registry.users.activeHint' : 'registry.users.inactiveHint')}
      />
      {(row.status === 'LOCKED' || row.status === 'INVITE_PENDING') && (
        <UserStatusBadge status={row.status} />
      )}
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setAsking}
        title={t('registry.deactivate.title', { name: row.name })}
        confirmLabel={t('registry.deactivate.confirm')}
        onConfirm={() => save(false)}
        isPending={action.isPending}
        icon={<Ban aria-hidden className="size-4" />}
      >
        <p>{t('registry.users.deactivateText')}</p>
      </ConfirmDialog>
    </span>
  );
}
