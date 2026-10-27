import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useFieldError } from '@/shared/i18n';
import { formatDate } from '@/shared/lib/format';
import { Button, Field, Modal, Textarea, toast } from '@/shared/ui';
import { useReopenSeasonMutation } from '../api/usePlantingMutations';
import { reopenSeasonFormSchema } from '../schemas';
import type { ReopenSeasonFormValues, Season } from '../types';

/**
 * Reopen season F8 (PLANTINGS_SPEC 3.8): only the last closed season; the backend deletes the next season and answers
 * 409 when that season already has a sale (PM:241).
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
  const fieldError = useFieldError();
  const reopen = useReopenSeasonMutation(farmId);
  const form = useForm<ReopenSeasonFormValues>({
    resolver: zodResolver(reopenSeasonFormSchema),
    defaultValues: { reason: '' },
  });

  const submit = form.handleSubmit((values) =>
    reopen.mutate(
      { season, reason: values.reason.trim() },
      {
        onSuccess: () => {
          toast.success(t('plantings.reopenDialog.done'));
          onClose();
        },
        onError: (error) => {
          const isBlocked = isApiError(error) && (error.status === 409 || error.status === 423);
          toast.error(isBlocked ? t('plantings.reopenDialog.blocked') : t(errorMessageKey(error)));
          if (isBlocked) onClose();
        },
      },
    ),
  );

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="medium"
      variant="confirm"
      title={t('plantings.reopenDialog.title', { name })}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('plantings.reopenDialog.cancel')}
          </Button>
          <Button
            type="submit"
            form="reopen-season"
            size="lg"
            disabled={reopen.isPending}
            aria-busy={reopen.isPending}
            className="bg-warning hover:bg-warning-strong"
          >
            {t('plantings.reopenDialog.submit')}
          </Button>
        </>
      }
    >
      <form
        id="reopen-season"
        onSubmit={(event) => void submit(event)}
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
        <Field
          label={t('plantings.reopenDialog.reason')}
          required
          error={fieldError(form.formState.errors.reason)}
        >
          {(control) => <Textarea {...control} {...form.register('reason')} rows={2} />}
        </Field>
      </form>
    </Modal>
  );
}
