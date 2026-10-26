import { Trans, useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { Callout, ConfirmDialog, toast } from '@/shared/ui';
import { useDeletePartyMutation } from '../api/usePartyMutations';
import type { Party } from '../types';

type DeletePartyDialogProps = {
  party: Party | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
};

const isBalanceBlock = (error: unknown) => isApiError(error) && error.rule === '3.10.5-balance';

/**
 * Delete confirmation (REGISTRY_SPEC.md 2.8). An open balance blocks deletion: known up front when the list
 * carries the balance (AN-2), otherwise learned from the backend's 422 rule 3.10.5-balance.
 */
export function DeletePartyDialog({ party, onOpenChange, onDeleted }: DeletePartyDialogProps) {
  const { t } = useTranslation();
  const remove = useDeletePartyMutation(party?.farmId ?? '');
  if (!party) return null;

  const isBlocked = Boolean(party.balance) || isBalanceBlock(remove.error);

  const handleConfirm = () => {
    remove.mutate(party.id, {
      onSuccess: () => {
        toast.success(t('registry.toast.deleted', { name: party.name }));
        onDeleted();
      },
      onError: (error) => {
        if (!isBalanceBlock(error)) toast.error(t(errorMessageKey(error)));
      },
    });
  };

  return (
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title={t('registry.delete.title')}
      confirmLabel={t('common.actions.delete')}
      onConfirm={handleConfirm}
      isPending={remove.isPending}
      isBlocked={isBlocked}
    >
      <p>
        <Trans
          i18nKey="registry.delete.body"
          values={{ name: party.name, list: t(`registry.tabs.${party.type}`) }}
          components={{ strong: <strong /> }}
        />
      </p>
      {isBlocked && <Callout tone="danger">{t('registry.delete.blocked')}</Callout>}
      <p className="text-label text-muted">{t('registry.delete.advice')}</p>
    </ConfirmDialog>
  );
}
