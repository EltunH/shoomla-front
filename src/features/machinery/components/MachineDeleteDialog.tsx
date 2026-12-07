import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWriteErrorText } from '@/features/farm-scope';
import { isApiError } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Input, Modal, toast } from '@/shared/ui';
import { useDeleteMachineMutation } from '../api/useMachineCardMutations';
import type { Machine } from '../schemas';

/** DeleteMachineQueryDTO: the reason trimmed, 3..200 characters. */
const REASON_MIN = 3;
const REASON_MAX = 200;

type Props = {
  machine: Machine;
  onClose: () => void;
  /** The delete is done (or the card was already gone): the card closes. */
  onDeleted: () => void;
};

/**
 * «Texnikanı sil?» (P:3767-3778, P:11196-11200, map Machinery Logic §9): the prototype's text and buttons, and the reason
 * the backend requires (`DELETE /v1/machines/{id}?farmId&reason`, 3+; owner Q547 a, as the Tara type delete). Soft: the
 * work rows, expenses and fuel moves keep the machine. A typed reason asks before it closes (owner Q717 a).
 */
export function MachineDeleteDialog({ machine, onClose, onDeleted }: Props) {
  const { t } = useTranslation();
  const reasonId = useId();
  const writeErrorText = useWriteErrorText();
  const remove = useDeleteMachineMutation();
  const inFlight = useInFlight();
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const trimmed = reason.trim();

  const confirm = () =>
    remove.mutateAsync({ machineId: machine.id, farmId: machine.farmId, reason: trimmed }).then(
      () => {
        toast.success(t('machinery.delete.done'));
        onDeleted();
      },
      (error: unknown) => {
        if (isApiError(error) && error.status === 422 && error.field === 'reason') {
          setReasonError(t('machinery.delete.reasonError'));
          return;
        }
        toast.error(writeErrorText(error));
        // Deleted meanwhile: the list read again has lost it, the card closes.
        if (isApiError(error) && error.status === 404) onDeleted();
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
      width="taraDelete"
      title={t('machinery.delete.title')}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending}>
              {t('machinery.form.cancel')}
            </Button>
          </DialogClose>
          <Button
            variant="danger"
            size="lg"
            disabled={trimmed.length < REASON_MIN}
            loading={inFlight.pending}
            onClick={() => inFlight.run(confirm)}
          >
            {t('machinery.delete.confirm')}
          </Button>
        </>
      }
    >
      <p className="text-[12.5px] leading-[1.5] text-muted">
        {t('machinery.delete.text', { name: machine.name })}
      </p>
      <label htmlFor={reasonId} className="mt-3 mb-1.5 block text-label font-semibold text-ink-2">
        {t('machinery.delete.reason')}
      </label>
      <Input
        id={reasonId}
        controlSize="compact"
        maxLength={REASON_MAX}
        placeholder={t('machinery.delete.reasonPlaceholder')}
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
