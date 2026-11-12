import { Archive } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, ComingSoon, Modal, Textarea, toast } from '@/shared/ui';
import { useUpdateParcelMutation } from '../api/useParcelMutations';
import type { Parcel } from '../types';

type ArchiveParcelDialogProps = {
  parcel: Parcel;
  label: string;
  onClose: () => void;
};

/**
 * Archive instead of delete (LAND_SPEC 3.3, iteration 1): the backend does not yet refuse deleting a parcel with
 * linked records (#15, L-24), so a hard delete could orphan plantings. Archive reason waits for the API too.
 */
export function ArchiveParcelDialog({ parcel, label, onClose }: ArchiveParcelDialogProps) {
  const { t } = useTranslation();
  const update = useUpdateParcelMutation(parcel.farmId);
  const reasonId = useId();
  // One request at a time (owner rule 2026-11-09); the dialog stays until the answer.
  const inFlight = useInFlight();

  // The promise, not per-call callbacks: the refetched ARCHIVED parcel unmounts the detail and this dialog before the
  // success is dispatched, and TanStack skips per-call callbacks of an unmounted observer (gate F-B12-3 G-1). No
  // navigation here: the detail's loader sends an ARCHIVED parcel to the list only while the user is still on it (G-5).
  const handleConfirm = () =>
    update.mutateAsync({ parcel, body: { status: 'ARCHIVED' } }).then(
      () => toast.success(t('land.archive.done', { label })),
      (error: unknown) => toast.error(t(errorMessageKey(error))),
    );

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !inFlight.pending && onClose()}
      width="wide"
      variant="confirm"
      title={t('land.archive.title')}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-input bg-warning-soft">
          <Archive aria-hidden className="size-[18px] text-warning-accent" />
        </span>
      }
      footer={
        <>
          <Button
            variant="secondary"
            size="lg"
            className="min-h-11"
            onClick={onClose}
            disabled={inFlight.pending}
          >
            {t('land.archive.cancel')}
          </Button>
          <Button
            size="lg"
            className="min-h-11"
            onClick={() => inFlight.run(handleConfirm)}
            loading={inFlight.pending}
          >
            {t('land.archive.confirm')}
          </Button>
        </>
      }
    >
      {/* The prototype lists the linked records here; that count needs the API (L-24, AN-17). */}
      <p className="rounded-control border border-caution-border bg-caution-tint px-3 py-[9px] text-compact leading-normal text-caution-ink">
        {t('land.archive.body', { label })}
      </p>
      {/* Archive reason: the backend has no field for it yet (L-24, AN-17); shown disabled (owner answer Q17). */}
      <label htmlFor={reasonId} className="mt-3 mb-1.5 block text-compact font-semibold text-ink-2">
        {t('land.archive.reason')}
      </label>
      <ComingSoon className="flex *:w-full">
        <Textarea
          id={reasonId}
          rows={2}
          disabled
          className="min-h-0 rounded-control px-3 py-[10px] text-input leading-[normal]"
        />
      </ComingSoon>
    </Modal>
  );
}
