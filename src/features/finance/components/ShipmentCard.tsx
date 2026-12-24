import { Truck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useWriteErrorText } from '@/features/farm-scope';
import { cn } from '@/shared/lib/cn';
import { isApiError } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDateTime, formatKg, formatMoney } from '@/shared/lib/format';
import { Button, ConfirmDialog, ErrorState, ListSkeleton, Textarea, toast } from '@/shared/ui';
import {
  useSetShipmentReminderMutation,
  useShipmentCloseMutation,
} from '../api/useFinanceMutations';
import { useShipmentCardQuery } from '../api/useFinanceQueries';
import { useFinancePermissions } from '../permissions';
import { costLineRow, moneyText, perKgText, percentText, signedMoney } from '../records';
import type { ShipmentCard as Card, ExpenseDetail, ExpenseLinkState } from '../types';

/** Prototype column widths (P:3394-3399): MADDƏ · DETAL · PAY · MƏBLƏĞ · ₼/KQ. */
const COL = {
  name: 'min-w-0 flex-1',
  detail: 'min-w-0 flex-[1.5]',
  share: 'w-[110px] flex-none text-end',
  amount: 'w-[88px] flex-none text-end whitespace-nowrap',
  perKg: 'w-[66px] flex-none text-end',
};
const HEAD = 'text-caption font-extrabold tracking-[.05em] text-brand-700';
const REOPEN_REASON = 3;
/** openapi `VoidFinanceRequestDTO.reason` and `SetShipmentReminderRequestDTO.days`. */
const REOPEN_REASON_MAX = 200;
const REMINDER_MAX = 3650;
/** The backend's load refusals (openapi `/v1/finance/sales/{id}/close|reopen|reminder`). */
const SHIPMENT_RULE = '3.8.5-shipment';
const UNWATCHED_RULE = '3.8.5-shipment-unwatched';

/**
 * The load's own refusals in words: a cost not known (422), closed / open / void meanwhile (409), a sale the reminder
 * does not watch (422); the rest through the shared write-error text.
 */
function useShipmentErrorText() {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  return (error: unknown) => {
    if (isApiError(error) && error.rule === UNWATCHED_RULE) {
      return t('finance.shipments.card.unwatched');
    }
    if (isApiError(error) && error.rule === SHIPMENT_RULE && error.status === 422) {
      return t('finance.shipments.card.closeIncomplete');
    }
    if (isApiError(error) && error.rule === SHIPMENT_RULE) {
      return t('finance.shipments.card.stale');
    }
    return writeErrorText(error);
  };
}

const closedWhen = (closed: NonNullable<Card['closed']>) =>
  closed.closedAt === null ? '—' : formatDateTime(closed.closedAt);

/**
 * «PARTİYA KARTI» of a sale (FINANCE_SPEC 2.6, P:3391-3426, logic P:12313-12334, P:16000-16046): the load's full cost
 * part by part with the server's shares and per-kq figures, live until the Sahib closes it, then frozen. Open loads
 * take reminder days (writers). The card is `GET /v1/finance/sales/{id}/card?farmId`; its party, price and destination
 * are the sale record's (`detail`). A reader without the money sees the parts with «—».
 */
export function ShipmentCard({ detail }: { detail: ExpenseDetail }) {
  const { t } = useTranslation();
  const { canWrite } = useFinancePermissions();
  const navigate = useNavigate();
  const card = useShipmentCardQuery(detail.id, detail.farmId);
  if (card.isError) return <ErrorState error={card.error} onRetry={() => void card.refetch()} />;
  if (card.isPending) return <ListSkeleton rows={3} />;
  const data = card.data;
  // Null = the money is hidden: a missing figure is then no incomplete cost.
  const isHidden = data.isComplete === null;
  const isComplete = data.isComplete !== false;
  const kg = formatKg(data.quantityGram);
  const rows = data.lines.map((line) => costLineRow(line, kg, t, isHidden));
  // The tara that did not come back is shown, but no total holds it.
  const itemCount = data.lines.filter((line) => line.kind !== 'TARA').length;
  const destination = detail.destination;
  const totals = [
    {
      label: t('finance.shipments.card.full'),
      detail: isComplete
        ? t('finance.shipments.card.items', { count: itemCount })
        : t('finance.shipments.card.fullIncomplete'),
      value:
        data.fullCost === null
          ? '—'
          : isComplete
            ? formatMoney(data.fullCost)
            : t('finance.shipments.fullPartial', { amount: formatMoney(data.fullCost) }),
      perKg: perKgText(data.fullPerKgE4),
      tone: 'text-warning',
    },
    {
      label: t('finance.shipments.card.sale'),
      detail: `${kg} × ${
        detail.unitPrice === null
          ? '—'
          : t('finance.income.perKg', { price: formatMoney(detail.unitPrice) })
      }`,
      value: moneyText(data.revenue),
      perKg: perKgText(data.revenuePerKgE4),
      tone: 'text-ink',
    },
    {
      label: t('finance.shipments.card.net'),
      detail:
        data.marginPercent !== null
          ? t('finance.shipments.margin', {
              percent: percentText(data.marginPercent),
            })
          : isHidden
            ? '—'
            : t('finance.shipments.card.netIncomplete'),
      value: data.net === null ? '—' : signedMoney(data.net),
      perKg: perKgText(data.netPerKgE4),
      tone: data.net === null ? 'text-subtle' : data.net >= 0 ? 'text-brand-700' : 'text-danger',
    },
  ];

  return (
    <div className="mt-3 rounded-callout border border-brand-100 bg-brand-50 px-[13px] py-[11px]">
      <div className="mb-2 flex items-center gap-[7px]">
        <Truck aria-hidden className="size-[13px] flex-none text-brand-700" />
        <span className="min-w-0 flex-1 text-[11px] font-bold tracking-[.03em] text-brand-800">
          {data.closed
            ? t('finance.shipments.card.titleClosed', { when: closedWhen(data.closed) })
            : t('finance.shipments.card.title')}
        </span>
        <span
          className={cn(
            'inline-block flex-none rounded-[6px] px-[10px] py-[3px] text-[11px] font-bold tnum',
            destination
              ? 'bg-selected text-progress'
              : 'border border-brand-200 bg-surface text-brand-700',
          )}
        >
          {/* An export names its country (R-44): the sale record's destination is its channel. */}
          {t(`finance.income.channel.${destination ? 'EXPORT' : 'LOCAL'}`)}
          {destination &&
            ` → ${[destination.country, destination.market].filter(Boolean).join(' · ')}`}
        </span>
        {!data.closed && canWrite && (
          <button
            type="button"
            // The Məsrəf tab with its drawer for this load (P:16014): the record detail closes with the tab.
            onClick={() =>
              void navigate(`${MODULE_PATHS.finance}?tab=opex`, {
                // Tab changes keep no history (FinanceView): this one neither.
                replace: true,
                state: {
                  expenseFor: {
                    kind: 'SHIPMENT',
                    id: data.id,
                    farmId: data.farmId,
                    docNo: data.docNo,
                    categoryId: data.costCategoryId,
                  },
                } satisfies ExpenseLinkState,
              })
            }
            title={t('finance.shipments.card.addCostHint')}
            className="flex-none rounded-[8px] border border-brand-300 bg-surface px-3 py-[7px] text-label font-bold text-brand-700 hover:bg-brand-50 pointer-coarse:min-h-11"
          >
            {t('finance.shipments.card.addCost')}
          </button>
        )}
      </div>
      {/* Five columns with fixed widths (P:3394-3399) do not fit a phone: the table scrolls sideways there. */}
      <div className="overflow-x-auto">
        <div className="min-w-[520px]">
          <div className="flex gap-[10px] border-b border-brand-200 pt-0.5 pb-1.5">
            <span className={cn(COL.name, HEAD)}>{t('finance.shipments.card.colName')}</span>
            <span className={cn(COL.detail, HEAD)}>{t('finance.shipments.card.colDetail')}</span>
            <span className={cn(COL.share, HEAD)}>{t('finance.shipments.card.colShare')}</span>
            <span className={cn(COL.amount, HEAD)}>{t('finance.shipments.card.colAmount')}</span>
            <span className={cn(COL.perKg, HEAD)}>{t('finance.shipments.card.colPerKg')}</span>
          </div>
          {rows.map((row, index) => (
            <div
              key={index}
              className="flex items-baseline gap-[10px] border-b border-brand-100 py-[7px]"
            >
              <span className={cn(COL.name, 'text-body leading-[1.4] font-bold text-ink')}>
                {row.name}
              </span>
              <span className={cn(COL.detail, 'text-label leading-[1.45] text-ink-3')}>
                {row.detail}
              </span>
              <span className={cn(COL.share, 'text-label font-semibold text-ink-3 tnum')}>
                {row.share}
              </span>
              <span className={cn(COL.amount, 'text-[13.5px] font-bold text-ink tnum')}>
                {row.amount}
              </span>
              <span className={cn(COL.perKg, 'text-label font-semibold text-ink-3 tnum')}>
                {row.perKg}
              </span>
            </div>
          ))}
          <div className="mt-[5px]">
            {totals.map((total) => (
              <div
                key={total.label}
                className="flex items-baseline gap-[10px] border-b border-dashed border-brand-200 py-[7px]"
              >
                <span className={cn(COL.name, 'text-body font-extrabold', total.tone)}>
                  {total.label}
                </span>
                <span className={cn(COL.detail, 'text-label text-muted')}>{total.detail}</span>
                <span className={COL.share} />
                <span className={cn(COL.amount, 'text-[14px] font-extrabold tnum', total.tone)}>
                  {total.value}
                </span>
                <span className={cn(COL.perKg, 'text-label font-bold text-muted tnum')}>
                  {total.perKg}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-[7px] text-caption leading-normal text-muted">
        {data.closed
          ? t('finance.shipments.card.hintClosed', {
              when: closedWhen(data.closed),
              who: data.closed.closedByName ?? '—',
            })
          : t('finance.shipments.card.hint')}
      </p>
      {!data.closed && <ReminderLine key={data.reminderDays} card={data} />}
    </div>
  );
}

/** «Xatırlatma: N gün …» (P:3423): saved on leaving the field, like the prototype; writers only. */
function ReminderLine({ card }: { card: Card }) {
  const { t } = useTranslation();
  const { canWrite } = useFinancePermissions();
  const errorText = useShipmentErrorText();
  const save = useSetShipmentReminderMutation();
  const [draft, setDraft] = useState(String(card.reminderDays));
  const commit = () => {
    const days = Math.round(Number(draft));
    if (!(days >= 1 && days <= REMINDER_MAX)) {
      setDraft(String(card.reminderDays));
      toast.error(t('finance.shipments.card.reminderMin'));
      return;
    }
    if (days === card.reminderDays) {
      setDraft(String(days));
      return;
    }
    // The promise, not mutate's callbacks: the card's new days remount this line (`key`) before the refetches end, and
    // TanStack drops the callbacks of an unmounted observer (the toast was lost, J6-5).
    void save.mutateAsync({ id: card.id, farmId: card.farmId, days }).then(
      () => toast.success(t('finance.shipments.card.reminderSaved', { count: days })),
      (error: unknown) => {
        setDraft(String(card.reminderDays));
        toast.error(errorText(error));
      },
    );
  };
  return (
    <div className="mt-[10px] flex flex-wrap items-center gap-2 text-label text-ink-2">
      <span className="font-semibold">{t('finance.shipments.card.reminder')}</span>
      <input
        type="number"
        min={1}
        max={REMINDER_MAX}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        disabled={!canWrite || save.isPending}
        aria-label={t('finance.shipments.card.reminderLabel')}
        className="min-h-11 w-[78px] rounded-control border border-brand-200 bg-surface px-[10px] py-2 text-body text-ink outline-none tnum focus-visible:border-brand-400 disabled:bg-canvas disabled:text-muted"
      />
      <span>{t('finance.shipments.card.reminderText')}</span>
      <span className="text-muted tnum">
        · {t('finance.shipments.card.age', { count: card.ageDays })}
      </span>
    </div>
  );
}

/**
 * Footer buttons of F6 for a load (P:3439-3440): «Yenidən aç» / «Göndərməni sonlandır», Sahib only (R-42, P:16019),
 * and their confirm (P:4360-4375). An incomplete cost price cannot be frozen (P:16021).
 */
export function ShipmentActions({ detail }: { detail: ExpenseDetail }) {
  const { t } = useTranslation();
  const { canCloseShipment } = useFinancePermissions();
  const card = useShipmentCardQuery(detail.id, detail.farmId);
  const [asking, setAsking] = useState<'close' | 'reopen' | null>(null);
  const data = card.data;
  if (!canCloseShipment || !data) return null;
  return (
    <>
      {data.closed ? (
        <Button
          variant="secondary"
          size="lg"
          onClick={() => setAsking('reopen')}
          className="min-h-11 border-warning-border bg-warning-tint text-warning-strong"
        >
          {t('finance.shipments.card.reopen')}
        </Button>
      ) : (
        <Button
          size="lg"
          onClick={() =>
            // `costKnown: false` (P:16229): the backend refuses it too (422 `3.8.5-shipment`).
            data.isComplete === false
              ? toast.error(t('finance.shipments.card.closeIncomplete'))
              : setAsking('close')
          }
          className="min-h-11 bg-ink hover:bg-ink-2"
        >
          {t('finance.shipments.card.close')}
        </Button>
      )}
      {asking && (
        <ShipmentCloseDialog
          card={data}
          partyName={detail.partyName}
          mode={asking}
          onClose={() => setAsking(null)}
        />
      )}
    </>
  );
}

/** «Göndərmə sonlandırılsın? / yenidən açılsın?» (P:4360-4375) through the shared confirm; reopen needs a reason. */
function ShipmentCloseDialog({
  card,
  partyName,
  mode,
  onClose,
}: {
  card: Card;
  partyName: string | null;
  mode: 'close' | 'reopen';
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const errorText = useShipmentErrorText();
  const action = useShipmentCloseMutation();
  const [reason, setReason] = useState('');
  const isReopen = mode === 'reopen';
  const target = { id: card.id, farmId: card.farmId };
  const confirm = () =>
    action.mutateAsync(
      isReopen ? { mode, ...target, reason: reason.trim() } : { mode, ...target },
      {
        onSuccess: () => {
          toast.success(
            t(isReopen ? 'finance.shipments.card.reopened' : 'finance.shipments.card.closedToast', {
              docNo: card.docNo,
            }),
          );
          onClose();
        },
        onError: (error) => toast.error(errorText(error)),
      },
    );
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      frame="shipment"
      // The reopen card has five children (reason label and field): 880 from 960px up (live cf1a-proto-1280.txt).
      grows={isReopen}
      // A typed reopen reason asks first (owner Q717 a); the close confirm has no input and just closes.
      dirty={reason.trim() !== ''}
      tone="dark"
      title={t(
        isReopen ? 'finance.shipments.card.reopenTitle' : 'finance.shipments.card.closeTitle',
      )}
      confirmLabel={t('finance.shipments.card.confirm')}
      onConfirm={confirm}
      isPending={action.isPending}
      isBlocked={isReopen && reason.trim().length < REOPEN_REASON}
    >
      <p className="mb-[14px] text-compact leading-[1.6] text-pretty text-ink-2">
        {isReopen
          ? t('finance.shipments.card.reopenInfo')
          : t('finance.shipments.card.closeInfo', {
              docNo: card.docNo,
              party: partyName ?? '—',
              full: card.fullCost === null ? '—' : formatMoney(card.fullCost),
              net: card.net === null ? '—' : signedMoney(card.net),
            })}
      </p>
      {isReopen && (
        <>
          <label
            htmlFor="ship-reopen-reason"
            className="mb-1.5 block text-compact font-semibold text-ink-2"
          >
            {t('finance.shipments.card.reason')}
          </label>
          <Textarea
            id="ship-reopen-reason"
            rows={2}
            maxLength={REOPEN_REASON_MAX}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t('finance.shipments.card.reasonPlaceholder')}
            className="mb-[14px] rounded-control px-3 py-[10px] text-input"
          />
        </>
      )}
    </ConfirmDialog>
  );
}
