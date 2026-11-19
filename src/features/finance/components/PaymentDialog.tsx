import { Wallet } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useWriteErrorText } from '@/features/farm-scope';
import { fromScaled, QEPIK_PER_MANAT, toScaled, useEmployeesQuery } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { useNewStaff } from '@/features/registry';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, Field, Input, Modal, SearchSelect, toast } from '@/shared/ui';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useCreatePaymentMutation } from '../api/useFinanceMutations';
import { usePartyBalanceQuery, usePaymentPreviewQuery } from '../api/useFinanceQueries';
import { FORM_INPUT } from '../formInput';
import { isMoney, paymentFormSchema } from '../schemas';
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
  executedById: 'executedById',
};

/**
 * F5 «Ödə — {tərəf}» / «Ödəniş al — {tərəf}» (FINANCE_SPEC 3.5, P:3219-3270, logic P:15752-15790, P:16049-16058).
 * The open balance, the picked records' sum, the overpay, the kassa and its overdraft, and the earliest date come from
 * `POST /v1/payments/preview` (AN-96); nothing is added here. One receipt carries the picked records as `targets`
 * (owner §24 Q2 a; the prototype writes one receipt per record). A wage debt goes to `/payments/wages`.
 */
export function PaymentDialog({ payee, onClose }: { payee: PaymentPayee; onClose: () => void }) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const user = useCurrentUser();
  const save = useCreatePaymentMutation();
  const employees = useEmployeesQuery(payee.farmId);
  const isOut = payee.direction === 'OUT';
  const isWage = payee.partyType === 'WORKER';
  // The open records are listed for money going out only, like the prototype (`payBreakRows`, P:15803).
  const party = usePartyBalanceQuery(payee.farmId, payee.partyId, { enabled: isOut });
  const [clientUuid] = useState(() => crypto.randomUUID());
  const [values, setValues] = useState<PaymentFormValues>({
    amount: fromScaled(payee.open, QEPIK_PER_MANAT),
    assignedById: '',
    executedById: '',
    date: todayIso(),
    note: '',
  });
  // A Məsrəf row's «Ödə» opens with its record picked (P:9012); its remaining fills the amount like a pick.
  const [selected, setSelected] = useState<string[]>(payee.target ? [payee.target] : []);
  // The head names the target record until a pick toggle (P:16016-16018).
  const [headDocNo, setHeadDocNo] = useState(payee.targetDocNo);
  // A pick refills the amount with the picked records' sum once the backend has answered for that pick.
  const [fillPending, setFillPending] = useState(payee.target !== undefined);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [overdraftFor, setOverdraftFor] = useState<string | null>(null);

  const change = (patch: Partial<PaymentFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors({});
  };

  const previewBody: PaymentPreviewRequest = {
    farmId: payee.farmId,
    ...(isWage ? { categoryId: payee.partyId } : { partyId: payee.partyId }),
    direction: payee.direction,
    ...(isMoney(values.amount) ? { amount: toQepik(values.amount) } : {}),
    targets: selected,
    ...(payee.target ? { recordId: payee.target } : {}),
  };
  const previewJson = JSON.stringify(previewBody);
  const { debounced, isCurrent } = useDebouncedBody(previewBody);
  const preview = usePaymentPreviewQuery(debounced);
  const isFresh = isFreshAnswer(preview, isCurrent);
  const figures = isFresh ? preview.data : undefined;
  // The kassa balance and the earliest date do not depend on the typed amount: the last answer is good to show.
  const lastFigures = preview.data;

  if (fillPending && figures) {
    setFillPending(false);
    setValues((current) => ({
      ...current,
      // Only the record it was opened from, or nothing picked: the record's cap (P:16018); other picks: their sum.
      amount: fromScaled(
        selected.some((id) => id !== payee.target)
          ? (figures.targetsRemaining ?? figures.open)
          : figures.open,
        QEPIK_PER_MANAT,
      ),
    }));
  }

  // The earliest date depends on the picked records: only the answer for this pick counts.
  const minDate = figures?.minDate ?? null;
  // An order check of two dates, not a figure: B10 is also the backend's 422.
  const isDateEarly = minDate !== null && values.date !== '' && values.date < minDate;
  const overdraft = figures?.overdraft ?? null;
  const isComplete =
    paymentFormSchema.safeParse(values).success && (!isOut || values.assignedById !== '');
  const farmName = user.farms.find((farm) => farm.id === payee.farmId)?.name ?? '';

  const toggle = (id: string) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
    setHeadDocNo(undefined);
    setFillPending(true);
  };

  const handleError = (error: Error) => {
    if (isApiError(error) && error.code === 'OVERDRAFT') {
      // R-01: the kassa moved since the preview; the refreshed preview shows the new balance.
      setOverdraftFor(previewJson);
      return;
    }
    // Menecer over the wage debt: 403 with the debt in `details.owed` (S9:180); a farm out of scope has none.
    const details = isApiError(error) ? error.details : null;
    if (
      isApiError(error) &&
      error.code === 'FORBIDDEN_SCOPE' &&
      typeof details === 'object' &&
      details !== null &&
      'owed' in details
    ) {
      toast.error(t('finance.payment.errors.overWage'));
      return;
    }
    const field = isApiError(error) && error.field ? FORM_FIELD[error.field] : undefined;
    if (isApiError(error) && error.code === 'VALIDATION' && field) {
      const message =
        error.rule === 'B10'
          ? t('finance.payment.errors.dateEarly', { date: formatDate(minDate ?? values.date) })
          : error.rule === '3.0.9-3'
            ? t('finance.payment.errors.futureDate')
            : field === 'amount'
              ? t('validation.positiveNumber')
              : t('validation.required');
      setErrors({ [field]: message });
      return;
    }
    if (isApiError(error) && error.rule === '3.9.5-target') {
      toast.error(t('finance.payment.errors.target'));
      return;
    }
    toast.error(writeErrorText(error));
  };

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  const submit = () => {
    if (!isComplete || !figures || overdraft || isDateEarly) return;
    setOverdraftFor(null);
    const common = {
      farmId: payee.farmId,
      amount: toQepik(values.amount),
      businessDate: values.date,
      targets: selected,
      executedById: values.executedById,
      ...(isOut ? { assignedById: values.assignedById } : {}),
      ...(values.note.trim() ? { note: values.note.trim() } : {}),
      clientUuid,
    };
    const body: PaymentRequest = isWage
      ? { ...common, categoryId: payee.partyId }
      : { ...common, partyId: payee.partyId, direction: payee.direction };
    return save.mutateAsync(body, {
      onSuccess: (payment) => {
        toast.success(t('finance.payment.saved', { docNo: payment.docNo }));
        onClose();
      },
      onError: handleError,
    });
  };

  const toOptions = (people: typeof employees.data) =>
    (people ?? [])
      .filter((person) => person.active)
      .map((person) => ({ value: person.id, label: person.name }));
  const personOptions = toOptions(employees.data);
  // «Ödəyən» needs the kassa-out permission, «Qəbul edən» the kassa-in one (R-53, P:16182); the backend's flags.
  const executorOptions = toOptions(
    employees.data?.filter((person) =>
      isOut ? person.canPayOut !== false : person.canReceive !== false,
    ),
  );
  // The full worker form belongs to a module not built yet: the add row shows «tezliklə» (Q17).
  const staff = useNewStaff();
  // Oldest first, like the allocator closes them (P:15824).
  const rows = (party.data?.items ?? []).toSorted((a, b) =>
    a.businessDate.localeCompare(b.businessDate),
  );
  // The backend's maximum once it answered (a record's cap, P:9152), the row's figure before.
  const open = formatMoney(lastFigures?.open ?? payee.open);
  const intro = headDocNo
    ? t('finance.payment.intro.record', { amount: open, docNo: headDocNo })
    : isOut
      ? t('finance.payment.intro.out', { amount: open })
      : payee.partyType === 'CUSTOMER'
        ? t('finance.payment.intro.inCustomer', { amount: open })
        : t('finance.payment.intro.inRefund', { amount: open });
  const breakNote =
    selected.length > 0
      ? t('finance.payment.breakdown.noteSelected', { count: selected.length })
      : t('finance.payment.breakdown.note');

  return (
    <Modal
      open
      // A pending save keeps the modal: its answer (toast, field errors) needs it mounted.
      onOpenChange={(isOpen) => !isOpen && !inFlight.pending && onClose()}
      width="movement"
      grows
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
          <Button variant="secondary" size="lg" onClick={onClose} disabled={inFlight.pending}>
            {t('finance.payment.dismiss')}
          </Button>
          <Button
            type="submit"
            form="finance-payment"
            size="lg"
            // The overdraft and the overpay are the backend's answer for this amount: the save waits for it.
            disabled={
              !isComplete || !figures || overdraft !== null || isDateEarly || save.isPending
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
        {isFresh && preview.isError && (
          <Callout tone="danger">{t(errorMessageKey(preview.error))}</Callout>
        )}
        {overdraftFor === previewJson && (
          <Callout tone="danger">{t('finance.payment.errors.overdraftSaved')}</Callout>
        )}
        {isOut && rows.length > 0 && (
          <div className="max-h-[180px] overflow-y-auto rounded-[10px] border border-divider px-3 py-[10px]">
            <p className="mb-1 text-[11px] font-bold tracking-[.03em] text-muted uppercase">
              {t('finance.payment.breakdown.title')}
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
            <p className="mt-[7px] text-[11px] leading-normal text-subtle">{breakNote}</p>
          </div>
        )}
        {figures && figures.overpay > 0 && (
          <Callout tone="warning" className="text-label font-semibold">
            {t(isOut ? 'finance.payment.overpay.out' : 'finance.payment.overpay.in', {
              open: formatMoney(figures.open),
              amount: formatMoney(toQepik(values.amount)),
              over: formatMoney(figures.overpay),
            })}
          </Callout>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('finance.payment.amount')} size="compact" required error={errors.amount}>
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
                amount: lastFigures ? formatMoney(lastFigures.cashBalance) : '…',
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
                value={values.executedById}
                onChange={(id) => change({ executedById: id })}
                placeholder={t('finance.payment.personPlaceholder')}
                emptyText={t('finance.payment.noPerson')}
                add={staff.add(payee.farmId, (id) => change({ executedById: id }))}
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
          <Field label={t('finance.payment.note')} size="compact">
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
