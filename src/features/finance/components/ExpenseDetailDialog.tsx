import { useIsMutating } from '@tanstack/react-query';
import { Info, Receipt } from 'lucide-react';
import type { TFunction } from 'i18next';
import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { PartyFormDialog, usePartyPickerQuery } from '@/features/registry';
import { isApiError } from '@/shared/api';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import {
  Button,
  DialogClose,
  ErrorState,
  Field,
  Input,
  ListSkeleton,
  Modal,
  SearchSelect,
  toast,
} from '@/shared/ui';
import { useSetBusinessDateMutation, useSetPartyMutation } from '../api/useFinanceMutations';
import { useExpenseDetailQuery } from '../api/useFinanceQueries';
import { useFinancePermissions } from '../permissions';
import { moneyText, refusalDetail, retroText } from '../records';
import type { ExpenseDetail, ExpenseRow } from '../types';
import { ShipmentActions, ShipmentCard } from './ShipmentCard';

/** Why a day moves in or out of a closed season: 3 .. 200 letters (openapi `UpdateFinEventDateRequestDTO`). */
const MIN_REASON = 3;
const MAX_REASON = 200;

const BLOCK = 'mt-3 rounded-callout border border-divider bg-canvas px-[13px] py-[11px]';
// The titles keep the prototype's own case («TƏRƏFİN AÇILIŞI — hansı briqada …», P:3470; wage detail gate G-2).
const BLOCK_TITLE = 'mb-[7px] text-[11px] font-bold tracking-[0.03em] text-subtle';

/**
 * F6 «{№} · {kateqoriya}» (FINANCE_SPEC 3.10, P:3355-3443, logic P:15830-15877): what the record booked, its state,
 * what payments closed (named or by FIFO) and what is left, its payments, and the crew of a labour row. Everything is
 * `GET /v1/finance/events/{id}` (AN-95); the date fix is `PATCH …/business-date` (AN-108). A sale that is a load adds
 * its card and, for the Sahib, the closing (17q-2, AN-112).
 */
export function ExpenseDetailDialog({
  row,
  onClose,
}: {
  /** `farmId`: the record's farm, the read names it (openapi `farmId` required); null = «Bütün bağlar». */
  row: Pick<ExpenseRow, 'id' | 'docNo' | 'categoryName'> & { farmId: string | null };
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const detail = useExpenseDetailQuery(row.id, row.farmId);
  const data = detail.data;
  const title = data ?? row;
  // The inline fixes' drafts live here, so the close rule sees them (owner Q717 a): a date other than the stored one
  // or a picked supplier asks first. A saved supplier closes its block (`partyFix` gone), so its pick no longer counts.
  const date = useState<string | null>(null);
  const party = useState('');
  const dirty =
    (date[0] !== null && date[0] !== '' && date[0] !== data?.businessDate) ||
    (party[0] !== '' && Boolean(data?.partyFix));
  // A fix being saved (its PATCH names this record) keeps the detail, as a form's save does.
  const busy =
    useIsMutating({
      predicate: (mutation) =>
        (mutation.state.variables as { id?: string } | undefined)?.id === row.id,
    }) > 0;

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={dirty}
      busy={busy}
      width="record"
      // Five or more children in the prototype card (title, lines, buttons + two blocks): 880px from 960px up.
      grows={data !== undefined && blockCount(data) >= 2}
      variant="list"
      // The prototype head is the tile and the title only (P:3445, audit M-14); the footer «Bağla» closes.
      closeButton={false}
      icon={
        <span className="flex size-[34px] flex-none items-center justify-center rounded-control bg-caution-tint">
          <Receipt aria-hidden className="size-[18px] text-caution" />
        </span>
      }
      title={t('finance.expenseDetail.title', {
        docNo: title.docNo ?? t('finance.expenseDetail.record'),
        name: 'title' in title ? title.title : row.categoryName,
      })}
      footer={
        <>
          {data?.isShipment && <ShipmentActions detail={data} />}
          <DialogClose asChild>
            <Button variant="secondary" size="lg">
              {t('common.actions.close')}
            </Button>
          </DialogClose>
        </>
      }
    >
      {detail.isError && <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />}
      {detail.isPending && <ListSkeleton rows={5} />}
      {data && <DetailBody data={data} date={date} party={party} />}
    </Modal>
  );
}

/** An expense / capex debt or a credit purchase; a sale's collection takes no FIFO lines (P:16044 `fdAlloc`, M-15). */
const isDebtOf = (data: ExpenseDetail) =>
  data.kind !== 'INCOME' &&
  (data.state === 'OWED' || data.state === 'PARTIAL' || data.state === 'SETTLED');

/**
 * The blocks `DetailBody` shows under the lines (P:3454-3510): the date fix box or the no-edit note, the crew, the load
 * card, the payments, the FIFO note. The prototype card widens with five children (P:59), so with two of them (BG6 G-1:
 * salary MS-111 700×523, wage MS-021 880). The box or the note always shows (BG6 G-47), so one block for every role.
 */
const blockCount = (data: ExpenseDetail) =>
  [
    true,
    data.workers.length > 0,
    data.isShipment,
    data.payments.length > 0 || (isDebtOf(data) && Boolean(data.generalPaid)),
    isDebtOf(data),
  ].filter(Boolean).length;

/** An inline fix's draft, held by the dialog (`useState` pair). */
type Draft<T> = [T, (next: T) => void];

function DetailBody({
  data,
  date,
  party,
}: {
  data: ExpenseDetail;
  date: Draft<string | null>;
  party: Draft<string>;
}) {
  const { t } = useTranslation();
  // «Bütün bağlar» is view only (Q372 a, OQ-2 c): the hook turns the write off there.
  const { canWrite, canSettle, seesMoney } = useFinancePermissions();
  const isDebt = isDebtOf(data);
  const isPaid = data.state === 'PAID';
  // A paid record's day moves the kassa: refused to a writer without the money (403).
  const canFixDate = canWrite && (seesMoney || !isPaid);
  const partyOpen = Boolean(data.partyFix && data.updatedAt && canSettle);
  const lines: [string, ReactNode][] = [
    [t('finance.expenseDetail.party'), data.partyName ?? '—'],
    // «{dmy}[ · {who}]» (P:16054, audit M-11).
    [
      t('finance.expenseDetail.date'),
      [formatDate(data.businessDate), data.createdByName].filter(Boolean).join(' · '),
    ],
    [t('finance.expenseDetail.amount'), moneyText(data.amount)],
    [t('finance.expenseDetail.state'), stateText(data, t)],
  ];
  // A fuel purchase's expense (P:16057, AN-384): the stock note.
  if (data.fuelStock) {
    lines.push([t('finance.expenseDetail.scope'), t('finance.expenseDetail.fuelStockScope')]);
  }
  if (data.machineName) {
    lines.push([
      t('finance.expenseDetail.machine'),
      t('finance.expenseDetail.machineValue', { name: data.machineName }),
    ]);
  }
  if (data.note) lines.push([t('finance.expenseDetail.note'), data.note]);
  lines.push([t('finance.expenseDetail.assigned'), data.assignedByName ?? '—']);
  if (isPaid) lines.push([t('finance.expenseDetail.paidBy'), data.paidByName ?? '—']);
  if (data.dueDate) {
    lines.push([
      t('finance.expenseDetail.due'),
      data.overdueDays
        ? t('finance.expenseDetail.dueLate', {
            date: formatDate(data.dueDate),
            count: data.overdueDays,
          })
        : formatDate(data.dueDate),
    ]);
  }
  if (isDebt) {
    lines.push([t('finance.expenseDetail.paid'), paidText(data, t)]);
    lines.push([t('finance.expenseDetail.remaining'), moneyText(data.remaining)]);
  }

  return (
    <>
      {/* The prototype title row keeps 14px under it (P:3359): 8px more than the list header. */}
      <dl className="mt-2 flex flex-col">
        {lines.map(([key, value]) => (
          <div
            key={key}
            className="flex items-baseline justify-between gap-[14px] border-b border-canvas py-2"
          >
            <dt className="flex-none text-label text-muted">{key}</dt>
            <dd className="text-end text-body font-semibold text-ink tnum">{value}</dd>
          </div>
        ))}
      </dl>
      {/* Sahib and Mühasib, an archived farm too (a settlement write, decision 6a), not under «Bütün bağlar» (Q639 a). */}
      {partyOpen && data.updatedAt && (
        <PartyFix data={data} updatedAt={data.updatedAt} draft={party} />
      )}
      {data.dateFix && canFixDate ? (
        // Writers only, and not under «Bütün bağlar» (owner Q372 a, OQ-2 c); the backend refuses the rest. Everyone
        // else gets the no-edit note: the prototype card always has one of the two (P:16090-16091, BG6 G-47).
        <DateFix data={data} limits={data.dateFix} partyOpen={partyOpen} draft={date} />
      ) : (
        <p className="mt-3 text-caption leading-normal text-subtle">
          {/* With the supplier block open the note names that one write (gate BF G-4). */}
          {t(partyOpen ? 'finance.expenseDetail.noEditPartyFix' : 'finance.expenseDetail.noEdit')}
        </p>
      )}
      {data.workers.length > 0 && (
        <div className={BLOCK}>
          <div className={BLOCK_TITLE}>{t('finance.expenseDetail.workersTitle')}</div>
          {data.workers.map((worker, index) => (
            <div key={index} className="py-[3px] text-label text-ink-2 tnum">
              {[
                t('finance.expenseDetail.workerCount', {
                  name: worker.name,
                  count: worker.headcount,
                }),
                worker.monthly
                  ? t('finance.expenseDetail.workerMonthly')
                  : worker.rate == null
                    ? null
                    : t('finance.expenseDetail.workerRate', { rate: formatMoney(worker.rate) }),
                worker.gender ? t(`finance.expenseDetail.gender.${worker.gender}`) : null,
              ]
                .filter(Boolean)
                .join(' ')}
            </div>
          ))}
          {data.workSource && (
            <div className="mt-1.5 text-caption text-subtle">
              {t('finance.expenseDetail.workSource', {
                source: [
                  data.workSource.docNo,
                  data.workSource.taskName,
                  data.workSource.parcelLabel,
                ]
                  .filter(Boolean)
                  .join(' · '),
              })}
            </div>
          )}
        </div>
      )}
      {data.isShipment && <ShipmentCard detail={data} />}
      {(data.payments.length > 0 || (isDebt && Boolean(data.generalPaid))) && (
        <div className={BLOCK}>
          <div className={BLOCK_TITLE}>{t('finance.expenseDetail.paymentsTitle')}</div>
          {data.payments.map((payment) => (
            <div key={payment.id} className="py-[3px] text-label text-ink-2 tnum">
              {[
                payment.docNo,
                formatDate(payment.businessDate),
                moneyText(payment.amount),
                t('finance.expenseDetail.kassaOf', { farm: payment.farmName }),
                payment.assignedByName
                  ? t('finance.expenses.personsAssigned', { name: payment.assignedByName })
                  : null,
                payment.executedByName
                  ? t('finance.expenses.personsPaid', { name: payment.executedByName })
                  : null,
                payment.note,
              ]
                .filter(Boolean)
                .join(' · ')}
            </div>
          ))}
          {isDebt && data.generalPaid !== null && data.generalPaid > 0 && (
            <div className="py-[3px] text-label text-ink-2 tnum">
              {t('finance.expenseDetail.generalLine', { amount: formatMoney(data.generalPaid) })}
            </div>
          )}
        </div>
      )}
      {isDebt && (
        <p className="mt-[11px] flex items-start gap-[7px] text-[11px] leading-normal text-subtle">
          <Info aria-hidden className="mt-px size-[13px] flex-none" />
          <span>{t('finance.expenseDetail.fifoNote')}</span>
        </p>
      )}
    </>
  );
}

/**
 * «TARİXİ DÜZƏLT» (P:3454-3464, logic P:16092-16104; AN-108): «Tarixi saxla» shows for a non-empty draft that differs
 * from the stored date. The lock line (the old or the new date on or before the farm lock) comes before the payment
 * line (the new date after the earliest payment that names the record); both dates are the backend's `dateFix`, the
 * backend repeats the check. A refused draft greys the button (disabled, unlike the prototype's dead pointer).
 */
function DateFix({
  data,
  limits,
  partyOpen,
  draft: [draft, setDraft],
}: {
  data: ExpenseDetail;
  limits: NonNullable<ExpenseDetail['dateFix']>;
  /** The supplier block above is open: the note must not say the party never changes (gate BF G-4). */
  partyOpen: boolean;
  draft: Draft<string | null>;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const mutation = useSetBusinessDateMutation();
  const inFlight = useInFlight();
  const errorId = useId();
  const isDirty = draft !== null && draft !== '' && draft !== data.businessDate;
  // The old or the new day is in a closed season (422 R-07f): the backend asks why, for this day.
  const [lateFor, setLateFor] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const isLate = isDirty && lateFor === draft;
  const lateReason = reason.trim();
  const isReasonOk = lateReason.length >= MIN_REASON && lateReason.length <= MAX_REASON;
  const { lockedThrough, latestAllowed } = limits;
  const refusal = !isDirty
    ? null
    : lockedThrough !== null && (draft <= lockedThrough || data.businessDate <= lockedThrough)
      ? t('finance.expenseDetail.editLocked', { date: formatDate(lockedThrough) })
      : latestAllowed !== null && draft > latestAllowed
        ? t('finance.expenseDetail.editAfterPayment', { date: formatDate(latestAllowed) })
        : null;

  // What holds the record's day (BE event-date.service.ts): the refusal carries the day it cannot pass.
  const refusalText = (error: unknown) => {
    if (!isApiError(error)) return null;
    const on = (key: string) => {
      const date = refusalDetail(error, key);
      return date === null ? '—' : formatDate(date);
    };
    switch (error.rule) {
      case 'date-after-payment':
        return t('finance.expenseDetail.editAfterPayment', { date: on('paymentDate') });
      case '3.8.5-shipment':
        return t('finance.expenseDetail.editShipmentClosed');
      case '3.8.5-lot-backdate':
        return t('finance.expenseDetail.editBeforeLot', { date: on('lotOn') });
      case '3.8.5-due':
        return t('finance.expenseDetail.editAfterDue', { date: on('dueDate') });
      case '3.8.5-tara-move':
        return t('finance.expenseDetail.editTara');
      case '3.8.5-season':
        return t('finance.expenseDetail.editBeforeSeason', { date: on('startOn') });
      case '3.0.9-3':
        return t('finance.payment.errors.futureDate');
      case '3.8.5-salary':
        return t('finance.expenseDetail.editSalary');
      default:
        return retroText(t, error);
    }
  };
  const submit = () => {
    if (!isDirty || refusal || (isLate && !isReasonOk)) return;
    return mutation.mutateAsync(
      {
        id: data.id,
        farmId: data.farmId,
        businessDate: draft,
        ...(isLate ? { lateReason } : {}),
      },
      {
        onSuccess: (detail) => {
          setDraft(null);
          // One toast (owner Q371 a), not the prototype's «Yadda saxlanıldı» before it.
          toast.success(
            t('finance.expenseDetail.editDone', { date: formatDate(detail.businessDate) }),
          );
        },
        onError: (error) => {
          if (isApiError(error) && error.rule === 'R-07f') setLateFor(draft);
          else toast.error(refusalText(error) ?? writeErrorText(error));
        },
      },
    );
  };

  return (
    <div className={BLOCK}>
      <div className={BLOCK_TITLE}>{t('finance.expenseDetail.editTitle')}</div>
      <div className="flex flex-wrap items-center gap-[9px]">
        <input
          type="date"
          value={draft ?? data.businessDate}
          onChange={(event) => setDraft(event.target.value)}
          aria-label={t('finance.expenseDetail.editTitle')}
          aria-describedby={refusal ? errorId : undefined}
          className="rounded-control border border-border bg-surface px-[10px] py-2 text-compact text-ink"
        />
        {isDirty && (
          <Button
            className="px-[14px] py-[9px] text-compact font-bold"
            onClick={() => inFlight.run(submit)}
            disabled={refusal !== null || (isLate && !isReasonOk)}
            loading={inFlight.pending}
          >
            {t('finance.expenseDetail.editSave')}
          </Button>
        )}
      </div>
      {refusal && (
        <p id={errorId} className="mt-[7px] text-badge leading-normal text-danger-strong">
          {refusal}
        </p>
      )}
      {isLate && (
        <div className="mt-[9px]">
          <Field
            label={t('finance.expenseDetail.editLate')}
            size="compact"
            required
            error={lateReason.length > MAX_REASON ? t('validation.textTooLong') : undefined}
          >
            {(control) => (
              <Input
                {...control}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            )}
          </Field>
        </div>
      )}
      <p className="mt-[7px] text-caption leading-normal text-subtle">
        {t(partyOpen ? 'finance.expenseDetail.editHintPartyFix' : 'finance.expenseDetail.editHint')}
      </p>
    </div>
  );
}

/**
 * «TƏCHİZATÇI YAZ» (owner Q631 a, Q639 a; no prototype element, P:16104 keeps the party): a credit record written
 * without a party takes one, once, from the farm's active customers and suppliers by name (the tara form's list,
 * `_taraParties` P:11457-11461) or a new supplier; the backend decides the rest (`partyFix`, BR-98) and moves the debt
 * into the party's balance.
 */
function PartyFix({
  data,
  updatedAt,
  draft: [partyId, setPartyId],
}: {
  data: ExpenseDetail;
  updatedAt: string;
  draft: Draft<string>;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const mutation = useSetPartyMutation();
  const inFlight = useInFlight();
  const [isNotLive, setIsNotLive] = useState(false);
  const [isAddingParty, setIsAddingParty] = useState(false);
  const suppliers = usePartyPickerQuery(data.farmId, 'SUPPLIER');
  const customers = usePartyPickerQuery(data.farmId, 'CUSTOMER');
  const byName = new Map(
    [...(customers.data ?? []), ...(suppliers.data ?? [])].map((party) => [party.name, party.id]),
  );
  const options = [...byName]
    .toSorted(([a], [b]) => a.localeCompare(b, 'az'))
    .map(([name, id]) => ({ value: id, label: name }));
  const choose = (id: string) => {
    setPartyId(id);
    setIsNotLive(false);
  };
  // The promise, not the mutate callbacks: a saved record takes no party any more, so this block unmounts first.
  const submit = () =>
    mutation.mutateAsync({ id: data.id, farmId: data.farmId, updatedAt, partyId }).then(
      () =>
        toast.success(
          t('finance.expenseDetail.partyFix.done', {
            name: options.find((option) => option.value === partyId)?.label ?? '',
          }),
        ),
      (error: unknown) => {
        if (isApiError(error) && error.rule === '3.10.5-fk') setIsNotLive(true);
        else toast.error(writeErrorText(error));
      },
    );

  return (
    <div className={BLOCK}>
      <div className={BLOCK_TITLE}>{t('finance.expenseDetail.partyFix.title')}</div>
      <div className="flex flex-wrap items-end gap-[9px]">
        <div className="min-w-[220px] flex-1">
          <Field
            label={t('finance.expenseDetail.partyFix.label')}
            size="compact"
            error={isNotLive ? t('finance.expenseDetail.partyFix.notLive') : undefined}
          >
            {(control) => (
              <SearchSelect
                {...control}
                compact
                inputClassName="px-[11px] py-[9px] text-[13.5px]"
                options={options}
                value={partyId}
                onChange={choose}
                placeholder={t('finance.expenseDetail.partyFix.placeholder')}
                emptyText={t('materials.tara.move.noPlace')}
                add={{
                  fullLabel: t('materials.tara.money.addSupplier'),
                  onFull: () => setIsAddingParty(true),
                }}
              />
            )}
          </Field>
        </div>
        <Button
          className="px-[14px] py-[9px] text-compact font-bold"
          onClick={() => inFlight.run(submit)}
          disabled={partyId === ''}
          loading={inFlight.pending}
        >
          {t('finance.expenseDetail.partyFix.save')}
        </Button>
      </div>
      <p className="mt-[7px] text-caption leading-normal text-subtle">
        {t('finance.expenseDetail.partyFix.hint')}
      </p>
      {isAddingParty && (
        <PartyFormDialog
          open
          onOpenChange={setIsAddingParty}
          type="SUPPLIER"
          farmId={data.farmId}
          party={null}
          canDelete={false}
          onDelete={() => undefined}
          onSaved={(party) => choose(party.id)}
        />
      )}
    </div>
  );
}

type T = TFunction;

/** Status line (P:15841-15842): how it was paid, or what payments left of it. */
function stateText(data: ExpenseDetail, t: T) {
  const isIncome = data.kind === 'INCOME';
  switch (data.state) {
    case 'VOID':
      return t('finance.expenseDetail.stateVoid');
    case 'RETRO':
      return t('finance.expenseDetail.stateRetro');
    case 'SETTLED':
      return t(
        isIncome ? 'finance.expenseDetail.stateCollected' : 'finance.expenseDetail.stateSettled',
      );
    case 'PARTIAL':
      return t(
        isIncome ? 'finance.expenseDetail.statePartialIn' : 'finance.expenseDetail.statePartial',
      );
    case 'OWED':
      return t(isIncome ? 'finance.expenseDetail.stateCollect' : 'finance.expenseDetail.stateOwed');
    case 'PAID':
      return data.paidVia
        ? t('finance.expenseDetail.statePaidVia', {
            via: t(`finance.expenseDetail.via.${data.paidVia}`),
          })
        : t(isIncome ? 'finance.expenseDetail.statePaidIn' : 'finance.expenseDetail.statePaid');
  }
}

/**
 * «Ödənilib» with where it came from: this record's own payments and the share of the party's other ones; «—» when the
 * backend does not send it (AN-95).
 */
function paidText(data: ExpenseDetail, t: T) {
  if (data.paid === null) return '—';
  const paid = formatMoney(data.paid);
  const targeted = data.targetedPaid ?? 0;
  const general = data.generalPaid ?? 0;
  if (targeted > 0 && general > 0) {
    return t('finance.expenseDetail.paidBoth', {
      paid,
      targeted: formatMoney(targeted),
      general: formatMoney(general),
    });
  }
  if (general > 0) return t('finance.expenseDetail.paidGeneral', { paid });
  if (targeted > 0) return t('finance.expenseDetail.paidTargeted', { paid });
  return paid;
}
