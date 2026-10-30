import { useTranslation } from 'react-i18next';
import { useCreatePartyMutation } from '@/features/registry';
import { errorMessageKey } from '@/shared/api';
import { toast } from '@/shared/ui';

/** Prototype `_addParty` (P:15307): a typed name becomes a party of the farm with only its name, and is picked. */
export function useQuickParty(
  farmId: string,
  type: 'SUPPLIER' | 'CUSTOMER',
  onAdded: (id: string) => void,
) {
  const { t } = useTranslation();
  const createParty = useCreatePartyMutation(farmId);
  return {
    isPending: createParty.isPending,
    add: (name: string) =>
      createParty.mutate(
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
  };
}
