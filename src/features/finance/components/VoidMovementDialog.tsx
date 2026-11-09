import { XCircle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useWriteErrorText } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, Modal, Textarea, toast } from '@/shared/ui';
import {
  useCancelCashOperationMutation,
  useCancelPaymentMutation,
} from '../api/useFinanceMutations';
import { spentKassa } from '../records';
import type { CashbookRow } from '../types';

/** The prototype's void reason minimum (`fcReason`, P:16069; backend `…/cancel` ≥ 3). */
const MIN_REASON = 3;

/**
 * F7 «Maliyyə qeydini ləğv et?» for a cashbook row (FINANCE_SPEC 3.6, P:3906-3925, logic P:16069-16110): an `ÖD-`
 * receipt (`POST /v1/payments/{id}/cancel`; it stays struck in the book) or a `KS-` operation (Q53 a,
 * `POST /v1/cash-operations/{id}/cancel`; a transfer goes from both kassas). The reason is required; the kassa and
 * balance effects go back. Money in whose cash is spent answers 409 OVERDRAFT: the red block shows the live kassa from
 * that answer (the prototype checks before; AN-93).
 */
export function VoidMovementDialog({ row, onClose }: { row: CashbookRow; onClose: () => void }) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const { farms } = useCurrentUser();
  const cancelPayment = useCancelPaymentMutation();
  const cancelOperation = useCancelCashOperationMutation();
  const isOperation = row.paymentId === null;
  const cancel = isOperation ? cancelOperation : cancelPayment;
  const [reason, setReason] = useState('');
  const [spent, setSpent] = useState<{ balance: number; farmId: string | null } | null>(null);
  // A transfer void needs both farms in the user's scope (S9:45, P:16087): a hard block like the prototype.
  const [isOutOfScope, setIsOutOfScope] = useState(false);
  const isIn = row.kind === 'PAYMENT_IN';
  const amount = row.amountIn || row.amountOut;
  const isComplete = reason.trim().length >= MIN_REASON;
  const id = row.paymentId ?? row.cashOperationId;

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  const confirm = () => {
    if (!isComplete || !id) return;
    return cancel.mutateAsync(
      { id, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success(
            t(isOperation ? 'finance.voidPayment.doneOp' : 'finance.voidPayment.done', {
              docNo: row.docNo ?? '',
            }),
          );
          onClose();
        },
        onError: (error) => {
          const kassa = spentKassa(error);
          if (kassa !== null) {
            setSpent(kassa);
            return;
          }
          if (isOperation && isApiError(error) && error.code === 'FORBIDDEN_SCOPE') {
            setIsOutOfScope(true);
            return;
          }
          toast.error(writeErrorText(error));
          // A second void (409 STALE_UPDATE) has nothing left to do here.
          if (isApiError(error) && error.code === 'STALE_UPDATE') onClose();
        },
      },
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !inFlight.pending && onClose()}
      width="narrow"
      // Five children in the prototype card: 880px from 960px up.
      grows
      variant="confirm"
      title={t('finance.voidPayment.title')}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-danger-soft">
          <XCircle aria-hidden className="size-[18px] text-danger" />
        </span>
      }
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={inFlight.pending}>
            {t('finance.payment.dismiss')}
          </Button>
          <Button
            variant="danger"
            size="lg"
            onClick={() => inFlight.run(confirm)}
            disabled={!isComplete || spent !== null || isOutOfScope}
            loading={inFlight.pending}
          >
            {t('finance.voidPayment.confirm')}
          </Button>
        </>
      }
    >
      <div className="-mt-1 -mb-0.5 flex flex-col gap-2">
        <p className="text-compact font-semibold text-ink-2 tnum">
          {isOperation
            ? t('finance.voidPayment.metaOp', {
                docNo: row.docNo ?? '—',
                amount: formatMoney(amount),
              })
            : t('finance.voidPayment.meta', {
                docNo: row.docNo ?? '—',
                kind: t(isIn ? 'finance.voidPayment.received' : 'finance.voidPayment.paid'),
                party: row.partyName ?? '',
                amount: formatMoney(amount),
              })}
        </p>
        <p className="mb-1 text-compact leading-[1.55] text-muted">
          {t(isOperation ? 'finance.voidPayment.textOp' : 'finance.voidPayment.text')}
        </p>
        <Textarea
          rows={2}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          aria-label={t('finance.voidPayment.reasonLabel')}
          placeholder={t('finance.voidPayment.reason')}
          className="rounded-control px-3 py-[10px] text-body"
        />
        {isOutOfScope && (
          <Callout tone="danger" className="text-label">
            {t('finance.voidPayment.transferScope')}
          </Callout>
        )}
        {spent !== null && (
          <Callout tone="danger" className="text-label">
            {t(isOperation ? 'finance.voidPayment.spentOp' : 'finance.voidPayment.spent', {
              farm: farms.find((farm) => farm.id === spent.farmId)?.name ?? row.farmName,
              balance: formatMoney(spent.balance),
              amount: formatMoney(amount),
            })}
          </Callout>
        )}
      </div>
    </Modal>
  );
}
