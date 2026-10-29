import { Ban } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { ConfirmDialog, Switch, toast } from '@/shared/ui';
import { useUpdatePartyMutation } from '../api/usePartyMutations';
import type { Party } from '../types';

/**
 * Active toggle: an inactive party stays in the Registry but drops out of every picker (R-25). Deactivation is
 * confirmed (owner rule 2026-10-29); activating takes one click.
 */
export function PartyActiveSwitch({ party }: { party: Party }) {
  const { t } = useTranslation();
  const update = useUpdatePartyMutation(party.farmId);
  const [isAsking, setAsking] = useState(false);

  const save = (active: boolean) => {
    update.mutate(
      { id: party.id, body: { farmId: party.farmId, updatedAt: party.updatedAt, active } },
      {
        onSuccess: () => {
          toast.success(
            t(active ? 'registry.toast.activated' : 'registry.toast.deactivated', {
              name: party.name,
            }),
          );
          setAsking(false);
        },
        onError: (error) => toast.error(t(errorMessageKey(error))),
      },
    );
  };

  return (
    <>
      <Switch
        checked={party.active}
        onCheckedChange={(active) => (active ? save(true) : setAsking(true))}
        disabled={update.isPending}
        label={t('registry.toggleActive', { name: party.name })}
        title={t(party.active ? 'registry.activeHint' : 'registry.inactiveHint')}
      />
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setAsking}
        title={t('registry.deactivate.title', { name: party.name })}
        confirmLabel={t('registry.deactivate.confirm')}
        onConfirm={() => save(false)}
        isPending={update.isPending}
        icon={<Ban aria-hidden className="size-4" />}
      >
        <p>{t('registry.deactivate.text')}</p>
      </ConfirmDialog>
    </>
  );
}
