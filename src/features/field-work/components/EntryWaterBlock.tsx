import { zodResolver } from '@hookform/resolvers/zod';
import { Waves } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { termVars, useTerm } from '@/features/farm-scope';
import { errorMessageKey, isApiError } from '@/shared/api';
import { useFieldError } from '@/shared/i18n';
import { cn } from '@/shared/lib/cn';
import { useInFlight } from '@/shared/lib/useInFlight';
import { ErrorState, Input, LoadingLabel, Select, toast } from '@/shared/ui';
import { useSaveWaterMutation } from '../api/useFieldWorkMutations';
import { fromScaled, MILLI, toScaled } from '../format';
import type { FieldWorkLookups } from '../hooks/useFieldWorkLookups';
import { NO_LAKE, useLakeChoice, useLakeName } from '../hooks/useLakeChoice';
import { isDecimal, REASON_MAX, waterFormSchema } from '../schemas';
import type { WaterFormValues, WorkEntry } from '../types';
import { isDone, needsWaterFact, WATER_HOURS_MAX_MILLI, waterLine } from '../water';

type EntryWaterBlockProps = {
  entry: WorkEntry;
  lookups: FieldWorkLookups;
  /** Field-work writers write or correct the fact (Q30); everyone else reads it. */
  canWrite: boolean;
  /** The open form changed from the fact it started from: the detail asks before it closes (owner Q717 a). */
  onDirtyChange: (dirty: boolean) => void;
};

// Prototype controls: 44px, 0 12px padding, 9px radius, 13.5px (P:4502-4506).
const control = 'min-h-11 rounded-control px-3 py-0';
const errorText = 'text-label text-danger-strong';

/**
 * F4 water block (P:4496-4511, P:15121-15146): the water fact of an irrigation line, or «Su yazılmayıb» on a completed
 * / partial one, and the inline form that writes it or corrects it with a reason (`PUT …/water`, the Sahib's and the
 * Menecer's, owner Q30 b). Hours only, no m³ (Q26); the lake named by id from the orchard's lakes, archived ones too.
 */
export function EntryWaterBlock({ entry, lookups, canWrite, onDirtyChange }: EntryWaterBlockProps) {
  const { t } = useTranslation();
  // The entry's own orchard names its land level, also under «Bütün bağlar» (owner Q128).
  const term = termVars(useTerm(entry.farmId));
  const fieldError = useFieldError();
  const save = useSaveWaterMutation(entry.farmId);
  const [isOpen, setOpen] = useState(false);
  const needsWater = isDone(entry) && needsWaterFact(entry, lookups.taskType(entry.taskTypeId));
  // The line as the last save returned it; the journal behind refreshes on its own.
  const water = save.data ? save.data.water : entry.water;
  const lakeName = useLakeName(entry.farmId, Boolean(water?.lakeId));
  const lakeChoice = useLakeChoice(entry.farmId, lookups.servingLakeId(entry.parcelId), isOpen);
  const form = useForm<WaterFormValues>({
    resolver: zodResolver(waterFormSchema),
    defaultValues: { lakeId: '', hours: '', reason: '' },
  });
  const pickedLakeId = useWatch({ control: form.control, name: 'lakeId' });
  const errors = form.formState.errors;
  // One request at a time (owner rule 2026-11-09): taken at the submit, before the async validation.
  const inFlight = useInFlight();
  const isChanged = isOpen && form.formState.isDirty;
  useEffect(() => onDirtyChange(isChanged), [isChanged, onDirtyChange]);
  if (!water && !needsWater) return null;

  const isCorrection = water !== null;
  const canEdit = canWrite && needsWater;
  const tone = water ? 'text-info' : 'text-warning-strong';
  const text = water
    ? waterLine(water, lakeName(water.lakeId), t)
    : t('fieldWork.water.missingDetail', term);
  // A correction keeps its stored lake even when the options no longer offer it (archived): shown, never re-targeted.
  const storedLake =
    water?.lakeId && !lakeChoice.lakes.some((lake) => lake.id === water.lakeId)
      ? { id: water.lakeId, name: lakeName(water.lakeId) ?? '—' }
      : null;
  // «Su faktını yaz» / «Su faktını düzəlt» / «İmtina» (P:16860).
  const buttonKey = isOpen
    ? 'fieldWork.water.close'
    : water
      ? 'fieldWork.water.correct'
      : 'fieldWork.water.write';
  const toggle = () => {
    // Every opening starts from the fact on screen (P:15143); untouched hours go back as the same integer.
    form.reset({
      lakeId: water ? (water.lakeId ?? NO_LAKE) : '',
      hours: water ? fromScaled(water.hoursMilli, MILLI) : '',
      reason: '',
    });
    setOpen(!isOpen);
  };

  const submit = form.handleSubmit((values) => {
    const hoursMilli = isDecimal(values.hours) ? toScaled(values.hours, MILLI) : 0;
    // 1 .. 24 000 thousandths (openapi `PutWorkEntryWaterRequestDTO.waterHoursMilli`).
    const hoursIssue =
      hoursMilli <= 0
        ? t('fieldWork.water.hoursMissing')
        : hoursMilli > WATER_HOURS_MAX_MILLI
          ? t('fieldWork.water.hoursMax')
          : null;
    if (hoursIssue) form.setError('hours', { message: hoursIssue });
    // Replacing a written fact needs a reason (P:15142, Q30; 3.6.5-water-reason).
    if (isCorrection && values.reason.trim().length < 3) {
      form.setError('reason', { message: t('validation.reasonTooShort') });
    }
    if (hoursIssue || (isCorrection && values.reason.trim().length < 3)) return;
    // Save is disabled until the options are there (the default lake needs them).
    if (!lakeChoice.isReady) return;
    const lakeId = lakeChoice.resolve(values.lakeId);
    return save.mutateAsync(
      {
        entry,
        body: {
          waterHoursMilli: hoursMilli,
          waterLakeId: lakeId === NO_LAKE ? null : lakeId,
          ...(isCorrection ? { reason: values.reason.trim() } : {}),
        },
      },
      {
        onSuccess: () => {
          toast.success(t('fieldWork.water.saved'));
          setOpen(false);
        },
        onError: (error) => {
          if (isApiError(error) && error.code === 'VALIDATION') {
            // A DTO refusal of the hours (no rule) is the 24 h bound; 3.6.5-water (the line is no water work any
            // more) and 3.10.5-fk (a lake that is not a live, active lake of the farm) are about the lake and the line.
            if (error.field === 'waterHoursMilli' && !error.rule) {
              form.setError('hours', { message: t('fieldWork.water.hoursMax') });
              return;
            }
            if (error.field === 'waterHoursMilli' || error.field === 'waterLakeId') {
              form.setError('lakeId', { message: t('fieldWork.water.rejected') });
              return;
            }
            if (error.field === 'reason') {
              form.setError('reason', { message: t('validation.reasonTooShort') });
              return;
            }
          }
          // 423 R-52 (locked period) and 409 (no longer completed, or raced) end here; the journal is refreshed.
          toast.error(t(errorMessageKey(error)));
        },
      },
    );
  });

  const hoursError = fieldError(errors.hours);
  const reasonError = fieldError(errors.reason);
  const lakeError = fieldError(errors.lakeId);
  // Nothing to pick while loading: the default lake needs the options.
  const lakeOptions = lakeChoice.isReady ? (
    <>
      {storedLake && (
        <option value={storedLake.id}>
          {t('fieldWork.water.lakeUnavailable', { name: storedLake.name })}
        </option>
      )}
      {lakeChoice.lakes.map((lake) => (
        <option key={lake.id} value={lake.id}>
          {lake.name}
        </option>
      ))}
      <option value={NO_LAKE}>{t('fieldWork.water.noLake')}</option>
    </>
  ) : (
    <option value="">{t('common.states.loading')}</option>
  );
  return (
    <div
      className={cn(
        'mt-3 flex flex-col gap-[10px] rounded-[10px] px-3 py-[10px]',
        water ? 'bg-info-tint' : 'bg-warning-tint',
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Waves aria-hidden className={cn('size-[15px] flex-none', tone)} />
        <span className={cn('min-w-[180px] flex-1 text-body font-semibold tnum', tone)}>
          {text}
        </span>
        {canEdit && (
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={toggle}
            disabled={inFlight.pending}
            className="min-h-10 rounded-control border border-info-border bg-surface px-3 text-label font-bold text-info"
          >
            {t(buttonKey)}
          </button>
        )}
      </div>
      {isOpen && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            inFlight.run(submit);
          }}
          noValidate
          className="flex flex-col gap-[9px]"
        >
          {lakeChoice.query.isError && (
            <ErrorState
              error={lakeChoice.query.error}
              onRetry={() => void lakeChoice.query.refetch()}
            />
          )}
          <Select
            aria-label={t('fieldWork.water.lake')}
            aria-invalid={Boolean(lakeError)}
            value={lakeChoice.isReady ? lakeChoice.resolve(pickedLakeId) : ''}
            onChange={(event) => form.setValue('lakeId', event.target.value, { shouldDirty: true })}
            disabled={!lakeChoice.isReady}
            className={control}
          >
            {lakeOptions}
          </Select>
          {lakeError && (
            <p role="alert" className={errorText}>
              {lakeError}
            </p>
          )}
          <div className="flex items-center gap-2">
            <Input
              {...form.register('hours')}
              inputMode="decimal"
              aria-label={t('fieldWork.water.hours')}
              aria-invalid={Boolean(hoursError)}
              placeholder={t('fieldWork.water.hoursShortPlaceholder')}
              className={`${control} min-w-0 flex-1 tnum`}
            />
            <span className="flex-none text-body text-ink-3">{t('fieldWork.water.hoursUnit')}</span>
          </div>
          {hoursError && (
            <p role="alert" className={errorText}>
              {hoursError}
            </p>
          )}
          {isCorrection && (
            <div>
              <p className="mb-1.5 text-label leading-[1.5] text-warning-strong">
                {t('fieldWork.water.correctWarning')}
              </p>
              <Input
                {...form.register('reason')}
                maxLength={REASON_MAX}
                aria-label={t('fieldWork.water.reason')}
                aria-invalid={Boolean(reasonError)}
                placeholder={t('fieldWork.water.reasonPlaceholder')}
                className={control}
              />
              {reasonError && (
                <p role="alert" className={cn(errorText, 'mt-1')}>
                  {reasonError}
                </p>
              )}
            </div>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={inFlight.pending || !lakeChoice.isReady}
              aria-busy={inFlight.pending || lakeChoice.query.isLoading}
              className="relative min-h-11 rounded-control bg-info px-4 text-body font-bold text-white disabled:cursor-not-allowed disabled:bg-disabled"
            >
              <LoadingLabel loading={inFlight.pending}>{t('common.actions.save')}</LoadingLabel>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
