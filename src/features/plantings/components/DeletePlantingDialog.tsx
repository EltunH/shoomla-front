import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '@/shared/api';
import { ConfirmDialog, Skeleton, toast } from '@/shared/ui';
import { useDeleteCheckQuery } from '../api/usePlantingQueries';
import { useDeletePlantingMutation } from '../api/usePlantingMutations';
import type { Planting } from '../types';

// Boxes of the prototype confirm (P:6935-6937): red block, orange note.
const BOX = 'mb-[10px] rounded-[9px] border px-3 py-[9px] text-compact leading-normal';
const BLOCK = `${BOX} border-danger-border bg-danger-tint text-danger-strong`;
const NOTE = `${BOX} border-caution-border bg-caution-tint text-caution-ink`;

type DeletePlantingDialogProps = {
  farmId: string;
  farmName: string;
  planting: Planting;
  varietyName: string;
  /** «Alma bağı · 1-ci kvartal». */
  parcelName: string;
  onClose: () => void;
};

/**
 * «Əkməni sil?» (P:6927-6946, owner OQ-14 a): the backend's check (AN-39) blocks the delete while work entries exist
 * after the plant date (P:13560); otherwise the seasons that go with it are named.
 */
export function DeletePlantingDialog({
  farmId,
  farmName,
  planting,
  varietyName,
  parcelName,
  onClose,
}: DeletePlantingDialogProps) {
  const { t } = useTranslation();
  const check = useDeleteCheckQuery(farmId, planting.id);
  const remove = useDeletePlantingMutation(farmId);
  const entries = check.data?.workEntries ?? [];
  const isBlocked = !check.isSuccess || entries.length > 0;
  const docs =
    entries
      .slice(0, 3)
      .map((entry) => entry.docNo)
      .join(', ') + (entries.length > 3 ? ' …' : '');

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('plantings.deleteDialog.title')}
      confirmLabel={t('plantings.deleteDialog.confirm')}
      isPending={remove.isPending}
      isBlocked={isBlocked}
      onConfirm={() =>
        remove.mutate(planting.id, {
          onSuccess: () => {
            toast.success(t('plantings.deleteDialog.done'));
            onClose();
          },
          onError: (error) => toast.error(t(errorMessageKey(error))),
        })
      }
    >
      <p className="mb-[10px] text-control leading-[1.55] text-ink-2">
        {t('plantings.deleteDialog.body', {
          variety: varietyName,
          farm: farmName,
          parcel: parcelName,
        })}
      </p>
      {check.isPending && <Skeleton className="mb-[10px] h-10" />}
      {check.isError && <p className={BLOCK}>{t(errorMessageKey(check.error))}</p>}
      {entries.length > 0 && (
        <p className={BLOCK}>
          {t('plantings.deleteDialog.blocked', { count: entries.length, docs })}
        </p>
      )}
      {entries.length === 0 && (check.data?.seasonCount ?? 0) > 0 && (
        <p className={NOTE}>
          {t('plantings.deleteDialog.seasons', { count: check.data?.seasonCount })}
        </p>
      )}
      <p className="text-label leading-normal text-muted">{t('plantings.deleteDialog.audit')}</p>
    </ConfirmDialog>
  );
}
