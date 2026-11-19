import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { Field, Input, toast } from '@/shared/ui';
import { useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { unitsSource } from '../api/unitsApi';
import { NAME_MAX, catalogDuplicateSchema } from '../schemas';
import type { Unit } from '../types';
import { CatalogFormModal } from './CatalogFormModal';
import { isUniqueClash } from '../uniqueClash';
import { useSimilarNames } from '../api/useSimilarNames';
import { SimilarNameNote } from './SimilarNameNote';

const NAME_MIN = 2;

type UnitFormDialogProps = {
  row: Unit | null;
  onClose: () => void;
  onDelete?: (row: Unit) => void;
};

/**
 * «Yeni vahid» / «Redaktə — vahid» (P:16355, P:16360, P:16499-16500, P:16568-16571). Gate: trimmed name ≥ 2 and trimmed
 * short ≥ 1 (P:16429-16430). The backend trims and refuses a name whose folded form (`_nrmNm`, P:7747) is any unit's,
 * base or user, on or off (409 DUPLICATE, AN-206; owner Q207 a, Q208 a, planned): the modal stays with the field error.
 */
export function UnitFormDialog({ row, onClose, onDelete }: UnitFormDialogProps) {
  const { t } = useTranslation();
  const create = useCreateCatalogRow(unitsSource);
  const update = useUpdateCatalogRow(unitsSource);
  const [name, setName] = useState(row?.name ?? '');
  const similar = useSimilarNames('/units', undefined, name, row?.id);
  const [short, setShort] = useState(row?.short ?? '');
  const [nameError, setNameError] = useState<string>();
  const canSave = name.trim().length >= NAME_MIN && short.trim().length >= 1;

  const handleError = (error: unknown) => {
    const existing = isUniqueClash(error)
      ? catalogDuplicateSchema.safeParse(error.details).data?.existing
      : undefined;
    if (!existing) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    setNameError(
      row
        ? t('registry.catalog.renameDuplicate', { name: existing.name })
        : t(
            existing.active
              ? 'registry.catalog.units.duplicate'
              : 'registry.catalog.units.duplicateOff',
            {
              name: existing.name,
            },
          ),
    );
  };

  const submit = () => {
    const fields = { name: name.trim(), short: short.trim() };
    if (row) {
      return update.mutateAsync(
        { id: row.id, body: { ...fields, updatedAt: row.updatedAt } },
        {
          // «{name} yeniləndi» also for an unchanged save (P:16450, P:16500).
          onSuccess: (saved) => {
            toast.success(t('registry.toast.updated', { name: saved.name }));
            onClose();
          },
          onError: handleError,
        },
      );
    }
    return create.mutateAsync(fields, {
      // A catalogue create toasts «Yadda saxlanıldı» (P:7596, P:16442; owner Q203 a, planned).
      onSuccess: () => {
        toast.success(t('registry.catalog.saved'));
        onClose();
      },
      onError: handleError,
    });
  };

  return (
    <CatalogFormModal
      title={t(row ? 'registry.catalog.editTitle.units' : 'registry.catalog.newTitle.units')}
      isEdit={row !== null}
      canSave={canSave}
      onSubmit={submit}
      onClose={onClose}
      onDelete={row && onDelete ? () => onDelete(row) : undefined}
    >
      <Field label={t('registry.catalog.units.form.name')} required error={nameError}>
        {(control) => (
          <>
            <Input
              {...control}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameError(undefined);
              }}
              maxLength={NAME_MAX}
              placeholder={t('registry.catalog.units.form.namePlaceholder')}
            />
            <SimilarNameNote names={similar} />
          </>
        )}
      </Field>
      <Field label={t('registry.catalog.units.form.short')} required>
        {(control) => (
          <Input
            {...control}
            value={short}
            onChange={(event) => setShort(event.target.value)}
            placeholder={t('registry.catalog.units.form.shortPlaceholder')}
          />
        )}
      </Field>
    </CatalogFormModal>
  );
}
