import { zodResolver } from '@hookform/resolvers/zod';
import type { ParseKeys } from 'i18next';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useFieldError, VALIDATION_KEYS } from '@/shared/i18n';
import { formatDate } from '@/shared/lib/format';
import { Button, Input, Modal, Textarea, toast } from '@/shared/ui';
import { useCloseSeasonMutation } from '../api/usePlantingMutations';
import { nextDayIso, todayIso } from '../format';
import { closeSeasonFormSchema, closeWarningsSchema } from '../schemas';
import type { CloseSeasonFormValues, Season } from '../types';

type Warning = { code: string; message?: string | undefined };

// The four `season_close_checks` (PM:239). Codes are (inferred) until openapi.json (AN-0); others show their message.
const WARNING_KEYS: Record<string, ParseKeys> = {
  NO_HARVEST: 'plantings.closeDialog.warnings.NO_HARVEST',
  UNFINISHED_VARIETY: 'plantings.closeDialog.warnings.UNFINISHED_VARIETY',
  OPEN_WORK: 'plantings.closeDialog.warnings.OPEN_WORK',
  SALE_OVER_HARVEST: 'plantings.closeDialog.warnings.SALE_OVER_HARVEST',
};

const LABEL = 'flex flex-col gap-[5px] text-badge font-semibold text-ink-3';

/**
 * Close season F7 (PLANTINGS_SPEC 3.7). The four checks are the backend's (`season_close_checks`, PM:239): the dialog
 * does not compute them. The first submit goes without a reason; a 422 R-07a-checks returns the warnings, which are
 * listed in amber with the now required reason (≥ 3), as the prototype's checklist (P:990-1004).
 */
export function CloseSeasonDialog({
  farmId,
  season,
  name,
  onClose,
}: {
  farmId: string;
  season: Season;
  name: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const close = useCloseSeasonMutation(farmId);
  // Warnings belong to the end date they were checked for; another date needs a new check by the backend.
  const [checked, setChecked] = useState<{ endOn: string; warnings: Warning[] } | null>(null);
  const form = useForm<CloseSeasonFormValues>({
    resolver: zodResolver(closeSeasonFormSchema),
    defaultValues: { endOn: todayIso(), reason: '' },
  });
  const errors = form.formState.errors;
  const endOn = useWatch({ control: form.control, name: 'endOn' });
  const warnings = checked?.endOn === endOn ? checked.warnings : null;
  const endError =
    errors.endOn?.message ??
    // Same hard limits as the backend R-07a, shown while typing like the prototype (P:14322).
    (endOn && endOn < season.startOn
      ? t('plantings.closeDialog.endBeforeStart', { start: formatDate(season.startOn) })
      : endOn > todayIso()
        ? t('plantings.closeDialog.endInFuture')
        : undefined);

  const submit = form.handleSubmit((values) => {
    if (endError) return;
    const reason = values.reason.trim();
    if (warnings && reason.length < 3) {
      form.setError('reason', { message: VALIDATION_KEYS.reasonTooShort });
      return;
    }
    close.mutate(
      { season, body: { endOn: values.endOn, ...(reason ? { reason } : {}) } },
      {
        onSuccess: () => {
          toast.success(t('plantings.closeDialog.done'));
          onClose();
        },
        onError: (error) => {
          if (isApiError(error) && error.rule === 'R-07a-checks') {
            const parsed = closeWarningsSchema.safeParse(error.details);
            setChecked({
              endOn: values.endOn,
              warnings: parsed.success ? parsed.data.warnings : [{ code: 'other' }],
            });
            return;
          }
          toast.error(t(errorMessageKey(error)));
          // 409: the season is no longer open; the list behind is refreshed.
          if (isApiError(error) && error.code === 'STALE_UPDATE') onClose();
        },
      },
    );
  });

  const warningText = (warning: Warning) => {
    const key = WARNING_KEYS[warning.code];
    return key ? t(key) : (warning.message ?? t('plantings.closeDialog.warnings.other'));
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      width="large"
      variant="confirm"
      title={t('plantings.closeDialog.title', { name })}
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('plantings.closeDialog.cancel')}
          </Button>
          <Button
            type="submit"
            form="close-season"
            size="lg"
            disabled={close.isPending}
            aria-busy={close.isPending}
          >
            {t('plantings.closeDialog.submit')}
          </Button>
        </>
      }
    >
      <form
        id="close-season"
        onSubmit={(event) => void submit(event)}
        noValidate
        className="flex flex-col gap-[14px]"
      >
        {warnings && (
          <ul role="alert" className="flex flex-col gap-2">
            {warnings.map((warning, index) => (
              <li
                key={`${warning.code}-${String(index)}`}
                className="flex items-start gap-2 text-body leading-normal text-warning-strong"
              >
                <span aria-hidden className="flex-none font-bold text-warning">
                  !
                </span>
                <span className="flex-1">{warningText(warning)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-[10px]">
          <label className={LABEL}>
            {t('plantings.closeDialog.endOn')}
            <Input
              {...form.register('endOn')}
              type="date"
              min={season.startOn}
              max={todayIso()}
              aria-invalid={Boolean(endError)}
              className="min-h-11"
            />
          </label>
          <div className={LABEL}>
            {t('plantings.closeDialog.nextOpens')}
            <div className="flex min-h-11 items-center rounded-control border border-border bg-canvas px-[11px] text-body text-ink-3 tnum">
              {endOn && !endError ? `${formatDate(nextDayIso(endOn))} →` : '—'}
            </div>
          </div>
        </div>
        {endError && (
          <p className="text-compact font-semibold text-danger-strong">
            {fieldError({ type: 'manual', message: endError })}
          </p>
        )}
        {warnings && (
          <label className={`${LABEL} text-warning-strong`}>
            {t('plantings.closeDialog.reason')}
            <Textarea
              {...form.register('reason')}
              rows={2}
              placeholder={t('plantings.closeDialog.reasonPlaceholder')}
              aria-invalid={Boolean(errors.reason)}
              className="border-warning-border bg-warning-tint"
            />
            {errors.reason && (
              <span className="font-semibold text-danger-strong">{fieldError(errors.reason)}</span>
            )}
          </label>
        )}
        <p className="text-badge leading-normal text-muted">{t('plantings.closeDialog.note')}</p>
      </form>
    </Modal>
  );
}
