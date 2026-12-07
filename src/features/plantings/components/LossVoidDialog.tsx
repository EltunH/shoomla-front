import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { formatDateLong, formatNumber } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Input, Modal, toast } from '@/shared/ui';
import { isLossFilled, useVoidLossMutation } from '../api/usePlantingMutations';
import { useLossReasonText } from '../hooks/useLossReasonText';
import type { LossRef } from '../types';

/**
 * «İtki qeydi ləğv edilsin?» (map wiki/prototype/Plantings Loss Replant Logic.md §3, P:6696-6711, P:13654-13664): «Ləğv
 * et» is always red; a trimmed reason under 5 characters is refused with an error toast and the dialog stays. The void
 * itself is the backend's (3.05 `DELETE …?farmId`, 200 with the loss): the live count comes back and the Ziyan row goes;
 * the reason rides in the body until the backend reads one (AN-38, BR-42, owner Q531 a).
 */
export function LossVoidDialog({
  farmId,
  loss,
  varietyName,
  onClose,
}: {
  farmId: string;
  loss: LossRef;
  varietyName: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const voidLoss = useVoidLossMutation(farmId);
  const reasonOf = useLossReasonText(farmId);
  const [reason, setReason] = useState('');
  const lockedUntil = useRef(0);
  // One void at a time (owner rule 2026-11-09): the 400 ms window alone is not enough on a busy machine.
  const inFlight = useInFlight();

  const submit = () => {
    if (Date.now() < lockedUntil.current) return;
    lockedUntil.current = Date.now() + 400;
    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      toast.error(t('plantings.lossVoid.short'));
      return;
    }
    // The promise, not mutate's callbacks: the toast still shows when the dialog closes first.
    return voidLoss.mutateAsync({ loss, reason: trimmed }).then(
      () => {
        toast.success(t('plantings.lossVoid.done'));
        onClose();
      },
      (error: unknown) => {
        // The loss is gone or changed meanwhile: the prototype just closes (P:13660 `if(!L) return`).
        if (isApiError(error) && (error.status === 404 || error.status === 409)) {
          onClose();
          return;
        }
        // Its place was filled meanwhile (422 3.5.5-loss-filled): it is part of the record now (BW8f3).
        if (isLossFilled(error)) {
          toast.error(t('plantings.replantDialog.alreadyFilled'));
          onClose();
          return;
        }
        toast.error(t(errorMessageKey(error)));
      },
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      // A typed reason asks first (owner Q717 a); nothing closes while the void runs (Working Rules §5, gate G-9).
      dirty={reason.trim() !== ''}
      busy={inFlight.pending}
      width="narrow"
      // Five children (P:6699-6709): 880 from 960px up.
      grows
      variant="confirm"
      overlay="agri"
      title={t('plantings.lossVoid.title')}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('plantings.lossVoid.cancel')}
            </Button>
          </DialogClose>
          <Button
            variant="danger"
            size="lg"
            onClick={() => inFlight.run(submit)}
            loading={inFlight.pending}
            className="hover:bg-danger"
          >
            {t('plantings.lossVoid.submit')}
          </Button>
        </>
      }
    >
      {/* P:6701-6704: the loss line 10 above the text, then 16 to «Səbəb». */}
      <div className="flex flex-col gap-[10px]">
        <p className="text-[12.5px] font-semibold text-danger-strong tnum">
          {t('plantings.lossVoid.line', {
            qty: formatNumber(loss.qty),
            variety: varietyName,
            reason: reasonOf(loss) || '—',
            date: formatDateLong(loss.lossDate),
          })}
        </p>
        <p className="text-label leading-[1.55] text-muted">{t('plantings.lossVoid.text')}</p>
        <label className="mt-[6px] flex flex-col gap-[6px] text-label font-semibold text-ink-2">
          <span>
            {t('plantings.lossVoid.reason')} <span className="text-danger">*</span>
          </span>
          <Input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            // BR-42 reason 5 .. 200 (FF gate G-2): a longer one never reaches the backend.
            maxLength={200}
            placeholder={t('plantings.lossVoid.placeholder')}
            // P:6704: border #fecaca, radius 9, padding 10px 12px, 13px, min-height 44.
            className="rounded-control border-danger-border px-3 py-[10px] text-[13px]"
          />
        </label>
      </div>
    </Modal>
  );
}
