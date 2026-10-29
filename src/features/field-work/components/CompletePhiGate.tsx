import { ShieldAlert } from 'lucide-react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useFieldError } from '@/shared/i18n';
import { formatDate } from '@/shared/lib/format';
import { Input } from '@/shared/ui';
import type { CompleteFormValues, CompletePreview } from '../types';

type CompletePhiGateProps = {
  register: UseFormRegister<CompleteFormValues>;
  errors: FieldErrors<CompleteFormValues>;
  /** The preview's PHI answer; null when the backend refused (422 R-30) before the preview said why. */
  phi: CompletePreview['phi'];
};

/**
 * F2 PHI gate of a harvest (R-30, P:4858-4860): amber warning from the complete preview and the required reason input
 * under the box (Q32: a warning); a farm in block mode gets the block text and no input. The safe day and the
 * preparation are the backend's (AN-71, AN-72).
 */
export function CompletePhiGate({ register, errors, phi }: CompletePhiGateProps) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  return (
    <div>
      <p className="flex items-start gap-2 rounded-[10px] border border-warning-border bg-warning-tint px-3 py-[10px] text-label leading-normal font-semibold text-warning-strong">
        <ShieldAlert aria-hidden className="mt-px size-[15px] shrink-0 text-warning" />
        {phi
          ? t(phi.mode === 'BLOCK' ? 'fieldWork.phi.blockedWarn' : 'fieldWork.phi.warn', {
              name: phi.materialName,
              sprayed: formatDate(phi.sprayedOn),
              days: phi.phiDays,
              safe: formatDate(phi.safeFrom),
            })
          : t('fieldWork.phi.warnServer')}
      </p>
      {phi?.mode !== 'BLOCK' && (
        <>
          <Input
            {...register('phiReason')}
            aria-label={t('fieldWork.phi.reason')}
            aria-invalid={Boolean(errors.phiReason)}
            placeholder={t('fieldWork.phi.reasonPlaceholder')}
            className="mt-2 rounded-[8px] border-warning-border px-[10px] py-0 text-body"
          />
          {errors.phiReason && (
            <p role="alert" className="mt-1.5 text-label text-danger-strong">
              {fieldError(errors.phiReason)}
            </p>
          )}
        </>
      )}
    </div>
  );
}
