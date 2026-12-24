import { Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { termVars, useTerm, useWriteErrorText } from '@/features/farm-scope';
import { errorMessageKey, isApiError } from '@/shared/api';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Modal, Skeleton, toast } from '@/shared/ui';
import { useDeleteCheckQuery } from '../api/usePlantingQueries';
import { useDeletePlantingMutation } from '../api/usePlantingMutations';
import { deleteRefusalSchema } from '../schemas';
import type { Planting } from '../types';

// Boxes of the prototype confirm (P:6935-6938): red block, orange note.
const BOX = 'mb-[10px] rounded-[9px] border px-3 py-[9px] text-compact leading-normal';
const BLOCK = `${BOX} border-danger-border bg-danger-tint text-danger-strong`;
const NOTE = `${BOX} border-caution-border bg-caution-tint text-caution-ink`;
/** The card's 44px buttons (P:6941-6942). */
const BUTTON = 'min-h-11';

type DeleteRefusal = z.infer<typeof deleteRefusalSchema>;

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
 * «Əkməni sil?» (map wiki/prototype/Plantings Loss Replant Logic.md §4, P:6926-6946, owner OQ-14 a): the backend's check
 * (AN-39) blocks the delete while work entries exist after the plant date (P:13560); a click on the grey «Sil» then
 * says why (P:13565). Otherwise the seasons that go with it are named. 430 wide, 880 from 960px up when the block or the
 * seasons note makes it five parts (P:56-59). The block reads the count: the entries themselves come only to a caller who
 * reads field work, so without them the text has no numbers.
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
  // One delete at a time: the 400 ms window alone let a second DELETE through on a busy machine (2026-11-09).
  const inFlight = useInFlight();
  const check = useDeleteCheckQuery(farmId, planting.id, !inFlight.pending);
  const remove = useDeletePlantingMutation(farmId);
  const lockedUntil = useRef(0);
  const workCount = check.data?.workEntryCount ?? 0;
  const isBlocked = !check.isSuccess || workCount > 0;
  const writeErrorText = useWriteErrorText();
  const hasSeasons = workCount === 0 && (check.data?.seasonCount ?? 0) > 0;
  // The planting's orchard term (owner Q128).
  const terms = termVars(useTerm(farmId));
  const blockTextOf = ({ workEntryCount: count, workEntries }: DeleteRefusal) => {
    if (!workEntries?.length) return t('plantings.deleteDialog.blockedCount', { count, ...terms });
    const docs =
      workEntries
        .slice(0, 3)
        .map((entry) => entry.docNo)
        .join(', ') + (count > 3 ? ' …' : '');
    return t('plantings.deleteDialog.blocked', { count, docs, ...terms });
  };
  const blockText = check.data && workCount > 0 ? blockTextOf(check.data) : null;

  const confirm = () => {
    // A second click within 400 ms does nothing; after that the pending delete greys the button (gate G-1).
    if (Date.now() < lockedUntil.current) return;
    lockedUntil.current = Date.now() + 400;
    if (isBlocked) {
      if (blockText) toast.error(blockText);
      return;
    }
    // The promise, not mutate's callbacks: the toast still shows when the dialog closes first (reopen gate G-1).
    inFlight.run(() =>
      remove.mutateAsync(planting.id).then(
        () => {
          toast.success(t('plantings.deleteDialog.done'));
          onClose();
        },
        (error: unknown) => {
          // Work was recorded after the check was read: the same text, and the check is read again.
          const refusal =
            isApiError(error) && error.rule === '3.5.5-work'
              ? deleteRefusalSchema.safeParse(error.details).data
              : undefined;
          if (refusal) {
            toast.error(blockTextOf(refusal));
            void check.refetch();
            return;
          }
          toast.error(
            // A move into this planting's place cannot be undone (`planting.controller.ts:93`); a 423 R-52 names the
            // orchard's lock date (a NEW planting gives its saplings back today).
            isApiError(error) && error.rule === '3.5.5-move'
              ? t('plantings.deleteDialog.moveBlocked')
              : writeErrorText(error),
          );
        },
      ),
    );
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      busy={inFlight.pending}
      width="narrow"
      grows={blockText !== null || hasSeasons}
      variant="confirm"
      overlay="agri"
      title={t('plantings.deleteDialog.title')}
      icon={
        <span className="flex size-[38px] shrink-0 items-center justify-center rounded-input bg-danger-soft">
          <Trash2 aria-hidden className="size-[18px] text-danger" />
        </span>
      }
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending} className={BUTTON}>
              {t('plantings.deleteDialog.cancel')}
            </Button>
          </DialogClose>
          <Button
            variant="danger"
            size="lg"
            onClick={confirm}
            // Grey but still clickable while blocked, so the click can say why (P:13565).
            aria-disabled={isBlocked || inFlight.pending}
            loading={inFlight.pending}
            // No darker hover (P:13565), grey while blocked.
            className={cn(
              BUTTON,
              isBlocked ? 'cursor-not-allowed bg-disabled hover:bg-disabled' : 'hover:bg-danger',
            )}
          >
            {t('plantings.deleteDialog.confirm')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col text-control leading-[1.55] text-ink-2">
        <p className="mb-[10px]">
          {t('plantings.deleteDialog.body', {
            variety: varietyName,
            farm: farmName,
            parcel: parcelName,
          })}
        </p>
        {check.isPending && <Skeleton className="mb-[10px] h-10" />}
        {check.isError && <p className={BLOCK}>{t(errorMessageKey(check.error))}</p>}
        {blockText && <p className={BLOCK}>{blockText}</p>}
        {hasSeasons && (
          <p className={NOTE}>
            {t('plantings.deleteDialog.seasons', { count: check.data?.seasonCount })}
          </p>
        )}
        <p className="text-label leading-normal text-muted">{t('plantings.deleteDialog.audit')}</p>
      </div>
    </Modal>
  );
}
