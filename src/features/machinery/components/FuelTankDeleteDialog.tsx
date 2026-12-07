import { Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Input, Modal, toast } from '@/shared/ui';
import { useDeleteFuelTankMutation } from '../api/useFuelMutations';
import type { FuelTank } from '../fuelSchemas';

/** DeleteFuelTankQueryDTO (delete-fuel-tank-query.dto.ts:8-19): the reason trimmed, 3..200 characters. */
const REASON_MIN = 3;
const REASON_MAX = 200;

/** `3.12.5-tank-used`: the backend keeps a tank with movements (fuel-tank.service.ts:162). */
const isTankUsed = (error: unknown) => isApiError(error) && error.rule === '3.12.5-tank-used';

/**
 * ««{ad}» silinsin?» (P:3911-3922, P:11407-11411, map Machinery Fuel Logic §7): a tank without movements, with the reason
 * the backend requires (owner Q547 a, TX-Q3). A typed reason asks before it closes (owner Q717 a).
 */
export function FuelTankDeleteDialog({ tank, onClose }: { tank: FuelTank; onClose: () => void }) {
  const { t } = useTranslation();
  const reasonId = useId();
  const writeErrorText = useWriteErrorText();
  const remove = useDeleteFuelTankMutation();
  const inFlight = useInFlight();
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const trimmed = reason.trim();

  const confirm = () =>
    remove.mutateAsync({ id: tank.id, farmId: tank.farmId, reason: trimmed }).then(
      () => {
        toast.success(t('machinery.fuel.tankDelete.done'));
        onClose();
      },
      (error: unknown) => {
        if (isApiError(error) && error.status === 422 && error.field === 'reason') {
          setReasonError(t('machinery.fuel.tankDelete.reasonError'));
          return;
        }
        toast.error(
          isTankUsed(error) ? t('machinery.fuel.tankDelete.used') : writeErrorText(error),
        );
        if (isTankUsed(error) || (isApiError(error) && error.status === 404)) onClose();
      },
    );

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={trimmed !== ''}
      busy={inFlight.pending}
      variant="confirm"
      overlay="import"
      width="doneAsk"
      title={t('machinery.fuel.tankDelete.title', { name: tank.name })}
      icon={
        <span className="flex size-[34px] flex-none items-center justify-center rounded-[9px] bg-[#fef2f2]">
          <Trash2 aria-hidden className="size-[18px] text-[#dc2626]" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('machinery.fuel.tankForm.cancel')}
            </Button>
          </DialogClose>
          <Button
            variant="danger"
            size="lg"
            disabled={trimmed.length < REASON_MIN}
            loading={inFlight.pending}
            onClick={() => inFlight.run(confirm)}
          >
            {t('machinery.fuel.tankDelete.confirm')}
          </Button>
        </>
      }
    >
      <p className="text-[12.5px] leading-[1.5] text-[#475569]">
        {t('machinery.fuel.tankDelete.text')}
      </p>
      <label htmlFor={reasonId} className="mt-3 mb-1.5 block text-label font-semibold text-ink-2">
        {t('machinery.fuel.tankDelete.reason')}
      </label>
      <Input
        id={reasonId}
        controlSize="compact"
        maxLength={REASON_MAX}
        placeholder={t('machinery.fuel.tankDelete.reasonPlaceholder')}
        value={reason}
        aria-invalid={reasonError ? true : undefined}
        onChange={(event) => {
          setReason(event.target.value);
          setReasonError(undefined);
        }}
      />
      {reasonError && (
        <p role="alert" className="mt-1 text-[11.5px] font-semibold text-danger">
          {reasonError}
        </p>
      )}
    </Modal>
  );
}
