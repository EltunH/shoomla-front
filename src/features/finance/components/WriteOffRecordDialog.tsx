import { useQuery } from '@tanstack/react-query';
import { TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { accessOf, useCurrentUser } from '@/features/auth';
import { termVars, useTerm, useWriteErrorText } from '@/features/farm-scope';
import {
  isDecimal,
  MILLI,
  QEPIK_PER_MANAT,
  QUANTITY_MAX,
  toScaled,
  useMachineOptionsQuery,
} from '@/features/field-work';
import type { MachineOption } from '@/features/field-work';
import { useParcelLabel, useProductName } from '@/features/land';
import { useMachineRegister } from '@/features/machinery';
import { materialPermissions, useStockQuery } from '@/features/materials';
import { todayIso, useActiveParcels } from '@/features/plantings';
import { catalogKeys, machineTypeName, readUnits, unitOption } from '@/features/registry';
import { isApiError, isFieldRefusal } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney, formatQuantity } from '@/shared/lib/format';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  DialogClose,
  ErrorState,
  Field,
  Input,
  Modal,
  SearchSelect,
  Select,
  toast,
} from '@/shared/ui';
import { useCreateWriteOffMutation } from '../api/useFinanceMutations';
import { useFieldMaterialsQuery, useWriteOffPreviewQuery } from '../api/useFinanceQueries';
import { FORM_INPUT } from '../formInput';
import { isRefusal } from '../records';
import { isDamageValue, manualWriteOffCategorySchema } from '../schemas';
import type { ManualWriteOffCategory, WriteOffRequest } from '../types';

const CATEGORIES = manualWriteOffCategorySchema.options;
const MIN_DESCRIPTION = 3;
/** A loss always names its reason (owner 2026-11-30); the backend's minimum (openapi `reason` 3 .. 200). */
const MIN_REASON = 3;
/** The backend's caps (openapi `description` ≤ 500, `reason` ≤ 200). */
const MAX_DESCRIPTION = 500;
const MAX_REASON = 200;

type Errors = Partial<Record<'date' | 'machine' | 'unit', string>>;
// The card's controls are 14px (P:6634-6690), one step over the drawers' FORM_INPUT.
const CONTROL = cn(FORM_INPUT, 'text-input');
const NOTE = 'mb-3 rounded-[8px] border px-[11px] py-2 text-badge leading-normal';

/**
 * «Ziyan qeydi» (F12, P:6627-6700, logic P:13633-13690): a loss written by hand. Material takes the stock to unusable
 * (`POST /v1/stock-disposals`, FIFO, its value from the batch price unless typed), machinery names a machine of the
 * registry, the rest only goes into the journal (`POST /v1/finance/damage-entries`, a quantity with a unit of the
 * Reyestr); no money moves. Stock, FIFO value and the kvartal's recent works come from the preview: a refusal (4xx) says
 * why and shuts the save, a server failure shows no figure and the save goes (D-j1). With a kvartal picked the material
 * comes from that kvartal's field material instead (audit F2-02, P:13821-13858, AN-87); the store's needs the Materials
 * write right. A loss always names its reason (owner 2026-11-30).
 */
export function WriteOffRecordDialog({
  activeFarmId,
  onClose,
}: {
  /** The orchard picked in the header: a write needs one («Bütün bağlar» is view only, OQ-2 c). */
  activeFarmId: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const { farms } = user;
  const writeErrorText = useWriteErrorText();
  const save = useCreateWriteOffMutation();
  // Retry key per body: a lost answer sent again writes one record, an edited form is a new one.
  const [idempotencyKeys] = useState(() => new Map<string, string>());
  const [date, setDate] = useState(todayIso());
  const [category, setCategory] = useState<ManualWriteOffCategory>('PRODUCT');
  const [farmId, setFarmId] = useState(activeFarmId);
  const [parcelId, setParcelId] = useState('');
  const [materialId, setMaterialId] = useState('');
  const [machineId, setMachineId] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('');
  const [unitId, setUnitId] = useState('');
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  // The units tab's own key: a unit write or switch refreshes this picker too (gate BG1a G-2, P:8172).
  const units = useQuery({
    queryKey: catalogKeys.list('units', null),
    queryFn: ({ signal }) => readUnits(signal),
  });

  // A picked material or machine filled the description (and the unit); dropping the pick drops them too.
  const clearPicked = () => {
    if (materialId || machineId) {
      setDescription('');
      setUnit('');
    }
    setMaterialId('');
    setMachineId('');
  };
  const isMaterial = category === 'MATERIAL';
  const isMachinery = category === 'MACHINERY';
  const parcels = useActiveParcels(farmId);
  // The form's own orchard names the parcels and the texts, whatever the screen shows (owner Q128, F2e I-20).
  const parcelLabel = useParcelLabel(farmId || undefined);
  const terms = termVars(useTerm(farmId || undefined));
  const productName = useProductName(farmId);
  // The same kvartal name as the Məsrəf drawer's picker.
  const parcelName = (id: string) => {
    const parcel = parcels.parcels.find((item) => item.id === id);
    return parcel
      ? t('fieldWork.parcelName', {
          product: productName(parcel.productId, parcel.productName),
          label: parcelLabel(parcel),
        })
      : '';
  };
  // A kvartal picked: the loss is taken from its field material, keyed by name and unit (P:13824-13830).
  const isField = isMaterial && parcelId !== '';
  // A store disposal has no key for the description (request in c5.md): the form does not ask a text that would be lost.
  const isStock = isMaterial && !isField;
  const canTakeStock = materialPermissions(accessOf(user, farmId)).canWrite;
  const needsStockRight = isMaterial && !isField && !canTakeStock;
  const stock = useStockQuery(farmId, isMaterial && !isField && canTakeStock);
  const field = useFieldMaterialsQuery(parcelId, isField);
  const machines = useMachineOptionsQuery(farmId);
  // The model and the purchase price come from the register read (`/machines`); the options read has no money.
  const register = useMachineRegister([farmId], null, isMachinery);
  const registerRow = (id: string) => register.data?.find((row) => row.id === id);
  // «{name} — {type}[ {model}]» (P:13843, P:13845).
  const machineText = (item: MachineOption) => {
    const model = registerRow(item.id)?.model;
    return `${item.name} — ${machineTypeName(item.type, t)}${model ? ` ${model}` : ''}`;
  };
  const stockRows = (stock.data ?? []).filter((row) => row.inStockMilli > 0);
  const sourceRows = isField
    ? (field.data ?? []).map((row) => {
        const unit = t(`land.wizard.units.${row.unit}`);
        return {
          key: `${row.name}|${row.unit}`,
          name: row.name,
          unit,
          storedUnit: unit,
          unitCode: row.unit,
          quantityMilli: row.quantityMilli,
        };
      })
    : // The shown unit is the unit's short; the record keeps its stored text (never the UI language, BW8h1).
      stockRows.map((row) => ({
        key: row.materialId,
        name: row.materialName,
        unit: row.unit,
        storedUnit: row.storedUnit,
        unitCode: undefined,
        quantityMilli: row.inStockMilli,
      }));
  const isSourceLoaded = isField ? field.data !== undefined : stock.data !== undefined;
  const picked = sourceRows.find((row) => row.key === materialId);
  const sourceLabel = isField
    ? t('finance.writeOffForm.fieldSource', { parcel: parcelName(parcelId) })
    : t('finance.writeOffForm.stockSource');
  const machine = machines.data?.find((item) => item.id === machineId);
  const machinePrice = (machine && registerRow(machine.id)?.buyPrice) ?? null;

  const quantityText = quantity.trim();
  const isQuantityValid =
    quantityText === '' ||
    (isDecimal(quantityText) && toScaled(quantityText, MILLI) <= QUANTITY_MAX);
  const quantityMilli =
    quantityText !== '' && isQuantityValid ? toScaled(quantityText, MILLI) : undefined;
  const valueText = value.trim();
  const isValueValid = valueText === '' || isDamageValue(valueText);
  const typedValue =
    valueText !== '' && isValueValid ? toScaled(valueText, QEPIK_PER_MANAT) : undefined;
  // A record by hand names the unit of its quantity from the Reyestr (openapi: both or neither, 3.8.5-damage).
  const needsUnit = !isMaterial && (quantityMilli ?? 0) > 0 && unitId === '';
  const unitOptions = (units.data ?? []).filter((item) => item.active || item.id === unitId);

  const { debounced, isCurrent } = useDebouncedBody({
    farmId,
    businessDate: date,
    ...(parcelId ? { parcelId } : {}),
    ...(isMaterial && picked
      ? isField
        ? { fieldMaterial: picked.name, ...(picked.unitCode ? { unit: picked.unitCode } : {}) }
        : { materialId }
      : {}),
    ...(isMaterial && quantityMilli !== undefined ? { quantityMilli } : {}),
  });
  const preview = useWriteOffPreviewQuery(debounced);
  const isFresh = isFreshAnswer(preview, isCurrent);
  // A server failure or a lost connection is no figure, and the save goes; the backend decides (D-j1).
  const refusal =
    isMaterial && materialId && isFresh && isRefusal(preview.error) ? preview.error : null;
  const isPreviewMissing = isFresh && preview.isError && !refusal;
  const figures = preview.isError ? undefined : preview.data;
  const material = isMaterial && materialId ? figures?.material : null;
  const recent = parcelId ? figures?.recentWorks : null;
  const isOver = material?.isOver === true;

  const canSave =
    date !== '' &&
    (isStock || description.trim().length >= MIN_DESCRIPTION) &&
    reason.trim().length >= MIN_REASON &&
    isQuantityValid &&
    isValueValid &&
    !needsUnit &&
    (!isMaterial ||
      (materialId !== '' &&
        (quantityMilli ?? 0) > 0 &&
        (isPreviewMissing || (isFresh && !refusal && !isOver)))) &&
    (!isMachinery || machine !== undefined) &&
    !save.isPending;

  const draft = () => {
    const shared = {
      farmId,
      businessDate: date,
      reason: reason.trim(),
    };
    const amount = typedValue !== undefined && typedValue > 0 ? typedValue : undefined;
    const quantity = quantityMilli !== undefined && quantityMilli > 0 ? quantityMilli : undefined;
    if (category === 'MATERIAL' && isField) {
      return {
        kind: 'field' as const,
        body: {
          ...shared,
          category: 'MATERIAL' as const,
          parcelId,
          fieldMaterial: picked?.name ?? '',
          description: description.trim(),
          quantityMilli: quantity ?? 0,
          // The code, not the shown word: the backend knows the code and the Azerbaijani word only.
          ...(picked?.unitCode ? { unit: picked.unitCode } : {}),
          ...(amount !== undefined ? { value: amount } : {}),
        },
      };
    }
    if (category === 'MATERIAL') {
      return {
        kind: 'disposal' as const,
        body: {
          ...shared,
          materialId,
          quantityMilli: quantity ?? 0,
          ...(amount !== undefined ? { valueOverride: amount } : {}),
        },
      };
    }
    return {
      kind: 'entry' as const,
      body: {
        ...shared,
        category,
        description: description.trim(),
        ...(parcelId ? { parcelId } : {}),
        ...(isMachinery ? { machineId } : {}),
        ...(quantity !== undefined ? { quantityMilli: quantity, unitId } : {}),
        ...(amount !== undefined ? { value: amount } : {}),
      },
    };
  };

  const request = (): WriteOffRequest => {
    const { kind, body } = draft();
    const json = JSON.stringify({ kind, body });
    const clientUuid = idempotencyKeys.get(json) ?? crypto.randomUUID();
    idempotencyKeys.set(json, clientUuid);
    return { kind, body: { ...body, clientUuid } } as WriteOffRequest;
  };

  const handleError = (error: Error) => {
    if (isApiError(error) && error.code === 'STOCK_INSUFFICIENT') {
      toast.error(
        t(isField ? 'finance.writeOffForm.fieldShort' : 'finance.writeOffForm.stockShort', terms),
      );
      return;
    }
    // A refusal that names a field shows under it (3.0.9-3 a future day, 3.8.5-damage the machine or the unit).
    if (isFieldRefusal(error)) {
      // A disposal's future day comes without a field, only with its rule.
      if (error.field === 'businessDate' || error.rule === '3.0.9-3') {
        setErrors({
          date:
            error.rule === '3.0.9-3'
              ? t('finance.payment.errors.futureDate')
              : t('validation.required'),
        });
        return;
      }
      if (error.field === 'machineId') {
        setErrors({ machine: t('finance.writeOffForm.machineNeeded') });
        return;
      }
      if (isField && error.field === 'materialId') {
        toast.error(t('finance.writeOffForm.fieldNoMaterial', { name: picked?.name ?? '' }));
        return;
      }
      if (error.field === 'unitId' || error.field === 'quantityMilli') {
        setErrors({ unit: t('finance.writeOffForm.unitNeeded') });
        return;
      }
    }
    toast.error(writeErrorText(error));
  };

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  // Text trimmed as the save trims it (Q717 a, Q722 a).
  const dirty = useChanged(
    date,
    category,
    farmId,
    parcelId,
    materialId,
    machineId,
    description.trim(),
    quantity.trim(),
    unit.trim(),
    unitId,
    value.trim(),
    reason.trim(),
  );
  const submit = () => {
    if (!canSave) return;
    setErrors({});
    return save.mutateAsync(request(), {
      onSuccess: () => {
        toast.success(
          t(isMaterial ? 'finance.writeOffForm.doneStock' : 'finance.writeOffForm.done'),
        );
        onClose();
      },
      onError: handleError,
    });
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // A changed form asks first (owner Q717 a); P:6715 kept it on Escape and an outside click (gate G-10).
      dirty={dirty}
      busy={inFlight.pending}
      width="detail"
      // Many children: the prototype card widens to 880px from 960px up (P:59).
      grows
      variant="confirm"
      title={t('finance.writeOffForm.title')}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-produce-soft">
          <TriangleAlert aria-hidden className="size-[18px] text-warning" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('finance.writeOffForm.dismiss')}
            </Button>
          </DialogClose>
          <Button
            size="lg"
            onClick={() => inFlight.run(submit)}
            disabled={!canSave}
            loading={inFlight.pending}
          >
            {t('finance.writeOffForm.save')}
          </Button>
        </>
      }
    >
      <div className="mb-3 grid grid-cols-2 gap-3">
        <Field label={t('finance.writeOffForm.date')} size="compact" required error={errors.date}>
          {(control) => (
            <Input
              {...control}
              type="date"
              value={date}
              max={todayIso()}
              onChange={(event) => {
                setDate(event.target.value);
                setErrors({});
              }}
              className={CONTROL}
            />
          )}
        </Field>
        <Field label={t('finance.writeOffForm.category')} size="compact">
          {(control) => (
            <Select
              {...control}
              value={category}
              onChange={(event) => {
                setCategory(event.target.value as ManualWriteOffCategory);
                clearPicked();
              }}
              className={CONTROL}
            >
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {t(`finance.writeOffs.categories.${item}`)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <div className="mb-3 grid grid-cols-2 gap-3">
        <Field label={t('finance.writeOffForm.farm')} size="compact">
          {(control) => (
            <Select
              {...control}
              value={farmId}
              onChange={(event) => {
                setFarmId(event.target.value);
                setParcelId('');
                clearPicked();
              }}
              className={CONTROL}
            >
              {farms.map((farm) => (
                <option key={farm.id} value={farm.id}>
                  {farm.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('finance.writeOffForm.parcel', terms)} size="compact" showOptional>
          {(control) => (
            <SearchSelect
              {...control}
              options={parcels.parcels.map((parcel) => ({
                value: parcel.id,
                label: parcelName(parcel.id),
              }))}
              value={parcelId}
              onChange={(id) => {
                // The material source changes with the kvartal: a pick of the other source is dropped (app
                // decision Q77; the prototype keeps the name and would save a row that takes nothing, P:13853).
                if (isMaterial && id !== parcelId) clearPicked();
                setParcelId(id);
              }}
              placeholder={t('finance.writeOffForm.parcelSearch', terms)}
              emptyText={t('finance.writeOffForm.noMatch')}
            />
          )}
        </Field>
      </div>
      {recent && recent.length > 0 && (
        <div className="mb-3 overflow-hidden rounded-[10px] border border-border">
          <div className="bg-canvas px-3 py-2 text-[11px] font-bold tracking-[.04em] text-ink-3 uppercase">
            {t('finance.writeOffForm.recentTitle', terms)}
          </div>
          {recent.map((work) => (
            <div
              key={work.id}
              className="flex min-h-11 flex-wrap items-center gap-[10px] border-t border-divider px-3 py-2"
            >
              <div className="min-w-0 flex-[1_1_160px]">
                <div className="text-compact font-semibold text-ink">{work.taskName}</div>
                <div className="text-[11px] text-muted tnum">
                  {formatDate(work.businessDate)} · {work.docNo} ·{' '}
                  {t('finance.writeOffForm.headcount', { count: work.headcount })}
                  {work.isPending && ` · ${t('finance.writeOffForm.pending')}`}
                </div>
              </div>
              <div className="text-end">
                <div className="text-caption font-semibold text-muted">
                  {t('finance.writeOffForm.responsible')}
                </div>
                <div className="text-compact font-semibold text-ink">
                  {work.responsibleName ?? t('finance.writeOffForm.noResponsible')}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {recent && recent.length === 0 && (
        <p className="mb-3 text-badge text-muted">{t('finance.writeOffForm.recentNone', terms)}</p>
      )}
      {isMaterial && (
        <>
          <Field
            label={t('finance.writeOffForm.material')}
            size="compact"
            required
            labelNote={
              isField
                ? t('finance.writeOffForm.fromField', { parcel: parcelName(parcelId) })
                : t('finance.writeOffForm.fromStock')
            }
          >
            {(control) => (
              <SearchSelect
                {...control}
                options={sourceRows.map((row) => ({
                  value: row.key,
                  label: t(
                    isField
                      ? 'finance.writeOffForm.fieldOption'
                      : 'finance.writeOffForm.materialOption',
                    { name: row.name, quantity: formatQuantity(row.quantityMilli, row.unit) },
                  ),
                }))}
                value={materialId}
                onChange={(id) => {
                  const row = sourceRows.find((item) => item.key === id);
                  setMaterialId(id);
                  if (row) {
                    setUnit(row.storedUnit);
                    setDescription(row.name);
                  }
                }}
                placeholder={t('finance.writeOffForm.materialSearch')}
                emptyText={t('finance.writeOffForm.noMatch')}
              />
            )}
          </Field>
          {!isField && stock.isError && (
            // Gate R2-2: a failed stock read says so and offers a retry, like the field source.
            <ErrorState error={stock.error} onRetry={() => void stock.refetch()} />
          )}
          {isField && field.isError && (
            // Gate G-4: a failed field read says so and offers a retry.
            <ErrorState error={field.error} onRetry={() => void field.refetch()} />
          )}
          {needsStockRight && (
            <p
              className={cn(NOTE, 'mt-2 border-warning-border bg-warning-tint text-warning-strong')}
            >
              {t('finance.writeOffForm.stockNoRight', terms)}
            </p>
          )}
          {isSourceLoaded && sourceRows.length === 0 && (
            <p
              className={cn(NOTE, 'mt-2 border-warning-border bg-warning-tint text-warning-strong')}
            >
              {t(
                isField ? 'finance.writeOffForm.fieldEmpty' : 'finance.writeOffForm.stockEmpty',
                terms,
              )}
            </p>
          )}
          <p className={cn(NOTE, 'mt-2 border-info-border bg-info-tint text-info')}>
            {t(
              isField ? 'finance.writeOffForm.fieldFlow' : 'finance.writeOffForm.stockFlow',
              terms,
            )}
          </p>
        </>
      )}
      {isMachinery && (
        <>
          <Field
            label={t('finance.writeOffForm.machine')}
            size="compact"
            required
            error={errors.machine}
          >
            {(control) => (
              <Select
                {...control}
                value={machineId}
                onChange={(event) => {
                  const next = machines.data?.find((item) => item.id === event.target.value);
                  setMachineId(event.target.value);
                  setErrors({});
                  if (next) setDescription(machineText(next));
                }}
                className={cn(CONTROL, 'mb-2')}
              >
                <option value="">{t('finance.writeOffForm.machinePick')}</option>
                {(machines.data ?? []).map((item) => {
                  const price = registerRow(item.id)?.buyPrice ?? 0;
                  return (
                    <option key={item.id} value={item.id}>
                      {price > 0
                        ? t('finance.writeOffForm.machineOption', {
                            machine: machineText(item),
                            price: formatMoney(price),
                          })
                        : machineText(item)}
                    </option>
                  );
                })}
              </Select>
            )}
          </Field>
          {machines.data?.length === 0 && (
            <p className={cn(NOTE, 'border-warning-border bg-warning-tint text-warning-strong')}>
              {t('finance.writeOffForm.machinesEmpty')}
            </p>
          )}
          {machine && (
            <p className={cn(NOTE, 'border-info-border bg-info-tint text-info')}>
              {/* P:13847: the price sentence (also «0 ₼»); none when the register gave no price. */}
              {machinePrice !== null
                ? t('finance.writeOffForm.machineHintPrice', { price: formatMoney(machinePrice) })
                : t('finance.writeOffForm.machineHint')}
            </p>
          )}
        </>
      )}
      {category === 'INFRASTRUCTURE' && (
        <p className={cn(NOTE, 'border-info-border bg-info-tint text-info')}>
          {t('finance.writeOffForm.infraHint', terms)}
        </p>
      )}
      {/* `zyNotMat` (P:16918): Məhsul and Digər only; Texnika and İnfrastruktur have their own notes. */}
      {!isMaterial && !isMachinery && category !== 'INFRASTRUCTURE' && (
        <p className="mb-3 text-badge leading-normal text-subtle">
          {t('finance.writeOffForm.journalOnly')}
        </p>
      )}
      {!isStock && (
        <Field label={t('finance.writeOffForm.description')} size="compact" required>
          {(control) => (
            <Input
              {...control}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={MAX_DESCRIPTION}
              placeholder={t('finance.writeOffForm.descriptionPlaceholder')}
              className={cn(CONTROL, 'mb-3')}
            />
          )}
        </Field>
      )}
      <div className="mb-3 grid grid-cols-3 gap-3">
        <Field label={t('finance.writeOffForm.quantity')} size="compact">
          {(control) => (
            <Input
              {...control}
              inputMode="decimal"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder={t('finance.writeOffForm.quantityPlaceholder')}
              aria-invalid={!isQuantityValid}
              className={cn(CONTROL, 'tnum')}
            />
          )}
        </Field>
        <Field
          label={t('finance.writeOffForm.unit')}
          size="compact"
          error={needsUnit ? t('finance.writeOffForm.unitNeeded') : errors.unit}
        >
          {(control) =>
            isMaterial ? (
              // A material's own unit (the store's or the field record's): shown, not picked.
              <Input
                {...control}
                value={unit}
                placeholder={t('finance.writeOffForm.unitPlaceholder')}
                disabled
                className={CONTROL}
              />
            ) : (
              <Select
                {...control}
                value={unitId}
                onChange={(event) => {
                  setUnitId(event.target.value);
                  setErrors({});
                }}
                className={CONTROL}
              >
                <option value="">{t('finance.writeOffForm.unitPick')}</option>
                {unitOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {unitOption(item, t)}
                  </option>
                ))}
              </Select>
            )
          }
        </Field>
        <Field label={t('finance.writeOffForm.value')} size="compact">
          {(control) => (
            <Input
              {...control}
              inputMode="decimal"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder={t('finance.writeOffForm.valuePlaceholder')}
              aria-invalid={!isValueValid}
              className={cn(CONTROL, 'tnum')}
            />
          )}
        </Field>
      </div>
      {materialId && (quantityMilli ?? 0) > 0 && material && (
        <p className="mb-2 text-badge font-semibold text-machinery tnum">
          {material.value === undefined
            ? t('materials.stock.orphan.valueHidden')
            : material.value !== null
              ? t('finance.writeOffForm.fifoValue', { amount: formatMoney(material.value) })
              : t('finance.writeOffForm.unpriced')}
        </p>
      )}
      {isOver && picked && (
        <p className="mb-2 text-badge font-semibold text-danger">
          {t('finance.writeOffForm.over', {
            available: formatQuantity(material.availableMilli, picked.unit),
            source: sourceLabel,
          })}
        </p>
      )}
      {refusal && (
        <Callout tone="danger" className="mb-2 text-label">
          {writeErrorText(refusal)}
        </Callout>
      )}
      {(!isQuantityValid || !isValueValid) && (
        <Callout tone="danger" className="mb-2 text-label">
          {t('finance.writeOffForm.numberInvalid')}
        </Callout>
      )}
      <Field label={t('finance.writeOffForm.reason')} size="compact" required>
        {(control) => (
          <Input
            {...control}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={MAX_REASON}
            placeholder={t('finance.writeOffForm.reasonPlaceholder')}
            className={cn(CONTROL, 'mb-[10px]')}
          />
        )}
      </Field>
      <p className="text-badge leading-normal text-subtle">{t('finance.writeOffForm.note')}</p>
    </Modal>
  );
}
