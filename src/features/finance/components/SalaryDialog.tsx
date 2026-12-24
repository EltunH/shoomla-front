import type { TFunction } from 'i18next';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useWriteErrorText } from '@/features/farm-scope';
import { fromScaled, QEPIK_PER_MANAT, toScaled, useEmployeesQuery } from '@/features/field-work';
import { useNewStaff } from '@/features/registry';
import { isApiError } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useChanged } from '@/shared/lib/useChanged';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  Callout,
  DialogClose,
  ErrorState,
  Field,
  ListSkeleton,
  Modal,
  SearchSelect,
  toast,
} from '@/shared/ui';
import { useCalculateSalariesMutation } from '../api/useFinanceMutations';
import {
  useCashPayerOptions,
  useSalaryMonthQuery,
  useSalaryPreviewQuery,
} from '../api/useFinanceQueries';
import { useFinancePermissions } from '../permissions';
import { isRefusal, moneyText, retroText } from '../records';
import { isMoney } from '../schemas';
import type { PaymentPayee, SalaryPreview, SalaryRequest, SalaryRow } from '../types';

const REASON_MIN = 3;
/** `earlyReason` 5 .. 200 (openapi `BookSalariesRequestDTO`, Z-03 b). */
const EARLY_MIN = 5;
/** The reasons and a row's note hold 200 letters; a month 1 000 000 ₼ and 100 rows (BE `SALARY_LIMIT`). */
const TEXT_MAX = 200;
const AMOUNT_MAX = 100_000_000;
const ROWS_MAX = 100;
const AMOUNT =
  'min-h-11 w-[92px] flex-none rounded-lg border bg-surface px-[10px] text-end text-[13.5px] font-bold text-ink tnum outline-none';
const REASON =
  'min-h-11 w-full rounded-lg border border-warning-border bg-warning-tint px-[10px] text-compact text-ink outline-none';
const LINK = 'self-start py-1 text-label font-semibold text-brand-700';
const NOTICE =
  'my-2 flex flex-col gap-2 rounded-control border border-warning-border bg-warning-tint px-3 py-[10px]';
const NOTICE_TEXT = 'text-label leading-normal font-semibold text-warning-strong';
const NOTICE_INPUT =
  'min-h-11 w-full rounded-lg border border-warning-border bg-surface px-[10px] text-compact text-ink outline-none';
/** A row field of a backend refusal: `rows[2].paidNow`. */
const ROW_FIELD = /^rows\[(\d+)\]\.(\w+)$/;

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
const fullName = (row: SalaryRow) => [row.name, row.surname].filter(Boolean).join(' ');

/**
 * F10 «{ay} maaşları» (FINANCE_SPEC 3.9, P:3962-4018, logic P:11808-11925): one `MW-` per picked employee of the
 * farm's month (`GET /v1/finance/salaries`, BW8j7). Amounts come from the card and may change for the month with a note;
 * «Ödənildi» pays out now, «Veriləcək» leaves a debt. The advance, what leaves the kassa and the kassa check are the
 * preview's (`/finance/salaries/preview`, BR-08, AN-126); nothing is added up here. A refused preview (4xx) shuts the
 * booking. Without an answer (5xx, no network) the figures are «—» and only what is sure goes: a debt or a typed part, for
 * the full amount may be over an advance (sync C4b-3). The backend's refusal of a row is named under it. A writer without
 * the money books the card salary with no amount sent, pays nothing now and gets no preview (BE salary.service.ts:192).
 */
export function SalaryDialog({
  farmId,
  month: firstMonth,
  today,
  onPay,
  onClose,
  onMonthChange,
}: {
  farmId: string;
  month: string;
  today: string;
  onPay: (payee: PaymentPayee) => void;
  onClose: () => void;
  /** The caller keeps the chosen month so a reopen starts on it (P:12051 `salaryMonth`, P:11962; OC gate R2-3). */
  onMonthChange?: (month: string) => void;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const { farms } = useCurrentUser();
  const { seesMoney } = useFinancePermissions();
  const [month, setMonth] = useState(firstMonth);
  const list = useSalaryMonthQuery(farmId, month);
  const save = useCalculateSalariesMutation();
  const rows = useMemo(() => list.data?.rows ?? [], [list.data]);
  const employees = useEmployeesQuery(farmId);
  const payerOptions = useCashPayerOptions(farmId);
  const staff = useNewStaff();
  const [drafts, setDrafts] = useState<Record<string, Partial<Draft>>>({});
  const [assignedById, setAssignedById] = useState('');
  const [paidById, setPaidById] = useState('');
  const [earlyReason, setEarlyReason] = useState('');
  const [lateReason, setLateReason] = useState('');
  // A closed season on the month's cost day: the backend asked the reason (422 R-07f `lateReason`) for this month.
  const [lateAskedFor, setLateAskedFor] = useState<string | null>(null);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [duplicates, setDuplicates] = useState<ReadonlySet<string>>(new Set());
  // The backend's refusal of one row (`rows[i].…`), named under it until that row changes (Q568 a).
  const [refusals, setRefusals] = useState<Record<string, string>>({});
  const retryKey = useRetryKey();

  const draftOf = (row: SalaryRow): Draft => ({
    ...DRAFT,
    isPaid: seesMoney,
    amount: row.salary === null ? '' : text(row.salary),
    ...drafts[row.employeeId],
  });
  const change = (id: string, patch: Partial<Draft>) => {
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...patch } }));
    setRefusals(({ [id]: _gone, ...rest }) => rest);
  };
  const changeMonth = (next: string) => {
    if (!next) return;
    setMonth(next);
    onMonthChange?.(next);
    setDrafts({});
    setDuplicates(new Set());
    setRefusals({});
    setLateAskedFor(null);
  };

  const picked = rows.filter((row) => !row.booked && draftOf(row).isOn);
  // The dialog's farm, as the booking (FF-g-2).
  const body = {
    farmId,
    month,
    rows: picked.flatMap((row) => {
      const draft = draftOf(row);
      if (!isMoney(draft.amount) || toQepik(draft.amount) === 0) return [];
      return [
        {
          employeeId: row.employeeId,
          amount: toQepik(draft.amount),
          isPaid: draft.isPaid,
          paidNow: isTypedPart(draft) ? toQepik(draft.paidNow) : null,
        },
      ];
    }),
  };
  const { debounced, isCurrent } = useDebouncedBody(body);
  const preview = useSalaryPreviewQuery(debounced, seesMoney && debounced.rows.length > 0);
  const isFresh = isFreshAnswer(preview, isCurrent);
  // A failed read keeps its last data: no old figures under a failure.
  const answer = isFresh && !preview.isError ? preview.data : undefined;
  const refusal = isFresh && isRefusal(preview.error) ? preview.error : null;
  // No answer (a server error, no network) is no figure: «—».
  const isPreviewMissing = isFresh && preview.isError && refusal === null;
  const lineOf = (id: string) => answer?.rows.find((line) => line.employeeId === id);
  /**
   * What leaves the kassa today for a row (`paidNow`): the preview's, after an advance; without it the typed part, else
   * the row's amount, which only says that a payer is needed. Zero is left out of the request (openapi `paidNow` ≥ 1).
   */
  const paidNowOf = (row: SalaryRow) => {
    const draft = draftOf(row);
    if (!draft.isPaid) return 0;
    const line = lineOf(row.employeeId);
    if (line) return line.paidNow;
    if (isTypedPart(draft)) return toQepik(draft.paidNow);
    return isMoney(draft.amount) ? toQepik(draft.amount) : 0;
  };

  const hasPayout = picked.some((row) => paidNowOf(row) > 0);
  const isOverKassa = answer?.kassas.some((kassa) => kassa.isOver) ?? false;
  const isEarly = month >= today.slice(0, 7);
  const isLate = lateAskedFor === month;
  // Paid in full with no answer: what an advance covers is not known, so the full amount is not sent.
  const isUnknown =
    isPreviewMissing &&
    picked.some((row) => {
      const draft = draftOf(row);
      return draft.isPaid && !isTypedPart(draft);
    });
  const isRowBad = (row: SalaryRow) => {
    const draft = draftOf(row);
    if (isCardSalary(draft, seesMoney)) return false;
    if (!isAmount(draft.amount)) return true;
    const isChanged = toQepik(draft.amount) !== row.salary;
    // A typo must not fall back to the full salary.
    if (draft.isPartial && draft.paidNow.trim() !== '' && !isMoney(draft.paidNow)) return true;
    return (
      (isChanged && draft.reason.trim().length < REASON_MIN) ||
      lineOf(row.employeeId)?.isOver === true
    );
  };
  const isOk =
    picked.length > 0 &&
    picked.length <= ROWS_MAX &&
    (!seesMoney || answer !== undefined || (isPreviewMissing && !isUnknown)) &&
    !isOverKassa &&
    !picked.some(isRowBad) &&
    assignedById !== '' &&
    (!hasPayout || paidById !== '') &&
    (!isEarly || earlyReason.trim().length >= EARLY_MIN) &&
    (!isLate || lateReason.trim().length >= REASON_MIN);

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  // Owner Q717 a: a change from the start values asks first. A row changed back to its card values is clean. The month
  // is a view switch, not a typed value: the prototype's month change drops the draft without asking (P:12053; OC G-5).
  const dirty =
    useChanged(assignedById, paidById, earlyReason.trim(), lateReason.trim()) ||
    rows.some(
      (row) =>
        JSON.stringify(draftOf(row)) !==
        JSON.stringify({
          ...DRAFT,
          isPaid: seesMoney,
          amount: row.salary === null ? '' : text(row.salary),
        }),
    );
  const submit = () => {
    if (!isOk) return;
    const sentIds = picked.map((row) => row.employeeId);
    const body: Omit<SalaryRequest, 'clientUuid'> = {
      farmId,
      month,
      assignedById,
      ...(hasPayout ? { paidById } : {}),
      ...(isEarly ? { earlyReason: earlyReason.trim() } : {}),
      ...(isLate ? { lateReason: lateReason.trim() } : {}),
      rows: picked.map((row) => {
        const draft = draftOf(row);
        const isCard = isCardSalary(draft, seesMoney) || toQepik(draft.amount) === row.salary;
        const paidNow = paidNowOf(row);
        return {
          employeeId: row.employeeId,
          // The card salary is the default (openapi): another amount goes with its note.
          ...(isCard ? {} : { amount: toQepik(draft.amount), note: draft.reason.trim() }),
          ...(paidNow > 0 ? { paidNow } : {}),
        };
      }),
    };
    return save.mutateAsync(
      { ...body, clientUuid: retryKey(body) },
      {
        onSuccess: (result) => {
          const payments = result.rows.flatMap((row) => row.paymentDocNo ?? []);
          toast.success(
            payments.length > 0
              ? t('finance.salary.savedPaid', {
                  count: result.rows.length,
                  month,
                  docNos: payments.join(', '),
                })
              : t('finance.salary.saved', { count: result.rows.length, month }),
          );
          onClose();
        },
        onError: (error) => {
          const details: unknown = isApiError(error) ? error.details : null;
          const field = isApiError(error) ? error.field : undefined;
          const rowField = field ? ROW_FIELD.exec(field) : null;
          const rowId = rowField ? sentIds[Number(rowField[1])] : undefined;
          if (isApiError(error) && error.code === 'DUPLICATE') {
            // Employees already booked for the month (`details.employeeIds`): mark the rows, the list is reloaded.
            const named =
              typeof details === 'object' && details !== null && 'employeeIds' in details
                ? details.employeeIds
                : null;
            if (Array.isArray(named)) {
              setDuplicates(new Set(named.filter((id): id is string => typeof id === 'string')));
            }
            void list.refetch();
          } else if (field === 'lateReason') {
            setLateAskedFor(month);
          } else if (rowId) {
            const payable =
              typeof details === 'object' && details !== null && 'payable' in details
                ? details.payable
                : null;
            setRefusals((current) => ({
              ...current,
              [rowId]:
                rowField?.[2] === 'paidNow' && typeof payable === 'number'
                  ? t('finance.salary.paidOver', { amount: formatMoney(payable) })
                  : writeErrorText(error),
            }));
          }
          toast.error(
            retroText(t, error) ??
              (isApiError(error) && error.code === 'OVERDRAFT'
                ? t('finance.payment.errors.overdraftSaved')
                : writeErrorText(error)),
          );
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
  const farmName = farms.find((farm) => farm.id === farmId)?.name ?? '';
  const paydayOf = (id: string) => employees.data?.find((person) => person.id === id)?.payday;

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      // A pending save keeps the modal: its answer (toast, row error) needs it mounted.
      busy={inFlight.pending}
      width="list"
      // More than five children in the prototype card: 880px from 960px up (P:4050 + P:59; live 880×765, BG6 G-35).
      grows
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
          {t('finance.salary.subtitle', { farms: farmName })}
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
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('finance.salary.cancel')}
            </Button>
          </DialogClose>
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
      {isInfoOpen && (
        <p className="my-2 rounded-control bg-canvas px-3 py-[10px] text-label leading-[1.55] text-ink-3">
          {t('finance.salary.info')}
        </p>
      )}
      {isEarly && picked.length > 0 && (
        <div className={NOTICE}>
          <p className={NOTICE_TEXT}>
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
            maxLength={TEXT_MAX}
            aria-label={t('finance.salary.earlyReason')}
            placeholder={t('finance.salary.earlyReason')}
            onChange={(event) => setEarlyReason(event.target.value)}
            className={NOTICE_INPUT}
          />
        </div>
      )}
      {isLate && picked.length > 0 && (
        // R-07f: the month's cost day is in a closed season; the backend asked why (422 `lateReason`).
        <div className={NOTICE}>
          <p className={NOTICE_TEXT}>{t('finance.salary.late')}</p>
          <input
            value={lateReason}
            maxLength={TEXT_MAX}
            aria-label={t('finance.salary.lateReason')}
            placeholder={t('finance.salary.lateReason')}
            onChange={(event) => setLateReason(event.target.value)}
            className={NOTICE_INPUT}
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
              farmId={farmId}
              payday={paydayOf(row.employeeId) ?? null}
              draft={draftOf(row)}
              seesMoney={seesMoney}
              line={lineOf(row.employeeId)}
              isDuplicate={duplicates.has(row.employeeId)}
              refusal={refusals[row.employeeId] ?? null}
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
                // «+ Yeni işçi əlavə et… (tam forma)» (P:4092-4093, P:16183-16184; BG1b G-7).
                add={staff.add(farmId, setAssignedById)}
              />
            )}
          </Field>
          {hasPayout && (
            // The farm's cash list: employees with the grant and the system users (R-53, J1-18).
            <Field label={t('finance.salary.executedBy')} required>
              {(control) => (
                <SearchSelect
                  {...control}
                  options={payerOptions}
                  value={paidById}
                  onChange={setPaidById}
                  placeholder={t('finance.salary.personSearch')}
                  emptyText={t('finance.salary.noMatch')}
                  // A new person has no kassa permission yet: not put into the payer picker (Q349 a).
                  add={staff.add(farmId)}
                />
              )}
            </Field>
          )}
        </div>
      )}
      {refusal && (
        <Callout tone="danger" className="mb-3">
          {writeErrorText(refusal)}
        </Callout>
      )}
      {picked.length > ROWS_MAX && (
        <Callout tone="danger" className="mb-3">
          {t('finance.salary.tooMany', { max: ROWS_MAX })}
        </Callout>
      )}
      {isUnknown && (
        <Callout tone="warning" className="mb-3">
          {t('finance.salary.noFigures')}{' '}
          <button type="button" className={LINK} onClick={() => void preview.refetch()}>
            {t('common.actions.retry')}
          </button>
        </Callout>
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

/** «qismən ödə» with a part typed. */
const isTypedPart = (draft: Draft) =>
  draft.isPartial && draft.paidNow.trim() !== '' && isMoney(draft.paidNow);
/** A month's amount: above zero, 1 000 000 ₼ at most. */
const isAmount = (value: string) =>
  isMoney(value) && toQepik(value) > 0 && toQepik(value) <= AMOUNT_MAX;
/** The hidden card salary, left to the backend: no amount typed by a writer without the money. */
const isCardSalary = (draft: Draft, seesMoney: boolean) => !seesMoney && draft.amount.trim() === '';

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
  RETRO: 'finance.salary.stateRetro',
} as const;

/** The booked month's state (BR-69, AN-126). */
function stateText(booked: NonNullable<SalaryRow['booked']>, t: TFunction): string {
  if (booked.state === 'PARTIAL') {
    return t('finance.salary.statePartial', { amount: moneyText(booked.remaining) });
  }
  return t(STATE_KEY[booked.state === 'VOID' ? 'OWED' : booked.state]);
}

function SalaryRowItem({
  row,
  farmId,
  payday,
  draft,
  seesMoney,
  line,
  isDuplicate,
  refusal,
  onChange,
  onPay,
}: {
  row: SalaryRow;
  farmId: string;
  payday: string | null;
  draft: Draft;
  seesMoney: boolean;
  line: SalaryPreview['rows'][number] | undefined;
  isDuplicate: boolean;
  refusal: string | null;
  onChange: (patch: Partial<Draft>) => void;
  onPay: (payee: PaymentPayee) => void;
}) {
  const { t } = useTranslation();
  const { booked } = row;
  const name = fullName(row);
  const isControlled = !booked && draft.isOn;
  const isAmountOk = isAmount(draft.amount) || isCardSalary(draft, seesMoney);
  const isChanged = isAmount(draft.amount) && toQepik(draft.amount) !== row.salary;
  const recordChanged = booked !== null && row.salary !== null && booked.amount !== row.salary;
  const payee = (open: number | null, target: string, targetDocNo?: string): PaymentPayee => ({
    partyId: row.employeeId,
    partyName: name,
    partyType: 'EMPLOYEE',
    farmId,
    direction: 'OUT',
    open,
    target,
    targetDocNo,
  });
  const { previous } = row;
  const previousTotal = previous.reduce((sum, item) => sum + (item.remaining ?? 0), 0);
  const first = previous[0];
  const remaining = booked?.remaining ?? 0;

  return (
    <div className="flex flex-col gap-[7px] border-b border-divider py-[11px]">
      <div className="flex flex-wrap items-center gap-[10px]">
        {!booked && (
          <label className="-my-1.5 -me-2 -ms-[10px] flex size-11 flex-none cursor-pointer items-center justify-center">
            <input
              type="checkbox"
              checked={draft.isOn}
              aria-label={name}
              onChange={() => onChange({ isOn: !draft.isOn })}
              className="size-[18px] accent-brand-600"
            />
          </label>
        )}
        <div className="min-w-[170px] flex-1">
          <div className="text-[13.5px] font-semibold text-ink">{name}</div>
          <div
            className={cn(
              'text-[11.5px]',
              isChanged || recordChanged ? 'font-semibold text-warning' : 'text-subtle',
            )}
          >
            {recordChanged
              ? t('finance.salary.cardToMonth', {
                  card: moneyText(row.salary),
                  amount: moneyText(booked.amount),
                  reason: booked.note ? ` · ${booked.note}` : '',
                })
              : isChanged
                ? t('finance.salary.cardChanged', { card: moneyText(row.salary) })
                : t('finance.salary.sub', {
                    position: row.position ?? '—',
                    payday: payday ?? '—',
                  })}
          </div>
          {/* Owner Q604 b (OC1): attendance and work days from the backend's salary row. */}
          <div className="text-[11.5px] text-subtle tnum">
            {`${t('finance.salary.attended', { count: row.attendanceDays })} · ${t(
              'finance.salary.workDays',
              { count: row.workDays },
            )}`}
          </div>
        </div>
        {isControlled && (
          <>
            <input
              type="text"
              inputMode="decimal"
              value={draft.amount}
              placeholder={seesMoney ? undefined : t('finance.salary.cardSalary')}
              aria-invalid={!isAmountOk}
              aria-label={t('finance.salary.amount', { name })}
              onChange={(event) => onChange({ amount: event.target.value, paidNow: '' })}
              className={cn(AMOUNT, isChanged ? 'border-warning' : 'border-border')}
            />
            <div className="flex flex-none overflow-hidden rounded-lg border border-border">
              {/* Money out of the box is refused to a writer who does not see it (BE salary.service.ts:192). */}
              {seesMoney && (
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
              )}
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
        {booked && (
          <span className="flex-none text-[13.5px] font-bold text-ink tnum">
            {moneyText(booked.amount)}
          </span>
        )}
      </div>

      {first && (previousTotal > 0 || !seesMoney) && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-warning-border bg-warning-tint py-1 pe-1 ps-[10px]">
          <span className="min-w-[160px] flex-1 text-[11.5px] font-semibold text-warning-strong">
            {t('finance.salary.previous', {
              amount: seesMoney ? formatMoney(previousTotal) : '—',
              months: previous.map((item) => item.month).join(', '),
            })}
          </span>
          {seesMoney && (
            <button
              type="button"
              onClick={() => onPay(payee(first.remaining, first.eventId, first.docNo))}
              className="min-h-11 flex-none rounded-lg border border-warning-border bg-surface px-3 text-label font-bold text-warning-strong"
            >
              {t('finance.salary.payPrevious')}
            </button>
          )}
        </div>
      )}

      {booked && (
        <div className="flex flex-wrap items-center gap-[9px] text-[11.5px] font-semibold text-brand-700">
          <span className="min-w-[160px] flex-1">
            {t('finance.salary.done', {
              docNo: booked.docNo,
              state: stateText(booked, t),
              date: formatDate(booked.businessDate),
            })}
          </span>
          {remaining > 0 && (
            <button
              type="button"
              onClick={() => onPay(payee(remaining, booked.eventId, booked.docNo))}
              className="min-h-11 flex-none rounded-lg bg-brand-600 px-[14px] text-label font-bold text-white"
            >
              {t('finance.salary.payRemaining', { amount: formatMoney(remaining) })}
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
          {refusal && <p className="text-[11.5px] font-semibold text-danger">{refusal}</p>}
          {isChanged && (
            <input
              value={draft.reason}
              maxLength={TEXT_MAX}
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
              {t(
                isMoney(draft.amount) && toQepik(draft.amount) > AMOUNT_MAX
                  ? 'finance.salary.amountMax'
                  : 'finance.salary.amountBad',
              )}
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
