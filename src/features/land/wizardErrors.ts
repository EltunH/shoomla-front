import type { ParseKeys } from 'i18next';
import { isApiError } from '@/shared/api';
import { parcelFormSchema } from './schemas';
import type { ParcelFormValues } from './types';

export const WIZARD_STEPS = ['place', 'rows', 'sections', 'material'] as const;

/** Fields validated before leaving each step (index = step). */
export const STEP_FIELDS: readonly (readonly (keyof ParcelFormValues)[])[] = [
  [
    'farmId',
    'productId',
    'position',
    'rowSpacing',
    'treeSpacing',
    'irrigation',
    'startPoint',
    'lakeId',
    'tenure',
    'ownerPartyId',
    'leaseFee',
    'leaseArea',
    'leasePay',
    'contractNo',
    'leaseStart',
    'leaseEnd',
  ],
  ['rowGroups'],
  ['hasSections', 'sections', 'sectionGap'],
  ['materialNote'],
];

/** The form rules of one step hold (the backend's live checks come on top, from the preview). */
export function isStepValid(values: ParcelFormValues, step: number) {
  const fields = new Set<PropertyKey>(STEP_FIELDS[step] ?? []);
  const result = parcelFormSchema.safeParse(values);
  return result.success || !result.error.issues.some((issue) => fields.has(issue.path[0] ?? ''));
}

type WizardError =
  | { kind: 'step'; step: number; messageKey: ParseKeys }
  | {
      kind: 'field';
      step: number;
      field: keyof ParcelFormValues;
      messageKey?: ParseKeys;
      message?: string;
    }
  | { kind: 'other' };

const FIELD_STEP = new Map<string, number>(
  STEP_FIELDS.flatMap((fields, step) => fields.map((field) => [field, step] as const)),
);

function isFormField(field: string | undefined): field is keyof ParcelFormValues {
  return field !== undefined && FIELD_STEP.has(field);
}

/**
 * Where a backend rejection belongs in the wizard (LAND_SPEC 4.4): the backend owns the rules, the wizard only
 * shows its answer on the step and field the rule is about.
 */
export function wizardErrorOf(error: unknown): WizardError {
  if (!isApiError(error)) return { kind: 'other' };
  if (error.code === 'LOCKED') return { kind: 'step', step: 1, messageKey: 'land.errors.locked' };
  if (error.code !== 'VALIDATION') return { kind: 'other' };
  if (error.rule === 'R-29') return { kind: 'step', step: 1, messageKey: 'land.errors.rowLength' };
  if (error.rule === '3.3.5-sections') {
    return { kind: 'step', step: 2, messageKey: 'land.errors.sections' };
  }
  if (error.rule === '3.10.5-fk' && error.field === 'productId') {
    return { kind: 'field', step: 0, field: 'productId', messageKey: 'land.errors.product' };
  }
  const { field } = error;
  if (isFormField(field)) {
    return { kind: 'field', step: FIELD_STEP.get(field) ?? 0, field, message: error.message };
  }
  return { kind: 'other' };
}
