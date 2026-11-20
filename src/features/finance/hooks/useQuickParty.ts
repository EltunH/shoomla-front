import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { partyHolderOf, partyKeys, useCreatePartyMutation } from '@/features/registry';
import { errorMessageKey } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { toast } from '@/shared/ui';

/**
 * Prototype `_addParty` (P:15489-15494): a typed name becomes a party of the farm with only its name, and is picked. One
 * add at a time (owner rule 2026-11-09): each call mints a new `clientUuid`, so a second click would make a second party.
 * A used name (422 with the holder, AN-278; the picker offers the row only for a name its active list lacks): the same
 * type picks the existing party with the prototype's toast (P:15493) once the picker's list is fetched again (another
 * writer's row may not be in it yet); a switched-off one is named, nothing picked (owner Q505 a); another type's name
 * gets the full form's clash text (P:16525: the prototype's inline add has no clash check and would write a second
 * same-named party, P:15491-15492, which the backend refuses, Z-17).
 */
export function useQuickParty(
  farmId: string,
  type: 'SUPPLIER' | 'CUSTOMER',
  onAdded: (id: string) => void,
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const createParty = useCreatePartyMutation(farmId);
  const inFlight = useInFlight();
  const onUsedName = (error: unknown, name: string) => {
    const existing = partyHolderOf(error);
    if (!existing) {
      toast.error(t(errorMessageKey(error)));
    } else if (existing.type !== type) {
      toast.error(
        t('registry.form.clash', {
          name: existing.name,
          type: t(`registry.form.typeLower.${existing.type}`),
          typed: name,
          own: t(`registry.form.typeLower.${type}`),
        }),
      );
    } else if (!existing.active) {
      toast.error(t('registry.form.switchedOff', { name: existing.name }));
    } else {
      toast.success(t('registry.form.quickDuplicateSelected', { name: existing.name }));
      void queryClient
        .invalidateQueries({ queryKey: partyKeys.lists(farmId) })
        .then(() => onAdded(existing.id));
    }
  };
  return {
    isPending: inFlight.pending,
    add: (name: string) =>
      inFlight.run(() =>
        createParty.mutateAsync(
          {
            name,
            legalForm: null,
            category: null,
            phone: null,
            address: null,
            taxId: null,
            note: null,
            clientUuid: crypto.randomUUID(),
            farmId,
            type,
          },
          {
            onSuccess: (party) => onAdded(party.id),
            onError: (error) => onUsedName(error, name),
          },
        ),
      ),
  };
}
