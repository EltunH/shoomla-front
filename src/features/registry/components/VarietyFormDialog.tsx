import { Lock } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { Field, Input, Select, toast } from '@/shared/ui';
import { useCatalogListQuery, useUpdateCatalogRow } from '../api/catalogApi';
import { productsSource } from '../api/productsApi';
import { productName } from '../systemLabels';
import { useCreateVariety, varietiesSource } from '../api/varietiesApi';
import { NAME_MAX, varietyDuplicateSchema } from '../schemas';
import type { VarietyRow } from '../types';
import { CatalogFormModal } from './CatalogFormModal';
import { isUniqueClash } from '../uniqueClash';
import { useSimilarNames } from '../api/useSimilarNames';
import { SimilarNameNote } from './SimilarNameNote';

const NAME_MIN = 2;

type VarietyFormDialogProps = {
  row: VarietyRow | null;
  onClose: () => void;
  onDelete?: (row: VarietyRow) => void;
};

/**
 * «Yeni sort» / «Redaktə — sort» (P:16356, P:16360, P:16398, P:16511-16519, P:16599-16607). A new or a user sort: name
 * (trimmed ≥ 2, P:16430), the orchard's live products (default the first, P:7959), ripen and keep as free text (owner
 * Q234 a). A base sort: the lock box (P:4234, P:17138) and ripen / keep only, prefilled with this orchard's values; an
 * empty field goes back to the base default (Q229 a); no «Sil». The backend refuses a folded name of the product's
 * sorts (409 DUPLICATE, the field error, Q215 a, Q231 a) and saves a name of another product's sort as «{name}
 * ({product})» (Q232 a), which is toasted before «Yadda saxlanıldı» (P:16604-16605).
 */
export function VarietyFormDialog({ row, onClose, onDelete }: VarietyFormDialogProps) {
  const { t } = useTranslation();
  const { farmId } = useSelectedFarm();
  const products = useCatalogListQuery(productsSource, farmId);
  const create = useCreateVariety();
  const update = useUpdateCatalogRow(varietiesSource);
  const isBase = row?.systemKey != null;
  const [name, setName] = useState(row?.name ?? '');
  const similar = useSimilarNames('/varieties', farmId, name, row?.id);
  const [choice, setChoice] = useState(row?.product.id ?? '');
  const [ripen, setRipen] = useState(row?.ripen ?? '');
  const [keep, setKeep] = useState(row?.keep ?? '');
  const [nameError, setNameError] = useState<string>();
  // Switched-off products leave the select (P:7959); an edited sort keeps its own product.
  const options = (products.data ?? []).filter(
    (product) => product.active || product.id === row?.product.id,
  );
  const productId = choice || options[0]?.id || '';
  const canSave = isBase || (name.trim().length >= NAME_MIN && productId !== '' && farmId !== null);
  const texts = { ripen: ripen.trim() || null, keep: keep.trim() || null };

  const handleError = (error: unknown) => {
    const duplicate = isUniqueClash(error)
      ? varietyDuplicateSchema.safeParse(error.details).data
      : undefined;
    if (!duplicate) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    // A create names the tried name (suffixed when it was, P:16604); a rename the existing row (Q219 a, Q231 a).
    setNameError(
      row
        ? t('registry.catalog.renameDuplicate', { name: duplicate.existing.name })
        : t('registry.catalog.varieties.duplicate', { name: duplicate.attempted }),
    );
  };

  const submit = () => {
    if (row) {
      const fields = isBase ? texts : { name: name.trim(), productId, ...texts };
      return update.mutateAsync(
        { id: row.id, body: { ...fields, updatedAt: row.updatedAt } },
        {
          // «{name} yeniləndi» also for an unchanged save (P:16518).
          onSuccess: (saved) => {
            toast.success(t('registry.toast.updated', { name: saved.name }));
            onClose();
          },
          onError: handleError,
        },
      );
    }
    if (!farmId) return;
    return create.mutateAsync(
      { farmId, productId, name: name.trim(), ...texts },
      {
        onSuccess: (saved) => {
          if (saved.renamedFrom) {
            toast.success(
              t('registry.catalog.varieties.renamed', {
                name: saved.renamedFrom,
                final: saved.name,
              }),
            );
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
      title={t(
        row ? 'registry.catalog.editTitle.varieties' : 'registry.catalog.newTitle.varieties',
      )}
      isEdit={row !== null}
      canSave={canSave}
      onSubmit={submit}
      onClose={onClose}
      onDelete={row && !isBase && onDelete ? () => onDelete(row) : undefined}
    >
      {row && isBase ? (
        // Lock box (P:4234): #f8fafc, border #e2e8f0, radius 9, padding 9px 12px; lock 13 #64748b; 12px #475569.
        <div className="flex items-start gap-2 rounded-control border border-border bg-canvas px-3 py-[9px]">
          <Lock aria-hidden className="mt-0.5 size-[13px] shrink-0 text-muted" />
          <span className="text-[12px] leading-normal text-ink-3">
            <Trans
              i18nKey="registry.catalog.varieties.lock"
              values={{ name: row.name, product: row.product.name }}
              components={{ strong: <strong /> }}
            />
          </span>
        </div>
      ) : (
        <>
          <Field label={t('registry.catalog.varieties.form.name')} required error={nameError}>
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
                  placeholder={t('registry.catalog.varieties.form.namePlaceholder')}
                />
                <SimilarNameNote names={similar} />
              </>
            )}
          </Field>
          <Field label={t('registry.catalog.varieties.columns.product')} required>
            {(control) => (
              <Select
                {...control}
                value={productId}
                onChange={(event) => {
                  setChoice(event.target.value);
                  setNameError(undefined);
                }}
                disabled={products.isPending}
              >
                {options.map((product) => (
                  <option key={product.id} value={product.id}>
                    {productName(product, t)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </>
      )}
      <Field label={t('registry.catalog.varieties.columns.ripen')} showOptional>
        {(control) => (
          <Input
            {...control}
            value={ripen}
            onChange={(event) => setRipen(event.target.value)}
            placeholder={t('registry.catalog.varieties.form.ripenPlaceholder')}
          />
        )}
      </Field>
      <Field label={t('registry.catalog.varieties.columns.keep')} showOptional>
        {(control) => (
          <Input
            {...control}
            value={keep}
            onChange={(event) => setKeep(event.target.value)}
            placeholder={t('registry.catalog.varieties.form.keepPlaceholder')}
          />
        )}
      </Field>
    </CatalogFormModal>
  );
}
