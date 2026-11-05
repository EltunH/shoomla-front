import { zodResolver } from '@hookform/resolvers/zod';
import { NotebookPen, Plus, Sprout, Trash2 } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState, type ChangeEvent } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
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
import {
  useCreatePlantingMutation,
  useCreateVarietyMutation,
  useUpdatePlantingMutation,
} from '../api/usePlantingMutations';
import { usePlantingsQuery, useVarietiesQuery } from '../api/usePlantingQueries';
import { useActiveParcels } from '../hooks/useActiveParcels';
import { CUSTOM_VARIETY, plantingFormSchema } from '../schemas';
import { usePlantingDraftStore } from '../store/usePlantingDraftStore';
import type { Planting, PlantingFields, PlantingFormValues, Variety } from '../types';

export type PlantingDrawerTarget =
  /** `parcelId` null = the header «Yeni əkmə»; a parcel = the list, panel and land entries (P:16678, P:10747). */
  { kind: 'create'; parcelId: string | null } | { kind: 'edit'; planting: Planting };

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

/** A typed variety name matches a listed one the way the backend keeps names unique (QS-005). */
const sameName = (a: string, b: string) => a.toLocaleLowerCase('az') === b.toLocaleLowerCase('az');

const byLabel = (a: { label: string }, b: { label: string }) =>
  a.label.localeCompare(b.label, 'az', { numeric: true });

/** The prototype's first sort of a product, or «Digər sort…» when it has none (P:13285, P:13454). */
function firstVarietyOf(varieties: Variety[] | undefined, productId: string) {
  if (!varieties) return '';
  return (
    varieties.find((item) => item.productId === productId && item.active)?.id ?? CUSTOM_VARIETY
  );
}

function emptyValues(farmId: string, parcel: Parcel | undefined): PlantingFormValues {
  return {
    farmId,
    parcelId: parcel?.id ?? '',
    sectionIndex: '',
    productId: parcel?.productId ?? '',
    varietyId: '',
    customVarietyName: '',
    ranges: [EMPTY_RANGE],
    plantDate: todayIso(),
    treeAge: '1',
    lifespanYears: '',
  };
}

/**
 * Where each entry starts (owner OQ-30 a): the header restores the kept draft while its orchard and parcel still fit,
 * else the first parcel with no variety (P:16651-16652); a parcel entry sets the parcel, its product and first variety
 * over the draft's date, age and lifespan (P:16678); an edit shows the planting (P:13547-13549).
 */
function toFormValues(
  target: PlantingDrawerTarget,
  farmId: string,
  parcels: Parcel[],
  varieties: Variety[] | undefined,
  draft: PlantingFormValues | null,
): PlantingFormValues {
  if (target.kind === 'edit') {
    const { planting } = target;
    const parcel = parcels.find((item) => item.id === planting.parcelId);
    return {
      farmId,
      parcelId: planting.parcelId,
      sectionIndex: planting.sectionIndex === null ? '' : String(planting.sectionIndex),
      // The backend derives the product from the variety (3.05 LINT 2026-09-26).
      productId:
        varieties?.find((item) => item.id === planting.varietyId)?.productId ??
        parcel?.productId ??
        '',
      varietyId: planting.varietyId,
      customVarietyName: '',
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
  if (target.parcelId === null) {
    if (draft?.farmId === farmId && parcels.some((item) => item.id === draft.parcelId))
      return draft;
    // Otherwise the orchard's first kvartal with no sort, over the draft's date, age and lifespan (P:16652).
    const first = parcels[0];
    return {
      ...(draft ?? emptyValues(farmId, first)),
      farmId,
      parcelId: first?.id ?? '',
      sectionIndex: '',
      productId: first?.productId ?? '',
      varietyId: '',
      customVarietyName: '',
      ranges: [EMPTY_RANGE],
    };
  }
  const parcel = parcels.find((item) => item.id === target.parcelId);
  return {
    ...(draft ?? emptyValues(farmId, parcel)),
    farmId,
    parcelId: target.parcelId,
    sectionIndex: '',
    productId: parcel?.productId ?? '',
    varietyId: parcel ? firstVarietyOf(varieties, parcel.productId) : '',
    customVarietyName: '',
    ranges: [EMPTY_RANGE],
  };
}

function toFields(values: PlantingFormValues, varietyId: string): PlantingFields {
  return {
    varietyId,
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

const dirty = { shouldDirty: true } as const;

/**
 * Planting drawer F1 (PLANTINGS_SPEC 3.1). Slice D1 (A3-PD): frame and place fields. The ranges, live calculation,
 * pre-save banners and the NEW mode are the next slices (docs/inventory/drafts/plantings-drawer-*.md); until then
 * the backend answers R-15 / R-17 after submit.
 */
export function PlantingDrawer({ farmId, target, onClose }: PlantingDrawerProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const user = useCurrentUser();
  const { farms } = useSelectedFarm();
  // Declared below the orchard state: the labels use the land term of the orchard the drawer reads (gate G-4).
  const draft = usePlantingDraftStore((state) =>
    state.draft?.userId === user.id ? state.draft.values : null,
  );
  const setDraft = usePlantingDraftStore((state) => state.setDraft);
  const isEdit = target.kind === 'edit';
  // «Bağ» switches the orchard the pickers read (P:13449); the entry orchard only seeds the first values.
  const [activeFarmId, setActiveFarmId] = useState(farmId);
  const fillFirstParcel = useRef(false);
  const entry = useActiveParcels(farmId);
  const entryVarieties = useVarietiesQuery(farmId);
  const { parcels, isPending: parcelsPending } = useActiveParcels(activeFarmId);
  const productName = useProductName(activeFarmId);
  const parcelLabel = useParcelLabel(activeFarmId);
  const plantings = usePlantingsQuery(activeFarmId);
  const products = useProductsQuery(activeFarmId);
  const varieties = useVarietiesQuery(activeFarmId);
  const create = useCreatePlantingMutation(activeFarmId);
  const update = useUpdatePlantingMutation(activeFarmId);
  const createVariety = useCreateVarietyMutation(activeFarmId);
  // One idempotency key per drawer: a retried POST after a lost response does not create a second planting.
  const [clientUuid] = useState(() => crypto.randomUUID());
  // A variety created by «Digər sort…» before a failed planting save is reused on the retry.
  const [createdVariety, setCreatedVariety] = useState<Variety | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Edit saves against the newest copy in the cache, so a retry after 409 STALE_UPDATE sends the fresh lock.
  const current = isEdit
    ? (plantings.data?.find((item) => item.id === target.planting.id) ?? target.planting)
    : null;

  const form = useForm<PlantingFormValues>({
    resolver: zodResolver(plantingFormSchema),
    values: toFormValues(target, farmId, entry.parcels, entryVarieties.data, draft),
    resetOptions: { keepDirtyValues: true },
  });
  const ranges = useFieldArray({ control: form.control, name: 'ranges' });
  const [parcelId, productId, varietyId] = useWatch({
    control: form.control,
    name: ['parcelId', 'productId', 'varietyId'],
  });
  const parcel = parcels.find((item) => item.id === parcelId);
  const productVarieties = (varieties.data ?? []).filter(
    (item) =>
      item.productId === productId &&
      (item.active || (isEdit && item.id === target.planting.varietyId)),
  );

  // After a «Bağ» change: that orchard's first parcel, its product and first variety once they are read (P:13449).
  useEffect(() => {
    if (!fillFirstParcel.current || parcelsPending || !varieties.data) return;
    fillFirstParcel.current = false;
    const first = parcels[0];
    if (!first) return;
    form.setValue('parcelId', first.id, dirty);
    form.setValue('productId', first.productId, dirty);
    form.setValue('varietyId', firstVarietyOf(varieties.data, first.productId), dirty);
  }, [activeFarmId, parcelsPending, parcels, varieties.data, form]);

  // The create form is kept whenever the drawer goes away: a close or leaving the screen (gate G-13); after a save the
  // draft the save wrote stays (P:13544).
  const [drawerId] = useState(() => crypto.randomUUID());
  const keepDraftInStore = usePlantingDraftStore((state) => state.keepDraft);
  const keepDraft = useEffectEvent(() => {
    if (!isEdit) keepDraftInStore(user.id, form.getValues(), drawerId);
  });
  useEffect(() => () => keepDraft(), []);

  const isPending = create.isPending || update.isPending || createVariety.isPending;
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

  /** «Digər sort…»: a listed name is that variety (P:13284); a new one is created first (AN-33, two calls). */
  const resolveVariety = async (values: PlantingFormValues) => {
    if (values.varietyId !== CUSTOM_VARIETY) return values.varietyId;
    const name = values.customVarietyName.trim();
    const listed = (varieties.data ?? []).find(
      (item) => item.productId === values.productId && item.active && sameName(item.name, name),
    );
    if (listed) return listed.id;
    if (createdVariety?.productId === values.productId && sameName(createdVariety.name, name)) {
      return createdVariety.id;
    }
    try {
      const created = await createVariety.mutateAsync({ productId: values.productId, name });
      setCreatedVariety(created);
      return created.id;
    } catch (error) {
      if (isApiError(error) && (error.code === 'DUPLICATE' || error.field === 'name')) {
        form.setError('customVarietyName', {
          message: t(
            error.code === 'DUPLICATE'
              ? 'plantings.drawer.errors.varietyExists'
              : errorMessageKey(error),
          ),
        });
      } else handleError(error);
      return null;
    }
  };

  const submit = form.handleSubmit(async (values) => {
    setFormError(null);
    const resolved = await resolveVariety(values);
    if (!resolved) return;
    const fields = toFields(values, resolved);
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
          // A save clears only the ranges and the typed name (P:13544).
          setDraft(user.id, { ...values, ranges: [EMPTY_RANGE], customVarietyName: '' }, drawerId);
          onClose();
        },
        onError: handleError,
      },
    );
  });

  // Picks reset what depends on them, as the prototype handlers do (P:13449-13455).
  const pickParcel = (value: string) => {
    const next = parcels.find((item) => item.id === value);
    form.setValue('sectionIndex', '', dirty);
    form.setValue('customVarietyName', '', dirty);
    if (!next) return;
    form.setValue('productId', next.productId, dirty);
    form.setValue('varietyId', firstVarietyOf(varieties.data, next.productId), dirty);
  };
  const pickProduct = (value: string) => {
    form.setValue('varietyId', firstVarietyOf(varieties.data, value), dirty);
    form.setValue('customVarietyName', '', dirty);
  };
  const pickFarm = (value: string) => {
    setActiveFarmId(value);
    form.setValue('farmId', value, dirty);
    for (const name of ['parcelId', 'sectionIndex', 'productId', 'varietyId'] as const) {
      form.setValue(name, '', dirty);
    }
    form.setValue('customVarietyName', '', dirty);
    fillFirstParcel.current = true;
  };

  const lifespanDefault = isEdit ? target.planting.lifespanDefault : null;
  const rowLengths = [...new Set(parcel?.rowGroups.map((group) => formatMetres(group.lengthCm)))];
  // «Alma bağı · 1-ci kvartal», sorted by label with numbers in order (kvOptsSorted, P:7765-7766).
  const parcelOptions = parcels
    .map((item) => ({
      value: item.id,
      label: t('plantings.drawer.parcelOption', {
        product: productName(item.productId),
        label: parcelLabel(item),
      }),
    }))
    .toSorted(byLabel);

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
        // From 960px the prototype adds 4px under each row block of the drawer body (`.agri-drawer-body > * > div`,
        // P:55); the bare custom name input gets none.
        className="flex flex-col gap-[14px] lg:*:mb-1"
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

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('plantings.drawer.farm')} size="compact">
            {(control) => (
              // «Bağ» (P:5002): the orchards of the user's scope (P:7898); read-only on edit (owner OQ-31).
              <Select
                {...control}
                {...form.register('farmId', {
                  onChange: (event: ChangeEvent<HTMLSelectElement>) => pickFarm(event.target.value),
                })}
                disabled={isEdit}
              >
                {farms.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field
            label={t('plantings.drawer.parcel')}
            size="compact"
            error={fieldError(errors.parcelId)}
          >
            {(control) => (
              // Search picker «kvartal axtar…» (selPlK, P:5003, P:16200): no «×»; a re-pick runs the reset again
              // (P:7772). Read-only on edit: the backend never moves a planting (PLAN-plantings P-l, owner OQ-31).
              <FormSearchSelect
                {...control}
                control={form.control}
                name="parcelId"
                disabled={isEdit}
                clearable={false}
                compact
                repick
                options={parcelOptions}
                onPicked={pickParcel}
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

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('plantings.drawer.product')} size="compact">
            {(control) => (
              // Search picker «məhsul axtar…» (selPlP, P:5013, P:16201): the orchard's products.
              <FormSearchSelect
                {...control}
                control={form.control}
                name="productId"
                clearable={false}
                compact
                repick
                options={(products.data ?? []).map((product) => ({
                  value: product.id,
                  label: product.name,
                }))}
                onPicked={pickProduct}
                placeholder={t('plantings.drawer.productPlaceholder')}
                emptyText={t('plantings.drawer.noMatch')}
              />
            )}
          </Field>
          <Field
            label={t('plantings.drawer.variety')}
            size="compact"
            error={fieldError(errors.varietyId)}
          >
            {(control) => (
              // Search picker «sort axtar…» (selPlS, P:5014, P:16204): active sorts, then «Digər sort…» (P:13282).
              <FormSearchSelect
                {...control}
                control={form.control}
                name="varietyId"
                clearable={false}
                compact
                options={[
                  ...productVarieties.map((item) => ({ value: item.id, label: item.name })),
                  { value: CUSTOM_VARIETY, label: t('plantings.drawer.otherVariety') },
                ]}
                placeholder={t('plantings.drawer.varietyPlaceholder')}
                emptyText={t('plantings.drawer.noMatch')}
              />
            )}
          </Field>
        </div>

        {varietyId === CUSTOM_VARIETY && (
          // The typed sort name (P:5016-5018); it becomes a farm variety on save (AN-33).
          <div className="lg:mb-0!">
            <Input
              {...form.register('customVarietyName')}
              controlSize="compact"
              aria-label={t('plantings.drawer.customVarietyLabel')}
              placeholder={t('plantings.drawer.customVarietyPlaceholder')}
              aria-invalid={Boolean(errors.customVarietyName)}
            />
            {errors.customVarietyName && (
              <p role="alert" className="mt-1.5 text-label text-danger-strong">
                {fieldError(errors.customVarietyName)}
              </p>
            )}
          </div>
        )}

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
