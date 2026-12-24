import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { QEPIK_PER_MANAT, toScaled } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { isFieldRefusal } from '@/shared/api';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { useRetryKey } from '@/shared/hooks/useRetryKey';
import { Button, DialogClose, Input, Modal, toast } from '@/shared/ui';
import { useCreateCashCountMutation } from '../api/useFinanceMutations';
import { useCashCountPreviewQuery } from '../api/useFinanceQueries';
import { FORM_LABEL } from '../formInput';
import { isRefusal } from '../records';
import { isMoney, isOverAmount } from '../schemas';

/** The reason of a difference: 5 .. 200 letters (P:12554; openapi `CreateCashCountRequestDTO.reason`). */
const MIN_REASON = 5;
const MAX_REASON = 200;
const signed = (amount: number) =>
  `${amount > 0 ? '+' : amount < 0 ? '−' : ''}${formatMoney(Math.abs(amount))}`;
// Controls of the card (P:6591-6597): 44px high, 9px radius, 14px text.
const CONTROL = 'min-h-11 rounded-control px-3 text-input';

/**
 * F8 «Kassa sayımı — {bağ}» (FINANCE_SPEC 3.7, P:6586-6608, logic P:12540-12563): the cash counted today against the
 * system balance; a difference needs a reason and becomes a «sayım» kassa record (out of maya, voidable in the
 * cashbook). Every figure comes from the backend preview (pending BR-08); without it the figures are «—», the reason
 * field stays open and the backend decides on save (`POST /v1/cash-counts`, 422 `3.9.5-count` without a reason).
 */
export function CashCountDialog({
  farmId,
  farmName,
  balance,
  onClose,
}: {
  farmId: string;
  farmName: string;
  /** The kassa card's backend balance (`/accounts/cash`), shown until the preview answers; null = no row («—»). */
  balance: number | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const save = useCreateCashCountMutation();
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const retryKey = useRetryKey();
  const typed = amount.replace(/\s/g, '');
  const isOverLimit = isOverAmount(typed);
  const hasAmount = isMoney(typed) && !isOverLimit;
  const counted = hasAmount ? toScaled(typed, QEPIK_PER_MANAT) : undefined;
  const { debounced, isCurrent } = useDebouncedBody({ farmId, countedAmount: counted });
  const preview = useCashCountPreviewQuery(debounced);
  const isFresh = isFreshAnswer(preview, isCurrent);
  // Refused (4xx): the reason shows and the save stays shut.
  const refusal = isFresh && isRefusal(preview.error) ? preview.error : null;
  // No answer (a server error, no connection): no figure, the backend checks the reason on save (D-j1).
  const noPreview = preview.isError;
  const difference = isFresh && hasAmount ? (preview.data?.difference ?? null) : null;
  // The last answer keeps the reason field while a corrected sum reloads; saving waits for the fresh one.
  const shownDifference = hasAmount && !noPreview ? (preview.data?.difference ?? null) : null;
  const needsReason =
    hasAmount &&
    refusal === null &&
    (noPreview || (shownDifference !== null && shownDifference !== 0));
  const trimmed = reason.trim();
  const reasonFits =
    trimmed.length <= MAX_REASON && (trimmed.length === 0 || trimmed.length >= MIN_REASON);
  const canSave =
    !save.isPending &&
    refusal === null &&
    (noPreview
      ? hasAmount && reasonFits
      : difference !== null && (difference === 0 || (trimmed.length >= MIN_REASON && reasonFits)));

  const system = noPreview ? null : (preview.data?.systemBalance ?? balance);
  const diffText = !hasAmount
    ? t(isOverLimit ? 'validation.overLimit' : 'finance.count.typeAmount')
    : noPreview
      ? '—'
      : shownDifference === null
        ? '…'
        : shownDifference === 0
          ? t('finance.count.matched')
          : shownDifference > 0
            ? t('finance.count.over', { amount: formatMoney(shownDifference) })
            : t('finance.count.short', { amount: formatMoney(-shownDifference) });

  // One request at a time (owner rule 2026-11-09): held from the click to the answer.
  const inFlight = useInFlight();
  const submit = () => {
    if (!canSave || counted === undefined) return;
    return save.mutateAsync(
      {
        farmId,
        countedAmount: counted,
        ...((noPreview ? trimmed !== '' : difference !== 0) ? { reason: trimmed } : {}),
        // What was typed: once the first count is written the difference is 0 and the reason no longer goes.
        clientUuid: retryKey({ farmId, countedAmount: counted, reason: trimmed }),
      },
      {
        onSuccess: (result) => {
          toast.success(
            result.difference === 0
              ? t('finance.count.doneMatched')
              : t('finance.count.done', {
                  difference: signed(result.difference),
                  amount: formatMoney(result.countedAmount),
                }),
          );
          onClose();
        },
        onError: (error) => {
          // The kassa moved since the preview (422 `3.9.5-count` on `reason`): the mutation read the new difference, which
          // opens the field; it says why.
          if (isFieldRefusal(error) && error.field === 'reason') {
            setReasonError(t('finance.count.reasonNeeded'));
            return;
          }
          toast.error(writeErrorText(error));
        },
      },
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // Owner Q717 a: a typed count or reason asks first; a running save keeps it.
      dirty={amount.trim() !== '' || reason.trim() !== ''}
      busy={inFlight.pending}
      width="narrow"
      // Seven children: the prototype card widens to 880px from 960px up (P:59).
      grows
      variant="confirm"
      title={t('finance.count.title', { farm: farmName })}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" className="min-h-11" disabled={inFlight.pending}>
              {t('finance.count.dismiss')}
            </Button>
          </DialogClose>
          <Button
            size="lg"
            className="min-h-11"
            onClick={() => inFlight.run(submit)}
            disabled={!canSave}
            loading={inFlight.pending}
          >
            {t('finance.count.confirm')}
          </Button>
        </>
      }
    >
      <p className="-mt-1 mb-4 text-label text-muted">
        {t('finance.count.date', { date: formatDate(todayIso()) })}
      </p>
      <div className="mb-3 grid grid-cols-2 gap-3">
        <div>
          <div className={FORM_LABEL}>{t('finance.count.system')}</div>
          <div
            className={cn(
              CONTROL,
              'flex items-center border border-hairline bg-canvas font-bold text-ink tnum',
            )}
          >
            {system === null ? '—' : formatMoney(system)}
          </div>
        </div>
        <div>
          <label htmlFor="count-amount" className={FORM_LABEL}>
            {t('finance.count.counted')} <span className="text-danger">*</span>
          </label>
          <Input
            id="count-amount"
            inputMode="decimal"
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              setReasonError(null);
            }}
            placeholder={t('finance.count.countedPlaceholder')}
            className={cn(CONTROL, 'tnum')}
          />
        </div>
      </div>
      <p
        role="status"
        className={cn(
          'text-input font-bold tnum',
          !hasAmount
            ? isOverLimit
              ? 'text-danger'
              : 'text-subtle'
            : shownDifference !== null && shownDifference < 0
              ? 'text-warning'
              : 'text-brand-700',
        )}
      >
        {diffText}
      </p>
      {refusal && (
        <p role="alert" className="mt-1 text-label text-danger">
          {writeErrorText(refusal)}
        </p>
      )}
      {needsReason && (
        <>
          <label htmlFor="count-reason" className={cn(FORM_LABEL, 'mt-[14px]')}>
            {t('finance.count.reason')} <span className="text-danger">*</span>
          </label>
          <Input
            id="count-reason"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setReasonError(null);
            }}
            placeholder={t('finance.count.reasonPlaceholder')}
            className={CONTROL}
          />
          {(reasonError !== null || trimmed.length > MAX_REASON) && (
            <p role="alert" className="mt-1 text-label text-danger">
              {reasonError ?? t('validation.textTooLong')}
            </p>
          )}
        </>
      )}
      <p className="mt-[14px] text-[11.5px] leading-normal text-subtle">
        {t('finance.count.note')}
      </p>
    </Modal>
  );
}
