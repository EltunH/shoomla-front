import { zodResolver } from '@hookform/resolvers/zod';
import type { ParseKeys, TFunction } from 'i18next';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { useCurrentUser } from '@/features/auth';
import { MILLI, QEPIK_PER_MANAT, toScaled, useEmployeesQuery } from '@/features/field-work';
import { isMoney, useCashPayerOptions, useQuickParty } from '@/features/finance';
import { todayIso } from '@/features/plantings';
import {
  MaterialFormDialog,
  PartyFormDialog,
  useNewStaff,
  usePartyPickerQuery,
} from '@/features/registry';
import { errorMessageKey, isApiError, isFieldRefusal, type ApiError } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useFieldError } from '@/shared/i18n';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  DialogClose,
  Drawer,
  Field,
  FormSearchSelect,
  Input,
  Select,
  toast,
} from '@/shared/ui';
import { useCreatePurchaseMutation } from '../api/useMaterialsMutations';
import { useCatalogQuery, usePurchasePreviewQuery } from '../api/useMaterialsQueries';
import { useStockViewStore } from '../store/useStockViewStore';
import { isPrice, isQuantity, purchaseFormSchema } from '../schemas';
import type { PurchaseFormValues, PurchasePreviewRequest, PurchaseRequest } from '../types';

type PurchaseDrawerProps = {
  farmId: string;
  /** Without the money the backend refuses cash, bank and a beh (403): only «Nisyə» and «Köhnə qeyd» are offered. */
  seesMoney: boolean;
  onClose: () => void;
};

const KINDS = ['CAPEX', 'EXPENSE'] as const;
const PAYS = ['CASH', 'BANK_TRANSFER', 'CREDIT', 'RETRO'] as const;
const PAYS_WITHOUT_MONEY = ['CREDIT', 'RETRO'] as const;
/** The fields `close` keeps for the next open; a change to any other one is lost on close. */
const KEPT = new Set<string>(['materialId', 'kind', 'pay', 'assignedById', 'paidById']);

/** Request fields the backend blames (`details.field`) -> form field. */
const FORM_FIELD: Record<string, keyof PurchaseFormValues> = {
  materialId: 'materialId',
  quantityMilli: 'quantity',
  unitPrice: 'price',
  assignedById: 'assignedById',
  paidById: 'paidById',
  partyId: 'partyId',
  dueDate: 'dueDate',
  advance: 'advance',
  businessDate: 'date',
};

/** The date rules answer `details: {today}` without a field: the rule names the form field. */
const RULE_FIELD: Record<string, keyof PurchaseFormValues> = {
  'R-28': 'dueDate',
  '3.0.9-3': 'date',
};

/** A typed sum that is not one in whole qepik: a third decimal is an error, not rounded. */
const isMoneyBad = (value: string) => value.trim() !== '' && !isMoney(value);

/** The form field a refusal blames. */
const blamedField = (error: ApiError) =>
  error.field ? FORM_FIELD[error.field] : RULE_FIELD[error.rule ?? ''];

/** Text for a 422 on a form field: by business rule, else by field (no rule = an input-shape refusal). */
function serverFieldMessage(t: TFunction, field: keyof PurchaseFormValues, error: ApiError) {
  const { rule } = error;
  // The amount (quantity × price) out of its range; `max` comes only with an amount over it.
  if (rule === '3.0.9-2') {
    const isOver =
      typeof error.details === 'object' && error.details !== null && 'max' in error.details;
    return t(`materials.purchaseForm.errors.${isOver ? 'amountTooBig' : 'amountZero'}`);
  }
  const byRule: Record<string, ParseKeys> = {
    'R-28': 'materials.purchaseForm.errors.duePast',
    '3.0.9-3': 'materials.purchaseForm.errors.futureDate',
    '3.10.5-fk': 'materials.purchaseForm.errors.inactive',
    'R-53': 'materials.purchaseForm.errors.noCashPermission',
  };
  const ruleKey = rule ? byRule[rule] : undefined;
  if (ruleKey) return t(ruleKey);
  if (field === 'partyId' && (!rule || rule === 'R-26' || rule === '3.7.5-payment'))
    return t('materials.purchaseForm.errors.supplier');
  if (rule === 'R-26') return t('validation.required');
  if (rule && !(field === 'advance' && rule === '3.7.5-payment')) return undefined;
  if (field === 'advance') return t('materials.purchaseForm.errors.advanceInvalid');
  if (field === 'quantity' || field === 'price') return t('validation.positiveNumber');
  return undefined;
}

/**
 * Purchase body from the form (PMt:40, R-26): «Köhnə qeyd» sends `retro` and no pay method or persons; credit sends the
 * supplier and no top-level payer (the payer of a beh goes inside `advance`, AN-83); cash and bank send both persons.
 */
function toRequest(farmId: string, values: PurchaseFormValues): PurchaseRequest {
  const { pay } = values;
  const request: PurchaseRequest = {
    farmId,
    materialId: values.materialId,
    quantityMilli: toScaled(values.quantity, MILLI),
    kind: values.kind,
    businessDate: values.date,
    ...(isPrice(values.price) ? { unitPrice: toScaled(values.price, QEPIK_PER_MANAT) } : {}),
    ...(values.partyId ? { partyId: values.partyId } : {}),
  };
  if (pay === 'RETRO') return { ...request, retro: true };
  if (pay === 'CREDIT') {
    return {
      ...request,
      payMethod: pay,
      assignedById: values.assignedById,
      ...(values.dueDate ? { dueDate: values.dueDate } : {}),
      // Beh (AN-83): out of the kassa now, by the «Ödəyən»; inside the purchase, one request (owner Q548 a, pending
      // BR-73).
      ...(isPrice(values.advance)
        ? {
            advance: {
              amount: toScaled(values.advance, QEPIK_PER_MANAT),
              paidById: values.paidById,
            },
          }
        : {}),
    };
  }
  return {
    ...request,
    payMethod: pay,
    assignedById: values.assignedById,
    paidById: values.paidById,
  };
}

/** What «Xərc», the kassa line and the overdraft box depend on (AN-81); persons and dates of credit do not. */
function toPreview(farmId: string, values: PurchaseFormValues): PurchasePreviewRequest {
  const { pay } = values;
  return {
    farmId,
    ...(isQuantity(values.quantity) ? { quantityMilli: toScaled(values.quantity, MILLI) } : {}),
    ...(isPrice(values.price) ? { unitPrice: toScaled(values.price, QEPIK_PER_MANAT) } : {}),
    ...(pay === 'RETRO' ? { retro: true } : { payMethod: pay }),
    ...(values.date ? { businessDate: values.date } : {}),
    ...(pay === 'CREDIT' && isPrice(values.advance)
      ? { advanceAmount: toScaled(values.advance, QEPIK_PER_MANAT) }
      : {}),
  };
}

/**
 * F1 «Yeni anbar elementi» (MATERIALS_SPEC 3.1). «Xərc», the kassa balance and the overdraft decision come from
 * `POST /v1/purchases/preview` (AN-81); nothing is multiplied here. «Vəziyyət» is dropped (Q41: every purchase lands
 * «Anbarda»). «Beh» on credit (16i, AN-83): its checks are the preview's `advanceIssue` and `overdraft`.
 */
export function PurchaseDrawer({ farmId, seesMoney, onClose }: PurchaseDrawerProps) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const fieldError = useFieldError();
  const user = useCurrentUser();
  const create = useCreatePurchaseMutation(farmId);
  const catalog = useCatalogQuery(farmId);
  const employees = useEmployeesQuery(farmId);
  const suppliers = usePartyPickerQuery(farmId, 'SUPPLIER');
  const [isAddingSupplier, setIsAddingSupplier] = useState(false);
  const [isAddingMaterial, setIsAddingMaterial] = useState(false);
  const [idempotencyKeys] = useState(() => new Map<string, string>());
  // The 409 text belongs to the form it answered: any change that reaches the preview hides it.
  const [formError, setFormError] = useState<{ text: string; previewJson: string } | null>(null);
  const today = todayIso();
  const [kept] = useState(() => useStockViewStore.getState().purchase);
  const here = kept?.farmId === farmId ? kept : null;
  const pays: readonly PurchaseFormValues['pay'][] = seesMoney ? PAYS : PAYS_WITHOUT_MONEY;
  const keptPay = kept?.pay ?? 'CASH';

  const form = useForm<PurchaseFormValues>({
    resolver: zodResolver(purchaseFormSchema),
    // Prototype defaults «Sərmayə» + «Nağd», date today (P:6883, P:16440); a reopen keeps the last material, Tip,
    // Ödəniş and persons (P:16648, gate BG5 G-9), the material and persons only on their farm.
    defaultValues: {
      materialId: here?.materialId ?? '',
      quantity: '',
      price: '',
      kind: kept?.kind ?? 'CAPEX',
      pay: pays.includes(keptPay) ? keptPay : 'CREDIT',
      assignedById: here?.assignedById ?? '',
      paidById: here?.paidById ?? '',
      partyId: '',
      dueDate: '',
      advance: '',
      date: today,
    },
  });
  const values = useWatch({ control: form.control }) as PurchaseFormValues;
  // Every way out keeps what P:16648 keeps for the next open (KEPT).
  const close = () => {
    const { materialId, kind, pay, assignedById, paidById } = form.getValues();
    useStockViewStore
      .getState()
      .set({ purchase: { farmId, materialId, kind, pay, assignedById, paidById } });
    onClose();
  };
  const errors = form.formState.errors;
  const isRetro = values.pay === 'RETRO';
  const isCredit = values.pay === 'CREDIT';
  // An order check of two dates, not a figure: R-28 is also the backend's 422 (D-19).
  const isDuePast = isCredit && values.dueDate !== '' && values.dueDate < today;
  // Persons, due date and the supplier note only when money moves: priced and not «Köhnə qeyd» (P:13764-13776).
  const movesMoney = !isRetro && isPrice(values.price);
  // A beh moves cash on a credit purchase, so «Ödəyən» is asked (P:13776).
  const hasAdvance = isCredit && movesMoney && isPrice(values.advance);
  // Save stays grey until the form is complete, like the prototype (`matOk`, P:13777; P:16454).
  const isComplete = purchaseFormSchema.safeParse(values).success && !isDuePast;
  // A supplier added from the picker's add row is picked like a choice from the list.
  const pickSupplier = (id: string) =>
    form.setValue('partyId', id, { shouldDirty: true, shouldValidate: form.formState.isSubmitted });
  // Prototype `_addParty` (P:15307): a typed name becomes a supplier of the farm with only its name; a used name
  // answers like the full party form (owner Q436 a, AN-278; the finance pickers' `useQuickParty`).
  const quickSupplier = useQuickParty(farmId, 'SUPPLIER', pickSupplier);

  const previewBody = toPreview(farmId, values);
  const previewJson = JSON.stringify(previewBody);
  const request = useDebouncedBody(previewBody);
  const preview = usePurchasePreviewQuery(request.debounced);
  const isFresh = isFreshAnswer(preview, request.isCurrent);
  const figures = isFresh ? preview.data : undefined;
  const overdraft = figures?.overdraft ?? null;
  // The backend's beh check (AN-83): a beh of the whole amount blocks the save like the prototype (P:13777); a beh
  // over the kassa is the preview's `overdraft` (R-01, incl. the low point after a past date).
  const advanceIssue = figures?.advanceIssue ?? null;
  // A refused preview: the field's own text (an amount out of range) under the field, any other failure as its text.
  const previewError = isFresh && preview.isError ? preview.error : null;
  const previewField = isFieldRefusal(previewError) ? blamedField(previewError) : undefined;
  const previewText =
    previewField && isFieldRefusal(previewError)
      ? serverFieldMessage(t, previewField, previewError)
      : undefined;
  const moneyText = (qepik: number | undefined) =>
    qepik === undefined ? t('materials.moneyHidden') : formatMoney(qepik);

  const farmName = user.farms.find((farm) => farm.id === farmId)?.name ?? '';
  const handleError = (error: unknown) => {
    // R-01: the kassa moved since the preview (or no preview answered, BR-08); the mutation re-reads it, the box below
    // shows the new answer. HARD_CAP_RETRO: a day from the purchase date to today would close below zero (OQ2 §49
    // Z-06); the text names no figure the backend did not send.
    if (isApiError(error) && (error.code === 'OVERDRAFT' || error.code === 'HARD_CAP_RETRO')) {
      setFormError({
        text: t(
          error.code === 'HARD_CAP_RETRO'
            ? 'materials.purchaseForm.errors.hardCapRetro'
            : isCredit
              ? 'materials.purchaseForm.errors.overdraftAdvance'
              : 'materials.purchaseForm.errors.overdraft',
        ),
        previewJson,
      });
      return;
    }
    const field = isFieldRefusal(error) ? blamedField(error) : undefined;
    const message =
      field && isFieldRefusal(error) ? serverFieldMessage(t, field, error) : undefined;
    if (field && message) form.setError(field, { message });
    // The beh and due date fields are off a cash form: their text goes to the toast.
    if (message && (isCredit || (field !== 'advance' && field !== 'dueDate'))) return;
    toast.error(message ?? writeErrorText(error));
  };

  // One save and one quick supplier at a time (owner rule 2026-11-09): taken at the click, before the validation.
  const inFlight = useInFlight();
  // A close mid quick add would drop the pick of the new supplier (gate G-4).
  const isBusy = inFlight.pending || quickSupplier.isPending;
  const submit = form.handleSubmit((formValues) => {
    setFormError(null);
    if (isDuePast) return;
    // Idempotency key per request body: a lost response retried does not buy twice, and an edited form (another beh)
    // is a new purchase, not a replay of the first.
    const body = toRequest(farmId, formValues);
    const json = JSON.stringify(body);
    const clientUuid = idempotencyKeys.get(json) ?? crypto.randomUUID();
    idempotencyKeys.set(json, clientUuid);
    return create.mutateAsync(
      { ...body, clientUuid },
      {
        onSuccess: (purchase) => {
          toast.success(
            // The beh's amount is left out for a reader without the money.
            purchase.advance?.amount !== undefined
              ? t('materials.purchaseForm.createdAdvance', {
                  amount: formatMoney(purchase.advance.amount),
                })
              : t('materials.purchaseForm.created', { docNo: purchase.docNo }),
          );
          close();
        },
        onError: handleError,
      },
    );
  });

  const materialOptions = (catalog.data ?? []).map((item) => ({
    value: item.id,
    label: item.name,
  }));
  const activePeople = (employees.data ?? []).filter((person) => person.active);
  const toOption = (person: (typeof activePeople)[number]) => ({
    value: person.id,
    label: person.name,
  });
  const personOptions = activePeople.map(toOption);
  // «Ödəyən» lists only people allowed to pay out of the kassa (R-53, P:15232): employees with the grant and the system
  // users the backend names (an Owner always). Not asked without the money: nothing is paid then.
  const payerOptions = useCashPayerOptions(seesMoney ? farmId : '');
  const supplierOptions = (suppliers.data ?? []).map((party) => ({
    value: party.id,
    label: party.name,
  }));
  // The worker and material full forms belong to modules not built yet: their rows show «tezliklə» (Q17).
  const staff = useNewStaff();

  return (
    <Drawer
      open
      onOpenChange={(open) => !open && close()}
      // `close` keeps only the material, Tip, Ödəniş and the persons (Q721 a): a change to any other field is lost, so
      // it asks first (OB gate G-3, Q729 b). A pending save keeps the drawer: its answer (toast, field errors) needs it
      // mounted.
      dirty={Object.keys(form.formState.dirtyFields).some((name) => !KEPT.has(name))}
      busy={isBusy}
      width="wide"
      title={t('materials.purchaseForm.title')}
      description={t('materials.purchaseForm.subtitle')}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={isBusy}>
              {t('common.actions.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="material-purchase"
            size="lg"
            // A fresh overdraft answer blocks the save like the prototype (P:13764). The save does not wait for the
            // preview: the backend refuses an overdraft on save (409).
            disabled={!isComplete || overdraft !== null || advanceIssue !== null}
            loading={inFlight.pending}
          >
            {t('common.actions.save')}
          </Button>
        </>
      }
    >
      <form
        id="material-purchase"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        className="flex flex-col gap-[14px]"
      >
        {formError?.previewJson === previewJson && (
          <Callout tone="danger">{formError.text}</Callout>
        )}
        <Field
          label={t('materials.purchaseForm.material')}
          labelHint={t('materials.purchaseForm.materialHint')}
          size="compact"
          error={fieldError(errors.materialId)}
        >
          {(control) => (
            <FormSearchSelect
              {...control}
              control={form.control}
              name="materialId"
              options={materialOptions}
              placeholder={t('materials.purchaseForm.materialPlaceholder')}
              emptyText={t('materials.purchaseForm.noMaterial')}
              add={{
                fullLabel: t('materials.purchaseForm.addMaterial'),
                onFull: () => setIsAddingMaterial(true),
              }}
            />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('materials.purchaseForm.quantity')}
            size="compact"
            required
            error={fieldError(errors.quantity)}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('quantity')}
                inputMode="decimal"
                className="tnum"
              />
            )}
          </Field>
          <Field
            label={t('materials.purchaseForm.price')}
            size="compact"
            error={
              isMoneyBad(values.price)
                ? t('validation.moneyDecimals')
                : previewField === 'price'
                  ? previewText
                  : fieldError(errors.price)
            }
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('price')}
                inputMode="decimal"
                className="tnum"
              />
            )}
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('materials.purchaseForm.kind')} size="compact">
            {(control) => (
              <Select {...control} {...form.register('kind')}>
                {KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {t(`materials.purchaseForm.kinds.${kind}`)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t('materials.purchaseForm.pay')} size="compact">
            {(control) => (
              <Select {...control} {...form.register('pay')}>
                {pays.map((pay) => (
                  <option key={pay} value={pay}>
                    {t(`materials.purchaseForm.pays.${pay}`)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        {movesMoney && (
          <div>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={t('materials.purchaseForm.assignedBy')}
                size="compact"
                required
                error={fieldError(errors.assignedById)}
              >
                {(control) => (
                  <FormSearchSelect
                    {...control}
                    control={form.control}
                    name="assignedById"
                    options={personOptions}
                    placeholder={t('materials.purchaseForm.personPlaceholder')}
                    emptyText={t('materials.purchaseForm.noPerson')}
                    add={staff.add(farmId, (id) =>
                      form.setValue('assignedById', id, {
                        shouldDirty: true,
                        shouldValidate: true,
                      }),
                    )}
                    inputClassName="px-3 py-[10px]"
                  />
                )}
              </Field>
              {(!isCredit || hasAdvance) && (
                <Field
                  label={t('materials.purchaseForm.paidBy')}
                  size="compact"
                  required
                  error={fieldError(errors.paidById)}
                >
                  {(control) => (
                    <FormSearchSelect
                      {...control}
                      control={form.control}
                      name="paidById"
                      options={payerOptions}
                      placeholder={t('materials.purchaseForm.personPlaceholder')}
                      emptyText={t('materials.purchaseForm.noPerson')}
                      add={staff.add(farmId)}
                      inputClassName="px-3 py-[10px]"
                    />
                  )}
                </Field>
              )}
            </div>
            <p className="mt-[14px] text-[10.5px] text-subtle">
              {t('materials.purchaseForm.personsNote', { name: user.name })}
            </p>
          </div>
        )}
        {movesMoney && isCredit && (
          <div className="flex flex-col gap-3">
            <Field
              label={t('materials.purchaseForm.dueDate')}
              size="compact"
              showOptional
              hint={t('materials.purchaseForm.dueDateHint')}
              error={
                isDuePast ? t('materials.purchaseForm.errors.duePast') : fieldError(errors.dueDate)
              }
            >
              {(control) => (
                <Input
                  {...control}
                  {...form.register('dueDate')}
                  type="date"
                  min={today}
                  className="tnum"
                />
              )}
            </Field>
            {seesMoney && (
              <Field
                label={t('materials.purchaseForm.advance')}
                size="compact"
                showOptional
                hint={t('materials.purchaseForm.advanceHint')}
                error={
                  isMoneyBad(values.advance)
                    ? t('validation.moneyDecimals')
                    : advanceIssue === 'OVER_AMOUNT'
                      ? t('materials.purchaseForm.errors.advanceOverAmount', {
                          amount: formatMoney(figures?.amount ?? 0),
                        })
                      : overdraft?.kind === 'PAST_DATE'
                        ? t('materials.purchaseForm.errors.advanceOverPastDate', {
                            farm: farmName,
                            date: formatDate(values.date),
                            balance: moneyText(overdraft.balance),
                          })
                        : overdraft
                          ? t('materials.purchaseForm.errors.advanceOverBalance', {
                              farm: farmName,
                              balance: moneyText(overdraft.balance),
                            })
                          : values.advance.trim() !== '' && !isPrice(values.advance)
                            ? t('materials.purchaseForm.errors.advanceInvalid')
                            : fieldError(errors.advance)
                }
              >
                {(control) => (
                  <Input
                    {...control}
                    {...form.register('advance')}
                    inputMode="decimal"
                    placeholder="0.00"
                    className="tnum"
                  />
                )}
              </Field>
            )}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('materials.purchaseForm.supplier')}
            labelHint={t('materials.purchaseForm.supplierHint')}
            size="compact"
            // A server answer (inactive supplier) only; the credit note below is the prototype's own (P:5114).
            error={
              errors.partyId?.message === t('materials.purchaseForm.errors.supplier')
                ? undefined
                : fieldError(errors.partyId)
            }
          >
            {(control) => (
              <>
                <FormSearchSelect
                  {...control}
                  control={form.control}
                  name="partyId"
                  options={supplierOptions}
                  placeholder={t('materials.purchaseForm.supplierPlaceholder')}
                  emptyText={t('materials.purchaseForm.noSupplier')}
                  loading={quickSupplier.isPending}
                  add={{
                    fullLabel: t('materials.purchaseForm.addSupplier'),
                    onFull: () => setIsAddingSupplier(true),
                    quickLabel: (name) => t('materials.purchaseForm.quickSupplier', { name }),
                    onQuick: quickSupplier.add,
                  }}
                />
                {/* Shown on every priced credit purchase, like the prototype (`matPartyNeed`, P:5114). */}
                {movesMoney && isCredit && (
                  <p className="mt-1 text-[11px] font-semibold text-danger">
                    {t('materials.purchaseForm.errors.supplier')}
                  </p>
                )}
              </>
            )}
          </Field>
          <Field
            label={t('materials.purchaseForm.date')}
            size="compact"
            required
            error={fieldError(errors.date)}
          >
            {(control) => (
              <Input
                {...control}
                {...form.register('date')}
                type="date"
                max={today}
                className="tnum"
              />
            )}
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-[10px] rounded-[10px] border border-border bg-canvas px-[14px] py-3">
          <span className="text-[12.5px] text-muted">{t('materials.purchaseForm.cost')}</span>
          <span className="tnum text-[16px] font-bold text-ink">
            {/* Without quantity and price the backend sends no amount; the prototype shows «0 ₼» (P:5119). */}
            {figures ? formatMoney(figures.amount ?? 0) : '—'}
          </span>
        </div>
        {/* Before the first answer the balance is «—»; a failed preview says so and the save still goes. */}
        <p className="tnum text-[11px] font-semibold text-subtle">
          {t('materials.purchaseForm.kassa', {
            farm: farmName,
            balance: preview.data ? moneyText(preview.data.cashBalance) : '—',
          })}
        </p>
        {previewError && !previewText && (
          <p role="alert" className="text-badge font-semibold text-danger">
            {t(errorMessageKey(previewError))}
          </p>
        )}
        {/* On credit only a beh takes cash: its overdraft shows on the beh field. */}
        {overdraft && !isCredit && (
          <Callout tone="danger" className="font-semibold">
            {overdraft.kind === 'PAST_DATE'
              ? t('materials.purchaseForm.overdraftPastDate', {
                  farm: farmName,
                  date: formatDate(values.date),
                  balance: moneyText(overdraft.balance),
                  amount: formatMoney(figures?.amount ?? 0),
                })
              : t('materials.purchaseForm.overdraft', {
                  farm: farmName,
                  balance: moneyText(overdraft.balance),
                })}
          </Callout>
        )}
      </form>
      {isAddingSupplier && (
        <PartyFormDialog
          open
          onOpenChange={setIsAddingSupplier}
          type="SUPPLIER"
          farmId={farmId}
          party={null}
          canDelete={false}
          onDelete={() => undefined}
          onSaved={(party) => pickSupplier(party.id)}
        />
      )}
      {isAddingMaterial && (
        // The registry «Yeni material»: the saved material, or a duplicate's existing one, goes into the purchase
        // (P:16158-16159, P:16539; owner Q260 a, Q255 a, planned).
        <MaterialFormDialog
          row={null}
          farmId={farmId}
          onClose={() => setIsAddingMaterial(false)}
          onSaved={(id) =>
            form.setValue('materialId', id, {
              shouldDirty: true,
              shouldValidate: form.formState.isSubmitted,
            })
          }
        />
      )}
      {staff.dialog}
    </Drawer>
  );
}
