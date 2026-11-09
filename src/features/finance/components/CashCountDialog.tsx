import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { QEPIK_PER_MANAT, toScaled } from '@/features/field-work';
import { todayIso } from '@/features/plantings';
import { isFreshAnswer, useDebouncedBody } from '@/shared/hooks/useDebouncedBody';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, Callout, Input, Modal, toast } from '@/shared/ui';
import { useCreateCashCountMutation } from '../api/useFinanceMutations';
import { useCashCountPreviewQuery } from '../api/useFinanceQueries';
import { FORM_LABEL } from '../formInput';
import { isMoney } from '../schemas';

/** The prototype's reason minimum on a difference (P:12554); the backend asks ≥ 3 (S9:74), AN-101. */
const MIN_REASON = 5;
// Controls of the card (P:6591-6597): 44px high, 9px radius, 14px text.
const CONTROL = 'min-h-11 rounded-control px-3 text-input';

/**
 * F8 «Kassa sayımı — {bağ}» (FINANCE_SPEC 3.7, P:6586-6608, logic P:12540-12563): the cash counted today against the
 * system balance; a difference needs a reason and becomes a «sayım» kassa record (out of maya, voidable in the
 * cashbook). Every figure comes from the backend preview (AN-101, mocked); the frontend only parses the typed sum.
 */
export function CashCountDialog({
  farmId,
  farmName,
  balance,
  onClose,
}: {
  farmId: string;
  farmName: string;
  /** The kassa card's backend balance (`/accounts/cash`), shown until the preview answers. */
  balance: number;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const writeErrorText = useWriteErrorText();
  const save = useCreateCashCountMutation();
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  // A new body is a new write: a retried key would get the first answer back (idempotency, S0:133).
  const [clientUuid, setClientUuid] = useState(() => crypto.randomUUID());
  const typed = amount.replace(/\s/g, '');
  const hasAmount = isMoney(typed);
  const counted = hasAmount ? toScaled(typed, QEPIK_PER_MANAT) : undefined;
  const { debounced, isCurrent } = useDebouncedBody({ farmId, countedAmount: counted });
  const preview = useCashCountPreviewQuery(debounced);
  const isFresh = isFreshAnswer(preview, isCurrent);
  const difference = isFresh && hasAmount ? (preview.data?.difference ?? null) : null;
  // The last answer keeps the reason field while a corrected sum reloads; saving waits for the fresh one.
  const shownDifference = hasAmount ? (preview.data?.difference ?? null) : null;
  const needsReason = shownDifference !== null && shownDifference !== 0;
  const canSave =
    difference !== null &&
    (difference === 0 || reason.trim().length >= MIN_REASON) &&
    !save.isPending;

  const diffText = !hasAmount
    ? t('finance.count.typeAmount')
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
        ...(difference !== 0 ? { reason: reason.trim() } : {}),
        clientUuid,
      },
      {
        onSuccess: (result) => {
          toast.success(
            result.difference === 0
              ? t('finance.count.doneMatched')
              : t('finance.count.done', { amount: formatMoney(result.balance) }),
          );
          onClose();
        },
        onError: (error) => toast.error(writeErrorText(error)),
      },
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !inFlight.pending && onClose()}
      width="narrow"
      // Seven children: the prototype card widens to 880px from 960px up (P:59).
      grows
      variant="confirm"
      title={t('finance.count.title', { farm: farmName })}
      footer={
        <>
          <Button
            variant="secondary"
            size="lg"
            className="min-h-11"
            onClick={onClose}
            disabled={inFlight.pending}
          >
            {t('finance.count.dismiss')}
          </Button>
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
            {formatMoney(preview.data?.systemBalance ?? balance)}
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
              setClientUuid(crypto.randomUUID());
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
            ? 'text-subtle'
            : shownDifference !== null && shownDifference < 0
              ? 'text-warning'
              : 'text-brand-700',
        )}
      >
        {diffText}
      </p>
      {preview.isError && (
        <Callout tone="danger" className="mt-2">
          {writeErrorText(preview.error)}
        </Callout>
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
              setClientUuid(crypto.randomUUID());
            }}
            placeholder={t('finance.count.reasonPlaceholder')}
            className={CONTROL}
          />
        </>
      )}
      <p className="mt-[14px] text-[11.5px] leading-normal text-subtle">
        {t('finance.count.note')}
      </p>
    </Modal>
  );
}
