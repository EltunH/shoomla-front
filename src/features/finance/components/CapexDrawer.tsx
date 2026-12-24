import { Info } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { termVars, useTerm, useWriteErrorText } from '@/features/farm-scope';
import { QEPIK_PER_MANAT, toScaled, useEmployeesQuery } from '@/features/field-work';
import { useParcelLabel, useProductName } from '@/features/land';
import { todayIso, useActiveParcels } from '@/features/plantings';
import {
  FinCategoryFormDialog,
  PartyFormDialog,
  QuickSimilarChoice,
  usePartyPickerQuery,
  useNewStaff,
  useQuickFinCategory,
} from '@/features/registry';
import { isApiError, isFieldRefusal } from '@/shared/api';
import { useDebouncedBody, isFreshAnswer } from '@/shared/hooks/useDebouncedBody';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { cn } from '@/shared/lib/cn';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  DialogClose,
  Drawer,
  Field,
  Input,
  SearchSelect,
  Select,
  toast,
} from '@/shared/ui';
import { useCreateExpenseMutation } from '../api/useFinanceMutations';
import {
  useCashPayerOptions,
  useExpensePreviewQuery,
  useFinanceCategoriesQuery,
} from '../api/useFinanceQueries';
import { FORM_INPUT, FORM_LABEL, SEG, SEG_OFF, SEG_ON } from '../formInput';
import { useQuickParty } from '../hooks/useQuickParty';
import { useFinancePermissions } from '../permissions';
import { isRefusal, moneyText, retroText } from '../records';
import { isMoney, MAX_RECORD_AMOUNT } from '../schemas';

/** openapi `CreateFinEventRequestDTO.note` maxLength. */
const MAX_NOTE = 200;
import type { ExpensePreviewRequest, ExpenseRequest } from '../types';
import { OverdraftBox, RetroDateNote, type TopUp } from './MoneyFormNotes';

/** «Ödənildi / Veriləcək (borc)» (P:5979): the prototype's «Köhnə qeyd» handler has no button (FINANCE_SPEC 3.3). */
const PAYMENTS = ['PAID', 'OWED'] as const;
/** «Obyekt» options over several kvartals (`_groupOptsFor`, P:15314); a product's group carries its id (AN-120). */
const WHOLE_FARM = 'farm';
const ALL_PARCELS = 'group:ALL';
const PRODUCT_PREFIX = 'group:';

type Errors = Partial<
  Record<'amount' | 'date' | 'category' | 'party' | 'assignedById' | 'paidById', string>
>;

/** Request fields the backend blames (`details.field`) -> form field. */
const FORM_FIELD: Record<string, keyof Errors> = {
  amount: 'amount',
  businessDate: 'date',
  categoryId: 'category',
  partyId: 'party',
  assignedById: 'assignedById',
  paidById: 'paidById',
};

/**
 * F3 «Yeni sərmayə» (FINANCE_SPEC 3.3, P:5946-5991, logic P:15676-15706): a one-off investment without a quantity on
 * the whole farm, a group of kvartals or one kvartal, paid or owed with the R-26 persons. Same endpoint as Məsrəf with
 * `kind CAPEX` (PFn:78); the kassa and the overdraft are the backend's preview (AN-96). No closed-season gate: a
 * Sərmayə does not enter the cost price.
 */
export function CapexDrawer({
  activeFarmId,
  onClose,
  onTopUp,
}: {
  /** The orchard picked in the header: a write needs one («Bütün bağlar» is view only, OQ-2 c). */
  activeFarmId: string;
  onClose: () => void;
  onTopUp: (topUp: TopUp) => void;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const user = useCurrentUser();
  const save = useCreateExpenseMutation();
  const retryKey = useRetryKey();
  const [farmId, setFarmId] = useState(activeFarmId);
  const [date, setDate] = useState(todayIso());
  const [categoryId, setCategoryId] = useState('');
  const [object, setObject] = useState('');
  const [partyId, setPartyId] = useState('');
  const [amount, setAmount] = useState('');
  // A writer without the money records a debt only: the backend refuses them a paid one (403).
  const { seesMoney } = useFinancePermissions();
  const payments = seesMoney ? PAYMENTS : PAYMENTS.filter((item) => item !== 'PAID');
  const [pickedPayment, setPayment] = useState<(typeof PAYMENTS)[number]>('PAID');
  const payment = seesMoney ? pickedPayment : 'OWED';
  const [assignedById, setAssignedById] = useState('');
  const [paidById, setPaidById] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [isAddingParty, setIsAddingParty] = useState(false);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  // The save's 409 (the kassa moved, or a day after the date goes below zero), for the body it was sent with.
  const [refusedFor, setRefusedFor] = useState<{ json: string; text: string } | null>(null);

  const categories = useFinanceCategoriesQuery(farmId, 'CAPEX');
  const pickCategory = (id: string) => {
    setCategoryId(id);
    setErrors({});
  };
  // The registry's quick add and `srcat` form (P:15857-15863, P:16349; audit D-8): the drawer's orchard (Q266 a).
  const categoryOptions = (categories.data ?? []).map((category) => ({
    value: category.id,
    label: category.name,
  }));
  const quickCategory = useQuickFinCategory(farmId, 'CAPEX', pickCategory, categoryOptions);
  const suppliers = usePartyPickerQuery(farmId, 'SUPPLIER');
  const employees = useEmployeesQuery(farmId);
  const staff = useNewStaff();
  const parcels = useActiveParcels(farmId);
  // The form's own orchard names the parcels and the texts, also when it is not the header's (owner Q128, F2f I-18 / I-19).
  const parcelLabel = useParcelLabel(farmId || undefined);
  const terms = termVars(useTerm(farmId || undefined));
  const productName = useProductName(farmId);
  const touch = () => setErrors({});
  const pickParty = (id: string) => {
    setPartyId(id);
    touch();
  };
  const quickSupplier = useQuickParty(farmId, 'SUPPLIER', pickParty);

  const qepik = isMoney(amount) ? toScaled(amount, QEPIK_PER_MANAT) : 0;
  const previewBody: ExpensePreviewRequest | null =
    farmId && date
      ? { farmId, businessDate: date, payment, ...(qepik > 0 ? { amount: qepik } : {}) }
      : null;
  const previewJson = JSON.stringify(previewBody);
  const { debounced, isCurrent } = useDebouncedBody(previewBody);
  const preview = useExpensePreviewQuery(debounced);
  const isFresh = isFreshAnswer(preview, isCurrent);
  const figures = isFresh ? preview.data : undefined;
  // Refused (4xx): the reason shows and the save stays shut.
  const refusal = isFresh && isRefusal(preview.error) ? preview.error : null;
  // No answer (a server error, no connection) is no figure: «—», and the save goes, the backend decides (D-j1).
  const isPreviewMissing = isFresh && preview.isError && refusal === null;
  const overdraft = figures?.overdraft ?? null;
  // The last answer stays while an amount is retyped, but another farm's balance never shows under this name.
  const cashBalance = debounced?.farmId === farmId ? preview.data?.cashBalance : undefined;
  const needsPayer = payment === 'PAID';
  const isOverLimit = qepik > MAX_RECORD_AMOUNT;
  const isNoteLong = note.trim().length > MAX_NOTE;
  const canSave =
    refusal === null &&
    farmId !== '' &&
    date !== '' &&
    categoryId !== '' &&
    qepik > 0 &&
    !isOverLimit &&
    !isNoteLong &&
    (payment !== 'OWED' || partyId !== '') &&
    assignedById !== '' &&
    (!needsPayer || paidById !== '') &&
    (isPreviewMissing || (figures !== undefined && overdraft === null)) &&
    !save.isPending;

  const farmName = (id: string) => user.farms.find((farm) => farm.id === id)?.name ?? '';
  const toOptions = (people: { id: string; name: string }[]) =>
    people.map((person) => ({ value: person.id, label: person.name }));
  const active = (employees.data ?? []).filter((person) => person.active);
  const personOptions = toOptions(active);
  // «Ödəyən» is the farm's cash list: people with the grant and the system users (R-53, P:15954).
  const payerOptions = useCashPayerOptions(needsPayer ? farmId : '');
  const partyOptions = (suppliers.data ?? []).map((party) => ({
    value: party.id,
    label: party.name,
  }));
  const productIds = [...new Set(parcels.parcels.map((parcel) => parcel.productId))];
  const objectOptions = [
    // Its own value: the empty picker shows the placeholder, like the prototype (P:15989).
    { value: WHOLE_FARM, label: t('finance.capexForm.objectFarm', { farm: farmName(farmId) }) },
    ...(parcels.parcels.length > 0
      ? [
          {
            value: ALL_PARCELS,
            label: t('finance.capexForm.objectAll', {
              ...terms,
              farm: farmName(farmId),
              count: parcels.parcels.length,
            }),
          },
        ]
      : []),
    ...productIds.map((id) => ({
      value: `${PRODUCT_PREFIX}${id}`,
      label: t('finance.capexForm.objectProduct', {
        ...terms,
        product: productName(id),
        count: parcels.parcels.filter((parcel) => parcel.productId === id).length,
      }),
    })),
    ...parcels.parcels.map((parcel) => ({
      value: parcel.id,
      label: t('fieldWork.parcelName', {
        product: productName(parcel.productId, parcel.productName),
        label: parcelLabel(parcel),
      }),
    })),
  ];

  /** The field a refusal of the preview or the save blames, with its text; null = none on this form. */
  const fieldRefusal = (error: unknown): { field: keyof Errors; text: string } | null => {
    if (!isFieldRefusal(error)) return null;
    // A day to come names no field.
    if (error.rule === '3.0.9-3')
      return { field: 'date', text: t('finance.payment.errors.futureDate') };
    const field = error.field ? FORM_FIELD[error.field] : undefined;
    if (!field) return null;
    const text =
      error.rule === 'R-53'
        ? t('finance.expenseForm.errors.noCashPermission')
        : field === 'category'
          ? t('finance.capexForm.errors.category')
          : field === 'party'
            ? error.rule
              ? t('finance.expenseForm.errors.party')
              : t('finance.expenseForm.partyNeeded')
            : field === 'amount'
              ? t('validation.positiveNumber')
              : t('validation.required');
    return { field, text };
  };
  const refusedField = refusal && fieldRefusal(refusal);
  const shownErrors: Errors = {
    ...(refusedField ? { [refusedField.field]: refusedField.text } : {}),
    ...errors,
  };

  const handleError = (error: Error) => {
    const retro = retroText(t, error);
    if (retro !== null || (isApiError(error) && error.code === 'OVERDRAFT')) {
      setRefusedFor({
        json: previewJson,
        text: retro ?? t('finance.payment.errors.overdraftSaved'),
      });
      return;
    }
    const blamed = fieldRefusal(error);
    if (blamed) {
      setErrors({ [blamed.field]: blamed.text });
      return;
    }
    toast.error(writeErrorText(error));
  };

  const objectFields = (): Pick<ExpenseRequest, 'lines' | 'objectGroup'> => {
    if (!object || object === WHOLE_FARM) return {};
    if (object === ALL_PARCELS) return { objectGroup: 'ALL' };
    if (object.startsWith(PRODUCT_PREFIX)) {
      return { objectGroup: object.slice(PRODUCT_PREFIX.length) };
    }
    return { lines: [{ parcelId: object, amount: qepik }] };
  };

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  // Owner Q717 a: a form changed from its start values asks before it closes.
  const dirty = useChanged(
    farmId,
    date,
    categoryId,
    object,
    partyId,
    amount.trim(),
    payment,
    assignedById,
    paidById,
    note.trim(),
  );
  const submit = () => {
    if (!canSave) return;
    setRefusedFor(null);
    const content: Omit<ExpenseRequest, 'clientUuid'> = {
      kind: 'CAPEX',
      farmId,
      businessDate: date,
      categoryId,
      // The typed amount (a Sərmayə is never split by lines here).
      amount: qepik,
      payment,
      assignedById,
      ...objectFields(),
      ...(partyId ? { partyId } : {}),
      ...(needsPayer ? { paidById } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    return save.mutateAsync(
      { ...content, clientUuid: retryKey(content) },
      {
        onSuccess: (record) => {
          toast.success(t('finance.capexForm.saved', { docNo: record.docNo }));
          onClose();
        },
        onError: handleError,
      },
    );
  };

  const personPicker = (
    options: typeof personOptions,
    value: string,
    onChange: (id: string) => void,
    control: object,
    // A new person has no kassa permission yet (P:9596): not put into the payer picker (owner Q310 a).
    handOver = true,
  ) => (
    <SearchSelect
      {...control}
      options={options}
      value={value}
      onChange={(id) => {
        onChange(id);
        touch();
      }}
      placeholder={t('finance.payment.personPlaceholder')}
      emptyText={t('finance.payment.noPerson')}
      add={staff.add(
        farmId,
        handOver
          ? (id) => {
              onChange(id);
              touch();
            }
          : undefined,
      )}
      inputClassName="px-3 py-[10px]"
    />
  );

  return (
    <Drawer
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      // A pending save keeps the drawer: its answer (toast, field errors) needs it mounted.
      busy={inFlight.pending || quickSupplier.isPending}
      width="wide"
      title={t('finance.capexForm.title')}
      description={t('finance.capexForm.subtitle')}
      footer={
        <>
          <DialogClose asChild>
            <Button
              variant="secondary"
              size="lg"
              disabled={inFlight.pending || quickSupplier.isPending}
            >
              {t('common.actions.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="finance-capex"
            size="lg"
            // The kassa check is the backend's answer for this form: the save waits for it.
            disabled={!canSave}
            loading={inFlight.pending}
          >
            {t('finance.capexForm.save')}
          </Button>
        </>
      }
    >
      <form
        id="finance-capex"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        className="flex flex-col gap-[15px] md:gap-[19px]"
      >
        {refusedFor?.json === previewJson && <Callout tone="danger">{refusedFor.text}</Callout>}
        {refusal && !refusedField && <Callout tone="danger">{writeErrorText(refusal)}</Callout>}
        <div className="flex items-start gap-[9px] rounded-[10px] border border-view-border bg-selected px-[13px] py-[11px]">
          <Info aria-hidden className="mt-px size-[15px] flex-none text-view" />
          <p className="text-label leading-[1.55] text-view-ink">
            {t('finance.capexForm.infoStart')}
            <b>{t('finance.capexForm.infoBold')}</b>
            {t('finance.capexForm.infoMiddle')}
            <b>{t('finance.capexForm.infoMaterials')}</b>
            {t('finance.capexForm.infoEnd')}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('finance.expenseForm.farm')} size="compact">
            {(control) => (
              <Select
                {...control}
                value={farmId}
                // A supplier being added belongs to this farm: the farm waits for it.
                disabled={quickSupplier.isPending}
                onChange={(event) => {
                  // Another farm, other registers: what was picked for the old one is asked again.
                  setFarmId(event.target.value);
                  setCategoryId('');
                  setObject('');
                  setPartyId('');
                  setAssignedById('');
                  setPaidById('');
                  touch();
                }}
                className={FORM_INPUT}
              >
                {user.farms.map((farm) => (
                  <option key={farm.id} value={farm.id}>
                    {farm.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field
            label={t('finance.expenseForm.date')}
            size="compact"
            required
            error={shownErrors.date}
          >
            {(control) => (
              <div>
                <Input
                  {...control}
                  type="date"
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value);
                    touch();
                  }}
                  className={FORM_INPUT}
                />
                <RetroDateNote date={date} />
              </div>
            )}
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('finance.expenseForm.category')}
            labelNote={t('finance.expenseForm.categoryHint')}
            size="compact"
            required
            error={shownErrors.category}
          >
            {(control) => (
              <SearchSelect
                {...control}
                options={categoryOptions}
                value={categoryId}
                onChange={(id) => {
                  setCategoryId(id);
                  quickCategory.clear();
                  touch();
                }}
                placeholder={t('finance.capexForm.categoryPlaceholder')}
                emptyText={t('finance.expenseForm.noCategory')}
                add={{
                  fullLabel: t('finance.expenseForm.addCategory'),
                  onFull: () => setIsAddingCategory(true),
                  quickLabel: (name) => t('finance.expenseForm.quickCategory', { name }),
                  onQuick: quickCategory.add,
                }}
                loading={quickCategory.isPending}
                inputClassName="px-3 py-[10px]"
              />
            )}
          </Field>
          <QuickSimilarChoice quick={quickCategory} />
          <Field label={t('finance.capexForm.object')} size="compact">
            {(control) => (
              <SearchSelect
                {...control}
                options={objectOptions}
                value={object}
                onChange={setObject}
                placeholder={t('finance.capexForm.objectPlaceholder', terms)}
                emptyText={t('finance.capexForm.noObject')}
                inputClassName="px-3 py-[10px]"
              />
            )}
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('finance.expenseForm.party')}
            labelNote={t('finance.expenseForm.partyHint')}
            size="compact"
            error={shownErrors.party}
          >
            {(control) => (
              <SearchSelect
                {...control}
                options={partyOptions}
                value={partyId}
                onChange={pickParty}
                placeholder={t('finance.expenseForm.partyPlaceholder')}
                emptyText={t('finance.expenseForm.noParty')}
                add={{
                  fullLabel: t('finance.expenseForm.addParty'),
                  onFull: () => setIsAddingParty(true),
                  quickLabel: (name) => t('finance.expenseForm.quickParty', { name }),
                  onQuick: quickSupplier.add,
                }}
                loading={quickSupplier.isPending}
                inputClassName="px-3 py-[10px]"
              />
            )}
          </Field>
          <Field
            label={t('finance.expenseForm.amount')}
            size="compact"
            required
            error={shownErrors.amount ?? (isOverLimit ? t('validation.overLimit') : undefined)}
          >
            {(control) => (
              <Input
                {...control}
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  touch();
                }}
                // Text with a decimal keyboard, not type=number: a number input drops «1,2» (the app's decimal comma).
                inputMode="decimal"
                placeholder="0.00"
                className={cn(FORM_INPUT, 'tnum')}
              />
            )}
          </Field>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-3">
          <div>
            <span className={FORM_LABEL}>{t('finance.expenseForm.payment')}</span>
            <div className="flex flex-wrap gap-2">
              {payments.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={payment === item}
                  onClick={() => {
                    setPayment(item);
                    touch();
                  }}
                  className={cn(SEG, payment === item ? SEG_ON : SEG_OFF)}
                >
                  {t(`finance.expenseForm.pay.${item}`)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className={FORM_LABEL}>
              {t('finance.payment.kassa')}{' '}
              <span className="font-medium text-subtle">{t('finance.expenseForm.kassaHint')}</span>
            </span>
            <div className="rounded-control border border-divider bg-canvas px-3 py-[10px] text-compact font-semibold text-muted tnum">
              {t('finance.cashOp.kassaOf', {
                farm: farmName(farmId),
                amount:
                  cashBalance === undefined && !(isFresh && preview.isError)
                    ? '…'
                    : moneyText(cashBalance),
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('finance.cashOp.assignedBy')}
            size="compact"
            required
            error={shownErrors.assignedById}
          >
            {(control) => personPicker(personOptions, assignedById, setAssignedById, control)}
          </Field>
          {needsPayer && (
            <Field
              label={t('finance.payment.paidBy')}
              size="compact"
              required
              error={shownErrors.paidById}
            >
              {(control) => personPicker(payerOptions, paidById, setPaidById, control, false)}
            </Field>
          )}
        </div>
        <p className="text-caption text-subtle">
          {t('finance.capexForm.personsNote', { name: user.name })}
        </p>

        {overdraft && (
          <OverdraftBox overdraft={overdraft} farmId={farmId} date={date} onTopUp={onTopUp} />
        )}

        <Field
          label={t('finance.expenseForm.note')}
          labelNote={t('finance.expenseForm.noteHint')}
          size="compact"
          error={isNoteLong ? t('validation.textTooLong') : undefined}
        >
          {(control) => (
            <Input
              {...control}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('finance.capexForm.notePlaceholder', terms)}
              className={FORM_INPUT}
            />
          )}
        </Field>
      </form>
      {isAddingParty && (
        <PartyFormDialog
          open
          onOpenChange={setIsAddingParty}
          type="SUPPLIER"
          farmId={farmId}
          party={null}
          canDelete={false}
          onDelete={() => undefined}
          onSaved={(party) => pickParty(party.id)}
        />
      )}
      {isAddingCategory && (
        <FinCategoryFormDialog
          row={null}
          onClose={() => setIsAddingCategory(false)}
          drawer={{ kind: 'CAPEX', farmId, onSaved: pickCategory }}
        />
      )}
      {staff.dialog}
    </Drawer>
  );
}
