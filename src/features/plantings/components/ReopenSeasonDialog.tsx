import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { VALIDATION_KEYS } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { useInFlight } from '@/shared/lib/useInFlight';
import { Button, DialogClose, Modal, Textarea, toast } from '@/shared/ui';
import { useReopenSeasonMutation } from '../api/usePlantingMutations';
import { REASON_MAX, reopenSeasonFormSchema } from '../schemas';
import type { ReopenSeasonFormValues, Season } from '../types';

/** The card's 44px buttons, 13.5px (P:1059-1060). */
const BUTTON = 'min-h-11 px-4 py-0 text-[13.5px]';

/**
 * Reopen season F8 (PLANTINGS_SPEC 3.8, map wiki/prototype/Season Dialogs Logic.md §4): only the last closed season; the
 * backend deletes the next season; it answers 423 when that season already has a sale and 409 when the list on screen is
 * out of date (PM:241, 3.08-finance.md:210). The save is grey until the trimmed reason has 3 characters (P:14513, P:14518).
 */
export function ReopenSeasonDialog({
  farmId,
  season,
  next,
  name,
  onClose,
}: {
  farmId: string;
  season: Season;
  /** The open season that follows; it is deleted on reopen. */
  next: Season;
  name: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const reopen = useReopenSeasonMutation(farmId);
  // One reopen at a time (owner rule 2026-11-09): held from the submit to the answer, before the async validation.
  const inFlight = useInFlight();
  const form = useForm<ReopenSeasonFormValues>({
    resolver: zodResolver(reopenSeasonFormSchema),
    defaultValues: { reason: '' },
  });
  const reason = useWatch({ control: form.control, name: 'reason' });
  const isTooLong = reason.trim().length > REASON_MAX;
  const canSave = reason.trim().length >= 3 && !isTooLong && !reopen.isPending;

  const submit = form.handleSubmit((values) => {
    if (!canSave) return;
    // The promise, not mutate's callbacks: those are dropped once «Ləğv» / Escape unmounts the dialog while the
    // reopen is pending, and the result would go unsaid (gate G-1).
    return reopen.mutateAsync({ season, reason: values.reason.trim() }).then(
      () => {
        toast.success(t('plantings.reopenDialog.done'));
        onClose();
      },
      (error: unknown) => {
        const status = isApiError(error) ? error.status : undefined;
        const isBlocked = status === 409 || status === 423;
        toast.error(
          isBlocked
            ? t(
                status === 423
                  ? 'plantings.reopenDialog.hasSales'
                  : 'plantings.reopenDialog.notLast',
              )
            : t(errorMessageKey(error)),
        );
        if (isBlocked) onClose();
      },
    );
  });

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      dirty={form.formState.isDirty}
      busy={inFlight.pending}
      width="medium"
      variant="card"
      title={t('plantings.reopenDialog.title', { name })}
      footer={
        <>
          <DialogClose asChild>
            <Button variant="secondary" size="lg" disabled={inFlight.pending} className={BUTTON}>
              {t('plantings.reopenDialog.cancel')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            form="reopen-season"
            size="lg"
            disabled={!canSave}
            loading={inFlight.pending}
            className={cn(BUTTON, 'bg-warning px-[18px] font-bold hover:bg-warning')}
          >
            {t('plantings.reopenDialog.submit')}
          </Button>
        </>
      }
    >
      <form
        id="reopen-season"
        onSubmit={(event) => {
          event.preventDefault();
          inFlight.run(submit);
        }}
        noValidate
        className="flex flex-col gap-[14px]"
      >
        <p className="rounded-callout border border-warning-border bg-warning-tint px-3 py-[10px] text-body leading-[1.55] text-warning-strong">
          {t('plantings.reopenDialog.text', {
            range: t('plantings.season.rangeClosed', {
              start: formatDate(season.startOn),
              end: season.endOn ? formatDate(season.endOn) : '',
            }),
            next: formatDate(next.startOn),
          })}
        </p>
        <label className="flex flex-col gap-[5px] text-badge font-semibold text-ink-3">
          {t('plantings.reopenDialog.reason')}
          <Textarea
            {...form.register('reason')}
            rows={2}
            aria-invalid={isTooLong}
            className="rounded-control px-[11px] py-[10px] text-[13px]"
          />
        </label>
        {isTooLong && (
          <p role="alert" className="text-compact font-semibold text-danger-strong">
            {t(VALIDATION_KEYS.textTooLong)}
          </p>
        )}
      </form>
    </Modal>
  );
}
