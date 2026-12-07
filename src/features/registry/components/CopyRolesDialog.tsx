import { Copy } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { FarmSummary } from '@/features/auth';
import { errorMessageKey } from '@/shared/api';
import { ConfirmDialog, Field, Select, toast } from '@/shared/ui';
import { useCopyRoles } from '../api/rolesApi';

/**
 * «Başqa bağdan köçür» (group RE4, Müzakirə 2026-11-19 1e; not in the prototype, its matrix is organisation-wide): the
 * header farm's matrix replaced by another active farm's, so it is confirmed like a destructive action (owner rule) and
 * «Köçür» waits for a farm. One request; its answer is the new matrix (AN-311). Awaited, not per-call callbacks: the
 * outcome is told even if a refetch unmounts the dialog first (RE3 «Rolu sil», live re3-app 390).
 */
export function CopyRolesDialog({
  farm,
  sources,
  onClose,
}: {
  /** The header farm, whose matrix is replaced. */
  farm: FarmSummary;
  /** The other active farms of the organisation. */
  sources: readonly FarmSummary[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const copy = useCopyRoles(farm.id);
  const [sourceId, setSourceId] = useState('');
  const source = sources.find((item) => item.id === sourceId);

  const run = async () => {
    try {
      await copy.mutateAsync(sourceId);
    } catch (error) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    toast.success(t('registry.roles.saved'));
    onClose();
  };

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('registry.roles.copy')}
      confirmLabel={t('registry.roles.copyConfirm')}
      onConfirm={run}
      isBlocked={!source}
      // A field inside: the content-rich card, 880 from 960px up (owner Q709 a).
      grows
      // A picked orchard is input: every close asks first (owner Q717 a; was «keep it», Q710, gate CF1 G-4).
      dirty={sourceId !== ''}
      icon={<Copy aria-hidden className="size-4" />}
    >
      <Field label={t('registry.roles.copyFrom')} required>
        {(control) => (
          <Select
            {...control}
            value={sourceId}
            onChange={(event) => setSourceId(event.target.value)}
          >
            <option value="">{t('registry.roles.copyPick')}</option>
            {sources.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {source && <p>{t('registry.roles.copyText', { source: source.name, target: farm.name })}</p>}
    </ConfirmDialog>
  );
}
