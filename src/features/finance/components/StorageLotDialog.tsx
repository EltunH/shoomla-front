import type { TFunction } from 'i18next';
import { Archive, Calculator, Lock, LockOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { MODULE_PATHS } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import {
  formatDate,
  formatDateTime,
  formatKg,
  formatMoney,
  formatPerKg,
  formatWeight,
} from '@/shared/lib/format';
import { useState } from 'react';
import { useWriteErrorText } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import {
  Button,
  ConfirmDialog,
  ErrorState,
  InfoTip,
  Input,
  ListSkeleton,
  Modal,
  toast,
} from '@/shared/ui';
import { useStorageLotCloseMutation } from '../api/useFinanceMutations';
import { useStorageLotQuery } from '../api/useFinanceQueries';
import { useFinancePermissions } from '../permissions';
import { costLineRow, lotLocationText, moneyText, perKgText } from '../records';
import type { ExpenseLinkState, StorageLotCard, StorageLotRow } from '../types';

const COL = {
  name: 'min-w-0 flex-1',
  detail: 'min-w-0 flex-[1.5]',
  share: 'w-[110px] flex-none text-end',
  amount: 'w-[88px] flex-none text-end whitespace-nowrap',
  perKg: 'w-[66px] flex-none text-end',
};
const SORT_COL = 'w-[86px] flex-none text-end';
const HEAD = 'text-caption font-extrabold tracking-[.05em]';
const CARD_STATUS = {
  OPEN: 'finance.lots.openCard',
  CLOSED: 'finance.lots.closed',
  VOID: 'finance.lots.void',
} as const;

/**
 * Lot card «LT-n · {məhsul}» (FINANCE_SPEC 2.7, P:4250-4323, logic P:12238-12265): its facts, the per-variety
 * remainder and the live cost card (production + linked costs). A purchase lot is `GET /v1/finance/lots/{id}?farmId`, an
 * own-harvest lot `/finance/storage-lots/{id}` (owner Q567 a); a figure the backend does not send is «—». The Sahib closes
 * and reopens it (17r-3a); «+ Xərc əlavə et» opens the Məsrəf drawer with the lot linked (17r-3b).
 */
export function StorageLotDialog({
  row,
  onClose,
}: {
  /** The list row, or a lot just created (its card loads the rest). */
  row: Pick<StorageLotRow, 'id' | 'docNo' | 'product' | 'status' | 'farmId' | 'isPurchase'>;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const lot = useStorageLotQuery(row);
  const { status } = lot.data ?? row;
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="record"
      // P:4339 inline 700 widened to min(880px, 92vw) from 960 px by the ≥ 5-children rule (P:56-59, audit F2-06).
      grows
      variant="list"
      // P:4339 `max-height:85vh` (audit F2-12).
      maxHeight="85vh"
      // The prototype head is the tile, the title and the status chip (P:4342-4345, slice AVG); the footer «Bağla» closes.
      closeButton={false}
      // P:4340 head `align-items:flex-start`, gap 11; P:4343 sub line 11.5px / 400 #94a3b8 right under the title,
      // the title 2 px below the tile top (gate AVG G-1 / G-2, live 95.5 / 115.5 at 1280).
      classNames={{
        header: 'items-start gap-[11px]',
        title: 'mt-[2px]',
        description: 'mt-0 text-[11.5px] font-normal text-subtle',
      }}
      icon={
        <span className="flex size-[38px] flex-none items-center justify-center rounded-callout bg-info-tint">
          <Archive aria-hidden className="size-[18px] text-info" />
        </span>
      }
      title={t('finance.lots.cardTitle', { docNo: row.docNo, product: row.product })}
      headerAction={
        <span
          className={cn(
            'inline-block flex-none rounded-[7px] px-3 py-[3px] text-[11px] font-extrabold',
            status === 'OPEN' ? 'bg-brand-100 text-brand-700' : 'bg-divider text-ink-3',
          )}
        >
          {t(CARD_STATUS[status])}
        </span>
      }
      footer={
        <>
          {lot.data && <LotActions lot={lot.data} />}
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('common.actions.close')}
          </Button>
        </>
      }
    >
      {lot.isError && <ErrorState error={lot.error} onRetry={() => void lot.refetch()} />}
      {lot.isPending && <ListSkeleton rows={5} />}
      {lot.data && <LotBody lot={lot.data} />}
    </Modal>
  );
}

function LotBody({ lot }: { lot: StorageLotCard }) {
  const { t } = useTranslation();
  const { canWrite } = useFinancePermissions();
  const navigate = useNavigate();
  // Null = the money is hidden: a missing figure is then no missing harvest.
  const isHidden = lot.isComplete === null;
  const kg = lot.quantityGram === null ? '—' : formatKg(lot.quantityGram);
  const weight = (gram: number | null) =>
    // `qtyKgStr` (P:12435): tons from 1 000 kq (owner OQ-15), sold and left keep two kq decimals below.
    gram === null ? '—' : formatWeight(Math.max(0, gram), { exactKg: true });
  const purchase = lot.purchase;
  const meta: [string, string][] = [
    [t('finance.lots.metaDate'), formatDate(lot.businessDate)],
    [
      t('finance.lots.metaSource'),
      lot.isPurchase
        ? purchase
          ? t('finance.lots.sourcePurchase', {
              party: purchase.partyName ?? '—',
              docNo: purchase.docNo,
              amount: moneyText(purchase.amount),
            })
          : t('finance.lots.sourcePurchaseMissing')
        : t('finance.lots.sourceOwn'),
    ],
    ...(purchase ? [[t('finance.lots.metaPayment'), paymentText(lot, t)] as [string, string]] : []),
    [t(lot.isPurchase ? 'finance.lots.metaBuyerFarm' : 'finance.lots.metaFarm'), lot.farmName],
    [t('finance.lots.metaPlace'), lotLocationText(t, lot.location)],
    [
      t('finance.lots.metaAge'),
      lot.ageDays === null
        ? '—'
        : t('finance.lots.age', { count: lot.ageDays }) +
          (lot.isOverdue ? t('finance.lots.ageOver') : ''),
    ],
    [
      t('finance.lots.metaWarn'),
      lot.warnDays === null ? '—' : t('finance.lots.warnValue', { count: lot.warnDays }),
    ],
    ...(lot.note ? [[t('finance.lots.metaNote'), lot.note] as [string, string]] : []),
    [
      t('finance.lots.metaCreated'),
      `${lot.createdByName ?? '—'} · ${lot.createdAt === null ? '—' : formatDateTime(lot.createdAt)}`,
    ],
    ...(lot.closed
      ? [
          [
            t('finance.lots.metaClosed'),
            `${lot.closed.closedByName ?? '—'} · ${formatDateTime(lot.closed.closedAt)}`,
          ] as [string, string],
        ]
      : []),
    ...(lot.reopened.length
      ? [
          [
            t('finance.lots.metaReopened'),
            lot.reopened
              .map((item) => `${item.byName ?? '—'} · ${formatDateTime(item.at)} — ${item.reason}`)
              .join(' ; '),
          ] as [string, string],
        ]
      : []),
  ];
  const several = lot.varietyRows.length > 1;
  const rows = [
    ...lot.varietyRows.map((variety) => ({
      name: t(lot.isPurchase ? 'finance.lots.linePurchase' : 'finance.lots.lineOwn', {
        variety: variety.varietyName,
      }),
      detail:
        variety.rateE4 === null || variety.production === null
          ? isHidden
            ? formatKg(variety.quantityGram)
            : t('finance.shipments.card.productionMissing')
          : t(lot.isPurchase ? 'finance.lots.lineDetailPurchase' : 'finance.lots.lineDetailOwn', {
              kg: formatKg(variety.quantityGram),
              rate: formatPerKg(variety.rateE4),
            }),
      share: variety.production === null ? '—' : '100%',
      amount: variety.production === null ? '—' : formatMoney(variety.production),
      perKg: perKgText(variety.rateE4),
    })),
    ...lot.expenses.map((line) => costLineRow(line, kg, t, isHidden)),
  ];
  const totals = [
    ...(several
      ? lot.varietyRows.map((variety, index) => ({
          key: `variety-${String(index)}`,
          label: t('finance.lots.totalVariety', { variety: variety.varietyName }),
          detail: t('finance.lots.totalVarietyDetail', {
            kg: formatKg(variety.quantityGram),
            rate:
              variety.costPerKgE4 === null
                ? isHidden
                  ? '—'
                  : '?'
                : perKgText(variety.costPerKgE4),
          }),
          value: variety.amount === null ? '—' : formatMoney(variety.amount),
          perKg: perKgText(variety.costPerKgE4),
          tone: 'text-ink-2',
        }))
      : []),
    {
      key: 'full',
      label: t('finance.shipments.card.full'),
      detail:
        (lot.isComplete !== false
          ? t('finance.shipments.card.items', { count: rows.length })
          : t('finance.shipments.card.fullIncomplete')) +
        (several ? t('finance.lots.averageNote') : ''),
      value:
        lot.fullCost === null
          ? '—'
          : lot.isComplete
            ? formatMoney(lot.fullCost)
            : t('finance.shipments.fullPartial', { amount: formatMoney(lot.fullCost) }),
      perKg: perKgText(lot.costPerKgE4),
      tone: 'text-warning',
    },
    {
      key: 'left',
      label: t('finance.lots.left'),
      detail: t('finance.lots.leftDetail', {
        sold: weight(lot.soldGram),
        all: weight(lot.quantityGram),
      }),
      value: weight(lot.remainingGram),
      perKg: '',
      tone: 'text-ink',
    },
  ];
  const canAddCost = lot.status === 'OPEN' && canWrite;

  return (
    <>
      <dl className="mt-1 mb-[14px] flex flex-col">
        {meta.map(([key, value]) => (
          <div key={key} className="flex gap-3 border-b border-canvas py-1.5">
            <dt className="w-[150px] flex-none text-label font-semibold text-muted">{key}</dt>
            <dd className="flex-1 text-compact leading-[1.45] font-semibold text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mb-[14px] rounded-callout border border-divider bg-canvas px-[13px] py-[11px]">
        <div className="mb-[7px] text-[11px] font-bold tracking-[.03em] text-subtle">
          {t('finance.lots.sortsTitle')}
        </div>
        {/* No min width (P:4352-4370): at 390 the SORT column shrinks to its own text and the columns scroll sideways. */}
        <div className="overflow-x-auto">
          <div className="flex gap-[10px] border-b border-border pt-0.5 pb-[5px]">
            <span className={cn('flex-1 text-muted', HEAD)}>{t('finance.lots.colSort')}</span>
            <span className={cn(SORT_COL, 'text-muted', HEAD)}>
              {t('finance.lots.colInitialUp')}
            </span>
            <span className={cn(SORT_COL, 'text-muted', HEAD)}>{t('finance.lots.colSold')}</span>
            <span className={cn(SORT_COL, 'text-muted', HEAD)}>{t('finance.lots.colLeftUp')}</span>
            <span className={cn('w-[76px] flex-none text-end text-muted', HEAD)}>
              {t('finance.shipments.card.colPerKg')}
            </span>
          </div>
          {lot.varietyRows.map((variety, index) => (
            <div
              key={`${variety.varietyName}-${String(index)}`}
              className="flex gap-[10px] border-b border-divider py-1.5 tnum"
            >
              <span className="flex-1 text-compact font-bold text-ink">{variety.varietyName}</span>
              <span className={cn(SORT_COL, 'text-compact text-ink-3')}>
                {formatKg(variety.quantityGram)}
              </span>
              <span className={cn(SORT_COL, 'text-compact text-ink-3')}>
                {formatKg(variety.soldGram)}
              </span>
              <span className={cn(SORT_COL, 'text-compact font-bold text-ink')}>
                {formatKg(Math.max(0, variety.remainingGram))}
              </span>
              <span className="w-[76px] flex-none text-end text-label text-ink-3">
                {perKgText(variety.costPerKgE4)}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-callout border border-info-border bg-info-tint px-[13px] py-[11px]">
        <div className="mb-2 flex items-center gap-[7px]">
          <Calculator aria-hidden className="size-[13px] flex-none text-info" />
          <span className="min-w-0 flex-1 text-[11px] font-bold tracking-[.03em] text-info-strong">
            {t('finance.lots.costTitle')} <InfoTip>{t('finance.lots.costHint')}</InfoTip>
          </span>
          {canAddCost && (
            <button
              type="button"
              // The Məsrəf tab with its drawer for this lot (P:12266-12267): the card closes with the tab.
              onClick={() =>
                void navigate(`${MODULE_PATHS.finance}?tab=opex`, {
                  // Tab changes keep no history (FinanceView): this one neither.
                  replace: true,
                  state: {
                    expenseFor: {
                      kind: 'LOT',
                      id: lot.id,
                      farmId: lot.farmId,
                      docNo: lot.docNo,
                      categoryId: lot.costCategoryId,
                    },
                  } satisfies ExpenseLinkState,
                })
              }
              title={t('finance.lots.addCostHint')}
              className="flex-none rounded-[8px] border border-info-edge bg-surface px-3 py-[7px] text-label font-bold text-info hover:bg-info-tint pointer-coarse:min-h-11"
            >
              {t('finance.shipments.card.addCost')}
            </button>
          )}
        </div>
        {/* Five fixed-width columns (P:4287-4292) do not fit a phone: the table scrolls sideways there. */}
        <div className="overflow-x-auto">
          <div className="min-w-[520px]">
            <div className="flex gap-[10px] border-b border-info-border pt-0.5 pb-1.5">
              <span className={cn(COL.name, HEAD, 'text-info')}>
                {t('finance.shipments.card.colName')}
              </span>
              <span className={cn(COL.detail, HEAD, 'text-info')}>
                {t('finance.shipments.card.colDetail')}
              </span>
              <span className={cn(COL.share, HEAD, 'text-info')}>
                {t('finance.shipments.card.colShare')}
              </span>
              <span className={cn(COL.amount, HEAD, 'text-info')}>
                {t('finance.shipments.card.colAmount')}
              </span>
              <span className={cn(COL.perKg, HEAD, 'text-info')}>
                {t('finance.shipments.card.colPerKg')}
              </span>
            </div>
            {rows.map((item, index) => (
              <div
                key={index}
                className="flex items-baseline gap-[10px] border-b border-info-soft py-[7px]"
              >
                <span className={cn(COL.name, 'text-body leading-[1.4] font-bold text-ink')}>
                  {item.name}
                </span>
                <span className={cn(COL.detail, 'text-label leading-[1.45] text-ink-3')}>
                  {item.detail}
                </span>
                <span className={cn(COL.share, 'text-label font-semibold text-ink-3 tnum')}>
                  {item.share}
                </span>
                <span className={cn(COL.amount, 'text-[13.5px] font-bold text-ink tnum')}>
                  {item.amount}
                </span>
                <span className={cn(COL.perKg, 'text-label font-semibold text-ink-3 tnum')}>
                  {item.perKg}
                </span>
              </div>
            ))}
            <div className="mt-[5px]">
              {totals.map((total) => (
                <div
                  key={total.key}
                  className="flex items-baseline gap-[10px] border-b border-dashed border-info-border py-[7px]"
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
      </div>
    </>
  );
}

/** The purchase line (P:12246-12247): cash, or nisyə with what is left to pay and the due day. */
function paymentText(lot: StorageLotCard, t: TFunction) {
  const purchase = lot.purchase;
  if (!purchase) return '';
  // Left out for a reader without the money.
  if (purchase.state === undefined) return '—';
  if (purchase.state === 'PAID' || purchase.state === 'RETRO' || purchase.state === 'VOID') {
    return t('finance.lots.payCash', { amount: moneyText(purchase.amount) });
  }
  const due = purchase.dueDate
    ? t('finance.lots.payDue', { date: formatDate(purchase.dueDate) })
    : '';
  if (purchase.state === 'SETTLED') {
    return t('finance.lots.payCovered', { party: purchase.partyName ?? '—' }) + due;
  }
  return (
    t(purchase.state === 'PARTIAL' ? 'finance.lots.payPartial' : 'finance.lots.payOwed', {
      amount: moneyText(purchase.remaining),
    }) + due
  );
}

const REOPEN_REASON = 3;
/** openapi `VoidFinanceRequestDTO.reason`. */
const REOPEN_REASON_MAX = 200;
/** A rest the backend closes without a loss row (BE storage-lot: 4 g a line). */
const REST_GRAM = 4;

/** «Yenidən aç (səbəblə)» / «Yekunlaşdır» (P:4317-4318), Sahib only (R-42), each through its confirm (P:4376-4410). */
function LotActions({ lot }: { lot: StorageLotCard }) {
  const { t } = useTranslation();
  const { canCloseLot } = useFinancePermissions();
  const [asking, setAsking] = useState<'close' | 'reopen' | null>(null);
  // The void of a bought lot takes its lot with it: nothing left to close.
  if (!canCloseLot || lot.status === 'VOID') return null;
  const isClosed = lot.status === 'CLOSED';
  return (
    <>
      {isClosed ? (
        <Button
          variant="secondary"
          size="lg"
          onClick={() => setAsking('reopen')}
          className="border-warning-border bg-warning-tint text-warning"
        >
          {t('finance.lots.reopen')}
        </Button>
      ) : (
        <Button size="lg" onClick={() => setAsking('close')} className="bg-ink hover:bg-ink-2">
          {t('finance.lots.close')}
        </Button>
      )}
      {asking && <LotCloseDialog lot={lot} mode={asking} onClose={() => setAsking(null)} />}
    </>
  );
}

function LotCloseDialog({
  lot,
  mode,
  onClose,
}: {
  lot: StorageLotCard;
  mode: 'close' | 'reopen';
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const action = useStorageLotCloseMutation();
  const [reason, setReason] = useState('');
  const isReopen = mode === 'reopen';
  const left = lot.varietyRows.filter((item) => item.remainingGram > REST_GRAM);
  const leftText = left
    .map((item) => `${item.varietyName} ${formatKg(item.remainingGram)}`)
    .join(' + ');
  const target = { id: lot.id, farmId: lot.farmId };
  const confirm = () =>
    action.mutateAsync(
      isReopen ? { mode, ...target, reason: reason.trim() } : { mode, ...target },
      {
        onSuccess: (answer) => {
          const removed = answer !== undefined && answer.writeOffRemoved;
          toast.success(
            t(
              isReopen
                ? removed
                  ? 'finance.lots.reopened'
                  : 'finance.lots.reopenedPlain'
                : left.length
                  ? 'finance.lots.closedLeft'
                  : 'finance.lots.closedDone',
              { docNo: lot.docNo },
            ),
          );
          onClose();
        },
        onError: (error) => {
          // Another tab closed or reopened it meanwhile: the card has reloaded, this ask is void.
          if (isApiError(error) && (error.rule === 'lot-closed' || error.rule === 'lot-open')) {
            toast.error(t('finance.lots.stale'));
            onClose();
            return;
          }
          toast.error(writeErrorText(error));
        },
      },
    );
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      frame="lot"
      // The reopen card has five children (reason label and field): 880 from 960px up (live cf1a-proto-1280.txt).
      grows={isReopen}
      // A typed reopen reason asks first (owner Q717 a); the close confirm has no input and just closes.
      dirty={reason.trim() !== ''}
      tone={isReopen ? 'primary' : 'dark'}
      description={t('finance.lots.cardTitle', { docNo: lot.docNo, product: lot.product })}
      icon={
        isReopen ? (
          <LockOpen aria-hidden className="size-[18px] text-warning" />
        ) : (
          <Lock aria-hidden className="size-[18px] text-ink" />
        )
      }
      title={t(isReopen ? 'finance.lots.reopenTitle' : 'finance.lots.closeTitle')}
      confirmLabel={t(isReopen ? 'finance.lots.reopenConfirm' : 'finance.lots.close')}
      onConfirm={confirm}
      isPending={action.isPending}
      isBlocked={isReopen && reason.trim().length < REOPEN_REASON}
    >
      {isReopen ? (
        <>
          <p className="mb-3 text-label leading-[1.55] text-muted">
            {t('finance.lots.reopenInfo')}
          </p>
          <label
            htmlFor="lot-reopen-reason"
            className="mb-1.5 block text-label font-semibold text-ink-2"
          >
            {t('finance.lots.reason')}{' '}
            <span className="text-danger">{t('finance.lots.reasonMin')}</span>
          </label>
          <Input
            id="lot-reopen-reason"
            maxLength={REOPEN_REASON_MAX}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t('finance.lots.reasonPlaceholder')}
            className="min-h-0 rounded-control px-3 py-[10px] text-control"
          />
        </>
      ) : (
        <p className="text-compact leading-[1.6] text-ink-2">
          {t('finance.lots.closeInfo')}
          {left.length
            ? t(
                lot.remainderValue !== null && lot.remainderValue > 0
                  ? 'finance.lots.closeLeftValued'
                  : 'finance.lots.closeLeftUnvalued',
                {
                  left: leftText,
                  value: formatMoney(lot.remainderValue ?? 0),
                },
              )
            : t('finance.lots.closeNoLeft')}
        </p>
      )}
    </ConfirmDialog>
  );
}
