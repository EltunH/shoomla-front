import type { FieldError } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { isValidationKey } from './validation';

/** Translates a react-hook-form error whose message is a validation key; server messages pass through as-is. */
export function useFieldError() {
  const { t } = useTranslation();
  return (error: FieldError | undefined): string | undefined => {
    const message = error?.message;
    if (!message) return undefined;
    return isValidationKey(message) ? t(message) : message;
  };
}
