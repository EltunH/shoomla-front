import { Lock } from 'lucide-react';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { errorMessageKey } from '@/shared/api';
import { useChanged } from '@/shared/lib/useChanged';
import { Field, Input, Select, toast } from '@/shared/ui';
import { useCatalogListQuery, useCreateCatalogRow, useUpdateCatalogRow } from '../api/catalogApi';
import { productsSource } from '../api/productsApi';
import { productName, systemLabelClash, varietyChipName, varietyName } from '../systemLabels';
import { varietiesSource } from '../api/varietiesApi';
import { NAME_MAX } from '../schemas';
import type { VarietyRow } from '../types';
import { CatalogFormModal } from './CatalogFormModal';
import { isUniqueClash } from '../uniqueClash';
import { useSimilarNames } from '../api/useSimilarNames';
import { SimilarNameNote } from './SimilarNameNote';

const NAME_MIN = 2;
/** openapi `storageMonthsMin` / `Max`: smallint, 0 or more. */
const MONTHS_MAX = 32767;
const RIPENINGS = ['SUMMER', 'LATE_SUMMER', 'AUTUMN'] as const;
type Ripening = (typeof RIPENINGS)[number];
type StorageErrors = { min?: string; max?: string };

const monthsText = (value: number | null | undefined) => (value == null ? '' : String(value));

type VarietyFormDialogProps = {
  row: VarietyRow | null;
  onClose: () => void;
  onDelete?: (row: VarietyRow) => void;
};

/**
 * «Yeni sort» / «Redaktə — sort» (P:16356, P:16360, P:16398, P:16511-16519, P:16599-16607) on openapi `/v1/varieties`
 * (BW8b3). A new or a user sort: name (trimmed ≥ 2, P:16430), the orchard's live products (default the first, P:7959),
 * the season and the storage months (resolved Q234 b: both ends or neither, whole, low <= high, rule 3.10.5-storage).
 * A base sort: the lock box (P:4234, P:17138) and the season / storage only (the backend refuses its name and product,
 * 3.10.5-system); an empty value clears it; no «Sil». A name the product already has is the backend's 422
 * 3.10.5-unique (no details yet, BR-26: the field names the typed text); a base sort's label is refused here (owner
 * Q498 a, until AN-285). No «({product})» suffix (owner Q232 b).
 */
export function VarietyFormDialog({ row, onClose, onDelete }: VarietyFormDialogProps) {
  const { t } = useTranslation();
  const { farmId } = useSelectedFarm();
  const products = useCatalogListQuery(productsSource, farmId);
  const varieties = useCatalogListQuery(varietiesSource, farmId);
  const create = useCreateCatalogRow(varietiesSource);
  const update = useUpdateCatalogRow(varietiesSource);
  const isBase = row?.systemKey != null;
  const [name, setName] = useState(row?.name ?? '');
  const similar = useSimilarNames(
    '/varieties',
    farmId,
    name,
    row?.id,
    (item) => varietyName(item, t),
    varieties.data,
  );
  const [choice, setChoice] = useState(row?.productId ?? '');
  const [ripening, setRipening] = useState<Ripening | ''>(row?.ripening ?? '');
  const [low, setLow] = useState(monthsText(row?.storageMonthsMin));
  const [high, setHigh] = useState(monthsText(row?.storageMonthsMax));
  const [nameError, setNameError] = useState<string>();
  const [storageErrors, setStorageErrors] = useState<StorageErrors>({});
  const dirty = useChanged(name.trim(), choice, ripening, low.trim(), high.trim());
  // Switched-off products leave the select (P:7959); an edited sort keeps its own product.
  const options = (products.data ?? []).filter(
    (product) => product.active || product.id === row?.productId,
  );
  const productId = choice || options[0]?.id || '';
  const canSave = isBase || (name.trim().length >= NAME_MIN && productId !== '' && farmId !== null);

  /** The two months, or the field errors (no request while any is shown). */
  const readStorage = () => {
    const whole = (text: string) =>
      /^\d+$/.test(text.trim()) && Number(text) <= MONTHS_MAX ? Number(text) : undefined;
    const [lowText, highText] = [low.trim(), high.trim()];
    const errors: StorageErrors = {};
    const wholeError = t('registry.catalog.varieties.form.storageWhole');
    if (lowText && whole(lowText) === undefined) errors.min = wholeError;
    if (highText && whole(highText) === undefined) errors.max = wholeError;
    if (!errors.min && !errors.max) {
      const bothError = t('registry.catalog.varieties.form.storageBoth');
      if (lowText && !highText) errors.max = bothError;
      else if (!lowText && highText) errors.min = bothError;
      else if (lowText && Number(lowText) > Number(highText))
        errors.max = t('registry.catalog.varieties.form.storageOrder');
    }
    setStorageErrors(errors);
    if (errors.min || errors.max) return null;
    return {
      ripening: ripening || null,
      storageMonthsMin: lowText ? Number(lowText) : null,
      storageMonthsMax: highText ? Number(highText) : null,
    };
  };

  /** The field error of a name the product already has: the typed text (the backend names no row yet, BR-26). */
  const taken = (typed: string) =>
    t(row ? 'registry.catalog.renameDuplicate' : 'registry.catalog.varieties.duplicate', {
      name: typed,
    });

  const handleError = (typed: string) => (error: unknown) => {
    if (!isUniqueClash(error)) {
      toast.error(t(errorMessageKey(error)));
      return;
    }
    setNameError(taken(typed));
  };

  const submit = () => {
    const values = readStorage();
    if (!values) return;
    const typed = name.trim();
    if (!isBase) {
      const sameProduct = (varieties.data ?? []).filter((item) => item.productId === productId);
      const clash =
        systemLabelClash(sameProduct, typed, (item) => varietyName(item, t)) ??
        systemLabelClash(sameProduct, typed, (item) => varietyChipName(item, t));
      if (clash && clash.id !== row?.id) {
        setNameError(taken(typed));
        return;
      }
    }
    if (row) {
      const fields = isBase ? values : { name: typed, productId, ...values };
      return update.mutateAsync(
        { id: row.id, body: { ...fields, updatedAt: row.updatedAt } },
        {
          // «{name} yeniləndi» also for an unchanged save (P:16518).
          onSuccess: (saved) => {
            toast.success(t('registry.toast.updated', { name: varietyName(saved, t) }));
            onClose();
          },
          onError: handleError(typed),
        },
      );
    }
    if (!farmId) return;
    return create.mutateAsync(
      { farmId, productId, name: typed, ...values },
      {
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
      title={t(
        row ? 'registry.catalog.editTitle.varieties' : 'registry.catalog.newTitle.varieties',
      )}
      isEdit={row !== null}
      canSave={canSave}
      onSubmit={submit}
      onClose={onClose}
      onDelete={row && !isBase && onDelete ? () => onDelete(row) : undefined}
      dirty={dirty}
    >
      {row && isBase ? (
        // Lock box (P:4234): #f8fafc, border #e2e8f0, radius 9, padding 9px 12px; lock 13 #64748b; 12px #475569.
        <div className="flex items-start gap-2 rounded-control border border-border bg-canvas px-3 py-[9px]">
          <Lock aria-hidden className="mt-0.5 size-[13px] shrink-0 text-muted" />
          <span className="text-[12px] leading-normal text-ink-3">
            <Trans
              i18nKey="registry.catalog.varieties.lock"
              values={{
                name: varietyName(row, t),
                product: row.product ? productName(row.product, t) : '—',
              }}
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
          <Select
            {...control}
            value={ripening}
            onChange={(event) => setRipening(event.target.value as Ripening | '')}
          >
            <option value="">—</option>
            {RIPENINGS.map((item) => (
              <option key={item} value={item}>
                {t(`registry.catalog.varieties.ripening.${item}`)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label={t('registry.catalog.varieties.form.storageMin')}
          showOptional
          error={storageErrors.min}
        >
          {(control) => (
            <Input
              {...control}
              value={low}
              inputMode="numeric"
              onChange={(event) => {
                setLow(event.target.value);
                setStorageErrors({});
              }}
            />
          )}
        </Field>
        <Field
          label={t('registry.catalog.varieties.form.storageMax')}
          showOptional
          error={storageErrors.max}
        >
          {(control) => (
            <Input
              {...control}
              value={high}
              inputMode="numeric"
              onChange={(event) => {
                setHigh(event.target.value);
                setStorageErrors({});
              }}
            />
          )}
        </Field>
      </div>
    </CatalogFormModal>
  );
}
