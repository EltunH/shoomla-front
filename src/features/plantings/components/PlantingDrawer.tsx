import { zodResolver } from '@hookform/resolvers/zod';
import { NotebookPen, Plus, Sprout, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useSelectedFarm } from '@/features/farm-scope';
import { useParcelLabel, useProductName, useProductsQuery, type Parcel } from '@/features/land';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useFieldError } from '@/shared/i18n';
import { formatMetres, formatOrdinalAz } from '@/shared/lib/format';
import {
  Button,
  Callout,
  ComingSoon,
  Drawer,
  Field,
  FormSearchSelect,
  IconButton,
  Input,
  Select,
  toast,
} from '@/shared/ui';
import { useCreatePlantingMutation, useUpdatePlantingMutation } from '../api/usePlantingMutations';
import { usePlantingsQuery, useVarietiesQuery } from '../api/usePlantingQueries';
import { useActiveParcels } from '../hooks/useActiveParcels';
import { plantingFormSchema } from '../schemas';
import type { Planting, PlantingFields, PlantingFormValues } from '../types';

export type PlantingDrawerTarget =
  | { kind: 'create'; parcelId: string | null; pickFirstVariety: boolean }
  | { kind: 'edit'; planting: Planting };

type PlantingDrawerProps = {
  farmId: string;
  target: PlantingDrawerTarget;
  onClose: () => void;
};

const EMPTY_RANGE = { fromRow: '', toRow: '', treesPerRow: '' };

/** Business "today" for the date input default; the backend checks R-17 in the farm time zone. */
const todayIso = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

function toFormValues(
  target: PlantingDrawerTarget,
  parcelId: string,
  parcel: Parcel | undefined,
): PlantingFormValues {
  if (target.kind === 'edit') {
    const { planting } = target;
    return {
      parcelId: planting.parcelId,
      sectionIndex: planting.sectionIndex === null ? '' : String(planting.sectionIndex),
      productId: parcel?.productId ?? '',
      varietyId: planting.varietyId,
      ranges: planting.rowRanges.map((range) => ({
        fromRow: String(range.fromRow),
        toRow: String(range.toRow),
        treesPerRow: range.treesPerRow == null ? '' : String(range.treesPerRow),
      })),
      plantDate: planting.plantDate,
      treeAge: String(planting.treeAge),
      lifespanYears: planting.lifespanYears === null ? '' : String(planting.lifespanYears),
    };
  }
  return {
    parcelId,
    sectionIndex: '',
    productId: parcel?.productId ?? '',
    varietyId: '',
    ranges: [EMPTY_RANGE],
    plantDate: todayIso(),
    treeAge: '1',
    lifespanYears: '',
  };
}

function toFields(values: PlantingFormValues): PlantingFields {
  return {
    varietyId: values.varietyId,
    sectionIndex: values.sectionIndex === '' ? null : Number(values.sectionIndex),
    rowRanges: values.ranges.map((range) => ({
      fromRow: Number(range.fromRow),
      toRow: Number(range.toRow),
      treesPerRow: range.treesPerRow === '' ? null : Number(range.treesPerRow),
    })),
    plantDate: values.plantDate,
    treeAge: Number(values.treeAge),
    lifespanYears: values.lifespanYears === '' ? null : Number(values.lifespanYears),
  };
}

// Backend `details.field` -> drawer field, for 422s that are not one of the named rules below.
const FORM_FIELDS = new Set<string>([
  'parcelId',
  'sectionIndex',
  'varietyId',
  'plantDate',
  'treeAge',
  'lifespanYears',
]);
const isFormField = (field: string | undefined): field is keyof PlantingFormValues =>
  field !== undefined && FORM_FIELDS.has(field);

/** R-15 answer: details.rows + details.kind (casing differs between sources, PLANTINGS_SPEC 4.5). */
function overlapOf(error: unknown) {
  if (!isApiError(error) || error.code !== 'OVERLAP_CONFLICT') return null;
  const details = (error.details ?? {}) as { rows?: unknown; kind?: unknown };
  const rows = Array.isArray(details.rows) ? details.rows.join(', ') : '';
  const kind = typeof details.kind === 'string' ? details.kind.toUpperCase() : '';
  return { rows, isSame: kind === 'SAME' };
}

/**
 * Planting drawer F1 (PLANTINGS_SPEC 3.1), iteration 1: retro mode, one variety per save, no live calculation or
 * pre-save banners (the backend answers R-15 / R-17 after submit; the live panel waits for AN-26).
 */
export function PlantingDrawer({ farmId, target, onClose }: PlantingDrawerProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const { farm } = useSelectedFarm();
  const parcelLabel = useParcelLabel();
  const productName = useProductName(farmId);
  const { parcels } = useActiveParcels(farmId);
  const plantings = usePlantingsQuery(farmId);
  const products = useProductsQuery(farmId);
  const varieties = useVarietiesQuery(farmId);
  const create = useCreatePlantingMutation(farmId);
  const update = useUpdatePlantingMutation(farmId);
  // One idempotency key per drawer: a retried POST after a lost response does not create a second planting.
  const [clientUuid] = useState(() => crypto.randomUUID());
  const [formError, setFormError] = useState<string | null>(null);

  const isEdit = target.kind === 'edit';
  // A named parcel is never swapped for another one; only the header entry (no parcel) starts on the first.
  const initialParcelId =
    (isEdit ? target.planting.parcelId : target.parcelId) ?? parcels[0]?.id ?? '';
  const initialParcel = parcels.find((parcel) => parcel.id === initialParcelId);
  // Edit saves against the newest copy in the cache, so a retry after 409 STALE_UPDATE sends the fresh lock.
  const current = isEdit
    ? (plantings.data?.find((item) => item.id === target.planting.id) ?? target.planting)
    : null;

  const form = useForm<PlantingFormValues>({
    resolver: zodResolver(plantingFormSchema),
    values: toFormValues(target, initialParcelId, initialParcel),
    resetOptions: { keepDirtyValues: true },
  });
  const ranges = useFieldArray({ control: form.control, name: 'ranges' });
  const [parcelId, productId] = useWatch({
    control: form.control,
    name: ['parcelId', 'productId'],
  });
  const parcel = parcels.find((item) => item.id === parcelId);
  const productVarieties = (varieties.data ?? []).filter(
    (item) =>
      item.productId === productId &&
      (item.active || (isEdit && item.id === target.planting.varietyId)),
  );
  const firstVarietyId = productVarieties[0]?.id ?? '';
  // Land and row entry points preselect the first variety of the product (P:10592); the header leaves it empty.
  const pickFirst = target.kind === 'create' && target.pickFirstVariety;
  useEffect(() => {
    if (pickFirst && firstVarietyId && !form.getValues('varietyId')) {
      form.setValue('varietyId', firstVarietyId);
    }
  }, [pickFirst, firstVarietyId, form]);

  const isPending = create.isPending || update.isPending;
  const errors = form.formState.errors;

  const handleError = (error: unknown) => {
    const overlap = overlapOf(error);
    if (overlap) {
      setFormError(
        t(overlap.isSame ? 'plantings.drawer.errors.same' : 'plantings.drawer.errors.needCount', {
          rows: overlap.rows,
        }),
      );
      return;
    }
    if (isApiError(error) && error.code === 'VALIDATION') {
      if (error.rule === 'R-17') {
        form.setError('plantDate', { message: t('plantings.drawer.errors.futureDate') });
        return;
      }
      if (error.rule === 'R-15-clip') {
        setFormError(t('plantings.drawer.errors.clip'));
        return;
      }
      if (error.rule === '3.10.5-fk') {
        setFormError(t('plantings.drawer.errors.archived'));
        return;
      }
      if (error.field === 'rowRanges') {
        setFormError(t('plantings.drawer.errors.rows'));
        return;
      }
      if (isFormField(error.field)) {
        form.setError(error.field, { message: t(errorMessageKey(error)) });
        return;
      }
    }
    toast.error(t(errorMessageKey(error)));
  };

  const submit = form.handleSubmit((values) => {
    setFormError(null);
    const fields = toFields(values);
    if (current) {
      update.mutate(
        { planting: current, body: fields },
        {
          onSuccess: () => {
            toast.success(t('plantings.drawer.saved'));
            onClose();
          },
          onError: handleError,
        },
      );
      return;
    }
    create.mutate(
      { ...fields, clientUuid, parcelId: values.parcelId, mode: 'RETROSPECTIVE' },
      {
        onSuccess: () => {
          toast.success(t('plantings.drawer.created'));
          onClose();
        },
        onError: handleError,
      },
    );
  });

  const lifespanDefault = isEdit ? target.planting.lifespanDefault : null;
  const rowLengths = [...new Set(parcel?.rowGroups.map((group) => formatMetres(group.lengthCm)))];
  const parcelOptions = parcels.map((item) => ({
    value: item.id,
    label: t('plantings.drawer.parcelOption', {
      product: productName(item.productId),
      label: parcelLabel(item),
    }),
  }));

  return (
    <Drawer
      open
      onOpenChange={(open) => !open && onClose()}
      width="ml"
      title={t(isEdit ? 'plantings.drawer.editTitle' : 'plantings.drawer.newTitle')}
      description={t(isEdit ? 'plantings.drawer.editSubtitle' : 'plantings.drawer.newSubtitle')}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('common.actions.cancel')}
          </Button>
          <Button
            type="submit"
            form="planting-drawer"
            size="lg"
            disabled={isPending}
            aria-busy={isPending}
          >
            {t(isEdit ? 'plantings.drawer.save' : 'plantings.drawer.create')}
          </Button>
        </>
      }
    >
      <form
        id="planting-drawer"
        onSubmit={(event) => void submit(event)}
        noValidate
        className="flex flex-col gap-[14px]"
      >
        {!isEdit && (
          // Iteration 1 records existing orchards only; NEW (sapling stock out) waits for the stock read (8.2).
          <div className="flex gap-[10px]">
            <div className="min-w-0 flex-1 rounded-[11px] border-[1.5px] border-brand-600 bg-brand-50 px-[13px] py-[11px]">
              <p className="flex items-center gap-2 text-body font-bold text-brand-700">
                <NotebookPen aria-hidden className="size-[15px]" />
                {t('plantings.drawer.modeRetro')}
              </p>
              <p className="mt-1 text-[11.5px] leading-normal text-brand-800">
                {t('plantings.drawer.modeRetroText')}
              </p>
            </div>
            <ComingSoon className="min-w-0 flex-1 *:w-full">
              <button
                type="button"
                disabled
                className="rounded-[11px] border-[1.5px] border-border bg-surface px-[13px] py-[11px] text-start"
              >
                <span className="flex items-center gap-2 text-body font-bold text-ink-2">
                  <Sprout aria-hidden className="size-[15px]" />
                  {t('plantings.drawer.modeNew')}
                </span>
                <span className="mt-1 block text-[11.5px] leading-normal text-muted">
                  {t('plantings.drawer.modeNewText')}
                </span>
              </button>
            </ComingSoon>
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t('plantings.drawer.farm')} size="compact">
            {(control) => (
              <Select {...control} value={farmId} disabled onChange={() => undefined}>
                <option value={farmId}>{farm?.name ?? ''}</option>
              </Select>
            )}
          </Field>
          <Field
            label={t('plantings.drawer.parcel')}
            size="compact"
            required
            error={fieldError(errors.parcelId)}
          >
            {(control) => (
              // Search picker «kvartal axtar…» (selPlK, P:4917); the backend cannot move a planting to another parcel
              // (PP:47), so it is read-only on edit.
              <FormSearchSelect
                {...control}
                control={form.control}
                name="parcelId"
                disabled={isEdit}
                options={parcelOptions}
                onPicked={(value) => {
                  const next = parcels.find((item) => item.id === value);
                  form.setValue('sectionIndex', '');
                  if (next) form.setValue('productId', next.productId);
                  form.setValue('varietyId', '');
                }}
                placeholder={t('plantings.drawer.parcelPlaceholder')}
                emptyText={t('plantings.drawer.noMatch')}
              />
            )}
          </Field>
        </div>

        {parcel?.sectionLengthsCm && (
          <Field
            label={t('plantings.drawer.scope')}
            size="compact"
            hint={t('plantings.drawer.scopeHint')}
          >
            {(control) => (
              <Select {...control} {...form.register('sectionIndex')}>
                <option value="">{t('plantings.drawer.wholeRow')}</option>
                {parcel.sectionLengthsCm?.map((lengthCm, index) => (
                  <option key={index} value={String(index + 1)}>
                    {t('plantings.drawer.sectionOption', {
                      ordinal: formatOrdinalAz(index + 1),
                      n: index + 1,
                      length: formatMetres(lengthCm),
                    })}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t('plantings.drawer.product')} size="compact">
            {(control) => (
              // Search picker «məhsul axtar…» (selPlP, P:4927).
              <FormSearchSelect
                {...control}
                control={form.control}
                name="productId"
                options={(products.data ?? []).map((product) => ({
                  value: product.id,
                  label: product.name,
                }))}
                // Prototype: a new product resets the variety to its first one (P:13285).
                onPicked={() => form.setValue('varietyId', '')}
                placeholder={t('plantings.drawer.productPlaceholder')}
                emptyText={t('plantings.drawer.noMatch')}
              />
            )}
          </Field>
          <Field
            label={t('plantings.drawer.variety')}
            size="compact"
            required
            error={fieldError(errors.varietyId)}
          >
            {(control) => (
              // Search picker «sort axtar…» (selPlS, P:4928).
              <FormSearchSelect
                {...control}
                control={form.control}
                name="varietyId"
                options={productVarieties.map((item) => ({ value: item.id, label: item.name }))}
                placeholder={t('plantings.drawer.varietyPlaceholder')}
                emptyText={t('plantings.drawer.noMatch')}
              />
            )}
          </Field>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-label font-semibold text-ink-2">
            {parcel
              ? t('plantings.drawer.ranges', { count: parcel.rowCount })
              : t('plantings.card.rows')}
          </legend>
          <ul className="flex flex-col gap-2">
            {ranges.fields.map((item, index) => {
              const rangeErrors = errors.ranges?.[index];
              const message =
                fieldError(rangeErrors?.fromRow) ??
                fieldError(rangeErrors?.toRow) ??
                fieldError(rangeErrors?.treesPerRow);
              return (
                <li key={item.id}>
                  <div className="flex items-center gap-2">
                    <Input
                      {...form.register(`ranges.${index}.fromRow`)}
                      controlSize="compact"
                      inputMode="numeric"
                      placeholder={t('plantings.drawer.fromRow')}
                      aria-label={t('plantings.drawer.fromRow')}
                      aria-invalid={Boolean(rangeErrors?.fromRow)}
                      className="min-w-0 flex-1"
                    />
                    <span aria-hidden className="text-subtle">
                      —
                    </span>
                    <Input
                      {...form.register(`ranges.${index}.toRow`)}
                      controlSize="compact"
                      inputMode="numeric"
                      placeholder={t('plantings.drawer.toRow')}
                      aria-label={t('plantings.drawer.toRow')}
                      aria-invalid={Boolean(rangeErrors?.toRow)}
                      className="min-w-0 flex-1"
                    />
                    <span aria-hidden className="text-disabled">
                      ·
                    </span>
                    <Input
                      {...form.register(`ranges.${index}.treesPerRow`)}
                      controlSize="compact"
                      inputMode="numeric"
                      placeholder={`${t('plantings.drawer.treesPerRowPlaceholder')} —`}
                      aria-label={t('plantings.drawer.treesPerRow')}
                      title={t('plantings.drawer.treesPerRowHint')}
                      aria-invalid={Boolean(rangeErrors?.treesPerRow)}
                      className="min-w-0 flex-1 border-brand-200 bg-brand-50"
                    />
                    {ranges.fields.length > 1 && (
                      <IconButton
                        label={t('plantings.drawer.removeRange')}
                        icon={<Trash2 className="size-[15px]" />}
                        onClick={() => ranges.remove(index)}
                      />
                    )}
                  </div>
                  {message && (
                    <p role="alert" className="mt-1.5 text-label text-danger-strong">
                      {message}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => ranges.append(EMPTY_RANGE)}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-control border border-dashed border-disabled py-[9px] text-body font-semibold text-brand-700 hover:bg-canvas pointer-coarse:min-h-11"
          >
            <Plus aria-hidden className="size-[14px]" />
            {t('plantings.drawer.addRange')}
          </button>
          <p className="mt-2 text-[11.5px] leading-normal text-subtle">
            {t('plantings.drawer.rangesHelp')}
          </p>
        </fieldset>

        {formError && <Callout tone="danger">{formError}</Callout>}

        <div className="grid gap-3 md:grid-cols-2">
          <Field
            label={t('plantings.drawer.plantDate')}
            size="compact"
            required
            error={fieldError(errors.plantDate)}
          >
            {(control) => (
              <Input {...control} {...form.register('plantDate')} type="date" max={todayIso()} />
            )}
          </Field>
          <Field
            label={t('plantings.drawer.treeAge')}
            size="compact"
            error={fieldError(errors.treeAge)}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('treeAge')}
                inputMode="numeric"
                placeholder={t('plantings.drawer.treeAgePlaceholder')}
              />
            )}
          </Field>
        </div>
        <Field
          label={t('plantings.drawer.lifespan')}
          size="compact"
          error={fieldError(errors.lifespanYears)}
        >
          {(control) => (
            <Input
              {...control}
              {...form.register('lifespanYears')}
              inputMode="numeric"
              placeholder={
                lifespanDefault === null
                  ? t('plantings.drawer.lifespanPlaceholderNone')
                  : t('plantings.drawer.lifespanPlaceholder', {
                      count: lifespanDefault,
                      product: productName(productId),
                    })
              }
            />
          )}
        </Field>

        {parcel && (
          <div className="rounded-control border border-border bg-canvas px-3 py-[10px]">
            <p className="text-[11px] font-semibold text-subtle">
              {t('plantings.drawer.geometryTitle')}
            </p>
            <p className="mt-1 text-label text-ink-2 tnum">
              {t('plantings.drawer.geometry', {
                length: rowLengths.join(' / '),
                rowSpacing: formatMetres(parcel.rowSpacingCm),
                treeSpacing: formatMetres(parcel.treeSpacingCm),
              })}
            </p>
          </div>
        )}
      </form>
    </Drawer>
  );
}
