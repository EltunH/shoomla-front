import { useTranslation } from 'react-i18next';
import { useCreatePartyMutation } from '@/features/registry';
import { errorMessageKey } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { toast } from '@/shared/ui';

/**
 * Prototype `_addParty` (P:15307): a typed name becomes a party of the farm with only its name, and is picked. One add
 * at a time (owner rule 2026-11-09): each call mints a new `clientUuid`, so a second click would make a second party.
 */
export function useQuickParty(
  farmId: string,
  type: 'SUPPLIER' | 'CUSTOMER',
  onAdded: (id: string) => void,
) {
  const { t } = useTranslation();
  const createParty = useCreatePartyMutation(farmId);
  const inFlight = useInFlight();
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
            onError: (error) => toast.error(t(errorMessageKey(error))),
          },
        ),
      ),
  };
}
