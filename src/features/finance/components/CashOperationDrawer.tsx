import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { termVars, useTerm, useWriteErrorText } from '@/features/farm-scope';
import { QEPIK_PER_MANAT, toScaled, useEmployeesQuery } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { useNewStaff } from '@/features/registry';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, Drawer, Field, Input, SearchSelect, Select, toast } from '@/shared/ui';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useCreateCashOperationMutation } from '../api/useFinanceMutations';
import { useCashAccountsQuery, useCashOperationPreviewQuery } from '../api/useFinanceQueries';
import { FORM_INPUT } from '../formInput';
import { isMoney } from '../schemas';
import type {
  CashOperationKind,
  CashOperationPreviewRequest,
  CashOperationRequest,
} from '../types';

/** Prototype order (P:15708); «Açılış qalığı» is offered until the kassa has one (Q52 a). */
const OPS: CashOperationKind[] = ['TRANSFER', 'OWNER_WITHDRAWAL', 'CASH_IN', 'CASH_OUT'];
/** Money leaves the kassa: both persons are named (F-6, P:15741). */
const OUT_OPS: readonly CashOperationKind[] = ['TRANSFER', 'OWNER_WITHDRAWAL', 'CASH_OUT'];
/** The reason a cash out needs (S9:90, P:15728). */
const MIN_NOTE = 3;

const inputClasses = FORM_INPUT;
const BOX =
  'rounded-control border border-divider bg-canvas px-3 py-[10px] text-compact font-semibold text-muted tnum';
const SUB = 'mt-[5px] text-[11px] font-semibold text-subtle tnum';

type Errors = Partial<
  Record<'amount' | 'date' | 'farm' | 'other' | 'note' | 'assignedById' | 'executedById', string>
>;

/** Request fields the backend blames (`details.field`) -> form field. */
const FORM_FIELD: Record<string, keyof Errors> = {
  amount: 'amount',
  businessDate: 'date',
  counterFarmId: 'other',
  note: 'note',
  assignedById: 'assignedById',
  executedById: 'executedById',
};

/**
 * F4 «Kassa əməliyyatı» (FINANCE_SPEC 3.4, P:5993-6044, logic P:15707-15745): transfer between farms, owner withdrawal,
 * other cash in / out, and the farm's opening (Q52 a). With a farm picked above, the kassa is that farm's; a transfer
 * then asks the direction and the other farm. In «Bütün bağlar» the kassas are picked. The balances are
 * `/accounts/cash`; the overdraft is the backend's preview answer (AN-96). `POST /v1/cash-operations` (FN-3).
 */
export function CashOperationDrawer({
  activeFarmId,
  initial,
  onClose,
}: {
  /** null = «Bütün bağlar». */
  activeFarmId: string | null;
  /** A prefill, like the Məsrəf drawer's «Sahibkar qoyuluşu yaz» (P:15606): amount in manat as typed. */
  initial?: {
    op: CashOperationKind;
    amount: string;
    note: string;
    date: string;
    /** A transfer's kassas («Qaytar», P:12574): the money leaves `from` for `to`. */
    from?: string;
    to?: string;
  };
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const user = useCurrentUser();
  const save = useCreateCashOperationMutation();
  const accounts = useCashAccountsQuery(null);
  const [clientUuid] = useState(() => crypto.randomUUID());
  const [op, setOp] = useState<CashOperationKind>(initial?.op ?? 'TRANSFER');
  // With one farm open the transfer runs from or to it; a prefill says which side that farm is on.
  const [isIncoming, setIsIncoming] = useState(initial?.from !== activeFarmId);
  const [other, setOther] = useState(
    (initial?.from === activeFarmId ? initial.to : initial?.from) ?? '',
  );
  const [from, setFrom] = useState(initial?.from ?? user.farms[0]?.id ?? '');
  const [to, setTo] = useState(initial?.to ?? '');
  const [debt, setDebt] = useState(true);
  const [amount, setAmount] = useState(initial?.amount ?? '');
  const [date, setDate] = useState(initial?.date ?? todayIso());
  const [counterparty, setCounterparty] = useState('');
  const [note, setNote] = useState(initial?.note ?? '');
  const [assignedById, setAssignedById] = useState('');
  const [executedById, setExecutedById] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [overdraftFor, setOverdraftFor] = useState<string | null>(null);

  const isLocked = activeFarmId !== null;
  const isTransfer = op === 'TRANSFER';
  // The kassa the money leaves (or, for money in, enters) and, for a transfer, the receiving one.
  const farmId = isTransfer
    ? isLocked
      ? isIncoming
        ? other
        : activeFarmId
      : from
    : (activeFarmId ?? from);
  const counterFarmId = isTransfer ? (isLocked ? (isIncoming ? activeFarmId : other) : to) : '';
  // The kassa orchard's term (owner Q128).
  const terms = termVars(useTerm(farmId || undefined));
  const isOut = OUT_OPS.includes(op);
  const isIn = op === 'CASH_IN';
  const isNoteShort = op === 'CASH_OUT' && note.trim().length < MIN_NOTE;

  const farms = accounts.data?.farms ?? [];
  const nameOf = (id: string) => user.farms.find((farm) => farm.id === id)?.name ?? '';
  const balanceOf = (id: string) => farms.find((farm) => farm.farmId === id)?.balance;
  const balanceLine = (id: string) => {
    const balance = balanceOf(id);
    return t('finance.cashOp.balanceOf', {
      farm: nameOf(id) || '—',
      amount: balance === undefined ? '…' : formatMoney(balance),
    });
  };
  /** «Quba Bağı kassası · qalıq X» of the farm picked above (P:15721). */
  const kassaBox = (id: string) => {
    const balance = balanceOf(id);
    return t('finance.cashOp.kassaOf', {
      farm: nameOf(id),
      amount: balance === undefined ? '…' : formatMoney(balance),
    });
  };
  const kassaFarm = activeFarmId ?? from;
  const canOpen = farms.some((farm) => farm.farmId === kassaFarm && !farm.hasOpening);
  const ops = canOpen ? [...OPS, 'OPENING' as const] : OPS;

  // The payer (or receiver) is at the kassa the money leaves (or enters); a transfer may be ordered from either farm.
  const sourceEmployees = useEmployeesQuery(farmId || kassaFarm);
  const counterEmployees = useEmployeesQuery(counterFarmId || farmId || kassaFarm);
  const toOptions = (people: { id: string; name: string; active: boolean }[]) =>
    people
      .filter((person) => person.active)
      .map((person) => ({ value: person.id, label: person.name }));
  // «Ödəyən» needs the kassa-out permission, «Qəbul edən» the kassa-in one (R-53, P:16178-16179); the flags are the
  // backend's (AN-91, AN-116).
  const executorOptions = toOptions(
    (sourceEmployees.data ?? []).filter((person) =>
      isIn ? person.canReceive !== false : person.canPayOut !== false,
    ),
  );
  const orderOptions = [
    ...new Map(
      toOptions([...(sourceEmployees.data ?? []), ...(counterEmployees.data ?? [])]).map(
        (option) => [option.value, option],
      ),
    ).values(),
  ];
  // Other farms, other people: a picked person of the old farms is not sent.
  const farmsKey = `${farmId}|${counterFarmId}`;
  const [personsFor, setPersonsFor] = useState(farmsKey);
  if (personsFor !== farmsKey) {
    setPersonsFor(farmsKey);
    setAssignedById('');
    setExecutedById('');
  }
  // «Açılış qalığı» belongs to a kassa without one: another kassa drops it back to the default operation.
  if (op === 'OPENING' && accounts.data && !canOpen) setOp('TRANSFER');
  const staff = useNewStaff();

  const previewBody: CashOperationPreviewRequest | null =
    farmId && (!isTransfer || counterFarmId)
      ? {
          op,
          farmId,
          ...(isTransfer ? { counterFarmId } : {}),
          ...(isMoney(amount) ? { amount: toScaled(amount, QEPIK_PER_MANAT) } : {}),
        }
      : null;
  const previewJson = JSON.stringify(previewBody);
  const { debounced, isCurrent } = useDebouncedBody(previewBody);
  const preview = useCashOperationPreviewQuery(debounced);
  const isFresh = isFreshAnswer(preview, isCurrent);
  const figures = isFresh ? preview.data : undefined;
  const overdraft = figures?.overdraft ?? null;

  const personsOk = isOut
    ? assignedById !== '' && executedById !== ''
    : !isIn || executedById !== '';
  const isComplete =
    isMoney(amount) &&
    toScaled(amount, QEPIK_PER_MANAT) > 0 &&
    farmId !== '' &&
    date !== '' &&
    (!isTransfer || (counterFarmId !== '' && counterFarmId !== farmId)) &&
    !isNoteShort &&
    personsOk;

  const touch = () => setErrors({});

  const handleError = (error: Error) => {
    if (isApiError(error) && error.code === 'OVERDRAFT') {
      setOverdraftFor(previewJson);
      return;
    }
    if (isApiError(error) && error.rule === 'FN-h') {
      toast.error(t('finance.cashOp.errors.openingExists'));
      return;
    }
    const field = isApiError(error) && error.field ? FORM_FIELD[error.field] : undefined;
    if (isApiError(error) && error.code === 'VALIDATION' && field) {
      const message =
        error.rule === '3.0.9-3'
          ? t('finance.payment.errors.futureDate')
          : field === 'note'
            ? t('finance.cashOp.noteNeeded')
            : field === 'amount'
              ? t('validation.positiveNumber')
              : t('validation.required');
      setErrors({ [field]: message });
      return;
    }
    toast.error(writeErrorText(error));
  };

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  const submit = () => {
    if (!isComplete || !figures || overdraft || !farmId) return;
    setOverdraftFor(null);
    const body: CashOperationRequest = {
      op,
      farmId,
      amount: toScaled(amount, QEPIK_PER_MANAT),
      businessDate: date,
      clientUuid,
      ...(isTransfer && counterFarmId ? { counterFarmId, debt } : {}),
      ...((op === 'CASH_IN' || op === 'CASH_OUT') && counterparty.trim()
        ? { counterparty: counterparty.trim() }
        : {}),
      ...(isOut ? { assignedById, executedById } : {}),
      ...(isIn ? { executedById } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    return save.mutateAsync(body, {
      onSuccess: (operation) => {
        toast.success(t('finance.cashOp.saved', { docNo: operation.docNo }));
        onClose();
      },
      onError: handleError,
    });
  };

  const farmSelect = (
    control: object,
    value: string,
    onChange: (id: string) => void,
    exclude?: string | null,
  ) => (
    <Select
      {...control}
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
        touch();
      }}
      className={inputClasses}
    >
      {value === '' && <option value="">{t('finance.cashOp.pickFarm')}</option>}
      {user.farms
        .filter((farm) => farm.id !== exclude)
        .map((farm) => (
          <option key={farm.id} value={farm.id}>
            {farm.name}
          </option>
        ))}
    </Select>
  );

  const personPicker = (
    value: string,
    onChange: (id: string) => void,
    control: object,
    options: { value: string; label: string }[],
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
      add={staff.add(farmId || kassaFarm, (id) => {
        onChange(id);
        touch();
      })}
      inputClassName="px-3 py-[10px]"
    />
  );

  return (
    <Drawer
      open
      // A pending save keeps the drawer: its answer (toast, field errors) needs it mounted.
      onOpenChange={(open) => !open && !inFlight.pending && onClose()}
      width="kassa"
      title={t('finance.cashOp.title')}
      description={t('finance.cashOp.subtitle')}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={inFlight.pending}>
            {t('common.actions.cancel')}
          </Button>
          <Button
            type="submit"
            form="finance-cash-operation"
            size="lg"
            // R-01 is the backend's answer for this amount: the save waits for it.
            disabled={!isComplete || !figures || overdraft !== null}
            loading={inFlight.pending}
          >
            {t('finance.cashOp.save')}
          </Button>
        </>
      }
    >
      <form
        id="finance-cash-operation"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        // The prototype's blocks sit 15px apart on a phone and 19px from 768px up (measured), the checkbox 15px.
        className="flex flex-col gap-[15px] md:gap-[19px]"
      >
        {overdraftFor === previewJson && (
          <Callout tone="danger">{t('finance.payment.errors.overdraftSaved')}</Callout>
        )}
        {isFresh && preview.isError && (
          <Callout tone="danger">{t(errorMessageKey(preview.error))}</Callout>
        )}
        <Field label={t('finance.cashOp.kind')} size="compact">
          {(control) => (
            <div>
              <Select
                {...control}
                value={op}
                onChange={(event) => {
                  setOp(event.target.value as CashOperationKind);
                  touch();
                }}
                className={inputClasses}
              >
                {ops.map((item) => (
                  <option key={item} value={item}>
                    {t(`finance.cashOp.ops.${item}.label`)}
                  </option>
                ))}
              </Select>
              <p className="mt-1.5 rounded-lg border border-divider bg-canvas px-[11px] py-2 text-badge leading-[1.55] text-muted">
                {op === 'TRANSFER'
                  ? isLocked
                    ? t('finance.cashOp.ops.TRANSFER.descActive', {
                        farm: nameOf(activeFarmId),
                      })
                    : t('finance.cashOp.ops.TRANSFER.descAll')
                  : t(`finance.cashOp.ops.${op}.desc`, terms)}
              </p>
            </div>
          )}
        </Field>

        {isTransfer && isLocked && (
          <div className="flex flex-col gap-3">
            <div>
              <span className="mb-1.5 block text-label font-semibold text-ink-2">
                {t('finance.cashOp.farm')}{' '}
                <span className="font-medium text-subtle">{t('finance.cashOp.farmHint')}</span>
              </span>
              <div className={BOX}>{kassaBox(activeFarmId)}</div>
            </div>
            <div>
              <span className="mb-1.5 block text-label font-semibold text-ink-2">
                {t('finance.cashOp.direction')}
              </span>
              <div className="flex gap-2">
                {[true, false].map((incoming) => (
                  <button
                    key={String(incoming)}
                    type="button"
                    aria-pressed={isIncoming === incoming}
                    onClick={() => {
                      setIsIncoming(incoming);
                      touch();
                    }}
                    className={cn(
                      'flex-1 rounded-lg border px-[10px] py-[9px] text-center text-compact font-semibold',
                      isIncoming === incoming
                        ? 'border-brand-600 bg-brand-50 text-brand-700'
                        : 'border-border bg-surface text-muted',
                    )}
                  >
                    {t(incoming ? 'finance.cashOp.bring' : 'finance.cashOp.send')}
                  </button>
                ))}
              </div>
            </div>
            <Field label={t('finance.cashOp.otherFarm')} size="compact" error={errors.other}>
              {(control) => (
                <div>
                  {farmSelect(control, other, setOther, activeFarmId)}
                  <p className={SUB}>{other ? balanceLine(other) : '—'}</p>
                </div>
              )}
            </Field>
          </div>
        )}
        {isTransfer && !isLocked && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('finance.cashOp.from')} size="compact">
              {(control) => (
                <div>
                  {farmSelect(control, from, (id) => {
                    setFrom(id);
                    // «Haradan» onto the «Haraya» farm: the target is asked again.
                    if (id === to) setTo('');
                  })}
                  {from && <p className={SUB}>{balanceLine(from)}</p>}
                </div>
              )}
            </Field>
            <Field label={t('finance.cashOp.to')} size="compact" error={errors.other}>
              {(control) => (
                <div>
                  {farmSelect(control, to, setTo, from)}
                  {to && <p className={SUB}>{balanceLine(to)}</p>}
                </div>
              )}
            </Field>
          </div>
        )}
        {isTransfer && (
          // The prototype's checkbox keeps the browser's 13px box (P:6011).
          <label className="flex cursor-pointer items-center gap-2 md:-mb-1">
            <input
              type="checkbox"
              checked={debt}
              onChange={() => setDebt((value) => !value)}
              className="accent-brand-600"
            />
            <span className="text-compact font-semibold text-ink-2">
              {t('finance.cashOp.debt')}{' '}
              <span className="font-medium text-subtle">{t('finance.cashOp.debtHint')}</span>
            </span>
          </label>
        )}

        {!isTransfer && isLocked && (
          <div>
            <span className="mb-1.5 block text-label font-semibold text-ink-2">
              {t('finance.payment.kassa')}{' '}
              <span className="font-medium text-subtle">{t('finance.payment.kassaHint')}</span>
            </span>
            <div className={BOX}>{kassaBox(activeFarmId)}</div>
          </div>
        )}
        {!isTransfer && !isLocked && (
          <Field label={t('finance.payment.kassa')} size="compact">
            {(control) => (
              <div>
                {farmSelect(control, from, setFrom)}
                {from && <p className={SUB}>{balanceLine(from)}</p>}
              </div>
            )}
          </Field>
        )}

        {(op === 'CASH_IN' || op === 'CASH_OUT') && (
          <Field
            label={t('finance.cashOp.counterparty')}
            labelNote={t('finance.cashOp.optional')}
            size="compact"
          >
            {(control) => (
              <Input
                {...control}
                value={counterparty}
                onChange={(event) => setCounterparty(event.target.value)}
                placeholder={t('finance.cashOp.counterpartyPlaceholder')}
                className={inputClasses}
              />
            )}
          </Field>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('finance.payment.amount')} size="compact" required error={errors.amount}>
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
                className={cn(inputClasses, 'tnum')}
              />
            )}
          </Field>
          <Field label={t('finance.payment.date')} size="compact" required error={errors.date}>
            {(control) => (
              <Input
                {...control}
                type="date"
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                  touch();
                }}
                className={inputClasses}
              />
            )}
          </Field>
        </div>

        {overdraft && (
          <Callout tone="danger" className="text-label font-semibold">
            {t(isTransfer ? 'finance.cashOp.overdraftTransfer' : 'finance.cashOp.overdraft', {
              farm: nameOf(farmId),
              amount: formatMoney(overdraft.balance),
            })}
          </Callout>
        )}

        <Field
          label={t('finance.payment.note')}
          labelHint={t('finance.cashOp.noteHint')}
          size="compact"
          error={errors.note ?? (isNoteShort ? t('finance.cashOp.noteNeeded') : undefined)}
        >
          {(control) => (
            <Input
              {...control}
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
                touch();
              }}
              placeholder={t('finance.cashOp.notePlaceholder')}
              className={inputClasses}
            />
          )}
        </Field>

        {isOut && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={t('finance.cashOp.assignedBy')}
                size="compact"
                required
                error={errors.assignedById}
              >
                {(control) => personPicker(assignedById, setAssignedById, control, orderOptions)}
              </Field>
              <Field
                label={t('finance.payment.paidBy')}
                size="compact"
                required
                error={errors.executedById}
              >
                {(control) => personPicker(executedById, setExecutedById, control, executorOptions)}
              </Field>
            </div>
            <p className="text-caption text-subtle">
              {t('finance.cashOp.personsNote', { name: user.name })}
            </p>
          </>
        )}
        {isIn && (
          <Field
            label={t('finance.payment.receivedBy')}
            labelHint={t('finance.cashOp.receivedHint')}
            size="compact"
            required
            error={errors.executedById}
          >
            {(control) => personPicker(executedById, setExecutedById, control, executorOptions)}
          </Field>
        )}
      </form>
      {staff.dialog}
    </Drawer>
  );
}
