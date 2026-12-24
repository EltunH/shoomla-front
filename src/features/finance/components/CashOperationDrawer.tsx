import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { termVars, useTerm, useWriteErrorText } from '@/features/farm-scope';
import { QEPIK_PER_MANAT, toScaled, useEmployeesQuery } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { useNewStaff, usePartyNamesQuery } from '@/features/registry';
import { isApiError, isFieldRefusal } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { formatMoney } from '@/shared/lib/format';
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
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { useCreateCashOperationMutation } from '../api/useFinanceMutations';
import {
  useCashAccountsQuery,
  useCashOperationPreviewQuery,
  useCashPayerOptions,
  useHasOpeningQuery,
} from '../api/useFinanceQueries';
import { FORM_INPUT } from '../formInput';
import { useFinancePermissions } from '../permissions';
import { isRefusal, moneyText, retroText } from '../records';
import { isMoney, isOverAmount } from '../schemas';
import type {
  CashOperationKind,
  CashOperationPreviewRequest,
  CashOperationRequest,
} from '../types';

/** Prototype order (P:15708); «Açılış qalığı» is offered until the kassa has one (Q52 a). */
const OPS: CashOperationKind[] = ['TRANSFER', 'OWNER_WITHDRAWAL', 'CASH_IN', 'CASH_OUT'];
/** What a writer without the money may record: the backend takes no cash out of the box from them (403). */
const BLIND_OPS: CashOperationKind[] = ['CASH_IN'];
/** Money leaves the kassa: both persons are named (F-6, P:15741). */
const OUT_OPS: readonly CashOperationKind[] = ['TRANSFER', 'OWNER_WITHDRAWAL', 'CASH_OUT'];
/** The reason a cash out needs (S9:90, P:15728). */
const MIN_NOTE = 3;
/** openapi `CreateCashOperationRequestDTO.note` maxLength. */
const MAX_NOTE = 200;

const inputClasses = FORM_INPUT;
const BOX =
  'rounded-control border border-divider bg-canvas px-3 py-[10px] text-compact font-semibold text-muted tnum';
const SUB = 'mt-[5px] text-[11px] font-semibold text-subtle tnum';

type Errors = Partial<
  Record<
    'amount' | 'date' | 'farm' | 'other' | 'note' | 'party' | 'assignedById' | 'executedById',
    string
  >
>;

/** Request fields the backend blames (`details.field`) -> form field. */
const FORM_FIELD: Record<string, keyof Errors> = {
  amount: 'amount',
  businessDate: 'date',
  counterFarmId: 'other',
  note: 'note',
  partyId: 'party',
  assignedById: 'assignedById',
  paidById: 'executedById',
  receivedById: 'executedById',
};
/** The backend's «one live opening a farm» (FN-h, BE finance.constant.ts `3.9.5-opening`). */
const OPENING_EXISTS = '3.9.5-opening';

/**
 * F4 «Kassa əməliyyatı» (FINANCE_SPEC 3.4, P:5993-6044, logic P:15707-15745): transfer between farms, owner withdrawal,
 * other cash in / out, and the farm's opening (Q52 a, offered while `GET /v1/cash-operations?op=OPENING` has none). The
 * kassa is the farm picked above («Bütün bağlar» is view only, OQ-2 c, BW7); a transfer asks the direction and the
 * other farm. The balances are `/accounts/cash`; the overdraft is the pending preview's answer (BR-08: without it no
 * figure, the save goes and the backend's 409 decides). `POST /v1/cash-operations`: who paid (`paidById`) or received
 * (`receivedById`) is an employee or a system user of the farm's cash list (OQ2 §49 Y5); a transfer keeps `debt`
 * (pending BR-62a, owner Q51 a, Q554 re-decided b), sent only with the switch on (Q594 b).
 */
export function CashOperationDrawer({
  activeFarmId,
  initial,
  onClose,
}: {
  /** The orchard picked in the header: its kassa. */
  activeFarmId: string;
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
  const accounts = useCashAccountsQuery();
  const opening = useHasOpeningQuery(activeFarmId);
  const retryKey = useRetryKey();
  const { seesMoney } = useFinancePermissions();
  const firstOp: CashOperationKind = seesMoney ? 'TRANSFER' : 'CASH_IN';
  const [op, setOp] = useState<CashOperationKind>(initial?.op ?? firstOp);
  // With one farm open the transfer runs from or to it; a prefill says which side that farm is on.
  const [isIncoming, setIsIncoming] = useState(initial?.from !== activeFarmId);
  const [other, setOther] = useState(
    (initial?.from === activeFarmId ? initial.to : initial?.from) ?? '',
  );
  const [debt, setDebt] = useState(true);
  const [amount, setAmount] = useState(initial?.amount ?? '');
  const [date, setDate] = useState(initial?.date ?? todayIso());
  const [partyId, setPartyId] = useState('');
  const [note, setNote] = useState(initial?.note ?? '');
  const [assignedById, setAssignedById] = useState('');
  // Who paid (money out) or received (money in): `paidById` / `receivedById` on the wire.
  const [executedById, setExecutedById] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  // The save's 409 (the kassa moved, or a day after the date goes below zero), for the amount it was sent with.
  const [refusedFor, setRefusedFor] = useState<{
    json: string;
    text: string;
  } | null>(null);

  const isTransfer = op === 'TRANSFER';
  // The kassa the money leaves (or, for money in, enters) and, for a transfer, the receiving one.
  const farmId = isTransfer && isIncoming ? other : activeFarmId;
  const counterFarmId = isTransfer ? (isIncoming ? activeFarmId : other) : '';
  // The kassa orchard's term (owner Q128).
  const terms = termVars(useTerm(farmId || undefined));
  const isOut = OUT_OPS.includes(op);
  const isIn = op === 'CASH_IN';
  const isNoteShort = op === 'CASH_OUT' && note.trim().length < MIN_NOTE;
  const isNoteLong = note.trim().length > MAX_NOTE;
  const isOverLimit = isOverAmount(amount);

  const nameOf = (id: string) => user.farms.find((farm) => farm.id === id)?.name ?? '';
  /** «…» only while the boxes are read; a balance the reader may not see, or a failed read, is «—». */
  const balanceOf = (id: string) =>
    accounts.isPending ? '…' : moneyText(accounts.data?.find((box) => box.farmId === id)?.balance);
  const balanceLine = (id: string) => {
    return t('finance.cashOp.balanceOf', {
      farm: nameOf(id) || '—',
      amount: balanceOf(id),
    });
  };
  /** «Quba Bağı kassası · qalıq X» of the farm picked above (P:15721). */
  const kassaBox = (id: string) => {
    return t('finance.cashOp.kassaOf', {
      farm: nameOf(id),
      amount: balanceOf(id),
    });
  };
  const canOpen = opening.data === false;
  const allowed = seesMoney ? OPS : BLIND_OPS;
  const ops = canOpen ? [...allowed, 'OPENING' as const] : allowed;

  // The payer (or receiver) is at the kassa the money leaves (or enters); a transfer may be ordered from either farm.
  const sourceEmployees = useEmployeesQuery(farmId || activeFarmId);
  const counterEmployees = useEmployeesQuery(counterFarmId || farmId || activeFarmId);
  const toOptions = (people: { id: string; name: string; active: boolean }[]) =>
    people
      .filter((person) => person.active)
      .map((person) => ({ value: person.id, label: person.name }));
  // «Ödəyən» / «Qəbul edən»: the farm's cash list for the direction, the backend's (R-53, P:16178-16179; OQ2 §49 Y5):
  // its employees with the owner's grant and its system users. A transfer's sender is a system user only (BE
  // cash-operation.service.ts `userOnly`, P selKsO).
  // Until a transfer's other farm is picked, the open farm's list (the pick resets with the farms, as before).
  const payers = useCashPayerOptions(isOut ? farmId || activeFarmId : '', 'OUT', isTransfer);
  const receivers = useCashPayerOptions(isIn ? activeFarmId : '', 'IN');
  const executorOptions = isIn ? receivers : payers;
  // Who brought / took the cash (Q553 a): a live party of the farm; a name that is no party goes in the note.
  const parties = usePartyNamesQuery(activeFarmId);
  const partyOptions = (parties.data ?? [])
    .filter((party) => party.active)
    .map((party) => ({ value: party.id, label: party.name }));
  const orderOptions = [
    ...new Map(
      toOptions([...(sourceEmployees.data ?? []), ...(counterEmployees.data ?? [])]).map(
        (option) => [option.value, option],
      ),
    ).values(),
  ];
  // Other farms or another cash list (in / out, a transfer's users only): a picked person of the old list is not sent.
  const farmsKey = `${farmId}|${counterFarmId}|${String(isIn)}|${String(isTransfer)}`;
  const [personsFor, setPersonsFor] = useState(farmsKey);
  if (personsFor !== farmsKey) {
    setPersonsFor(farmsKey);
    setAssignedById('');
    setExecutedById('');
  }
  // «Açılış qalığı» belongs to a kassa without one: another kassa drops it back to the default operation.
  if (op === 'OPENING' && opening.data === true) setOp(firstOp);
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
  // Refused (4xx): the reason shows and the save stays shut. No answer (a server error, no connection) is no figure: the
  // save goes, the backend's 409 decides (D-j1).
  const refusal = isFresh && isRefusal(preview.error) ? preview.error : null;
  const figures = isFresh ? preview.data : undefined;
  const overdraft = figures?.overdraft ?? null;
  const refused = refusedFor?.json === previewJson ? refusedFor.text : null;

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
    !isNoteLong &&
    !isOverLimit &&
    personsOk;

  const touch = () => setErrors({});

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
        : field === 'note'
          ? t('finance.cashOp.noteNeeded')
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
    if (isApiError(error) && (error.code === 'OVERDRAFT' || error.code === 'HARD_CAP_RETRO')) {
      setRefusedFor({
        json: previewJson,
        text:
          error.code === 'OVERDRAFT'
            ? t('finance.payment.errors.overdraftSaved')
            : (retroText(t, error) ?? t('finance.cashOp.hardCapRetro')),
      });
      return;
    }
    if (isApiError(error) && error.rule === OPENING_EXISTS) {
      toast.error(t('finance.cashOp.errors.openingExists'));
      return;
    }
    const blamed = fieldRefusal(error);
    if (blamed) {
      setErrors({ [blamed.field]: blamed.text });
      return;
    }
    toast.error(writeErrorText(error));
  };

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  // Owner Q717 a: a form changed from its start values (a top-up or return prefill included, Q722 a) asks first.
  const dirty = useChanged(
    op,
    isIncoming,
    other,
    debt,
    amount.trim(),
    date,
    partyId,
    note.trim(),
    assignedById,
    executedById,
  );
  const submit = () => {
    if (!isComplete || overdraft || refusal || !farmId) return;
    setRefusedFor(null);
    const hasParty = (op === 'CASH_IN' || op === 'CASH_OUT') && partyId !== '';
    const content: Omit<CashOperationRequest, 'clientUuid'> = {
      op,
      farmId,
      amount: toScaled(amount, QEPIK_PER_MANAT),
      businessDate: date,
      // Q594 b: `debt` only with the switch on; the real backend takes a transfer without it today (BR-62a).
      ...(isTransfer && counterFarmId ? { counterFarmId, ...(debt ? { debt } : {}) } : {}),
      ...(hasParty ? { partyId } : {}),
      ...(isOut ? { assignedById, paidById: executedById } : {}),
      ...(isIn ? { receivedById: executedById } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    return save.mutateAsync(
      { ...content, clientUuid: retryKey(content) },
      {
        onSuccess: (operation) => {
          toast.success(t('finance.cashOp.saved', { docNo: operation.docNo }));
          onClose();
        },
        onError: handleError,
      },
    );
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
    // A new person has no kassa permission yet: not put into the payer / receiver picker (Q349 a).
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
        farmId || activeFarmId,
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
      busy={inFlight.pending}
      width="kassa"
      title={t('finance.cashOp.title')}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('common.actions.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="finance-cash-operation"
            size="lg"
            // R-01 is the backend's answer for this amount: a preview's overdraft holds the save, no preview does not.
            disabled={!isComplete || overdraft !== null || refusal !== null}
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
                  ? t('finance.cashOp.ops.TRANSFER.descActive', { farm: nameOf(activeFarmId) })
                  : t(`finance.cashOp.ops.${op}.desc`, terms)}
              </p>
            </div>
          )}
        </Field>

        {isTransfer && (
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
            <Field label={t('finance.cashOp.otherFarm')} size="compact" error={shownErrors.other}>
              {(control) => (
                <div>
                  {farmSelect(control, other, setOther, activeFarmId)}
                  {/* Before a pick the prototype prints «— · qalıq 0 ₼» (P:6095, audit M-20). */}
                  <p className={SUB}>
                    {other
                      ? balanceLine(other)
                      : t('finance.cashOp.balanceOf', { farm: '—', amount: formatMoney(0) })}
                  </p>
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

        {!isTransfer && (
          <div>
            <span className="mb-1.5 block text-label font-semibold text-ink-2">
              {t('finance.payment.kassa')}{' '}
              <span className="font-medium text-subtle">{t('finance.payment.kassaHint')}</span>
            </span>
            <div className={BOX}>{kassaBox(activeFarmId)}</div>
          </div>
        )}
        {(op === 'CASH_IN' || op === 'CASH_OUT') && (
          <Field
            label={t('finance.cashOp.counterparty')}
            labelNote={t('finance.cashOp.optional')}
            labelHint={t('finance.cashOp.counterpartyHint')}
            size="compact"
            error={shownErrors.party}
          >
            {(control) => (
              <SearchSelect
                {...control}
                options={partyOptions}
                value={partyId}
                onChange={(id) => {
                  setPartyId(id);
                  touch();
                }}
                placeholder={t('finance.cashOp.counterpartyPlaceholder')}
                emptyText={t('finance.payment.noPerson')}
                inputClassName="px-3 py-[10px]"
              />
            )}
          </Field>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field
            label={t('finance.payment.amount')}
            size="compact"
            required
            error={isOverLimit ? t('validation.overLimit') : shownErrors.amount}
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
                className={cn(inputClasses, 'tnum')}
              />
            )}
          </Field>
          <Field label={t('finance.payment.date')} size="compact" required error={shownErrors.date}>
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
        {refusal && !refusedField && <Callout tone="danger">{writeErrorText(refusal)}</Callout>}
        {refused && (
          // The save's own refusal, at the amount it refuses (no figure the backend did not send).
          <Callout tone="danger" className="text-label font-semibold">
            {refused}
          </Callout>
        )}

        <Field
          label={t('finance.payment.note')}
          labelHint={t('finance.cashOp.noteHint')}
          size="compact"
          error={
            isNoteLong
              ? t('validation.textTooLong')
              : (shownErrors.note ?? (isNoteShort ? t('finance.cashOp.noteNeeded') : undefined))
          }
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
                error={shownErrors.assignedById}
              >
                {(control) => personPicker(assignedById, setAssignedById, control, orderOptions)}
              </Field>
              <Field
                label={t('finance.payment.paidBy')}
                size="compact"
                required
                error={shownErrors.executedById}
              >
                {(control) =>
                  personPicker(executedById, setExecutedById, control, executorOptions, false)
                }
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
            error={shownErrors.executedById}
          >
            {(control) =>
              personPicker(executedById, setExecutedById, control, executorOptions, false)
            }
          </Field>
        )}
      </form>
      {staff.dialog}
    </Drawer>
  );
}
