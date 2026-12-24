import { XCircle } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentUser } from '@/features/auth';
import { useWriteErrorText } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, DialogClose, Modal, Textarea, toast } from '@/shared/ui';
import {
  useCancelCashOperationMutation,
  useCancelPaymentMutation,
  useVoidCashCountMutation,
} from '../api/useFinanceMutations';
import { useVoidCheckQuery } from '../api/useFinanceQueries';
import { cashbookVoidOf } from '../cashbook';
import { checkedKassa, moneyText, spentKassa, type SpentKassa } from '../records';
import type { CashbookRow } from '../types';

/** The void reason: 3 .. 200 letters (`fcReason`, P:16069; openapi `VoidFinanceRequestDTO.reason`, owner Q572 a). */
const MIN_REASON = 3;
const MAX_REASON = 200;
/** The backend's rule for a payment whose party was deleted (owner §38, openapi `POST /v1/payments/{id}/cancel`). */
const PAYEE_GONE = '3.9.5-payee';
/** The same for one to a deleted employee (BE payment.service.ts cancel). */
const EMPLOYEE_GONE = '3.9.5-employee';

/**
 * F7 «Maliyyə qeydini ləğv et?» for a cashbook row (FINANCE_SPEC 3.6, P:3906-3925, logic P:16069-16110): an `ÖD-`
 * receipt (`POST /v1/payments/{id}/cancel`; it stays struck in the book), a `KS-` operation (Q53 a,
 * `POST /v1/cash-operations/{id}/cancel`; a transfer goes from both kassas) or a count (owner Q552 re-decided b,
 * `POST /v1/cash-counts/{id}/void`), each with `{farmId, reason}` (D-j2). The kassa and balance effects
 * go back. Money in (a received payment; an opening, cash in or transfer, whose receiver loses it) is checked when the
 * dialog opens (audit M-18, `void-check`): spent cash blocks «Ləğv et» with the prototype's red text
 * before the save; the 409 OVERDRAFT / HARD_CAP_RETRO of the save stays the guard (a failed check, cash spent meanwhile).
 */
export function VoidMovementDialog({
  row,
  farmId,
  farmName,
  onClose,
}: {
  row: CashbookRow;
  /** The book's farm: the row belongs to it (the backend finds a transfer from either side). */
  farmId: string;
  farmName: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const { farms } = useCurrentUser();
  const cancelPayment = useCancelPaymentMutation();
  const cancelOperation = useCancelCashOperationMutation();
  const voidCount = useVoidCashCountMutation();
  const target = cashbookVoidOf(row) ?? 'operation';
  const isOperation = target !== 'payment';
  const cancel =
    target === 'payment' ? cancelPayment : target === 'count' ? voidCount : cancelOperation;
  const [reason, setReason] = useState('');
  const [answered, setAnswered] = useState<SpentKassa | null>(null);
  // A transfer void needs both farms in the user's scope (S9:45, P:16087): a hard block like the prototype.
  const [isOutOfScope, setIsOutOfScope] = useState(false);
  const isIn = row.direction === 'IN';
  // Money going out is not checked: its void only gives cash back (V0).
  const isChecked =
    target === 'payment' ? isIn : target === 'operation' && (isIn || row.what === 'TRANSFER');
  const check = useVoidCheckQuery(
    isChecked
      ? { kind: target === 'payment' ? 'payments' : 'cash-operations', id: row.id, farmId }
      : null,
  );
  const spent = answered ?? checkedKassa(check.data?.block);
  // No flash of an enabled button while the check is out; a failed check leaves the reason rule (AM2-7).
  const isChecking = isChecked && check.isPending;
  const { amount } = row;
  const trimmed = reason.trim();
  const isTooLong = trimmed.length > MAX_REASON;
  const isComplete = trimmed.length >= MIN_REASON && !isTooLong;

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  const confirm = () => {
    if (!isComplete) return;
    return cancel.mutateAsync(
      { id: row.id, farmId, reason: trimmed },
      {
        onSuccess: () => {
          toast.success(
            t(
              target === 'payment'
                ? 'finance.voidPayment.done'
                : target === 'count'
                  ? 'finance.voidPayment.doneCount'
                  : 'finance.voidPayment.doneOp',
              { docNo: row.docNo },
            ),
          );
          onClose();
        },
        onError: (error) => {
          const kassa = spentKassa(error);
          if (kassa !== null) {
            setAnswered(kassa);
            return;
          }
          if (row.what === 'TRANSFER' && isApiError(error) && error.code === 'FORBIDDEN_SCOPE') {
            setIsOutOfScope(true);
            return;
          }
          // A deleted party's or employee's payment is not voided (owner §38).
          const rule = isApiError(error) ? error.rule : undefined;
          toast.error(
            rule === PAYEE_GONE
              ? t('finance.voidPayment.payeeGone')
              : rule === EMPLOYEE_GONE
                ? t('finance.voidPayment.employeeGone')
                : writeErrorText(error),
          );
          // A second void (409 STALE_UPDATE) has nothing left to do here.
          if (isApiError(error) && error.code === 'STALE_UPDATE') onClose();
        },
      },
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={trimmed !== ''}
      busy={inFlight.pending}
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
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('finance.payment.dismiss')}
            </Button>
          </DialogClose>
          <Button
            variant="danger"
            size="lg"
            onClick={() => inFlight.run(confirm)}
            disabled={!isComplete || spent !== null || isOutOfScope || isChecking}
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
                docNo: row.docNo,
                amount: moneyText(amount),
              })
            : t('finance.voidPayment.meta', {
                docNo: row.docNo,
                kind: t(isIn ? 'finance.voidPayment.received' : 'finance.voidPayment.paid'),
                // The party's name is the mock's pending extra (BR-63); the backend's words otherwise.
                party: row.partyName ?? row.description,
                amount: moneyText(amount),
              })}
        </p>
        <p className="mb-1 text-compact leading-[1.55] text-muted">
          {t(
            target === 'payment'
              ? 'finance.voidPayment.text'
              : target === 'count'
                ? 'finance.voidPayment.textCount'
                : 'finance.voidPayment.textOp',
          )}
        </p>
        <Textarea
          rows={2}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          aria-label={t('finance.voidPayment.reasonLabel')}
          placeholder={t('finance.voidPayment.reason')}
          className="rounded-control px-3 py-[10px] text-body"
        />
        {isTooLong && (
          <p role="alert" className="text-label text-danger">
            {t('validation.textTooLong')}
          </p>
        )}
        {isOutOfScope && (
          <Callout tone="danger" className="text-label">
            {t('finance.voidPayment.transferScope')}
          </Callout>
        )}
        {spent !== null && (
          <Callout tone="danger" className="text-label">
            {spent.code === 'HARD_CAP_RETRO' && spent.day !== null && spent.closing !== null
              ? t('finance.voidPayment.spentRetro', {
                  farm: farms.find((farm) => farm.id === spent.farmId)?.name ?? farmName,
                  day: formatDate(spent.day),
                  closing: formatMoney(spent.closing),
                })
              : spent.balance === null
                ? t(
                    isOperation
                      ? 'finance.voidPayment.spentOpNoFigure'
                      : 'finance.voidPayment.spentNoFigure',
                    { farm: farms.find((farm) => farm.id === spent.farmId)?.name ?? farmName },
                  )
                : t(isOperation ? 'finance.voidPayment.spentOp' : 'finance.voidPayment.spent', {
                    farm: farms.find((farm) => farm.id === spent.farmId)?.name ?? farmName,
                    balance: formatMoney(spent.balance),
                    amount: moneyText(amount),
                  })}
          </Callout>
        )}
      </div>
    </Modal>
  );
}
