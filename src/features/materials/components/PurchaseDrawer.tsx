import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { MILLI, QEPIK_PER_MANAT, toScaled, useEmployeesQuery } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { PartyFormDialog, useCreatePartyMutation, useSuppliersQuery } from '@/features/registry';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useFieldError } from '@/shared/i18n';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { Button, Callout, Drawer, Field, Input, SearchSelect, Select, toast } from '@/shared/ui';
import { useCreatePurchaseMutation } from '../api/useMaterialsMutations';
import { useCatalogQuery, usePurchasePreviewQuery } from '../api/useMaterialsQueries';
import { isPrice, isQuantity, purchaseFormSchema } from '../schemas';
import type { PurchaseFormValues, PurchasePreviewRequest, PurchaseRequest } from '../types';

type PurchaseDrawerProps = {
  farmId: string;
  onClose: () => void;
};

const KINDS = ['CAPEX', 'EXPENSE'] as const;
const PAYS = ['CASH', 'BANK_TRANSFER', 'CREDIT', 'RETRO'] as const;

/** Request fields the backend blames (`details.field`) -> form field. */
const FORM_FIELD: Record<string, keyof PurchaseFormValues> = {
  materialId: 'materialId',
  quantityMilli: 'quantity',
  unitPrice: 'price',
  assignedById: 'assignedById',
  paidById: 'paidById',
  partyId: 'partyId',
  dueDate: 'dueDate',
  businessDate: 'date',
};

/**
 * Purchase body from the form (PMt:40, R-26): «Köhnə qeyd» sends `retro` and no pay method or persons; credit sends the
 * supplier and no payer; cash and bank send both persons.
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
  };
}

/**
 * F1 «Yeni anbar elementi» (MATERIALS_SPEC 3.1). «Xərc», the kassa balance and the overdraft decision come from
 * `POST /v1/purchases/preview` (AN-81); nothing is multiplied here. «Vəziyyət» is dropped (Q41: every purchase lands
 * «Anbarda»); «Beh» is iteration 2 (16i, AN-83).
 */
export function PurchaseDrawer({ farmId, onClose }: PurchaseDrawerProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const user = useCurrentUser();
  const create = useCreatePurchaseMutation(farmId);
  const catalog = useCatalogQuery(farmId);
  const employees = useEmployeesQuery(farmId);
  const suppliers = useSuppliersQuery(farmId);
  const createParty = useCreatePartyMutation(farmId);
  const [isAddingSupplier, setIsAddingSupplier] = useState(false);
  // One idempotency key per drawer: a retried POST after a lost response does not buy twice (PMt:40).
  const [clientUuid] = useState(() => crypto.randomUUID());
  // The 409 text belongs to the form it answered: any change that reaches the preview hides it.
  const [formError, setFormError] = useState<{ text: string; previewJson: string } | null>(null);
  const today = todayIso();

  const form = useForm<PurchaseFormValues>({
    resolver: zodResolver(purchaseFormSchema),
    // Prototype defaults «Sərmayə» + «Nağd», date today (P:6883, P:16440).
    defaultValues: {
      materialId: '',
      quantity: '',
      price: '',
      kind: 'CAPEX',
      pay: 'CASH',
      assignedById: '',
      paidById: '',
      partyId: '',
      dueDate: '',
      date: today,
    },
  });
  const values = useWatch({ control: form.control }) as PurchaseFormValues;
  const errors = form.formState.errors;
  const isRetro = values.pay === 'RETRO';
  const isCredit = values.pay === 'CREDIT';
  // An order check of two dates, not a figure: R-28 is also the backend's 422 (D-19).
  const isDuePast = isCredit && values.dueDate !== '' && values.dueDate < today;
  // Persons, due date and the supplier note only when money moves: priced and not «Köhnə qeyd» (P:13764-13776).
  const movesMoney = !isRetro && isPrice(values.price);
  // Save stays grey until the form is complete, like the prototype (`matOk`, P:13777; P:16454).
  const isComplete = purchaseFormSchema.safeParse(values).success && !isDuePast;
  const pickValue =
    (field: 'materialId' | 'assignedById' | 'paidById' | 'partyId') => (value: string) =>
      form.setValue(field, value, {
        shouldDirty: true,
        shouldValidate: form.formState.isSubmitted,
      });

  const previewJson = JSON.stringify(toPreview(farmId, values));
  const debouncedJson = useDebouncedValue(previewJson, 300);
  const preview = usePurchasePreviewQuery(
    useMemo(() => JSON.parse(debouncedJson) as PurchasePreviewRequest, [debouncedJson]),
  );
  const isFresh = debouncedJson === previewJson && !preview.isPlaceholderData;
  const figures = isFresh ? preview.data : undefined;
  const overdraft = figures?.overdraft ?? null;

  const farmName = user.farms.find((farm) => farm.id === farmId)?.name ?? '';
  const handleError = (error: unknown) => {
    // R-01: the kassa moved since the preview; the mutation re-reads it, the box below shows the new answer.
    if (isApiError(error) && error.code === 'OVERDRAFT') {
      setFormError({ text: t('materials.purchaseForm.errors.overdraft'), previewJson });
      return;
    }
    const field = isApiError(error) && error.field ? FORM_FIELD[error.field] : undefined;
    if (isApiError(error) && error.code === 'VALIDATION' && field) {
      const message =
        error.rule === 'R-28'
          ? t('materials.purchaseForm.errors.duePast')
          : error.rule === '3.0.9-3'
            ? t('materials.purchaseForm.errors.futureDate')
            : error.rule === '3.10.5-fk'
              ? t('materials.purchaseForm.errors.inactive')
              : error.rule === 'R-26' || (field === 'partyId' && !error.rule)
                ? field === 'partyId'
                  ? t('materials.purchaseForm.errors.supplier')
                  : t('validation.required')
                : (field === 'quantity' || field === 'price') && !error.rule
                  ? t('validation.positiveNumber')
                  : undefined;
      if (message) {
        form.setError(field, { message });
        return;
      }
    }
    toast.error(t(errorMessageKey(error)));
  };

  const submit = form.handleSubmit((formValues) => {
    setFormError(null);
    if (isDuePast) return;
    create.mutate(
      { ...toRequest(farmId, formValues), clientUuid },
      {
        onSuccess: (purchase) => {
          toast.success(t('materials.purchaseForm.created', { docNo: purchase.docNo }));
          onClose();
        },
        onError: handleError,
      },
    );
  });

  const materialOptions = (catalog.data ?? []).map((item) => ({
    value: item.id,
    label: item.name,
  }));
  const personOptions = (employees.data ?? [])
    .filter((person) => person.active)
    .map((person) => ({ value: person.id, label: person.name }));
  const supplierOptions = (suppliers.data ?? []).map((party) => ({
    value: party.id,
    label: party.name,
  }));
  // The worker and material full forms belong to modules not built yet: their rows show «tezliklə» (Q17).
  const personAdd = { fullLabel: t('materials.purchaseForm.addPerson') };
  // Prototype `_addParty` (P:15307): a typed name becomes a supplier of the farm with only its name.
  const quickSupplier = (name: string) =>
    createParty.mutate(
      {
        name,
        legalForm: null,
        category: null,
        phone: null,
        address: null,
        taxId: null,
        note: null,
        clientUuid: crypto.randomUUID(),
        farmId,
        type: 'SUPPLIER',
      },
      {
        onSuccess: (party) => pickValue('partyId')(party.id),
        onError: (error) => toast.error(t(errorMessageKey(error))),
      },
    );

  return (
    <Drawer
      open
      // A pending save keeps the drawer: its answer (toast, field errors) needs it mounted.
      onOpenChange={(open) => !open && !create.isPending && onClose()}
      width="wide"
      title={t('materials.purchaseForm.title')}
      description={t('materials.purchaseForm.subtitle')}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={create.isPending}>
            {t('common.actions.cancel')}
          </Button>
          <Button
            type="submit"
            form="material-purchase"
            size="lg"
            // The backend's overdraft answer blocks the save like the prototype (P:13764), so the save waits for a
            // fresh answer; 409 OVERDRAFT anyway.
            disabled={create.isPending || !isComplete || !isFresh || overdraft !== null}
            aria-busy={create.isPending}
          >
            {t('common.actions.save')}
          </Button>
        </>
      }
    >
      <form
        id="material-purchase"
        onSubmit={(event) => void submit(event)}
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
            <SearchSelect
              {...control}
              options={materialOptions}
              value={values.materialId}
              onChange={pickValue('materialId')}
              placeholder={t('materials.purchaseForm.materialPlaceholder')}
              emptyText={t('materials.purchaseForm.noMaterial')}
              add={{ fullLabel: t('materials.purchaseForm.addMaterial') }}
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
            error={fieldError(errors.price)}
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
                {PAYS.map((pay) => (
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
                  <SearchSelect
                    {...control}
                    options={personOptions}
                    value={values.assignedById}
                    onChange={pickValue('assignedById')}
                    placeholder={t('materials.purchaseForm.personPlaceholder')}
                    emptyText={t('materials.purchaseForm.noPerson')}
                    add={personAdd}
                    inputClassName="px-3 py-[10px]"
                  />
                )}
              </Field>
              {!isCredit && (
                <Field
                  label={t('materials.purchaseForm.paidBy')}
                  size="compact"
                  required
                  error={fieldError(errors.paidById)}
                >
                  {(control) => (
                    <SearchSelect
                      {...control}
                      options={personOptions}
                      value={values.paidById}
                      onChange={pickValue('paidById')}
                      placeholder={t('materials.purchaseForm.personPlaceholder')}
                      emptyText={t('materials.purchaseForm.noPerson')}
                      add={personAdd}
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
                <SearchSelect
                  {...control}
                  options={supplierOptions}
                  value={values.partyId}
                  onChange={pickValue('partyId')}
                  placeholder={t('materials.purchaseForm.supplierPlaceholder')}
                  emptyText={t('materials.purchaseForm.noSupplier')}
                  add={{
                    fullLabel: t('materials.purchaseForm.addSupplier'),
                    onFull: () => setIsAddingSupplier(true),
                    quickLabel: (name) => t('materials.purchaseForm.quickSupplier', { name }),
                    onQuick: quickSupplier,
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
        {preview.data && (
          <p className="tnum text-[11px] font-semibold text-subtle">
            {t('materials.purchaseForm.kassa', {
              farm: farmName,
              balance: formatMoney(preview.data.cashBalance),
            })}
          </p>
        )}
        {overdraft && (
          <Callout tone="danger" className="font-semibold">
            {overdraft.kind === 'PAST_DATE'
              ? t('materials.purchaseForm.overdraftPastDate', {
                  farm: farmName,
                  date: formatDate(values.date),
                  balance: formatMoney(overdraft.balance),
                  amount: formatMoney(figures?.amount ?? 0),
                })
              : t('materials.purchaseForm.overdraft', {
                  farm: farmName,
                  balance: formatMoney(overdraft.balance),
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
          onSaved={(party) => pickValue('partyId')(party.id)}
        />
      )}
    </Drawer>
  );
}
