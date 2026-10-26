import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { Switch, toast } from '@/shared/ui';
import { useUpdatePartyMutation } from '../api/usePartyMutations';
import type { Party } from '../types';

/** Active toggle: an inactive party stays in the Registry but drops out of every picker (R-25). */
export function PartyActiveSwitch({ party }: { party: Party }) {
  const { t } = useTranslation();
  const update = useUpdatePartyMutation(party.farmId);

  const handleChange = (active: boolean) => {
    update.mutate(
      { id: party.id, body: { farmId: party.farmId, updatedAt: party.updatedAt, active } },
      {
        onSuccess: () =>
          toast.success(
            t(active ? 'registry.toast.activated' : 'registry.toast.deactivated', {
              name: party.name,
            }),
          ),
        onError: (error) => toast.error(t(errorMessageKey(error))),
      },
    );
  };

  return (
    <Switch
      checked={party.active}
      onCheckedChange={handleChange}
      disabled={update.isPending}
      label={t('registry.toggleActive', { name: party.name })}
      title={t(party.active ? 'registry.activeHint' : 'registry.inactiveHint')}
    />
  );
}
