import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { useChanged } from '@/shared/lib/useChanged';
import { Field, Input, Select, toast } from '@/shared/ui';
import { useCatalogListQuery, useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import {
  productCategoriesSource,
  productsSource,
  useProductCategoriesQuery,
} from '../api/productsApi';
import { unitsSource } from '../api/unitsApi';
import { NAME_MAX, catalogDuplicateSchema } from '../schemas';
import { productCategoryName, productName, systemLabelClash, unitOption } from '../systemLabels';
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
 * category select of the orchard (default the first option «Meyvə», owner Q223 b) with «+ Yeni kateqoriya…» and its
 * green input (trimmed ≥ 2, P:16426), the unit select of «Vahidlər» with «—» for none (resolved Q224 b). Body: openapi
 * `CreateProductRequestDTO` / `UpdateProductRequestDTO` (BW8b2); an edit sends only what changed. A typed new category
 * is its own POST first (B2-15; a known name returns that row, Q345 b), so a refused product leaves it (B2-16); only a
 * created one is toasted (P:16582). The backend refuses a folded name of any product of the orchard (422 rule
 * 3.10.5-unique; Q216 a, Q219 a, Q220 a): the modal stays with the field error (Q215 a); a typed system label («Alma»)
 * is refused by the app itself (Q498 a, until AN-285).
 */
export function ProductFormDialog({ row, onClose, onDelete }: ProductFormDialogProps) {
  const { t } = useTranslation();
  const selected = useSelectedFarm().farmId;
  const farmId = row?.farmId ?? selected;
  const categories = useProductCategoriesQuery(farmId);
  const products = useCatalogListQuery(productsSource, farmId);
  const units = useCatalogListQuery(unitsSource, null);
  const createCategory = useCreateCatalogRow(productCategoriesSource);
  const create = useCreateCatalogRow(productsSource);
  const update = useUpdateCatalogRow(productsSource);
  const [name, setName] = useState(row?.name ?? '');
  const similar = useSimilarNames('/products', farmId, name, row?.id, (item) =>
    productName(item, t),
  );
  const [choice, setChoice] = useState(row?.categoryId ?? '');
  const [fresh, setFresh] = useState('');
  const [unitId, setUnitId] = useState(row?.unitId ?? '');
  const [nameError, setNameError] = useState<string>();
  const dirty = useChanged(name.trim(), choice, fresh.trim(), unitId);
  const options = categories.data ?? [];
  const category = choice || options[0]?.id || '';
  const isNew = category === NEW;
  // The active units, and the edited row's own even when it is switched off.
  const unitOptions = (units.data ?? []).filter((unit) => unit.active || unit.id === row?.unitId);
  const canSave =
    name.trim().length >= NAME_MIN &&
    category !== '' &&
    (!isNew || fresh.trim().length >= NAME_MIN) &&
    farmId !== null;

  const duplicate = (typed: string, active = true) =>
    row
      ? t('registry.catalog.renameDuplicate', { name: typed })
      : t(
          active ? 'registry.catalog.products.duplicate' : 'registry.catalog.products.duplicateOff',
          { name: typed },
        );

  const handleError = (typed: string) => (error: unknown) => {
    if (!isUniqueClash(error)) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    // The backend sends no `details` yet (BR-26): the typed name; the mock's `existing` names the switched-off case.
    const existing = catalogDuplicateSchema.safeParse(error.details).data?.existing;
    setNameError(duplicate(row ? (existing?.name ?? typed) : typed, existing?.active !== false));
  };

  /** The category id of the save: the picked one, or the typed new one (a known label or name, else a POST). */
  const categoryIdOf = async (orchard: string, typed: string) => {
    if (!isNew) return category;
    const label = (item: (typeof options)[number]) => productCategoryName(item, t);
    const system = systemLabelClash(options, typed, label);
    if (system) return system.id;
    const saved = await createCategory.mutateAsync({ farmId: orchard, name: typed });
    // «Kateqoriya əlavə olundu: {name}» only for a category the list did not hold (P:16582), before «Yadda saxlanıldı».
    if (!options.some((item) => item.id === saved.id)) {
      toast.success(t('registry.catalog.products.categoryAdded', { name: label(saved) }));
    }
    return saved.id;
  };

  const submit = async () => {
    const typed = name.trim();
    if (!farmId) return;
    const system = systemLabelClash(products.data ?? [], typed, (item) => productName(item, t));
    if (system) {
      // A create names the typed text (P:16578), a rename the existing row (Q219 a), as the backend's answer.
      setNameError(duplicate(row ? productName(system, t) : typed));
      return;
    }
    let categoryId: string;
    try {
      categoryId = await categoryIdOf(farmId, fresh.trim());
    } catch (error) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    const unit = unitId || null;
    if (row) {
      const changed = {
        ...(typed === row.name ? {} : { name: typed }),
        ...(categoryId === row.categoryId ? {} : { categoryId }),
        ...(unit === row.unitId ? {} : { unitId: unit }),
      };
      return update.mutateAsync(
        { id: row.id, body: { ...changed, updatedAt: row.updatedAt } },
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
    return create.mutateAsync(
      { farmId, name: typed, categoryId, unitId: unit },
      {
        // A catalogue create toasts «Yadda saxlanıldı» (P:7596, P:16442; owner Q203 a).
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
      title={t(row ? 'registry.catalog.editTitle.products' : 'registry.catalog.newTitle.products')}
      isEdit={row !== null}
      canSave={canSave}
      onSubmit={submit}
      onClose={onClose}
      onDelete={row && onDelete ? () => onDelete(row) : undefined}
      dirty={dirty}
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
                  {productCategoryName(item, t)}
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
          <Select
            {...control}
            value={unitId}
            onChange={(event) => setUnitId(event.target.value)}
            disabled={units.isPending}
          >
            <option value="">—</option>
            {unitOptions.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unitOption(unit, t)}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </CatalogFormModal>
  );
}
