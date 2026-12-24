import { Leaf } from 'lucide-react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useFieldError } from '@/shared/i18n';
import { Input } from '@/shared/ui';
import { REASON_MAX } from '../schemas';
import type { CompleteFormValues, CompletePreview } from '../types';

type CompleteAgronomyGateProps = {
  register: UseFormRegister<CompleteFormValues>;
  errors: FieldErrors<CompleteFormValues>;
  /** The preview's diff; null when the backend refused (422) before the preview said why. */
  agronomy: CompletePreview['agronomy'];
};

/**
 * F2 agronomy gate (A3 / A7, P:4771-4776): material use against the linked recommendation, amber with the reason
 * inside the box - a warning, never a block. The names are the backend's (AN-71, AN-75).
 */
export function CompleteAgronomyGate({ register, errors, agronomy }: CompleteAgronomyGateProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const parts = agronomy
    ? [
        agronomy.missing.length > 0 &&
          t('fieldWork.agronomy.missing', { names: agronomy.missing.join(', ') }),
        agronomy.extra.length > 0 &&
          t('fieldWork.agronomy.extra', { names: agronomy.extra.join(', ') }),
      ].filter(Boolean)
    : [];
  return (
    <div className="rounded-[10px] border border-warning-border bg-warning-tint px-3 py-[10px]">
      <p className="flex items-start gap-[7px] text-label leading-normal font-semibold text-warning-strong">
        <Leaf aria-hidden className="mt-0.5 size-[14px] shrink-0 text-warning" />
        {agronomy?.kind === 'DIFF' && agronomy.recommendationNo
          ? t('fieldWork.agronomy.diff', {
              no: agronomy.recommendationNo,
              parts: parts.join(' · '),
            })
          : agronomy?.kind === 'NO_RECOMMENDATION'
            ? t('fieldWork.agronomy.noRecommendation')
            : t('fieldWork.agronomy.diffServer')}
      </p>
      <Input
        {...register('agronomyReason')}
        maxLength={REASON_MAX}
        aria-label={t('fieldWork.agronomy.reason')}
        aria-invalid={Boolean(errors.agronomyReason)}
        placeholder={t('fieldWork.agronomy.reasonPlaceholder')}
        className="mt-2 rounded-[8px] border-warning-border px-[10px] py-0 text-body"
      />
      {errors.agronomyReason && (
        <p role="alert" className="mt-1.5 text-label text-danger-strong">
          {fieldError(errors.agronomyReason)}
        </p>
      )}
    </div>
  );
}
