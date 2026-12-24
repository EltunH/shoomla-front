import { CalendarRange, CalendarX } from 'lucide-react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useFieldError } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { Input } from '@/shared/ui';
import { REASON_MAX } from '../schemas';
import type { CompleteFormValues, CompletePreview } from '../types';

type CompleteSeasonGatesProps = {
  register: UseFormRegister<CompleteFormValues>;
  errors: FieldErrors<CompleteFormValues>;
  businessDate: string;
  /** Variety names of the preview's «yığım bitdi» and out-of-window answers; empty = no box. */
  doneNames: string[];
  windowNames: string[];
  /** Ask «yığım bitdi» reason: the preview named a variety, or the backend refused without the reason. */
  needsDoneReason: boolean;
  lateSeason: CompletePreview['lateSeason'];
  /** The backend answered 422 R-07f before the preview did: the box shows without the season's dates. */
  isLate: boolean;
};

const box = 'rounded-[10px] border border-warning-border bg-warning-tint px-[13px] py-[11px]';
const note = 'flex items-start gap-[9px] text-compact leading-[1.55] text-warning-strong';

/**
 * F2 season gates after the attendees (P:4875-4877): «yığım bitdi» with its reason (AN-76), the harvest window
 * warning (no reason) and the late-season box whose reason goes into «Qeyd» (R-07f, Q35). Every figure comes from the
 * complete preview (AN-71).
 */
export function CompleteSeasonGates({
  register,
  errors,
  businessDate,
  doneNames,
  windowNames,
  needsDoneReason,
  lateSeason,
  isLate,
}: CompleteSeasonGatesProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const date = formatDate(businessDate);
  return (
    <>
      {needsDoneReason && (
        <div className={box}>
          <p className="text-compact leading-normal font-semibold text-warning-strong">
            {t('fieldWork.season.doneMsg', { sorts: doneNames.join(', ') || '—' })}
          </p>
          <Input
            {...register('harvestDoneReason')}
            maxLength={REASON_MAX}
            aria-label={t('fieldWork.season.doneReason')}
            aria-invalid={Boolean(errors.harvestDoneReason)}
            placeholder={t('fieldWork.season.doneReasonPlaceholder')}
            className="mt-2 rounded-[8px] border-warning-border px-[11px] py-[9px] text-body"
          />
          {errors.harvestDoneReason && (
            <p role="alert" className="mt-1.5 text-label text-danger-strong">
              {fieldError(errors.harvestDoneReason)}
            </p>
          )}
        </div>
      )}
      {windowNames.length > 0 && (
        <p className={cn(box, note)}>
          <CalendarRange aria-hidden className="mt-0.5 size-[15px] shrink-0 text-warning" />
          {t('fieldWork.season.windowMsg', { date, sorts: windowNames.join(', ') })}
        </p>
      )}
      {(lateSeason !== null || isLate) && (
        <p className={cn(box, note)}>
          <CalendarX aria-hidden className="mt-0.5 size-[15px] shrink-0 text-warning" />
          {lateSeason
            ? t('fieldWork.season.lateMsg', {
                date,
                product: lateSeason.productName,
                start: formatDate(lateSeason.startOn),
                end: formatDate(lateSeason.endOn),
              })
            : t('fieldWork.season.lateServer', { date })}
        </p>
      )}
    </>
  );
}
