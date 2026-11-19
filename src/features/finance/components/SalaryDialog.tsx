import type { TFunction } from 'i18next';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { fromScaled, QEPIK_PER_MANAT, toScaled, useEmployeesQuery } from '@/features/field-work';
import { useNewStaff } from '@/features/registry';
import { errorMessageKey, isApiError } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  ErrorState,
  Field,
  ListSkeleton,
  Modal,
  SearchSelect,
  toast,
} from '@/shared/ui';
import { useCalculateSalariesMutation } from '../api/useFinanceMutations';
import { useSalaryMonthQuery, useSalaryPreviewQuery } from '../api/useFinanceQueries';
import { isMoney } from '../schemas';
import type { PaymentPayee, SalaryPreview, SalaryRow } from '../types';

const REASON_MIN = 3;
const AMOUNT =
  'min-h-11 w-[92px] flex-none rounded-lg border bg-surface px-[10px] text-end text-[13.5px] font-bold text-ink tnum outline-none';
const REASON =
  'min-h-11 w-full rounded-lg border border-warning-border bg-warning-tint px-[10px] text-compact text-ink outline-none';
const LINK = 'self-start py-1 text-label font-semibold text-brand-700';

type Draft = {
  isOn: boolean;
  isPaid: boolean;
  amount: string;
  reason: string;
  isPartial: boolean;
  paidNow: string;
};
const DRAFT: Omit<Draft, 'amount'> = {
  isOn: true,
  isPaid: true,
  reason: '',
  isPartial: false,
  paidNow: '',
};
const toQepik = (value: string) => toScaled(value, QEPIK_PER_MANAT);
const text = (qepik: number) => fromScaled(qepik, QEPIK_PER_MANAT);

/**
 * F10 «{ay} maaşları» (FINANCE_SPEC 3.9, P:3962-4018, logic P:11808-11925): one `MW-` per picked employee from
 * `/finance/salaries` (W4a). Amounts come from the card and may change for the month with a reason; «Ödənildi» pays out
 * now, «Veriləcək» leaves a debt. The advance, what leaves the kassa and the kassa check are the backend's
 * (`/finance/salaries/preview`, AN-126); nothing is added up here. «Təsdiqlə» waits for a fresh answer.
 */
export function SalaryDialog({
  farmId,
  month: firstMonth,
  today,
  onPay,
  onClose,
}: {
  farmId: string;
  month: string;
  today: string;
  onPay: (payee: PaymentPayee) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const [month, setMonth] = useState(firstMonth);
  const list = useSalaryMonthQuery(farmId, month);
  const save = useCalculateSalariesMutation();
  const rows = useMemo(() => list.data?.rows ?? [], [list.data]);
  const employees = useEmployeesQuery(farmId);
  const staff = useNewStaff();
  const [drafts, setDrafts] = useState<Record<string, Partial<Draft>>>({});
  const [assignedById, setAssignedById] = useState('');
  const [executedById, setExecutedById] = useState('');
  const [earlyReason, setEarlyReason] = useState('');
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [duplicates, setDuplicates] = useState<ReadonlySet<string>>(new Set());
  const [clientUuid, setClientUuid] = useState(() => crypto.randomUUID());

  const draftOf = (row: SalaryRow): Draft => ({
    ...DRAFT,
    amount: text(row.cardSalary),
    ...drafts[row.employeeId],
  });
  const change = (id: string, patch: Partial<Draft>) =>
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...patch } }));
  const changeMonth = (next: string) => {
    if (!next) return;
    setMonth(next);
    setDrafts({});
    setDuplicates(new Set());
    setClientUuid(crypto.randomUUID());
  };

  const picked = rows.filter((row) => !row.record && draftOf(row).isOn);
  const body = {
    month,
    rows: picked.flatMap((row) => {
      const draft = draftOf(row);
      if (!isMoney(draft.amount) || toQepik(draft.amount) === 0) return [];
      const isTyped = draft.isPartial && draft.paidNow.trim() !== '' && isMoney(draft.paidNow);
      return [
        {
          employeeId: row.employeeId,
          amount: toQepik(draft.amount),
          isPaid: draft.isPaid,
          paidNow: isTyped ? toQepik(draft.paidNow) : null,
        },
      ];
    }),
  };
  const { debounced, isCurrent } = useDebouncedBody(body);
  const preview = useSalaryPreviewQuery(debounced, debounced.rows.length > 0);
  const isFresh = isFreshAnswer(preview, isCurrent);
  // A failed read keeps its last data: no old figures under a failure.
  const answer = isFresh && !preview.isError ? preview.data : undefined;
  const lineOf = (id: string) => answer?.rows.find((line) => line.employeeId === id);

  const hasPayout = (answer?.paidNowTotal ?? 0) > 0;
  const isOverKassa = answer?.kassas.some((kassa) => kassa.isOver) ?? false;
  const isEarly = month >= today.slice(0, 7);
  const isRowBad = (row: SalaryRow) => {
    const draft = draftOf(row);
    if (!isMoney(draft.amount) || toQepik(draft.amount) === 0) return true;
    const isChanged = toQepik(draft.amount) !== row.cardSalary;
    // A typo must not fall back to the full salary.
    if (draft.isPartial && draft.paidNow.trim() !== '' && !isMoney(draft.paidNow)) return true;
    return (
      (isChanged && draft.reason.trim().length < REASON_MIN) ||
      lineOf(row.employeeId)?.isOver === true
    );
  };
  const isOk =
    picked.length > 0 &&
    answer !== undefined &&
    !isOverKassa &&
    !picked.some(isRowBad) &&
    assignedById !== '' &&
    (!hasPayout || executedById !== '') &&
    (!isEarly || earlyReason.trim() !== '');

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  const submit = () => {
    if (!isOk) return;
    return save.mutateAsync(
      {
        month,
        clientUuid,
        assignedById,
        executedById: hasPayout ? executedById : null,
        earlyReason: isEarly ? earlyReason.trim() : null,
        rows: picked.map((row) => {
          const draft = draftOf(row);
          const amount = toQepik(draft.amount);
          return {
            employeeId: row.employeeId,
            amount,
            reason: amount === row.cardSalary ? null : draft.reason.trim(),
            paidNow: lineOf(row.employeeId)?.paidNow ?? 0,
          };
        }),
      },
      {
        onSuccess: (result) => {
          toast.success(t('finance.salary.saved', { count: result.count, month }));
          onClose();
        },
        onError: (error) => {
          // One employee already has the month's record: mark the row, the list is reloaded.
          const details = isApiError(error) ? error.details : null;
          if (
            isApiError(error) &&
            error.code === 'DUPLICATE' &&
            typeof details === 'object' &&
            details !== null &&
            'employeeId' in details &&
            typeof details.employeeId === 'string'
          ) {
            setDuplicates(new Set([details.employeeId]));
            void list.refetch();
          }
          toast.error(writeErrorText(error));
        },
      },
    );
  };

  const title =
    /^\d{4}-\d{2}$/.test(month) &&
    t('finance.salary.title', {
      month: t(`finance.salary.months.m${month.slice(5, 7)}` as 'finance.salary.months.m01'),
      year: month.slice(0, 4),
    });
  const farmNames = [...new Set(rows.map((row) => row.farmName))].join(', ');

  return (
    <Modal
      open
      // A pending save keeps the modal: its answer (toast, row error) needs it mounted.
      onOpenChange={(open) => !open && !inFlight.pending && onClose()}
      // P:4050: no outside click, no Escape.
      dismissible={false}
      width="list"
      title={title || t('finance.salary.titleFallback')}
      headerAction={
        <input
          type="month"
          value={month}
          aria-label={t('finance.salary.month')}
          onChange={(event) => changeMonth(event.target.value)}
          className="min-h-11 flex-none rounded-lg border border-border bg-surface px-[9px] text-compact font-semibold text-ink outline-none"
        />
      }
      description={
        <span className="flex flex-wrap items-center gap-1.5">
          {t('finance.salary.subtitle', { farms: farmNames })}
          <button
            type="button"
            aria-expanded={isInfoOpen}
            onClick={() => setIsInfoOpen((current) => !current)}
            className="font-semibold text-brand-700"
          >
            {t('finance.salary.howItWorks')}
          </button>
        </span>
      }
      footer={
        <div className="flex w-full flex-wrap items-center justify-end gap-[10px]">
          <div className="me-auto min-w-0 flex-[1_1_220px]">
            <div className="text-[13px] font-bold text-ink tnum">
              {t('finance.salary.total', {
                count: picked.length,
                summary: totalText(answer, t),
              })}
            </div>
            <div className="mt-0.5 text-[11.5px] text-muted">
              {(answer?.kassas ?? [])
                .map((kassa) =>
                  t('finance.salary.kassaLine', {
                    farm: kassa.farmName,
                    amount: formatMoney(kassa.balance),
                  }),
                )
                .join(' · ')}
            </div>
          </div>
          <Button variant="secondary" size="lg" disabled={inFlight.pending} onClick={onClose}>
            {t('finance.salary.cancel')}
          </Button>
          <Button
            size="lg"
            disabled={!isOk}
            loading={inFlight.pending}
            onClick={() => inFlight.run(submit)}
          >
            {t('finance.salary.confirm')}
          </Button>
        </div>
      }
    >
      {isFresh && preview.isError && (
        <div className="my-2">
          <Callout tone="danger">{t(errorMessageKey(preview.error))}</Callout>
        </div>
      )}
      {isInfoOpen && (
        <p className="my-2 rounded-control bg-canvas px-3 py-[10px] text-label leading-[1.55] text-ink-3">
          {t('finance.salary.info')}
        </p>
      )}
      {isEarly && picked.length > 0 && (
        <div className="my-2 flex flex-col gap-2 rounded-control border border-warning-border bg-warning-tint px-3 py-[10px]">
          <p className="text-label leading-normal font-semibold text-warning-strong">
            {/* The dialog's month, «Noyabr 2026 hələ bitməyib» (P:17027). */}
            {t('finance.salary.early', {
              month: t(
                `finance.salary.months.m${month.slice(5, 7)}` as 'finance.salary.months.m01',
              ),
              year: month.slice(0, 4),
            })}
          </p>
          <input
            value={earlyReason}
            aria-label={t('finance.salary.earlyReason')}
            placeholder={t('finance.salary.earlyReason')}
            onChange={(event) => setEarlyReason(event.target.value)}
            className="min-h-11 w-full rounded-lg border border-warning-border bg-surface px-[10px] text-compact text-ink outline-none"
          />
        </div>
      )}
      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : !list.data ? (
        <ListSkeleton rows={3} />
      ) : (
        <div className="mb-3 flex flex-col">
          {rows.map((row) => (
            <SalaryRowItem
              key={row.employeeId}
              row={row}
              draft={draftOf(row)}
              line={lineOf(row.employeeId)}
              isDuplicate={duplicates.has(row.employeeId)}
              onChange={(patch) => change(row.employeeId, patch)}
              onPay={onPay}
            />
          ))}
          {staff.canAdd && (
            // The worker form «Aylıq maaşlı» over this dialog (P:4086-4088; audit F-15, S3 RS1b): a saved person joins
            // the month's list (the staff write refreshes the salary reads).
            <button
              type="button"
              onClick={() => staff.open(farmId)}
              className="mt-2 w-full rounded-[10px] border border-dashed border-disabled bg-surface p-[10px] text-compact font-semibold text-ink-3 hover:bg-canvas"
            >
              {t('finance.salary.addStaff')}
            </button>
          )}
        </div>
      )}
      {picked.length > 0 && (
        <div className="mb-[11px] grid grid-cols-2 gap-3">
          <Field label={t('finance.salary.assignedBy')} required>
            {(control) => (
              <SearchSelect
                {...control}
                options={(employees.data ?? [])
                  .filter((item) => item.active)
                  .map((item) => ({ value: item.id, label: item.name }))}
                value={assignedById}
                onChange={setAssignedById}
                placeholder={t('finance.salary.personSearch')}
                emptyText={t('finance.salary.noMatch')}
              />
            )}
          </Field>
          {hasPayout && (
            <Field label={t('finance.salary.executedBy')} required>
              {(control) => (
                <SearchSelect
                  {...control}
                  options={(employees.data ?? [])
                    .filter((item) => item.active && item.canPayOut !== false)
                    .map((item) => ({ value: item.id, label: item.name }))}
                  value={executedById}
                  onChange={setExecutedById}
                  placeholder={t('finance.salary.personSearch')}
                  emptyText={t('finance.salary.noMatch')}
                />
              )}
            </Field>
          )}
        </div>
      )}
      {isOverKassa && answer && (
        <p className="mb-3 rounded-control border border-danger-border bg-danger-tint px-3 py-[9px] text-label leading-[1.55] text-danger-strong">
          {t('finance.salary.over', {
            list: answer.kassas
              .filter((kassa) => kassa.isOver)
              .map((kassa) =>
                t('finance.salary.overItem', {
                  farm: kassa.farmName,
                  paid: formatMoney(kassa.paidNow),
                  balance: formatMoney(kassa.balance),
                }),
              )
              .join(' · '),
          })}
        </p>
      )}
      {staff.dialog}
    </Modal>
  );
}

function totalText(answer: SalaryPreview | undefined, t: TFunction): string {
  if (!answer) return '—';
  const { total, paidNowTotal, advanceTotal, debtTotal } = answer;
  if (paidNowTotal >= total) return formatMoney(total);
  return [
    formatMoney(total),
    t('finance.salary.fromKassa', { amount: formatMoney(paidNowTotal) }),
    advanceTotal > 0
      ? t('finance.salary.fromAdvance', { amount: formatMoney(advanceTotal) })
      : null,
    debtTotal > 0 ? t('finance.salary.toDebt', { amount: formatMoney(debtTotal) }) : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

const STATE_KEY = {
  PAID: 'finance.salary.statePaid',
  SETTLED: 'finance.salary.stateSettled',
  OWED: 'finance.salary.stateOwed',
} as const;

function SalaryRowItem({
  row,
  draft,
  line,
  isDuplicate,
  onChange,
  onPay,
}: {
  row: SalaryRow;
  draft: Draft;
  line: SalaryPreview['rows'][number] | undefined;
  isDuplicate: boolean;
  onChange: (patch: Partial<Draft>) => void;
  onPay: (payee: PaymentPayee) => void;
}) {
  const { t } = useTranslation();
  const { record } = row;
  const isControlled = !record && draft.isOn;
  const isAmountOk = isMoney(draft.amount) && toQepik(draft.amount) > 0;
  const isChanged = isAmountOk && toQepik(draft.amount) !== row.cardSalary;
  const recordChanged = record?.cardAmount != null && record.cardAmount !== record.amount;
  const payee = (open: number, target: string, targetDocNo?: string): PaymentPayee => ({
    partyId: row.employeeId,
    partyName: row.name,
    partyType: 'EMPLOYEE',
    farmId: row.farmId,
    direction: 'OUT',
    open,
    target,
    targetDocNo,
  });
  const previousTotal = row.previous.reduce((sum, item) => sum + item.remaining, 0);
  const first = row.previous[0];

  return (
    <div className="flex flex-col gap-[7px] border-b border-divider py-[11px]">
      <div className="flex flex-wrap items-center gap-[10px]">
        {!record && (
          <label className="-my-1.5 -me-2 -ms-[10px] flex size-11 flex-none cursor-pointer items-center justify-center">
            <input
              type="checkbox"
              checked={draft.isOn}
              aria-label={row.name}
              onChange={() => onChange({ isOn: !draft.isOn })}
              className="size-[18px] accent-brand-600"
            />
          </label>
        )}
        <div className="min-w-[170px] flex-1">
          <div className="text-[13.5px] font-semibold text-ink">{row.name}</div>
          <div
            className={cn(
              'text-[11.5px]',
              isChanged || recordChanged ? 'font-semibold text-warning' : 'text-subtle',
            )}
          >
            {recordChanged
              ? t('finance.salary.cardToMonth', {
                  card: formatMoney(record.cardAmount ?? 0),
                  amount: formatMoney(record.amount),
                  reason: record.reason ? ` · ${record.reason}` : '',
                })
              : isChanged
                ? t('finance.salary.cardChanged', { card: formatMoney(row.cardSalary) })
                : t('finance.salary.sub', {
                    position: row.position ?? '—',
                    payday: row.payday ?? '—',
                  })}
          </div>
        </div>
        {isControlled && (
          <>
            <input
              type="text"
              inputMode="decimal"
              value={draft.amount}
              aria-invalid={!isAmountOk}
              aria-label={t('finance.salary.amount', { name: row.name })}
              onChange={(event) => onChange({ amount: event.target.value, paidNow: '' })}
              className={cn(AMOUNT, isChanged ? 'border-warning' : 'border-border')}
            />
            <div className="flex flex-none overflow-hidden rounded-lg border border-border">
              <button
                type="button"
                aria-pressed={draft.isPaid}
                onClick={() => onChange({ isPaid: true })}
                className={cn(
                  'flex min-h-11 items-center px-[11px] text-label font-semibold',
                  draft.isPaid ? 'bg-brand-50 text-brand-700' : 'bg-surface text-muted',
                )}
              >
                {t('finance.salary.paid')}
              </button>
              <button
                type="button"
                aria-pressed={!draft.isPaid}
                onClick={() => onChange({ isPaid: false, isPartial: false, paidNow: '' })}
                className={cn(
                  'flex min-h-11 items-center border-s border-border px-[11px] text-label font-semibold',
                  draft.isPaid ? 'bg-surface text-muted' : 'bg-danger-tint text-danger-strong',
                )}
              >
                {t('finance.salary.owed')}
              </button>
            </div>
          </>
        )}
        {record && (
          <span className="flex-none text-[13.5px] font-bold text-ink tnum">
            {formatMoney(record.amount)}
          </span>
        )}
      </div>

      {previousTotal > 0 && first && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-warning-border bg-warning-tint py-1 pe-1 ps-[10px]">
          <span className="min-w-[160px] flex-1 text-[11.5px] font-semibold text-warning-strong">
            {t('finance.salary.previous', {
              amount: formatMoney(previousTotal),
              months: row.previous.map((item) => item.month).join(', '),
            })}
          </span>
          <button
            type="button"
            onClick={() => onPay(payee(first.remaining, first.eventId, first.docNo))}
            className="min-h-11 flex-none rounded-lg border border-warning-border bg-surface px-3 text-label font-bold text-warning-strong"
          >
            {t('finance.salary.payPrevious')}
          </button>
        </div>
      )}

      {record && (
        <div className="flex flex-wrap items-center gap-[9px] text-[11.5px] font-semibold text-brand-700">
          <span className="min-w-[160px] flex-1">
            {t('finance.salary.done', {
              docNo: record.docNo,
              state:
                record.state === 'PARTIAL'
                  ? t('finance.salary.statePartial', { amount: formatMoney(record.remaining) })
                  : t(
                      STATE_KEY[
                        record.state === 'RETRO'
                          ? 'PAID'
                          : record.state === 'VOID'
                            ? 'OWED'
                            : record.state
                      ],
                    ),
              date: formatDate(record.businessDate),
            })}
          </span>
          {record.remaining > 0 && (
            <button
              type="button"
              onClick={() => onPay(payee(record.remaining, record.eventId, record.docNo))}
              className="min-h-11 flex-none rounded-lg bg-brand-600 px-[14px] text-label font-bold text-white"
            >
              {t('finance.salary.payRemaining', { amount: formatMoney(record.remaining) })}
            </button>
          )}
        </div>
      )}

      {isControlled && (
        <>
          {isDuplicate && (
            <p className="text-[11.5px] font-semibold text-danger">
              {t('finance.salary.duplicate')}
            </p>
          )}
          {isChanged && (
            <input
              value={draft.reason}
              aria-label={t('finance.salary.reason')}
              placeholder={t('finance.salary.reason')}
              onChange={(event) => onChange({ reason: event.target.value })}
              className={REASON}
            />
          )}
          {draft.isPaid && !draft.isPartial && (line?.advanceUsed ?? 0) > 0 && (
            <p className="text-[11.5px] font-semibold text-warning">
              {t('finance.salary.advance', {
                amount: formatMoney(line?.advanceUsed ?? 0),
                kassa: formatMoney(line?.paidNow ?? 0),
              })}
            </p>
          )}
          {draft.isPartial && (
            <div className="flex flex-wrap items-center gap-2 text-label text-ink-2">
              <span>{t('finance.salary.paidNow')}</span>
              <input
                type="text"
                inputMode="decimal"
                value={draft.paidNow || (line ? text(line.paidNow) : '')}
                aria-label={t('finance.salary.paidNow')}
                aria-invalid={draft.paidNow.trim() !== '' && !isMoney(draft.paidNow)}
                onChange={(event) => onChange({ paidNow: event.target.value })}
                className="min-h-11 w-[92px] rounded-lg border border-border bg-surface px-[9px] text-end text-compact text-ink tnum outline-none"
              />
              {(line?.debt ?? 0) > 0 && (
                <span className="text-[11px] font-semibold text-warning">
                  {t('finance.salary.partDebt', { amount: formatMoney(line?.debt ?? 0) })}
                </span>
              )}
            </div>
          )}
          {!isAmountOk && (
            <p className="text-[11.5px] font-semibold text-danger">
              {t('finance.salary.amountBad')}
            </p>
          )}
          {line?.isOver && (
            <p className="text-[11.5px] font-semibold text-danger">
              {t('finance.salary.paidOver', { amount: formatMoney(line.maxPaidNow) })}
            </p>
          )}
          {draft.isPaid && (
            <button
              type="button"
              onClick={() => onChange({ isPartial: !draft.isPartial, paidNow: '' })}
              className={LINK}
            >
              {t(draft.isPartial ? 'finance.salary.partClose' : 'finance.salary.partOpen')}
            </button>
          )}
        </>
      )}
    </div>
  );
}
