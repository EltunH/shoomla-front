import { BookOpen, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { formatDate, formatMoney, formatQuantity, formatWeight } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { Button, Modal } from '@/shared/ui';
import { cashbookKindOf, useCashbookText } from '../cashbook';
import { kassaMoney, moneyText } from '../records';
import type { CashbookRow } from '../types';

type Link = NonNullable<CashbookRow['link']>;

/** «Qeydin məzmunu» (P:9384-9388): «{kind} · {what}». */
function linkContent(link: Link, t: TFunction): string {
  const what =
    link.kind === 'SALE'
      ? link.quantityGram !== null && link.unitPrice != null
        ? t('finance.nisye.product', {
            product: link.title,
            qty: formatWeight(link.quantityGram),
            price: formatMoney(link.unitPrice),
          })
        : link.title
      : link.kind === 'PURCHASE'
        ? [
            `${link.title} — ${formatQuantity(link.quantityMilli ?? 0, link.unit ?? 'ədəd')}`,
            link.unitPrice != null ? formatMoney(link.unitPrice) : null,
          ]
            .filter(Boolean)
            .join(' × ')
        : [link.title, link.note?.slice(0, 60)].filter(Boolean).join(' · ');
  return `${t(`finance.movement.linkKinds.${link.kind}`)} · ${what}`;
}

/** «+1 200 ₼» / «−50 ₼» like the cashbook columns (P:9214). */
const signedAmount = (row: CashbookRow) =>
  // A voided receipt shows its amount without a sign (P:9338 `fmt(a)`, gate G-6).
  row.status === 'VOID'
    ? moneyText(row.amount)
    : kassaMoney(row.direction === 'IN' ? '+' : '−', row.amount);

/**
 * Cashbook row detail (F-N3, P:3309-3326, logic P:9227-9256): kind title and explanation, the row's text and amount,
 * then its fields. The people, party, link and beh lines are the mock's pending extras (BR-63, AN-169): a row without
 * them shows only what the backend sends.
 */
export function MovementDialog({
  row,
  farmName,
  onClose,
}: {
  row: CashbookRow;
  farmName: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const text = useCashbookText();
  const kind = cashbookKindOf(row);
  const isVoid = row.status === 'VOID';
  const { link } = row;
  const lines: [label: string, value: string | null | undefined][] = [
    [t('finance.movement.date'), formatDate(row.businessDate)],
    [t('finance.movement.kassa'), t('finance.movement.kassaOf', { farm: farmName })],
    [t('finance.movement.party'), row.partyName],
    [t('finance.movement.docNo'), row.docNo],
    // A targeted receipt's record (P:9383-9388, AN-169).
    [t('finance.movement.link'), link && t('finance.movement.linkValue', { doc: link.docNo })],
    [t('finance.movement.content'), link && linkContent(link, t)],
    [
      t('finance.movement.linkTotal'),
      link && `${moneyText(link.total)} · ${formatDate(link.businessDate)}`,
    ],
    [
      t('finance.movement.linkRemaining'),
      link?.remaining != null ? formatMoney(link.remaining) : null,
    ],
    [t('finance.movement.receiptKind'), row.isDeposit ? t('finance.movement.deposit') : null],
    [t('finance.movement.assignedBy'), row.assignedByName],
    [t('finance.movement.executedBy'), row.executedByName],
    [t('finance.movement.note'), row.note],
    [
      t('finance.movement.status'),
      // « — {reason}» only when there is one (P:9391).
      isVoid
        ? row.voidReason
          ? t('finance.movement.void', { reason: row.voidReason })
          : t('finance.movement.voidNoReason')
        : null,
    ],
  ];
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="movement"
      grows
      variant="confirm"
      title={t(`finance.movement.kinds.${kind}.title`)}
      description={text(row)}
      icon={
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-control bg-brand-50">
          <BookOpen aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      footer={
        // P:3409: 13.5px with 9px 18px (audit M-22).
        <Button variant="secondary" className="px-[18px] py-[9px] text-[13.5px]" onClick={onClose}>
          {t('common.actions.close')}
        </Button>
      }
    >
      <div
        className={cn(
          'text-[20px] font-extrabold tnum',
          isVoid
            ? 'text-subtle line-through'
            : row.direction === 'IN'
              ? 'text-brand-700'
              : 'text-danger',
        )}
      >
        {signedAmount(row)}
      </div>
      <dl className="mt-2">
        {lines
          .filter((line): line is [string, string] => Boolean(line[1]))
          .map(([label, value]) => (
            <div
              key={label}
              className="flex items-baseline justify-between gap-[14px] border-b border-canvas py-2"
            >
              <dt className="flex-none text-label text-muted">{label}</dt>
              <dd className="text-end text-body font-semibold text-ink tnum">{value}</dd>
            </div>
          ))}
      </dl>
      <p className="mt-3 flex items-start gap-[7px] rounded-[10px] border border-divider bg-canvas px-[13px] py-[11px] text-badge leading-[1.55] text-muted">
        <Info aria-hidden className="mt-px size-[13px] flex-none text-subtle" />
        <span>{t(`finance.movement.kinds.${kind}.explain`)}</span>
      </p>
    </Modal>
  );
}
