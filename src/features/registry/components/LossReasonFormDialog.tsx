import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { useChanged } from '@/shared/lib/useChanged';
import { Field, Input, toast } from '@/shared/ui';
import { useCatalogListQuery, useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { lossReasonsSource } from '../api/lossReasonsApi';
import { NAME_MAX } from '../schemas';
import { lossReasonName, systemLabelClash } from '../systemLabels';
import type { LossReason } from '../types';
import { CatalogFormModal } from './CatalogFormModal';
import { isUniqueClash } from '../uniqueClash';

// openapi `CreateLossReasonRequestDTO.name` minLength 3 (owner Q497 a; the prototype took 2, P:16430).
const NAME_MIN = 3;

type LossReasonFormDialogProps = {
  row: LossReason | null;
  onClose: () => void;
  onDelete?: (row: LossReason) => void;
};

/**
 * «Yeni itki səbəbi» / «Redaktə — itki səbəbi» (P:16354, P:16497-16498, P:16566-16567): one field, trimmed name ≥ 3
 * (openapi, owner Q497 a: a shorter one says so under the field); a new reason belongs to the chosen orchard
 * (P:16523). The backend refuses a folded name of any reason of the orchard, on or off, a rename not against its own
 * row (422 rule 3.10.5-unique; owner Q211 a, Q212 a): the modal stays with the prototype text on the field (Q215 a).
 * A system reason is stored in English, so a typed label («Quruma») is refused by the app itself (Q498 a, until AN-285).
 */
export function LossReasonFormDialog({ row, onClose, onDelete }: LossReasonFormDialogProps) {
  const { t } = useTranslation();
  const { farmId } = useSelectedFarm();
  const create = useCreateCatalogRow(lossReasonsSource);
  const update = useUpdateCatalogRow(lossReasonsSource);
  const [name, setName] = useState(row?.name ?? '');
  const [nameError, setNameError] = useState<string>();
  const dirty = useChanged(name.trim());
  const reasons = useCatalogListQuery(lossReasonsSource, row?.farmId ?? farmId);
  const length = name.trim().length;
  const canSave = length >= NAME_MIN && (row !== null || farmId !== null);
  const duplicate = (typed: string) =>
    t(row ? 'registry.catalog.losses.renameDuplicate' : 'registry.catalog.losses.duplicate', {
      name: typed,
    });

  const handleError = (typed: string) => (error: unknown) => {
    if (!isUniqueClash(error)) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    // The prototype names the typed text (P:16497, P:16566).
    setNameError(duplicate(typed));
  };

  const submit = () => {
    const typed = name.trim();
    if (systemLabelClash(reasons.data ?? [], typed, (item) => lossReasonName(item, t))) {
      setNameError(duplicate(typed));
      return;
    }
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
      dirty={dirty}
    >
      <Field
        label={t('registry.catalog.losses.form.name')}
        required
        error={
          nameError ??
          (length > 0 && length < NAME_MIN ? t('validation.reasonTooShort') : undefined)
        }
      >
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
