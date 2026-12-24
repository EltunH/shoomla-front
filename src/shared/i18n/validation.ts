import type { ParseKeys } from 'i18next';

// Zod schemas carry i18n keys as their messages; this narrows a message back to a typed key.
export const VALIDATION_KEYS = {
  required: 'validation.required',
  nameTooShort: 'validation.nameTooShort',
  email: 'validation.email',
  phone: 'validation.phone',
  positiveNumber: 'validation.positiveNumber',
  moneyDecimals: 'validation.moneyDecimals',
  nonNegativeNumber: 'validation.nonNegativeNumber',
  positiveWhole: 'validation.positiveWhole',
  startPoint: 'validation.startPoint',
  dateOrder: 'validation.dateOrder',
  rangeOrder: 'validation.rangeOrder',
  nonNegativeWhole: 'validation.nonNegativeWhole',
  reasonTooShort: 'validation.reasonTooShort',
  rowSpan: 'validation.rowSpan',
  passwordTooShort: 'validation.passwordTooShort',
  passwordMismatch: 'validation.passwordMismatch',
  textTooLong: 'validation.textTooLong',
  textRefused: 'validation.textRefused',
  overLimit: 'validation.overLimit',
  rowsLimit: 'validation.rowsLimit',
} as const satisfies Record<string, ParseKeys>;

export type ValidationKey = (typeof VALIDATION_KEYS)[keyof typeof VALIDATION_KEYS];

const known = new Set<string>(Object.values(VALIDATION_KEYS));

export function isValidationKey(message: string): message is ValidationKey {
  return known.has(message);
}
