import { Waves } from 'lucide-react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { TermVars } from '@/features/farm-scope';
import { useFieldError } from '@/shared/i18n';
import { ErrorState, Input, Select } from '@/shared/ui';
import { NO_LAKE } from '../hooks/useLakeChoice';
import type { CompleteFormValues, LakeOption } from '../types';

type CompleteWaterBlockProps = {
  /** The record orchard's term variables (owner Q128). */
  term: TermVars;
  register: UseFormRegister<CompleteFormValues>;
  errors: FieldErrors<CompleteFormValues>;
  /** Undefined while the options load or after they failed: the select waits, so the default can apply. */
  lakes: LakeOption[] | undefined;
  /** The lake options failed: the select and «Tamamla» wait for a retry (owner Q587 a). */
  lakesError: unknown;
  onLakesRetry: () => void;
  /** The parcel's serving lake: its option says « — bu T üzrə suvarma» (P:14973, owner Q154 a). */
  servingLakeId: string | null;
  /** The lake the fact goes to: the picked one, else the default (P:14970). */
  lakeId: string;
  onLakeChange: (lakeId: string) => void;
};

const label = 'mb-1.5 block text-label font-semibold text-ink-2';
// Prototype controls: 44px, 0 12px padding, 9px radius, 13.5px (P:4825-4826).
const control = 'min-h-11 rounded-control px-3 py-0';

/**
 * F2 irrigation block «Su — bu suvarmada nə qədər verildi» (P:4822-4830): lake and the required hours; no m³ (owner N5,
 * Q26). The amber warning appears once a submit found the hours missing or over 24 h; a refused lake (422 3.10.5-fk)
 * shows under the select.
 */
export function CompleteWaterBlock({
  term,
  register,
  errors,
  lakes,
  lakesError,
  onLakesRetry,
  servingLakeId,
  lakeId,
  onLakeChange,
}: CompleteWaterBlockProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const hoursError = fieldError(errors.waterHours);
  const lakeError = fieldError(errors.waterLakeId);
  // No «Göl yoxdur»-only list while loading: nothing could be picked before the serving-lake default exists.
  const options = lakes ? (
    <>
      {lakes.map((lake) => (
        <option key={lake.id} value={lake.id}>
          {lake.id === servingLakeId
            ? t('fieldWork.water.lakeServing', { ...term, name: lake.name })
            : lake.name}
        </option>
      ))}
      <option value={NO_LAKE}>{t('fieldWork.water.noLake')}</option>
    </>
  ) : (
    <option value="">{t('common.states.loading')}</option>
  );

  return (
    <div className="flex flex-col gap-[11px] rounded-[11px] border border-info-border bg-info-wash px-[13px] py-3">
      <p className="flex items-center gap-[7px] text-body font-bold text-info">
        <Waves aria-hidden className="size-[15px] flex-none" />
        {t('fieldWork.water.title')}
      </p>
      {lakesError !== null && <ErrorState error={lakesError} onRetry={onLakesRetry} />}
      <div>
        <label htmlFor="work-complete-lake" className={label}>
          {t('fieldWork.water.lake')}
        </label>
        <Select
          id="work-complete-lake"
          // Controlled: the form starts with no pick and the serving lake is the default.
          value={lakes ? lakeId : ''}
          onChange={(event) => onLakeChange(event.target.value)}
          disabled={!lakes}
          aria-busy={!lakes && lakesError === null}
          aria-invalid={Boolean(lakeError)}
          className={control}
        >
          {options}
        </Select>
        {lakeError && (
          <p role="alert" className="mt-1.5 text-label text-danger-strong">
            {lakeError}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="work-complete-water-hours" className={label}>
          {t('fieldWork.water.hours')}
          <span className="text-danger" title={t('common.form.requiredMark')}>
            {' *'}
          </span>
        </label>
        <div className="flex items-center gap-2">
          <Input
            id="work-complete-water-hours"
            {...register('waterHours')}
            inputMode="decimal"
            aria-required
            aria-invalid={Boolean(hoursError)}
            aria-describedby={hoursError ? 'work-complete-water-warn' : undefined}
            placeholder={t('fieldWork.water.hoursPlaceholder')}
            // The prototype marks a missing value with the amber box only, not a red field.
            className={`${control} min-w-0 flex-1 tnum aria-invalid:border-border aria-invalid:bg-surface`}
          />
          <span className="flex-none text-body text-ink-3">{t('fieldWork.water.hoursUnit')}</span>
        </div>
      </div>
      {hoursError && (
        <p
          id="work-complete-water-warn"
          role="alert"
          className="rounded-[8px] bg-warning-tint px-[10px] py-2 text-label leading-[1.5] text-warning-strong"
        >
          {hoursError}
        </p>
      )}
    </div>
  );
}
