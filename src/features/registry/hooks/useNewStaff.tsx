import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import type { SearchSelectAdd } from '@/shared/ui';
import { StaffFormDialog } from '../components/StaffFormDialog';
import { catalogPermissions } from '../permissions';

type Target = { farmId: string; onPick?: ((id: string) => void) | undefined };

/**
 * The worker form opened from another module (audit F-15, D-9): the salary card and the salary dialog (`open`), the
 * person pickers' «+ Yeni işçi əlavə et… (tam forma)» (`add`, owner Q311 a: one text everywhere). Only a role that
 * writes staff gets it (3.10-registry.md:114, :50; owner Q310 a), only with an orchard; the saved person goes into the
 * picker that opened the form when `onPick` is given (Q310 a). Render `dialog` once in the host.
 */
export function useNewStaff() {
  const { t } = useTranslation();
  const { role } = useCurrentUser();
  const canAdd = catalogPermissions(role, 'staff').canWrite;
  const [target, setTarget] = useState<Target | null>(null);
  const open = (farmId: string, onPick?: (id: string) => void) => setTarget({ farmId, onPick });
  const add = (
    farmId: string | null | undefined,
    onPick?: (id: string) => void,
  ): SearchSelectAdd | undefined =>
    canAdd && farmId
      ? { fullLabel: t('registry.catalog.staff.addFull'), onFull: () => open(farmId, onPick) }
      : undefined;
  const dialog = target && (
    <StaffFormDialog
      row={null}
      farmId={target.farmId}
      onClose={() => setTarget(null)}
      onCreated={(row) => target.onPick?.(row.id)}
    />
  );
  return { canAdd, open, add, dialog };
}
