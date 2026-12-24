import { Wallet } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useWriteErrorText } from '@/features/farm-scope';
import { fromScaled, QEPIK_PER_MANAT, toScaled, useEmployeesQuery } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { useNewStaff } from '@/features/registry';
import { isApiError, isFieldRefusal } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  DialogClose,
  Field,
  InfoTip,
  Input,
  Modal,
  SearchSelect,
  toast,
} from '@/shared/ui';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { useCreatePaymentMutation } from '../api/useFinanceMutations';
import {
  useCashPayerOptions,
  usePayeeItemsQuery,
  usePaymentPreviewQuery,
} from '../api/useFinanceQueries';
import { FORM_INPUT } from '../formInput';
import { isRefusal, moneyText, refusalDetail, retroText } from '../records';
import { isMoney, isOverAmount, paymentFormSchema } from '../schemas';
import type {
  PaymentFormValues,
  PaymentPayee,
  PaymentPreviewRequest,
  PaymentRequest,
} from '../types';

const toQepik = (value: string) => toScaled(value, QEPIK_PER_MANAT);
const inputClasses = FORM_INPUT;

type FieldErrors = Partial<Record<keyof PaymentFormValues, string>>;

/** Request fields the backend blames (`details.field`) -> form field. */
const FORM_FIELD: Record<string, keyof PaymentFormValues> = {
  amount: 'amount',
  businessDate: 'date',
  assignedById: 'assignedById',
  paidById: 'executedById',
  receivedById: 'executedById',
  note: 'note',
};
const MAX_NOTE = 200;

/**
 * F5 «Ödə — {tərəf}» / «Ödəniş al — {tərəf}» (FINANCE_SPEC 3.5, P:3219-3270, logic P:15752-15790, P:16049-16058).
 * The open balance, the picked records' sum, the overpay, the kassa and its overdraft, and the earliest date come from
 * `POST /v1/payments/preview` (BR-08, AN-96); nothing is added here. A refused preview (4xx) shuts the save and says why;
 * without an answer (5xx, no network) the figures are «—» and the save is the backend's (D-j1). One receipt carries the picked records (owner §24 Q2 a): a party on
 * `/payments` with `targets[{eventId} | {openingId}]`, a crew by its category on `/payments/wages` (owner Q556
 * re-decided b, `categoryId` pending BR-78; the picks as `eventIds`), a monthly employee on `/payments/employees`. The
 * payer / receiver is the farm's cash list (employees with the grant and system users, R-53); «Ödəyən» opens with the
 * signed-in user when the list has them (Q63 b).
 */
export function PaymentDialog({ payee, onClose }: { payee: PaymentPayee; onClose: () => void }) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const user = useCurrentUser();
  const save = useCreatePaymentMutation();
  const employees = useEmployeesQuery(payee.farmId);
  const isOut = payee.direction === 'OUT';
  const isWage = payee.partyType === 'WORKER';
  const isEmployee = payee.partyType === 'EMPLOYEE';
  // The open records are listed for money going out only, like the prototype (`payBreakRows`, P:15803).
  const party = usePayeeItemsQuery(payee, { enabled: isOut });
  // «Ödəyən» / «Qəbul edən»: the farm's cash list for the direction (R-53, P:16182; OQ2 §49 Y5).
  const executorOptions = useCashPayerOptions(payee.farmId, isOut ? 'OUT' : 'IN');
  const retryKey = useRetryKey();
  const [values, setValues] = useState<PaymentFormValues>({
    amount: payee.open === null ? '' : fromScaled(payee.open, QEPIK_PER_MANAT),
    assignedById: payee.assignedById ?? '',
    executedById: '',
    date: todayIso(),
    note: '',
  });
  // A Məsrəf row's «Ödə» opens with its record picked (P:9012); its remaining fills the amount like a pick.
  const [selected, setSelected] = useState<string[]>(payee.target ? [payee.target] : []);
  // The head names the target record until a pick toggle (P:16016-16018).
  const [headDocNo, setHeadDocNo] = useState(payee.targetDocNo);
  // A pick refills the amount with the picked records' sum once the backend has answered for that pick.
  const [fillPending, setFillPending] = useState(payee.target !== undefined || payee.open === null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [overdraftFor, setOverdraftFor] = useState<string | null>(null);

  const change = (patch: Partial<PaymentFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors({});
  };

  const previewBody: PaymentPreviewRequest = {
    farmId: payee.farmId,
    // A crew by its category, a monthly employee by `employeeId` (as its save, FF-g-1), else a registry party.
    ...(isWage
      ? { categoryId: payee.partyId }
      : isEmployee
        ? { employeeId: payee.partyId }
        : { partyId: payee.partyId }),
    direction: payee.direction,
    ...(isMoney(values.amount) && !isOverAmount(values.amount)
      ? { amount: toQepik(values.amount) }
      : {}),
    targets: selected,
    ...(payee.target ? { recordId: payee.target } : {}),
  };
  const previewJson = JSON.stringify(previewBody);
  const { debounced, isCurrent } = useDebouncedBody(previewBody);
  const preview = usePaymentPreviewQuery(debounced);
  const isFresh = isFreshAnswer(preview, isCurrent);
  const refusal = isFresh && isRefusal(preview.error) ? preview.error : null;
  const figures = isFresh && !preview.isError ? preview.data : undefined;
  // The kassa balance and the earliest date do not depend on the typed amount: the last answer is good to show.
  const lastFigures = preview.data;

  // Owner Q717 a, Q722 a: a change from the start values asks first. The backend's refill of the amount is no change of
  // the user's: the refilled amount is the start (a refill after a pick toggle is dirty by the picks anyway).
  const [amountStart, setAmountStart] = useState(values.amount);
  if (fillPending && figures) {
    setFillPending(false);
    // Only the record it was opened from, or nothing picked: the record's cap (P:16018); other picks: their sum.
    const sum = selected.some((id) => id !== payee.target)
      ? (figures.targetsRemaining ?? figures.open)
      : figures.open;
    // Hidden money fills nothing: the amount is typed.
    if (sum !== null) {
      const filled = fromScaled(sum, QEPIK_PER_MANAT);
      setValues((current) => ({ ...current, amount: filled }));
      setAmountStart(filled);
    }
  }
  const dirty =
    useChanged(
      values.assignedById,
      values.executedById,
      values.date,
      values.note.trim(),
      selected,
    ) || values.amount.trim() !== amountStart;

  // Q63 b: the signed-in user pays when the farm's cash list has them; a pick replaces it.
  const ownPayer = (isOut && executorOptions.find((option) => option.isMe)?.value) || '';
  const executedById = values.executedById || ownPayer;

  // The earliest date depends on the picked records: only the answer for this pick counts.
  const minDate = figures?.minDate ?? null;
  // An order check of two dates, not a figure: B10 is also the backend's 422.
  const isDateEarly = minDate !== null && values.date !== '' && values.date < minDate;
  const overdraft = figures?.overdraft ?? null;
  // openapi `note` maxLength 200 (owner Q572 a; BG6 G-25).
  const isNoteLong = values.note.trim().length > MAX_NOTE;
  const isComplete =
    paymentFormSchema.safeParse({ ...values, executedById }).success &&
    (!isOut || values.assignedById !== '') &&
    !isNoteLong;
  const farmName = user.farms.find((farm) => farm.id === payee.farmId)?.name ?? '';

  const toggle = (id: string) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
    setHeadDocNo(undefined);
    // The old amount belongs to the old picks: empty until the new ones' figures fill it.
    change({ amount: '' });
    setFillPending(true);
  };

  const refusalText = (error: Error) =>
    isApiError(error) && error.rule === '3.9.5-target'
      ? t('finance.payment.errors.target')
      : writeErrorText(error);
  const handleError = (error: Error) => {
    if (isApiError(error) && error.code === 'OVERDRAFT') {
      // R-01: the kassa moved since the preview; the refreshed preview shows the new balance.
      setOverdraftFor(previewJson);
      return;
    }
    // The day: a past one the kassa would close below zero, one before a debt it names, or one to come (no field named).
    const retro = retroText(t, error);
    const debtDate = isApiError(error) ? refusalDetail(error, 'debtDate') : null;
    if (retro || debtDate) {
      setErrors({
        date: retro ?? t('finance.payment.errors.dateEarly', { date: formatDate(debtDate ?? '') }),
      });
      return;
    }
    const field =
      isApiError(error) && error.rule === '3.0.9-3'
        ? 'date'
        : isApiError(error) && error.field
          ? FORM_FIELD[error.field]
          : undefined;
    if (isFieldRefusal(error) && field) {
      const message =
        error.rule === 'R-53'
          ? t('finance.expenseForm.errors.noCashPermission')
          : error.rule === 'B10'
            ? t('finance.payment.errors.dateEarly', {
                date: formatDate(refusalDetail(error, 'minDate') ?? minDate ?? values.date),
              })
            : error.rule === '3.0.9-3'
              ? t('finance.payment.errors.futureDate')
              : field === 'amount'
                ? t('validation.positiveNumber')
                : field === 'note'
                  ? t(isNoteLong ? 'validation.textTooLong' : 'validation.textRefused')
                  : t('validation.required');
      setErrors({ [field]: message });
      return;
    }
    // Menecer over the wage or the employee's debt (S9:180; D26④: no advance from him): 403 with what is owed.
    const details = isApiError(error) ? error.details : null;
    if (
      isApiError(error) &&
      error.code === 'FORBIDDEN_SCOPE' &&
      typeof details === 'object' &&
      details !== null &&
      'owed' in details
    ) {
      toast.error(t(`finance.payment.errors.${isEmployee ? 'overEmployee' : 'overWage'}`));
      return;
    }
    toast.error(refusalText(error));
  };

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  const submit = () => {
    if (!isComplete || !isFresh || overdraft || isDateEarly || refusal) return;
    setOverdraftFor(null);
    const common = {
      farmId: payee.farmId,
      businessDate: values.date,
      amount: toQepik(values.amount),
      ...(values.note.trim() ? { note: values.note.trim() } : {}),
    };
    // Money out names who ordered it and who paid, money in who received it (R-26).
    const persons = isOut
      ? { assignedById: values.assignedById, paidById: executedById }
      : { receivedById: executedById };
    // A pick of the breakdown (or the record the dialog was opened from) by its kind.
    const kindOf = (id: string) =>
      party.data?.find((item) => item.id === id)?.kind ??
      (id === payee.target ? payee.targetKind : undefined);
    // The same content sent again keeps its key, a changed one takes a new one.
    const keyed = <T extends object>(content: T) => ({
      ...content,
      clientUuid: retryKey(content),
    });
    const body: PaymentRequest = isWage
      ? keyed({
          ...common,
          assignedById: values.assignedById,
          paidById: executedById,
          categoryId: payee.partyId,
          ...(selected.length > 0 ? { eventIds: selected } : {}),
        })
      : isEmployee
        ? keyed({
            ...common,
            assignedById: values.assignedById,
            paidById: executedById,
            employeeId: payee.partyId,
            ...(selected.length > 0 ? { eventIds: selected } : {}),
          })
        : keyed({
            ...common,
            ...persons,
            partyId: payee.partyId,
            direction: payee.direction,
            ...(selected.length > 0
              ? {
                  targets: selected.map((id) =>
                    kindOf(id) === 'OPENING' ? { openingId: id } : { eventId: id },
                  ),
                }
              : {}),
          });
    // The promise, not mutate's callbacks: a row paid in full leaves its list (and this dialog with its «Ödə») before the
    // other refetches end, and TanStack drops the callbacks of an unmounted observer (MX-3).
    return save.mutateAsync(body).then((payment) => {
      toast.success(t('finance.payment.saved', { docNo: payment.docNo }));
      onClose();
    }, handleError);
  };

  const personOptions = (employees.data ?? [])
    .filter((person) => person.active)
    .map((person) => ({ value: person.id, label: person.name }));
  // The full worker form belongs to a module not built yet: the add row shows «tezliklə» (Q17).
  const staff = useNewStaff();
  // Oldest first, like the allocator closes them (P:15824).
  const rows = (party.data ?? []).toSorted((a, b) => a.businessDate.localeCompare(b.businessDate));
  // The backend's maximum once it answered (a record's cap, P:9152), the row's figure before.
  const open = moneyText(lastFigures?.open ?? payee.open);
  const intro = headDocNo
    ? t('finance.payment.intro.record', { amount: open, docNo: headDocNo })
    : isOut
      ? t('finance.payment.intro.out', { amount: open })
      : payee.partyType === 'CUSTOMER'
        ? t('finance.payment.intro.inCustomer', { amount: open })
        : t('finance.payment.intro.inRefund', { amount: open });

  return (
    <Modal
      open
      onOpenChange={(isOpen) => !isOpen && onClose()}
      dirty={dirty}
      // A pending save keeps the modal: its answer (toast, field errors) needs it mounted.
      busy={inFlight.pending}
      width="movement"
      grows
      // 22px at the sides below 960 px (P:3262, audit M-23).
      className="max-lg:px-[22px]"
      variant="confirm"
      title={
        t(isOut ? 'finance.payment.titleOut' : 'finance.payment.titleIn', {
          party: payee.partyName,
        }) + (headDocNo ? ` · ${headDocNo}` : '')
      }
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-brand-100">
          <Wallet aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('finance.payment.dismiss')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="finance-payment"
            size="lg"
            // An overdraft or a refusal of the preview blocks, as does one still asked: its figures belong to other picks.
            // A failed one does not (D-j1): the backend's 409 decides, and the form warns of an overpay.
            disabled={
              !isComplete ||
              !isFresh ||
              overdraft !== null ||
              refusal !== null ||
              isDateEarly ||
              save.isPending
            }
            loading={inFlight.pending}
          >
            {t('finance.payment.save')}
          </Button>
        </>
      }
    >
      <form
        id="finance-payment"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        className="flex flex-col gap-3"
      >
        <p className="-mt-1 text-compact leading-normal text-muted tnum">{intro}</p>
        {overdraftFor === previewJson && (
          <Callout tone="danger">{t('finance.payment.errors.overdraftSaved')}</Callout>
        )}
        {refusal && <Callout tone="danger">{refusalText(refusal)}</Callout>}
        {isOut && rows.length > 0 && (
          <div className="max-h-[180px] overflow-y-auto rounded-[10px] border border-divider px-3 py-[10px]">
            <p className="mb-1 flex items-center gap-1 text-[11px] font-bold tracking-[.03em] text-muted uppercase">
              {t('finance.payment.breakdown.title')}
              <InfoTip>{t('finance.payment.breakdown.note')}</InfoTip>
            </p>
            <ul>
              {rows.map((item) => {
                const isPicked = selected.includes(item.id);
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-[9px] border-t border-canvas py-[5px] text-badge"
                  >
                    <span className="flex-none font-bold text-ink-2 tnum">{item.docNo ?? '—'}</span>
                    <span className="flex-none text-subtle tnum">
                      {formatDate(item.businessDate)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-muted" title={item.description}>
                      {item.description || t(`finance.payment.itemKinds.${item.kind}`)}
                    </span>
                    <span className="flex-none font-bold text-danger-strong tnum">
                      {formatMoney(item.remaining)}
                    </span>
                    {isPicked && (
                      <span className="flex-none rounded-[6px] bg-brand-100 px-[7px] py-[3px] text-[10px] font-bold tracking-[.03em] text-brand-700 uppercase">
                        {t('finance.payment.breakdown.picked')}
                      </span>
                    )}
                    <button
                      type="button"
                      aria-pressed={isPicked}
                      onClick={() => toggle(item.id)}
                      className={cn(
                        'flex-none rounded-[7px] border bg-surface px-[11px] py-1 text-[11px] font-bold pointer-coarse:min-h-11',
                        isPicked ? 'border-border text-muted' : 'border-brand-600 text-brand-700',
                      )}
                    >
                      {t(
                        isPicked
                          ? 'finance.payment.breakdown.unpick'
                          : 'finance.payment.breakdown.pick',
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            {selected.length > 0 && (
              <p className="mt-[7px] text-[11px] leading-normal text-subtle">
                {t('finance.payment.breakdown.noteSelected', { count: selected.length })}
              </p>
            )}
          </div>
        )}
        {isFresh && preview.isError && !refusal && (
          <Callout tone="warning" className="text-label font-semibold">
            {t('finance.payment.noFigures')}
          </Callout>
        )}
        {figures && figures.overpay !== null && figures.overpay > 0 && (
          <Callout tone="warning" className="text-label font-semibold">
            {t(isOut ? 'finance.payment.overpay.out' : 'finance.payment.overpay.in', {
              open: moneyText(figures.open),
              amount: formatMoney(toQepik(values.amount)),
              over: formatMoney(figures.overpay),
            })}
          </Callout>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('finance.payment.amount')}
            size="compact"
            required
            error={isOverAmount(values.amount) ? t('validation.overLimit') : errors.amount}
          >
            {(control) => (
              <Input
                {...control}
                value={values.amount}
                onChange={(event) => {
                  setFillPending(false);
                  change({ amount: event.target.value });
                }}
                // Text with a decimal keyboard, not type=number: a number input drops «1,2» (the app's decimal comma).
                inputMode="decimal"
                className={cn(inputClasses, 'tnum')}
              />
            )}
          </Field>
          <div>
            <span className="mb-1.5 block text-label font-semibold text-ink-2">
              {t('finance.payment.kassa')}{' '}
              <span className="font-medium text-subtle">{t('finance.payment.kassaHint')}</span>
            </span>
            {/* The payee's own farm pays: another farm's kassa would be an inter-farm debt (AN-102). */}
            <div className="rounded-control border border-divider bg-canvas px-3 py-[10px] text-compact font-semibold text-muted tnum">
              {t('finance.payment.kassaOf', {
                farm: farmName,
                // No answer, or the money hidden, is no figure: «—».
                amount: lastFigures
                  ? moneyText(lastFigures.cashBalance)
                  : preview.isError
                    ? '—'
                    : '…',
              })}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {isOut && (
            <Field
              label={t('finance.payment.assignedBy')}
              size="compact"
              required
              error={errors.assignedById}
            >
              {(control) => (
                <SearchSelect
                  {...control}
                  options={personOptions}
                  value={values.assignedById}
                  onChange={(id) => change({ assignedById: id })}
                  placeholder={t('finance.payment.personPlaceholder')}
                  emptyText={t('finance.payment.noPerson')}
                  add={staff.add(payee.farmId, (id) => change({ assignedById: id }))}
                  inputClassName="px-3 py-[10px]"
                />
              )}
            </Field>
          )}
          <Field
            label={t(isOut ? 'finance.payment.paidBy' : 'finance.payment.receivedBy')}
            size="compact"
            required
            error={errors.executedById}
          >
            {(control) => (
              <SearchSelect
                {...control}
                options={executorOptions}
                value={executedById}
                onChange={(id) => change({ executedById: id })}
                placeholder={t('finance.payment.personPlaceholder')}
                emptyText={t('finance.payment.noPerson')}
                // A new person has no kassa permission yet: not put into the payer picker (Q349 a).
                add={staff.add(payee.farmId)}
                inputClassName="px-3 py-[10px]"
              />
            )}
          </Field>
        </div>
        <p className="-mt-1.5 text-caption text-subtle">
          {t('finance.payment.personsNote', { name: user.name })}
        </p>
        {overdraft && (
          <Callout tone="danger" className="text-label font-semibold">
            {t('finance.payment.overdraft', {
              farm: farmName,
              amount: formatMoney(overdraft.balance),
            })}
          </Callout>
        )}
        <div className="-mb-[3px] grid grid-cols-2 gap-3">
          <Field
            label={t('finance.payment.date')}
            size="compact"
            required
            error={
              errors.date ??
              (isDateEarly && minDate
                ? t('finance.payment.errors.dateEarly', { date: formatDate(minDate) })
                : undefined)
            }
          >
            {(control) => (
              <Input
                {...control}
                type="date"
                value={values.date}
                min={minDate ?? undefined}
                onChange={(event) => change({ date: event.target.value })}
                className={inputClasses}
              />
            )}
          </Field>
          <Field
            label={t('finance.payment.note')}
            size="compact"
            error={errors.note ?? (isNoteLong ? t('validation.textTooLong') : undefined)}
          >
            {(control) => (
              <Input
                {...control}
                value={values.note}
                onChange={(event) => change({ note: event.target.value })}
                placeholder={t('finance.payment.notePlaceholder')}
                className={inputClasses}
              />
            )}
          </Field>
        </div>
      </form>
      {staff.dialog}
    </Modal>
  );
}
