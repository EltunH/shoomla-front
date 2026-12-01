import { Clock, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDate, formatDateTime, formatMoney, formatWeight } from '@/shared/lib/format';
import { Button, ErrorState, ListSkeleton, Modal } from '@/shared/ui';
import { useExpenseDetailQuery } from '../api/useFinanceQueries';
import { useFinancePermissions } from '../permissions';
import { moneyText } from '../records';
import type { ExpenseDetail } from '../types';

/**
 * «{GS} · açıq nisyə» (F-B3, audit M-2, P:3311-3323, logic P:12765-12793): one open credit sale, what was paid on it
 * (beh, its targeted payments, its share of the party's general payments) and what is left. Every figure is
 * `GET /v1/finance/events/{id}` (AN-95). «Ödəniş al» pays exactly this sale (M-3): the parent closes this dialog and
 * opens the payment with the sale as its target.
 */
export function NisyeDetailDialog({
  saleId,
  farmId,
  docNo,
  onClose,
  onPay,
}: {
  saleId: string;
  /** The sale's farm: the read names it (openapi `farmId` required). */
  farmId: string;
  docNo: string | null;
  onClose: () => void;
  onPay: (sale: ExpenseDetail) => void;
}) {
  const { t } = useTranslation();
  // A collection settles: an archived farm takes it too (owner decision 6a).
  const { canSettle } = useFinancePermissions();
  const detail = useExpenseDetailQuery(saleId, farmId);
  const data = detail.data;
  // What is left is the mock's extra (BR-63): unknown (null) keeps «Ödəniş al» on an open sale.
  const canPay =
    canSettle && (data?.state === 'OWED' || data?.state === 'PARTIAL') && data.remaining !== 0;

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="partyBalance"
      grows
      maxHeight="85vh"
      variant="confirm"
      title={t('finance.nisye.title', { docNo: data?.docNo ?? docNo ?? t('finance.nisye.sale') })}
      description={t('finance.nisye.sub')}
      icon={
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-caution-tint">
          <Clock aria-hidden className="size-4 text-caution" />
        </span>
      }
      footer={
        <>
          {canPay && (
            <Button className="px-4 py-[9px] text-[12.5px] font-bold" onClick={() => onPay(data)}>
              {t('finance.nisye.pay')}
            </Button>
          )}
          <Button variant="secondary" className="px-4 py-[9px] text-[12.5px]" onClick={onClose}>
            {t('common.actions.close')}
          </Button>
        </>
      }
    >
      {detail.isError && <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />}
      {detail.isPending && <ListSkeleton rows={5} />}
      {data && <NisyeBody data={data} />}
    </Modal>
  );
}

function NisyeBody({ data }: { data: ExpenseDetail }) {
  const { t } = useTranslation();
  const money = formatMoney;
  // Only a late sale gets a suffix; the due day itself shows the date alone (P:12827).
  const late =
    data.overdueDays !== null && data.overdueDays > 0
      ? t('finance.nisye.late', { count: data.overdueDays })
      : null;
  const behDocs = data.payments.filter((payment) => payment.isAdvance).map((item) => item.docNo);
  // Empty lines are dropped (P:12790).
  const lines: [string, string | null][] = [
    [t('finance.nisye.lines.customer'), data.partyName],
    [t('finance.nisye.lines.kassa'), t('finance.movement.kassaOf', { farm: data.farmName })],
    [t('finance.nisye.lines.date'), formatDate(data.businessDate)],
    [
      t('finance.nisye.lines.product'),
      data.quantityGram !== null && data.unitPrice !== null
        ? t('finance.nisye.product', {
            product: data.title,
            qty: formatWeight(data.quantityGram),
            price: money(data.unitPrice),
          })
        : data.title,
    ],
    [
      t('finance.nisye.lines.destination'),
      data.destination
        ? [data.destination.country, data.destination.market].filter(Boolean).join(' · ')
        : null,
    ],
    [
      t('finance.nisye.lines.lot'),
      data.lotTakes.length > 0
        ? data.lotTakes
            .map((take) => `${take.docNo} — ${take.sortName} ${formatWeight(take.quantityGram)}`)
            .join(' · ')
        : null,
    ],
    [t('finance.nisye.lines.total'), money(data.amount)],
    [
      t('finance.nisye.lines.advance'),
      data.advancePaid ? `${money(data.advancePaid)} — ${behDocs.join(', ')}` : null,
    ],
    [t('finance.nisye.lines.targeted'), data.targetedPaid ? money(data.targetedPaid) : null],
    [
      t('finance.nisye.lines.general'),
      data.generalPaid ? t('finance.nisye.general', { amount: money(data.generalPaid) }) : null,
    ],
    [t('finance.nisye.lines.remaining'), moneyText(data.remaining)],
    [
      t('finance.nisye.lines.due'),
      data.dueDate ? [formatDate(data.dueDate), late].filter(Boolean).join(' — ') : null,
    ],
    [
      t('finance.nisye.lines.createdBy'),
      data.createdByName ? `${data.createdByName} · ${formatDateTime(data.createdAt)}` : null,
    ],
    [t('finance.nisye.lines.note'), data.note],
  ];

  return (
    <>
      <div className="mt-0.5 mb-[10px] text-[20px] font-extrabold text-danger tnum">
        {t('finance.nisye.amount', { amount: moneyText(data.remaining) })}
      </div>
      <dl>
        {lines
          .filter((line): line is [string, string] => Boolean(line[1]))
          .map(([label, value]) => (
            <div
              key={label}
              className="flex justify-between gap-[14px] border-t border-canvas py-[7px]"
            >
              <dt className="flex-none text-badge text-subtle">{label}</dt>
              <dd className="min-w-0 text-end text-compact font-semibold text-ink">{value}</dd>
            </div>
          ))}
      </dl>
      {data.payments.length > 0 && (
        <div className="mt-[10px] rounded-[10px] bg-canvas px-[13px] py-[10px]">
          <h4 className="mb-[6px] text-[10.5px] font-bold tracking-[0.4px] text-muted">
            {t('finance.nisye.receipts')}
          </h4>
          {data.payments.map((payment) => (
            <p key={payment.id} className="py-[3px] text-badge text-ink-2 tnum">
              {[
                payment.docNo,
                formatDate(payment.businessDate),
                money(payment.amount),
                payment.isAdvance ? t('finance.nisye.beh') : null,
                payment.executedByName
                  ? t('finance.nisye.receivedBy', { name: payment.executedByName })
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          ))}
        </div>
      )}
      <p className="mt-[10px] flex items-start gap-[9px] rounded-[10px] bg-canvas px-[13px] py-[11px] text-badge leading-[1.55] text-muted">
        <Info aria-hidden className="mt-px size-[14px] flex-none text-muted" />
        <span>{t('finance.nisye.info')}</span>
      </p>
    </>
  );
}
