import { BookOpen, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { Button, Modal } from '@/shared/ui';
import type { CashbookRow } from '../types';

/** «+1 200 ₼» / «−50 ₼» like the cashbook columns (P:9214). */
const signedAmount = (row: CashbookRow) =>
  row.amountIn > 0 ? `+${formatMoney(row.amountIn)}` : `−${formatMoney(row.amountOut)}`;

/**
 * Cashbook row detail (F-N3, P:3309-3326, logic P:9227-9256): kind title and explanation, the backend description and
 * amount, then the row's fields. A payment receipt's targeted record lines come with the payments (17e, AN-95).
 */
export function MovementDialog({ row, onClose }: { row: CashbookRow; onClose: () => void }) {
  const { t } = useTranslation();
  const isVoid = row.status === 'VOID';
  const lines: [label: string, value: string | null][] = [
    [t('finance.movement.date'), formatDate(row.businessDate)],
    [t('finance.movement.kassa'), t('finance.movement.kassaOf', { farm: row.farmName })],
    [t('finance.movement.party'), row.partyName],
    [t('finance.movement.docNo'), row.docNo],
    [t('finance.movement.assignedBy'), row.assignedByName],
    [t('finance.movement.executedBy'), row.executedByName],
    [t('finance.movement.note'), row.note],
    [
      t('finance.movement.status'),
      isVoid ? t('finance.movement.void', { reason: row.voidReason ?? '' }) : null,
    ],
  ];
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="movement"
      grows
      variant="confirm"
      title={t(`finance.movement.kinds.${row.kind}.title`)}
      description={row.description}
      icon={
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-control bg-brand-50">
          <BookOpen aria-hidden className="size-[18px] text-brand-600" />
        </span>
      }
      footer={
        <Button variant="secondary" onClick={onClose}>
          {t('common.actions.close')}
        </Button>
      }
    >
      <div
        className={cn(
          'text-[20px] font-extrabold tnum',
          isVoid ? 'text-subtle line-through' : row.amountIn > 0 ? 'text-brand-700' : 'text-danger',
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
              <dd className="text-right text-body font-semibold text-ink tnum">{value}</dd>
            </div>
          ))}
      </dl>
      <p className="mt-3 flex items-start gap-[7px] rounded-[10px] border border-divider bg-canvas px-[13px] py-[11px] text-badge leading-[1.55] text-muted">
        <Info aria-hidden className="mt-px size-[13px] flex-none text-subtle" />
        <span>{t(`finance.movement.kinds.${row.kind}.explain`)}</span>
      </p>
    </Modal>
  );
}
