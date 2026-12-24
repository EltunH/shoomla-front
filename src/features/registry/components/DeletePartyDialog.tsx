import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Trans, useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatMoney, formatNumber, formatQuantity } from '@/shared/lib/format';
import { Callout, ConfirmDialog, ErrorState, Skeleton, toast } from '@/shared/ui';
import { partiesApi, partyKeys } from '../api/partiesApi';
import { useDeletePartyMutation } from '../api/usePartyMutations';
import type { Party } from '../types';

type DeletePartyDialogProps = {
  party: Party | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
};

/**
 * The backend's 422 `3.10.5-balance` names one of four debts (BE party.service.ts:255-285); none = a tara deposit whose
 * amount the caller does not see.
 */
const refusalDetails = z.object({
  balance: z.number().optional(),
  fuelMilli: z.number().optional(),
  taraMilli: z.number().optional(),
  openDeposit: z.number().optional(),
});
type Refusal = z.infer<typeof refusalDetails>;

/** The debt of a 422 `3.10.5-balance` refusal (the impact read names the balance only). */
const refusalOf = (error: unknown): Refusal | null =>
  isApiError(error) && error.rule === '3.10.5-balance'
    ? (refusalDetails.safeParse(error.details).data ?? {})
    : null;

/**
 * Delete confirmation (REGISTRY_SPEC.md 2.8, P:4106-4143). The backend's delete impact (AN-4), read when the dialog
 * opens, picks one of three states (P:17107-17111): blocked by an open balance (amount shown, «Sil» off), a warning with
 * the count of linked records, or free. The backend still refuses on confirm (422 3.10.5-balance): an open balance with
 * its amount, a fuel debt in litres, the orchard's tara the party holds or its open tara deposit, each with its own text.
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

  const refused = refusalOf(remove.error);
  const balance = refused ? (refused.balance ?? 0) : (impact.data?.balance ?? 0);
  const isBlocked = refused !== null || balance !== 0;
  const linked = impact.data?.linkedCount ?? 0;

  const handleConfirm = () =>
    remove.mutateAsync(party.id, {
      onSuccess: () => {
        toast.success(t('registry.toast.deleted', { name: party.name }));
        onDeleted();
      },
      onError: (error) => {
        if (refusalOf(error) === null) toast.error(t(errorMessageKey(error)));
      },
    });

  const blockedText =
    refused?.fuelMilli !== undefined ? (
      <Trans
        i18nKey="registry.delete.blockedFuel"
        values={{ litres: formatQuantity(refused.fuelMilli, 'L') }}
        components={{ strong: <strong /> }}
      />
    ) : refused?.taraMilli !== undefined ? (
      <Trans
        i18nKey="registry.delete.blockedTara"
        values={{ qty: formatNumber(refused.taraMilli / 1000) }}
        components={{ strong: <strong /> }}
      />
    ) : refused?.openDeposit !== undefined ? (
      <Trans
        i18nKey="registry.delete.blockedDeposit"
        values={{ amount: formatMoney(refused.openDeposit) }}
        components={{ strong: <strong /> }}
      />
    ) : refused && refused.balance === undefined ? (
      t('registry.delete.blockedDepositHidden')
    ) : (
      <Trans
        i18nKey="registry.delete.blocked"
        values={{ amount: formatMoney(balance) }}
        components={{ strong: <strong /> }}
      />
    );

  return (
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title={t('registry.delete.title')}
      confirmLabel={t('common.actions.delete')}
      onConfirm={handleConfirm}
      isPending={remove.isPending}
      // Five children in the prototype card (P:4106-4143): 880 from 960px up.
      grows
      // Unknown impact (loading, failed) or a debt: nothing to confirm yet (P:9677).
      isBlocked={isBlocked || !impact.data}
    >
      <p>
        <Trans
          i18nKey="registry.delete.body"
          values={{ name: party.name, list: t(`registry.tabs.${party.type}`) }}
          components={{ strong: <strong /> }}
        />
      </p>
      {isBlocked ? (
        <Callout tone="danger" iconClassName="text-danger" className="leading-[1.55]">
          <p>{blockedText}</p>
        </Callout>
      ) : impact.isError ? (
        <ErrorState error={impact.error} onRetry={() => void impact.refetch()} />
      ) : !impact.data ? (
        <Skeleton className="h-5" />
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
