import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { useChanged } from '@/shared/lib/useChanged';
import { Field, Input, toast } from '@/shared/ui';
import { useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { productCategoriesSource, useProductCategoriesQuery } from '../api/productsApi';
import { NAME_MAX, catalogDuplicateSchema } from '../schemas';
import { productCategoryName, systemLabelClash } from '../systemLabels';
import type { ProductCategory } from '../types';
import { isUniqueClash } from '../uniqueClash';
import { CatalogFormModal } from './CatalogFormModal';

const NAME_MIN = 2;

type ProductCategoryFormDialogProps = {
  row: ProductCategory | null;
  onClose: () => void;
  /**
   * The category the save ended on: an existing one a create picked (Q345 b), or the renamed one. False: no chip shows
   * that category (a base one no product uses), nothing was picked.
   */
  onPicked?: (category: ProductCategory) => boolean;
};

/**
 * «Məhsul kateqoriyası» / «Redaktə — Məhsul kateqoriyası» (P:16345, P:16360, P:16473, P:16576-16577): one field, trimmed
 * ≥ 2 (P:16430), the 420 card, no «Sil» (the chip × deletes). A new category belongs to the selected orchard (openapi
 * `CreateProductCategoryRequestDTO`, owner Q223 b). A name the orchard already has returns that category (openapi,
 * resolved Q345 b): the modal closes, its chip is picked, «{ad} artıq var — o seçildi»; a typed system label («Meyvə»)
 * is the same pick without a request (Q498 a, the backend compares the English name only). A rename is not in the
 * backend yet (BR-33): the app sends it, a 404 is the error toast; the mock still refuses a taken name (409 DUPLICATE),
 * kept on the field (Q215 a).
 */
export function ProductCategoryFormDialog({
  row,
  onClose,
  onPicked,
}: ProductCategoryFormDialogProps) {
  const { t } = useTranslation();
  const { farmId } = useSelectedFarm();
  const categories = useProductCategoriesQuery(row?.farmId ?? farmId);
  const create = useCreateCatalogRow(productCategoriesSource);
  const update = useUpdateCatalogRow(productCategoriesSource);
  const [name, setName] = useState(row?.name ?? '');
  const [nameError, setNameError] = useState<string>();
  const dirty = useChanged(name.trim());
  const label = (item: ProductCategory) => productCategoryName(item, t);

  const picked = (existing: ProductCategory) => {
    // No chip to pick (gate BG1a G-9): the prototype's own toast, the list stays as it is (P:16576).
    const isPicked = onPicked?.(existing) !== false;
    toast.success(
      t(
        isPicked
          ? 'registry.catalog.prodcat.existingPicked'
          : 'registry.catalog.prodcat.existingNoChip',
        { name: label(existing) },
      ),
    );
    onClose();
  };

  // A name clash is the catalogues' 422 `3.10.5-unique` (FF-b-1); without `details` the typed name.
  const handleError = (error: unknown) => {
    if (!isUniqueClash(error)) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    const existing = catalogDuplicateSchema.safeParse(error.details).data?.existing;
    setNameError(t('registry.catalog.renameDuplicate', { name: existing?.name ?? name.trim() }));
  };

  const submit = () => {
    const typed = name.trim();
    const system = systemLabelClash(categories.data ?? [], typed, label);
    if (row) {
      if (system) {
        setNameError(t('registry.catalog.renameDuplicate', { name: label(system) }));
        return;
      }
      return update.mutateAsync(
        { id: row.id, body: { name: typed, updatedAt: row.updatedAt } },
        {
          onSuccess: (saved) => {
            toast.success(t('registry.toast.updated', { name: saved.name }));
            onPicked?.(saved);
            onClose();
          },
          onError: handleError,
        },
      );
    }
    if (system) {
      picked(system);
      return;
    }
    if (!farmId) return;
    const known = new Set(categories.data?.map((item) => item.id));
    return create.mutateAsync(
      { farmId, name: typed },
      {
        onSuccess: (saved) => {
          if (known.has(saved.id)) {
            picked(saved);
            return;
          }
          toast.success(t('registry.catalog.saved'));
          onClose();
        },
        onError: handleError,
      },
    );
  };

  return (
    <CatalogFormModal
      title={t(row ? 'registry.catalog.editTitle.prodcat' : 'registry.catalog.newTitle.prodcat')}
      isEdit={row !== null}
      canSave={name.trim().length >= NAME_MIN && (row !== null || farmId !== null)}
      onSubmit={submit}
      onClose={onClose}
      width="compact"
      dirty={dirty}
    >
      <Field label={t('registry.catalog.products.form.name')} required error={nameError}>
        {(control) => (
          <Input
            {...control}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setNameError(undefined);
            }}
            maxLength={NAME_MAX}
            placeholder={t('registry.catalog.prodcat.namePlaceholder')}
          />
        )}
      </Field>
    </CatalogFormModal>
  );
}
