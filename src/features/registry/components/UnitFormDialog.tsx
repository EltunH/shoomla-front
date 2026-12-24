import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useChanged } from '@/shared/lib/useChanged';
import { Field, Input, toast } from '@/shared/ui';
import { useCatalogListQuery, useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { unitsSource } from '../api/unitsApi';
import { NAME_MAX, UNIT_SHORT_MAX, catalogDuplicateSchema } from '../schemas';
import type { Unit } from '../types';
import { CatalogFormModal } from './CatalogFormModal';
import { isUniqueClash } from '../uniqueClash';
import { useSimilarNames } from '../api/useSimilarNames';
import { unitLabelClash, unitName } from '../systemLabels';
import { SimilarNameNote } from './SimilarNameNote';

const NAME_MIN = 2;

type UnitFormDialogProps = {
  row: Unit | null;
  onClose: () => void;
  onDelete?: (row: Unit) => void;
};

/**
 * «Yeni vahid» / «Redaktə — vahid» (P:16355, P:16360, P:16499-16500, P:16568-16571). Gate: trimmed name ≥ 2 and trimmed
 * short ≥ 1 (P:16429-16430). The backend trims and refuses a name whose folded form is any unit's, base or user, on or
 * off (422 rule 3.10.5-unique, owner Q207 a, Q208 a): the modal stays with the field error. The backend sends no
 * `details` with it yet (BR-26): the error names the typed name; a known existing row (`details.existing`) names that.
 * Body: openapi `CreateUnitRequestDTO` / `UpdateUnitRequestDTO` (BW8b1).
 */
export function UnitFormDialog({ row, onClose, onDelete }: UnitFormDialogProps) {
  const { t } = useTranslation();
  const units = useCatalogListQuery(unitsSource, null);
  const create = useCreateCatalogRow(unitsSource);
  const update = useUpdateCatalogRow(unitsSource);
  const [name, setName] = useState(row?.name ?? '');
  const similar = useSimilarNames(
    '/units',
    undefined,
    name,
    row?.id,
    (item) => unitName(item, t),
    units.data,
  );
  const [short, setShort] = useState(row?.shortName ?? '');
  const [nameError, setNameError] = useState<string>();
  const dirty = useChanged(name.trim(), short.trim());
  const canSave = name.trim().length >= NAME_MIN && short.trim().length >= 1;

  const handleError = (error: unknown) => {
    // A rename to or from «cərgə» while a pending row is piece-paid in this unit (BE unit.service.ts `update`).
    if (isApiError(error) && error.rule === '3.10.5-unit') {
      setNameError(t('registry.catalog.units.nameLocked'));
      return;
    }
    if (!isUniqueClash(error)) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    const existing = catalogDuplicateSchema.safeParse(error.details).data?.existing;
    const shown = existing?.name ?? name.trim();
    setNameError(
      row
        ? t('registry.catalog.renameDuplicate', { name: shown })
        : t(
            existing?.active === false
              ? 'registry.catalog.units.duplicateOff'
              : 'registry.catalog.units.duplicate',
            { name: shown },
          ),
    );
  };

  const submit = () => {
    const fields = { name: name.trim(), shortName: short.trim() };
    // A system unit's label is the backend's duplicate too (owner Q498 a, until AN-285).
    const clash = unitLabelClash(units.data ?? [], fields.name, t);
    if (clash) {
      const shown = unitName(clash, t);
      setNameError(
        row
          ? t('registry.catalog.renameDuplicate', { name: shown })
          : t(
              clash.active
                ? 'registry.catalog.units.duplicate'
                : 'registry.catalog.units.duplicateOff',
              { name: shown },
            ),
      );
      return;
    }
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
      dirty={dirty}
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
            maxLength={UNIT_SHORT_MAX}
            placeholder={t('registry.catalog.units.form.shortPlaceholder')}
          />
        )}
      </Field>
    </CatalogFormModal>
  );
}
