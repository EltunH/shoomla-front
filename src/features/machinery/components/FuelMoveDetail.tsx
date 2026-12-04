import { useQuery } from '@tanstack/react-query';
import { Fuel } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useTerm } from '@/features/farm-scope';
import { workEntrySchema } from '@/features/field-work';
import { apiRequest, signalOption } from '@/shared/api';
import { formatDate, formatDateTime, formatMoney } from '@/shared/lib/format';
import { Button, ErrorState, ListSkeleton, Modal } from '@/shared/ui';
import { useFuelMove } from '../api/fuelApi';
import type { FuelMove } from '../fuelSchemas';
import { countDiff, litres, useMoveNames } from './fuelNames';

type Props = {
  move: FuelMove;
  tankName: string;
  farmName: string;
  onClose: () => void;
};

/**
 * «{YN} — yanacaq qeydi» (P:3975-3990, P:11412-11440, map §12): rows per kind, read-only. It has no form, so Escape and
 * «Bağla» close it and an outside click keeps it (OQ-18 / OQ-24 for plain dialogs); no edit, no void (TX6-49).
 */
export function FuelMoveDetail({ move: row, tankName, farmName, onClose }: Props) {
  const { t } = useTranslation();
  const detail = useFuelMove(row.farmId, row.id);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <Modal
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      dismissible={false}
      width="detail"
      grows
      variant="confirm"
      title={t('machinery.fuel.detail.title', { docNo: row.docNo })}
      icon={
        <span className="grid size-9 place-items-center rounded-[10px] bg-[#f0fdf4]">
          <Fuel aria-hidden className="size-[18px] text-[#16a34a]" />
        </span>
      }
      footer={
        <Button variant="secondary" onClick={onClose}>
          {t('machinery.fuel.detail.close')}
        </Button>
      }
    >
      {detail.isError && <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />}
      {!detail.data && !detail.isError && <ListSkeleton />}
      {detail.data && <Rows move={detail.data} tankName={tankName} farmName={farmName} />}
    </Modal>
  );
}

type DetailKey =
  | 'operation'
  | 'tank'
  | 'author'
  | 'quantity'
  | 'supplier'
  | 'payDoc'
  | 'assignedBy'
  | 'paidBy'
  | 'maya'
  | 'mayaText'
  | 'target'
  | 'driver'
  | 'workEntry'
  | 'fifoValue'
  | 'expected'
  | 'counted'
  | 'diff'
  | 'reason'
  | 'from';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-t border-[#f1f5f9] py-2 first:border-t-0">
      <dt className="text-[11.5px] font-semibold text-[#64748b]">{label}</dt>
      <dd className="text-end text-[12.5px] font-semibold text-[#0f172a]">{children}</dd>
    </div>
  );
}

function Rows({
  move,
  tankName,
  farmName,
}: {
  move: FuelMove;
  tankName: string;
  farmName: string;
}) {
  const { t } = useTranslation();
  const names = useMoveNames(move);
  const level2 = useTerm(move.farmId).level2;
  const entry = useQuery({
    queryKey: ['work-entries', move.farmId, 'fuel-detail', move.workEntryId],
    queryFn: ({ signal }) =>
      apiRequest(`/work-entries/${encodeURIComponent(move.workEntryId ?? '')}`, workEntrySchema, {
        query: { farmId: move.farmId },
        ...signalOption(signal),
      }),
    enabled: move.workEntryId !== null,
  });
  const key = (name: DetailKey) => t(`machinery.fuel.detail.${name}`);
  const qty = `${litres(move.litresMilli ?? 0)} L`;
  const who = [move.createdByName, formatDateTime(move.createdAt)].filter(Boolean).join(' · ');
  const paid = move.payMethod !== 'CREDIT';
  return (
    <dl>
      <Row label={key('operation')}>
        {t('machinery.fuel.detail.operationValue', {
          kind: t(`machinery.fuel.kind.${move.kind}`),
          date: formatDate(move.businessDate),
        })}
      </Row>
      <Row label={key('tank')}>
        {t('machinery.fuel.detail.tankValue', { tank: tankName, farm: farmName })}
      </Row>
      {move.kind === 'PURCHASE' && (
        <>
          <Row label={key('quantity')}>
            {t('machinery.fuel.text.purchase', {
              litres: litres(move.litresMilli ?? 0),
              price: formatMoney(move.unitPrice ?? 0),
              amount: formatMoney(move.amount ?? 0),
            })}
          </Row>
          {names.party && <Row label={key('supplier')}>{names.party}</Row>}
          <Row label={key('payDoc')}>
            {t(`machinery.fuel.detail.${paid ? 'paid' : 'credit'}`, { docNo: move.docNo })}
          </Row>
          {move.assignedById && (
            <Row label={key('assignedBy')}>{names.employee(move.assignedById) ?? '—'}</Row>
          )}
          {paid && move.paidById && (
            <Row label={key('paidBy')}>{names.employee(move.paidById) ?? '—'}</Row>
          )}
          <Row label={key('maya')}>{key('mayaText')}</Row>
        </>
      )}
      {move.kind === 'ISSUE' && (
        <>
          <Row label={key('quantity')}>{qty}</Row>
          <Row label={key('target')}>
            {move.target === 'EXTERNAL'
              ? t('machinery.fuel.detail.external', { party: names.party ?? '—' })
              : move.target === 'MACHINE'
                ? (names.machine ?? '—')
                : (move.objectName ?? t('machinery.fuel.text.object'))}
          </Row>
          {move.driverId && <Row label={key('driver')}>{names.employee(move.driverId) ?? '—'}</Row>}
          {move.workEntryId && (
            <Row label={key('workEntry')}>
              {entry.data
                ? [entry.data.docNo, entry.data.taskName, formatDate(entry.data.businessDate)]
                    .filter(Boolean)
                    .join(' · ')
                : '—'}
            </Row>
          )}
          {move.parcelId && <Row label={level2}>{names.parcel ?? '—'}</Row>}
          <Row label={key('fifoValue')}>
            {t(`machinery.fuel.detail.${move.target === 'EXTERNAL' ? 'fifoDebt' : 'fifoCost'}`, {
              value: formatMoney(move.takenValue),
            })}
          </Row>
        </>
      )}
      {move.kind === 'COUNT' && (
        <>
          <Row label={key('expected')}>{`${litres(move.expectedMilli ?? 0)} L`}</Row>
          <Row label={key('counted')}>{`${litres(move.countedMilli ?? 0)} L`}</Row>
          <Row label={key('diff')}>
            {move.takenValue > 0
              ? t('machinery.fuel.detail.diffLoss', {
                  diff: countDiff(move),
                  value: formatMoney(move.takenValue),
                })
              : `${countDiff(move)} L`}
          </Row>
          {move.reason && <Row label={key('reason')}>{move.reason}</Row>}
        </>
      )}
      {move.kind === 'RETURN' && (
        <>
          <Row label={key('quantity')}>{qty}</Row>
          <Row label={key('from')}>{names.party ?? '—'}</Row>
        </>
      )}
      <Row label={key('author')}>{who}</Row>
    </dl>
  );
}
