import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { Field, Input, Select, toast } from '@/shared/ui';
import { useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { productsSource, useProductCategoriesQuery } from '../api/productsApi';
import { NAME_MAX, catalogDuplicateSchema } from '../schemas';
import type { ProductRow } from '../types';
import { CatalogFormModal } from './CatalogFormModal';
import { isUniqueClash } from '../uniqueClash';
import { useSimilarNames } from '../api/useSimilarNames';
import { SimilarNameNote } from './SimilarNameNote';

const NAME_MIN = 2;
/** The select's «+ Yeni kateqoriya əlavə et» option (P:16415). */
const NEW = '__new';

type ProductFormDialogProps = {
  row: ProductRow | null;
  onClose: () => void;
  onDelete?: (row: ProductRow) => void;
};

/**
 * «Yeni məhsul» / «Redaktə — məhsul» (P:16342, P:16360, P:16474-16477, P:16576-16584): name (trimmed ≥ 2, P:16430), the
 * category select (default the first option «Meyvə») with «+ Yeni kateqoriya…» and its green input (trimmed ≥ 2,
 * P:16426), the free unit text (owner Q224 a, planned). A new product belongs to the chosen orchard. The backend refuses
 * a folded name of any product of the orchard, on or off, or of a base product (409 DUPLICATE, AN-214; Q216 a, Q219 a,
 * Q220 a, planned): the modal stays with the field error (Q215 a); it matches a typed category by the folded name or
 * creates it (Q218 a), and only a created one is toasted (P:16582).
 */
export function ProductFormDialog({ row, onClose, onDelete }: ProductFormDialogProps) {
  const { t } = useTranslation();
  const { farmId } = useSelectedFarm();
  const categories = useProductCategoriesQuery();
  const create = useCreateCatalogRow(productsSource);
  const update = useUpdateCatalogRow(productsSource);
  const [name, setName] = useState(row?.name ?? '');
  const similar = useSimilarNames('/products', farmId, name, row?.id);
  const [choice, setChoice] = useState(row?.category.id ?? '');
  const [fresh, setFresh] = useState('');
  const [unit, setUnit] = useState(row?.unit ?? '');
  const [nameError, setNameError] = useState<string>();
  const options = categories.data ?? [];
  const category = choice || options[0]?.id || '';
  const isNew = category === NEW;
  const canSave =
    name.trim().length >= NAME_MIN &&
    category !== '' &&
    (!isNew || fresh.trim().length >= NAME_MIN) &&
    (row !== null || farmId !== null);

  const handleError = (typed: string) => (error: unknown) => {
    const existing = isUniqueClash(error)
      ? catalogDuplicateSchema.safeParse(error.details).data?.existing
      : undefined;
    if (!existing) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    // A create names the typed text (P:16578); a rename the existing row, as on the other tabs (Q219 a).
    setNameError(
      row
        ? t('registry.catalog.renameDuplicate', { name: existing.name })
        : t(
            existing.active
              ? 'registry.catalog.products.duplicate'
              : 'registry.catalog.products.duplicateOff',
            { name: typed },
          ),
    );
  };

  // «Kateqoriya əlavə olundu: {name}» only for a category the list did not hold (P:16582), before «Yadda saxlanıldı».
  const toastCreatedCategory = (saved: ProductRow) => {
    if (isNew && !options.some((item) => item.id === saved.category.id)) {
      toast.success(t('registry.catalog.products.categoryAdded', { name: saved.category.name }));
    }
  };

  const submit = () => {
    const typed = name.trim();
    const fields = {
      name: typed,
      categoryId: isNew ? null : category,
      newCategory: isNew ? fresh.trim() : null,
      unit: unit.trim() || null,
    };
    if (row) {
      return update.mutateAsync(
        { id: row.id, body: { ...fields, updatedAt: row.updatedAt } },
        {
          // «{name} yeniləndi» also for an unchanged save (P:16450).
          onSuccess: (saved) => {
            toastCreatedCategory(saved);
            toast.success(t('registry.toast.updated', { name: saved.name }));
            onClose();
          },
          onError: handleError(typed),
        },
      );
    }
    if (!farmId) return;
    return create.mutateAsync(
      { farmId, ...fields },
      {
        // A catalogue create toasts «Yadda saxlanıldı» (P:7596, P:16442; owner Q203 a, planned).
        onSuccess: (saved) => {
          toastCreatedCategory(saved);
          toast.success(t('registry.catalog.saved'));
          onClose();
        },
        onError: handleError(typed),
      },
    );
  };

  return (
    <CatalogFormModal
      title={t(row ? 'registry.catalog.editTitle.products' : 'registry.catalog.newTitle.products')}
      isEdit={row !== null}
      canSave={canSave}
      onSubmit={submit}
      onClose={onClose}
      onDelete={row && onDelete ? () => onDelete(row) : undefined}
    >
      <Field label={t('registry.catalog.products.form.name')} required error={nameError}>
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
              placeholder={t('registry.catalog.products.form.namePlaceholder')}
            />
            <SimilarNameNote names={similar} />
          </>
        )}
      </Field>
      <Field label={t('registry.catalog.products.columns.category')} required>
        {(control) => (
          <div>
            <Select
              {...control}
              value={category}
              onChange={(event) => setChoice(event.target.value)}
              disabled={categories.isPending}
            >
              {options.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
              <option value={NEW}>{t('registry.catalog.products.form.newCategoryOption')}</option>
            </Select>
            {isNew && (
              // The green input under the select (P:4245): border #86efac, #f0fdf4, radius 10, 13px, mt 8.
              <Input
                value={fresh}
                onChange={(event) => setFresh(event.target.value)}
                maxLength={NAME_MAX}
                aria-label={t('registry.catalog.products.form.newCategoryPlaceholder')}
                placeholder={t('registry.catalog.products.form.newCategoryPlaceholder')}
                className="mt-2 min-h-10 border-brand-300 bg-brand-50 text-[13px]"
              />
            )}
          </div>
        )}
      </Field>
      <Field label={t('registry.catalog.products.columns.unit')} showOptional>
        {(control) => (
          <Input
            {...control}
            value={unit}
            onChange={(event) => setUnit(event.target.value)}
            placeholder={t('registry.catalog.products.form.unitPlaceholder')}
          />
        )}
      </Field>
    </CatalogFormModal>
  );
}
