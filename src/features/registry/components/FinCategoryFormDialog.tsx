import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { useChanged } from '@/shared/lib/useChanged';
import { Field, Input, Select, toast } from '@/shared/ui';
import { useCatalogListQuery, useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { finCategoriesSource } from '../api/finCategoriesApi';
import { finCategoryDuplicateSchema, NAME_MAX } from '../schemas';
import { finCategoryName, systemLabelClash } from '../systemLabels';
import type { FinCategoryKind, FinCategoryRow } from '../types';
import { CatalogFormModal } from './CatalogFormModal';
import { isUniqueClash } from '../uniqueClash';
import { useSimilarNames } from '../api/useSimilarNames';
import { SimilarNameNote } from './SimilarNameNote';

const NAME_MIN = 2;
/** The `fincat` Tip select order (P:16346): Xərc first, the default. */
const KINDS: readonly FinCategoryKind[] = ['EXPENSE', 'INCOME', 'CAPEX'];

type FinCategoryFormDialogProps = {
  row: FinCategoryRow | null;
  onClose: () => void;
  onDelete?: (row: FinCategoryRow) => void;
  /**
   * From a finance drawer: the tip is fixed, no Tip field (`xcat` / `srcat`, P:16348-16349; the Gəlir drawer's `fincat`
   * too, owner Q267 a), the row goes to the drawer's orchard (Q266 a) and its id back to the picker.
   */
  drawer?: { kind: FinCategoryKind; farmId: string; onSaved: (id: string) => void };
};

/**
 * «Yeni maliyyə kateqoriyası» (`fincat`, Tip + Ad, P:16346), «Yeni xərc / sərmayə kateqoriyası» (`xcat` / `srcat`, Ad
 * only) and «Redaktə — … kateqoriyası» (Ad only, the title of the row's tip, P:16358-16360; a Gəlir row's rename is
 * saved, owner Q261 a): trimmed name ≥ 2 (P:16430). The backend refuses a folded name of any tip of the orchard (vault
 * 3.10-registry.md:93, Q264 a): the field error ««{typed}» ({tip}) artıq var.» (P:16573) or the rename text (P:16452);
 * from an Xərc / Sərmayə drawer a picker's own row is picked with the toast instead (P:16533-16535).
 */
export function FinCategoryFormDialog({
  row,
  onClose,
  onDelete,
  drawer,
}: FinCategoryFormDialogProps) {
  const { t } = useTranslation();
  const selected = useSelectedFarm();
  const farmId = drawer?.farmId ?? selected.farmId;
  const create = useCreateCatalogRow(finCategoriesSource);
  const update = useUpdateCatalogRow(finCategoriesSource);
  const [kind, setKind] = useState<FinCategoryKind>(
    (row?.type as FinCategoryKind | undefined) ?? drawer?.kind ?? 'EXPENSE',
  );
  const [name, setName] = useState(row?.name ?? '');
  // The orchard's rows: a typed base row's label is refused here (owner Q498 a, until AN-285).
  const rows = useCatalogListQuery(finCategoriesSource, row?.farmId ?? farmId);
  const similar = useSimilarNames(
    '/fin-categories',
    row?.farmId ?? farmId,
    name,
    row?.id,
    (item) => finCategoryName(item, t),
    rows.data,
  );
  const [nameError, setNameError] = useState<string>();
  const dirty = useChanged(kind, name.trim());
  const hasKindField = row === null && drawer === undefined;
  const canSave = name.trim().length >= NAME_MIN && (row !== null || farmId !== null);
  // The `fincat` title for the registry add and the Gəlir drawer (P:15526); `xcat` / `srcat` by their tip.
  const title = row
    ? t(`registry.catalog.categories.editTitle.${row.type}`)
    : drawer && drawer.kind !== 'INCOME'
      ? t(`registry.catalog.categories.newTitle.${drawer.kind}`)
      : t('registry.catalog.newTitle.categories');
  // `srcat`'s own placeholder for a Sərmayə tip without the Tip field (P:16349); `fincat` / `xcat` «məs. Sığorta».
  const placeholderKind = !hasKindField && kind === 'CAPEX' ? 'CAPEX' : 'EXPENSE';

  const handleError = (typed: string) => (error: unknown) => {
    const duplicate = isUniqueClash(error)
      ? finCategoryDuplicateSchema.safeParse(error.details).data
      : undefined;
    if (!duplicate) {
      // The backend names no row yet (BR-26): the field names the typed text.
      if (isUniqueClash(error))
        setNameError(t('registry.catalog.categories.taken', { name: typed }));
      else toast.error(t(errorMessageKey(error)));
      return;
    }
    onDuplicate(duplicate.existing, typed);
  };

  /** A name the orchard has: the rename text, the drawer's pick (P:16533-16535), or the field naming the tip. */
  const onDuplicate = (
    existing: { id: string; name: string; kind: string; active: boolean },
    typed: string,
  ) => {
    if (row) {
      setNameError(t('registry.catalog.renameDuplicate', { name: existing.name }));
      return;
    }
    // `xcat` / `srcat`: the existing row of the picker is chosen (P:16533-16535) while the picker lists it.
    if (drawer && drawer.kind !== 'INCOME' && existing.kind === drawer.kind && existing.active) {
      toast.error(t('registry.catalog.categories.drawerDuplicate', { name: existing.name }));
      drawer.onSaved(existing.id);
      onClose();
      return;
    }
    const tip = existing.kind;
    setNameError(
      t('registry.catalog.categories.duplicate', {
        name: typed,
        kind:
          tip === 'INCOME' || tip === 'EXPENSE' || tip === 'CAPEX'
            ? t(`registry.catalog.categories.kind.${tip}`)
            : existing.kind,
      }),
    );
  };

  const submit = () => {
    const typed = name.trim();
    // A base row's label is the same name (owner Q498 a, until AN-285): answered as the backend's duplicate.
    const clash = systemLabelClash(rows.data ?? [], typed, (item) => finCategoryName(item, t));
    if (clash) {
      const { id, active, type } = clash;
      onDuplicate({ id, active, kind: type, name: finCategoryName(clash, t) }, typed);
      return;
    }
    if (row) {
      return update.mutateAsync(
        { id: row.id, body: { name: typed, updatedAt: row.updatedAt } },
        {
          // «{name} yeniləndi» also for an unchanged save (P:16495-16496).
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
      { farmId, type: kind, name: typed },
      {
        // A catalogue create toasts «Yadda saxlanıldı» (P:7596; owner Q203 a).
        onSuccess: (saved) => {
          toast.success(t('registry.catalog.saved'));
          drawer?.onSaved(saved.id);
          onClose();
        },
        onError: handleError(typed),
      },
    );
  };

  return (
    <CatalogFormModal
      title={title}
      isEdit={row !== null}
      canSave={canSave}
      onSubmit={submit}
      onClose={onClose}
      onDelete={row && onDelete ? () => onDelete(row) : undefined}
      width={hasKindField ? 'wide' : 'compact'}
      dirty={dirty}
    >
      {hasKindField && (
        <Field label={t('registry.catalog.categories.columns.kind')} required>
          {(control) => (
            <Select
              {...control}
              value={kind}
              onChange={(event) => {
                setKind(event.target.value as FinCategoryKind);
                setNameError(undefined);
              }}
            >
              {KINDS.map((item) => (
                <option key={item} value={item}>
                  {t(`registry.catalog.categories.kind.${item}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}
      <Field label={t('registry.catalog.categories.form.name')} required error={nameError}>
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
              placeholder={t(`registry.catalog.categories.form.placeholder.${placeholderKind}`)}
            />
            <SimilarNameNote names={similar} />
          </>
        )}
      </Field>
    </CatalogFormModal>
  );
}
