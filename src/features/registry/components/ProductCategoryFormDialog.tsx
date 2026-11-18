import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { Field, Input, toast } from '@/shared/ui';
import { useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { productCategoriesSource } from '../api/productsApi';
import { NAME_MAX, catalogDuplicateSchema } from '../schemas';
import type { ProductCategory } from '../types';
import { CatalogFormModal } from './CatalogFormModal';

const NAME_MIN = 2;

type ProductCategoryFormDialogProps = { row: ProductCategory | null; onClose: () => void };

/**
 * «Məhsul kateqoriyası» / «Redaktə — Məhsul kateqoriyası» (P:16345, P:16360, P:16473, P:16576-16577): one field, trimmed
 * ≥ 2 (P:16430), the 420 card, no «Sil» (the chip × deletes). The backend refuses a folded name of any category on a
 * create and a rename (409 DUPLICATE, AN-216; owner Q219 a, planned): the modal stays with the field error (Q215 a;
 * the prototype toasted and closed). A rename reaches every product of the category (Q223 a).
 */
export function ProductCategoryFormDialog({ row, onClose }: ProductCategoryFormDialogProps) {
  const { t } = useTranslation();
  const create = useCreateCatalogRow(productCategoriesSource);
  const update = useUpdateCatalogRow(productCategoriesSource);
  const [name, setName] = useState(row?.name ?? '');
  const [nameError, setNameError] = useState<string>();

  const handleError = (error: unknown) => {
    const existing =
      isApiError(error) && error.code === 'DUPLICATE'
        ? catalogDuplicateSchema.safeParse(error.details).data?.existing
        : undefined;
    if (!existing) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    setNameError(
      t(row ? 'registry.catalog.renameDuplicate' : 'registry.catalog.prodcat.duplicate', {
        name: existing.name,
      }),
    );
  };

  const submit = () => {
    const fields = { name: name.trim() };
    if (row) {
      return update.mutateAsync(
        { id: row.id, body: { ...fields, updatedAt: row.updatedAt } },
        {
          onSuccess: (saved) => {
            toast.success(t('registry.toast.updated', { name: saved.name }));
            onClose();
          },
          onError: handleError,
        },
      );
    }
    return create.mutateAsync(fields, {
      onSuccess: () => {
        toast.success(t('registry.catalog.saved'));
        onClose();
      },
      onError: handleError,
    });
  };

  return (
    <CatalogFormModal
      title={t(row ? 'registry.catalog.editTitle.prodcat' : 'registry.catalog.newTitle.prodcat')}
      isEdit={row !== null}
      canSave={name.trim().length >= NAME_MIN}
      onSubmit={submit}
      onClose={onClose}
      width="compact"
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
