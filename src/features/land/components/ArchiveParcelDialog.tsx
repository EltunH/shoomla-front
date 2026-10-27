import { Archive } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { Button, Modal, toast } from '@/shared/ui';
import { useUpdateParcelMutation } from '../api/useParcelMutations';
import type { Parcel } from '../types';

type ArchiveParcelDialogProps = {
  parcel: Parcel;
  label: string;
  onClose: () => void;
  onArchived: () => void;
};

/**
 * Archive instead of delete (LAND_SPEC 3.3, iteration 1): the backend does not yet refuse deleting a parcel with
 * linked records (#15, L-24), so a hard delete could orphan plantings. Archive reason waits for the API too.
 */
export function ArchiveParcelDialog({
  parcel,
  label,
  onClose,
  onArchived,
}: ArchiveParcelDialogProps) {
  const { t } = useTranslation();
  const update = useUpdateParcelMutation(parcel.farmId);

  const handleConfirm = () => {
    update.mutate(
      { parcel, body: { status: 'ARCHIVED' } },
      {
        onSuccess: () => {
          toast.success(t('land.archive.done', { label }));
          onArchived();
        },
        onError: (error) => toast.error(t(errorMessageKey(error))),
      },
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      variant="confirm"
      title={t('land.archive.title')}
      icon={
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-control bg-warning-tint">
          <Archive aria-hidden className="size-4 text-warning" />
        </span>
      }
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('common.actions.cancel')}
          </Button>
          <Button
            size="lg"
            onClick={handleConfirm}
            disabled={update.isPending}
            aria-busy={update.isPending}
          >
            {t('land.archive.confirm')}
          </Button>
        </>
      }
    >
      <p className="text-control leading-[1.55] text-ink-2">{t('land.archive.body', { label })}</p>
    </Modal>
  );
}
