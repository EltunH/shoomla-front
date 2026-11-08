import { Info, Receipt } from 'lucide-react';
import type { TFunction } from 'i18next';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { Button, ComingSoon, ErrorState, ListSkeleton, Modal } from '@/shared/ui';
import { useExpenseDetailQuery } from '../api/useFinanceQueries';
import type { ExpenseDetail, ExpenseRow } from '../types';
import { ShipmentActions, ShipmentCard } from './ShipmentCard';

const BLOCK = 'mt-3 rounded-callout border border-divider bg-canvas px-[13px] py-[11px]';
// The titles keep the prototype's own case («TƏRƏFİN AÇILIŞI — hansı briqada …», P:3470; wage detail gate G-2).
const BLOCK_TITLE = 'mb-[7px] text-[11px] font-bold tracking-[0.03em] text-subtle';

/**
 * F6 «{№} · {kateqoriya}» (FINANCE_SPEC 3.10, P:3355-3443, logic P:15830-15877): what the record booked, its state,
 * what payments closed (named or by FIFO) and what is left, its payments, and the crew of a labour row. Everything is
 * `GET /v1/finance/events/{id}` (AN-95). The date fix has no endpoint yet (AN-108): shown, disabled. A sale that is a
 * load adds its card and, for the Sahib, the closing (17q-2, AN-112).
 */
export function ExpenseDetailDialog({
  row,
  onClose,
}: {
  row: Pick<ExpenseRow, 'id' | 'docNo' | 'categoryName'>;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const detail = useExpenseDetailQuery(row.id);
  const data = detail.data;
  const title = data ?? row;

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="record"
      // Five or more children in the prototype card: 880px from 960px up.
      grows
      variant="list"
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
          {data?.isShipment && <ShipmentActions id={data.id} />}
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('common.actions.close')}
          </Button>
        </>
      }
    >
      {detail.isError && <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />}
      {detail.isPending && <ListSkeleton rows={5} />}
      {data && <DetailBody data={data} />}
    </Modal>
  );
}

function DetailBody({ data }: { data: ExpenseDetail }) {
  const { t } = useTranslation();
  const isDebt = data.state === 'OWED' || data.state === 'PARTIAL' || data.state === 'SETTLED';
  const isPaid = data.state === 'PAID';
  const lines: [string, ReactNode][] = [
    [t('finance.expenseDetail.party'), data.partyName ?? '—'],
    // «{dmy}[ · {who}]» (P:16054, audit M-11).
    [
      t('finance.expenseDetail.date'),
      [formatDate(data.businessDate), data.createdByName].filter(Boolean).join(' · '),
    ],
    [t('finance.expenseDetail.amount'), formatMoney(data.amount)],
    [t('finance.expenseDetail.state'), stateText(data, t)],
  ];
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
    lines.push([t('finance.expenseDetail.remaining'), formatMoney(data.remaining)]);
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
      {data.editable ? (
        <div className={BLOCK}>
          <div className={BLOCK_TITLE}>{t('finance.expenseDetail.editTitle')}</div>
          {/* PATCH …/business-date is not built (AN-108). */}
          <ComingSoon>
            <input
              type="date"
              value={data.businessDate}
              disabled
              aria-label={t('finance.expenseDetail.editTitle')}
              className="rounded-control border border-border bg-surface px-[10px] py-2 text-compact text-ink"
            />
          </ComingSoon>
          <p className="mt-[7px] text-caption leading-normal text-subtle">
            {t('finance.expenseDetail.editHint')}
          </p>
        </div>
      ) : (
        <p className="mt-3 text-caption leading-normal text-subtle">
          {t('finance.expenseDetail.noEdit')}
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
                  : worker.rate === null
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
      {data.isShipment && <ShipmentCard id={data.id} />}
      {(data.payments.length > 0 || data.generalPaid > 0) && (
        <div className={BLOCK}>
          <div className={BLOCK_TITLE}>{t('finance.expenseDetail.paymentsTitle')}</div>
          {data.payments.map((payment) => (
            <div key={payment.id} className="py-[3px] text-label text-ink-2 tnum">
              {[
                payment.docNo,
                formatDate(payment.businessDate),
                formatMoney(payment.amount),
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
          {data.generalPaid > 0 && (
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

/** «Ödənilib» with where it came from: this record's own payments and the share of the party's other ones. */
function paidText(data: ExpenseDetail, t: T) {
  const paid = formatMoney(data.paid);
  if (data.targetedPaid > 0 && data.generalPaid > 0) {
    return t('finance.expenseDetail.paidBoth', {
      paid,
      targeted: formatMoney(data.targetedPaid),
      general: formatMoney(data.generalPaid),
    });
  }
  if (data.generalPaid > 0) return t('finance.expenseDetail.paidGeneral', { paid });
  if (data.targetedPaid > 0) return t('finance.expenseDetail.paidTargeted', { paid });
  return paid;
}
