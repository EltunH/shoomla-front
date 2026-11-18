import { Ban } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { ConfirmDialog, Switch, toast } from '@/shared/ui';
import { useUpdateCatalogRow } from '../api/catalogApi';
import type { CatalogRow, CatalogTab } from '../types';

/**
 * Status switch of a catalogue row (P:9736-9751): an inactive row stays in the Registry and leaves every picker; its
 * history stays. Deactivating is confirmed (owner rule 2026-10-29; the prototype has no confirm), activating is one
 * click with the one-request guard (owner rule 2026-11-09), as on the party tabs.
 */
export function CatalogActiveSwitch<R extends CatalogRow, F>({
  tab,
  row,
}: {
  tab: CatalogTab<R, F>;
  row: R;
}) {
  const { t } = useTranslation();
  const update = useUpdateCatalogRow(tab);
  const [isAsking, setAsking] = useState(false);
  const activate = useInFlight();

  const save = (active: boolean) =>
    update.mutateAsync(
      { id: row.id, body: { active, updatedAt: row.updatedAt } },
      {
        onSuccess: () => {
          toast.success(
            t(active ? 'registry.toast.activated' : 'registry.toast.deactivated', {
              name: row.name,
            }),
          );
          setAsking(false);
        },
        onError: (error) => toast.error(t(errorMessageKey(error))),
      },
    );

  return (
    <>
      <Switch
        checked={row.active}
        onCheckedChange={(active) =>
          active ? activate.run(() => save(true)) : !activate.pending && setAsking(true)
        }
        loading={activate.pending || update.isPending}
        label={t('registry.toggleActive', { name: row.name })}
        title={t(row.active ? 'registry.activeHint' : 'registry.inactiveHint')}
      />
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setAsking}
        title={t('registry.deactivate.title', { name: row.name })}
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
