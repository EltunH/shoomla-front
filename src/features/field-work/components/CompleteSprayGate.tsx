import { ShieldAlert } from 'lucide-react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { useFieldError } from '@/shared/i18n';
import { Input } from '@/shared/ui';
import type { CompleteFormValues } from '../types';

type CompleteSprayGateProps = {
  register: UseFormRegister<CompleteFormValues>;
  errors: FieldErrors<CompleteFormValues>;
  name: 'phiReason' | 'reEntryReason';
  /** The warning, built from the preview's answer (preparation, spray day, waiting time, safe day). */
  text: string;
  label: string;
  placeholder: string;
  /** False in PHI block mode: there is no reason path, the box only says why. */
  hasInput: boolean;
};

/**
 * F2 gate after a spray (P:4858-4860): PHI of a harvest (R-30, AN-72) or re-entry / wash of other work (AN-74), one
 * amber box with the reason input under it (Q32: a warning, never a block). Figures are the backend's (AN-71).
 */
export function CompleteSprayGate({
  register,
  errors,
  name,
  text,
  label,
  placeholder,
  hasInput,
}: CompleteSprayGateProps) {
  const fieldError = useFieldError();
  const error = errors[name];
  return (
    <div>
      <p className="flex items-start gap-2 rounded-[10px] border border-warning-border bg-warning-tint px-3 py-[10px] text-label leading-normal font-semibold text-warning-strong">
        <ShieldAlert aria-hidden className="mt-px size-[15px] shrink-0 text-warning" />
        {text}
      </p>
      {hasInput && (
        <>
          <Input
            {...register(name)}
            aria-label={label}
            aria-invalid={Boolean(error)}
            placeholder={placeholder}
            className="mt-2 rounded-[8px] border-warning-border px-[10px] py-0 text-body"
          />
          {error && (
            <p role="alert" className="mt-1.5 text-label text-danger-strong">
              {fieldError(error)}
            </p>
          )}
        </>
      )}
    </div>
  );
}
