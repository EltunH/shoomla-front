import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Trans, useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatMoney } from '@/shared/lib/format';
import { Callout, ConfirmDialog, ErrorState, Skeleton, toast } from '@/shared/ui';
import { partiesApi, partyKeys } from '../api/partiesApi';
import { useDeletePartyMutation } from '../api/usePartyMutations';
import type { Party } from '../types';

type DeletePartyDialogProps = {
  party: Party | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
};

const balanceDetails = z.object({ balance: z.number() });

/** The open balance of a 422 `3.10.5-balance` refusal (a payment between the impact read and the confirm). */
const refusedBalance = (error: unknown) =>
  isApiError(error) && error.rule === '3.10.5-balance'
    ? (balanceDetails.safeParse(error.details).data?.balance ?? 0)
    : null;

/**
 * Delete confirmation (REGISTRY_SPEC.md 2.8, P:4106-4143). The backend's delete impact (AN-4), read when the dialog
 * opens, picks one of three states (P:17107-17111): blocked by an open balance (amount shown, «Sil» off), a warning with
 * the count of linked records, or free. The backend still refuses an open balance on confirm (422 3.10.5-balance).
 */
export function DeletePartyDialog({ party, onOpenChange, onDeleted }: DeletePartyDialogProps) {
  if (!party) return null;
  return <DeleteParty party={party} onOpenChange={onOpenChange} onDeleted={onDeleted} />;
}

function DeleteParty({
  party,
  onOpenChange,
  onDeleted,
}: DeletePartyDialogProps & { party: Party }) {
  const { t } = useTranslation();
  const remove = useDeletePartyMutation(party.farmId);
  const impact = useQuery({
    queryKey: partyKeys.deleteImpact(party.farmId, party.id),
    queryFn: ({ signal }) => partiesApi.deleteImpact(party.id, party.farmId, signal),
    staleTime: 0,
  });

  const refused = refusedBalance(remove.error);
  const balance = refused ?? impact.data?.balance ?? 0;
  const isOpenBalance = refused !== null || balance !== 0;
  const linked = impact.data?.linkedCount ?? 0;

  const handleConfirm = () =>
    remove.mutateAsync(party.id, {
      onSuccess: () => {
        toast.success(t('registry.toast.deleted', { name: party.name }));
        onDeleted();
      },
      onError: (error) => {
        if (refusedBalance(error) === null) toast.error(t(errorMessageKey(error)));
      },
    });

  return (
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title={t('registry.delete.title')}
      confirmLabel={t('common.actions.delete')}
      onConfirm={handleConfirm}
      isPending={remove.isPending}
      // The prototype overlay has no handler: Escape and an outside click keep it (P:4108, gate G-7).
      dismissible={false}
      // Unknown impact (loading, failed) or an open balance: nothing to confirm yet (P:9677).
      isBlocked={!impact.data || isOpenBalance}
    >
      <p>
        <Trans
          i18nKey="registry.delete.body"
          values={{ name: party.name, list: t(`registry.tabs.${party.type}`) }}
          components={{ strong: <strong /> }}
        />
      </p>
      {impact.isError && refused === null ? (
        <ErrorState error={impact.error} onRetry={() => void impact.refetch()} />
      ) : !impact.data && refused === null ? (
        <Skeleton className="h-5" />
      ) : isOpenBalance ? (
        <Callout tone="danger" iconClassName="text-danger" className="leading-[1.55]">
          <p>
            <Trans
              i18nKey="registry.delete.blocked"
              values={{ amount: formatMoney(balance) }}
              components={{ strong: <strong /> }}
            />
          </p>
        </Callout>
      ) : linked > 0 ? (
        <Callout tone="warning" iconClassName="text-warning-accent" className="leading-[1.55]">
          {t('registry.delete.warn', { n: linked, what: t(`registry.delete.what.${party.type}`) })}
        </Callout>
      ) : (
        <p className="text-label text-muted">{t('registry.delete.free')}</p>
      )}
      <p className="text-label text-muted">{t('registry.delete.advice')}</p>
    </ConfirmDialog>
  );
}
