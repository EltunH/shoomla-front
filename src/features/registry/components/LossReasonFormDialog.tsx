import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { Field, Input, toast } from '@/shared/ui';
import { useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { lossReasonsSource } from '../api/lossReasonsApi';
import { NAME_MAX } from '../schemas';
import type { LossReason } from '../types';
import { CatalogFormModal } from './CatalogFormModal';
import { isUniqueClash } from '../uniqueClash';

const NAME_MIN = 2;

type LossReasonFormDialogProps = {
  row: LossReason | null;
  onClose: () => void;
  onDelete?: (row: LossReason) => void;
};

/**
 * «Yeni itki səbəbi» / «Redaktə — itki səbəbi» (P:16354, P:16497-16498, P:16566-16567): one field, trimmed name ≥ 2
 * (P:16430); a new reason belongs to the chosen orchard (P:16523). The backend refuses a folded name (`_nrmNm`) of any
 * reason of the orchard, base or user, on or off, a rename not against its own row (409 DUPLICATE, AN-212; owner
 * Q211 a, Q212 a, planned): the modal stays with the prototype text on the field (Q215 a).
 */
export function LossReasonFormDialog({ row, onClose, onDelete }: LossReasonFormDialogProps) {
  const { t } = useTranslation();
  const { farmId } = useSelectedFarm();
  const create = useCreateCatalogRow(lossReasonsSource);
  const update = useUpdateCatalogRow(lossReasonsSource);
  const [name, setName] = useState(row?.name ?? '');
  const [nameError, setNameError] = useState<string>();
  const canSave = name.trim().length >= NAME_MIN && (row !== null || farmId !== null);

  const handleError = (typed: string) => (error: unknown) => {
    if (!isUniqueClash(error)) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    // The prototype names the typed text (P:16497, P:16566).
    setNameError(
      t(row ? 'registry.catalog.losses.renameDuplicate' : 'registry.catalog.losses.duplicate', {
        name: typed,
      }),
    );
  };

  const submit = () => {
    const typed = name.trim();
    if (row) {
      return update.mutateAsync(
        { id: row.id, body: { name: typed, updatedAt: row.updatedAt } },
        {
          // «{name} yeniləndi» also for an unchanged save (P:16450).
          onSuccess: (saved) => {
            toast.success(t('registry.toast.updated', { name: saved.name }));
            onClose();
          },
          onError: handleError(typed),
        },
      );
    }
    if (!farmId) return;
    return create.mutateAsync(
      { farmId, name: typed },
      {
        // A catalogue create toasts «Yadda saxlanıldı» (P:7596, P:16442; owner Q203 a, planned).
        onSuccess: () => {
          toast.success(t('registry.catalog.saved'));
          onClose();
        },
        onError: handleError(typed),
      },
    );
  };

  return (
    <CatalogFormModal
      title={t(row ? 'registry.catalog.editTitle.losses' : 'registry.catalog.newTitle.losses')}
      isEdit={row !== null}
      canSave={canSave}
      onSubmit={submit}
      onClose={onClose}
      onDelete={row && onDelete ? () => onDelete(row) : undefined}
      width="compact"
    >
      <Field label={t('registry.catalog.losses.form.name')} required error={nameError}>
        {(control) => (
          <Input
            {...control}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setNameError(undefined);
            }}
            maxLength={NAME_MAX}
            placeholder={t('registry.catalog.losses.form.namePlaceholder')}
          />
        )}
      </Field>
    </CatalogFormModal>
  );
}
