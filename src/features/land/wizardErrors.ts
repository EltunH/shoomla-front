import type { ParseKeys } from 'i18next';
import { isApiError, type ApiError } from '@/shared/api';
import { VALIDATION_KEYS } from '@/shared/i18n';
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

/** The tenure field a backend refusal names, as the wizard calls it (openapi `contractAreaM2` = «Müqavilə sahəsi»). */
const formFieldOf = (field: string | undefined) =>
  field === 'contractAreaM2' ? 'leaseArea' : field;

/** The size fields a parcel PATCH re-checks the contract's yearly sum on (bx1-c:79), as the wizard calls them. */
const GEOMETRY_FIELDS = new Map<string, keyof ParcelFormValues>([
  ['rowGroups', 'rowGroups'],
  ['rowSpacingCm', 'rowSpacing'],
  ['treeSpacingCm', 'treeSpacing'],
  ['sectionLengthsCm', 'sections'],
  ['sectionGapCm', 'sectionGap'],
]);

/**
 * The tenure refusals (`parcel-tenure.helper.ts`, `tenure.service.ts`): each on its field with the app's own text; a fee or
 * contract area past what the backend can hold (its DTO ceiling or 3.4.5-amount) under that field. null = not a tenure
 * refusal.
 */
function tenureErrorOf(error: ApiError): WizardError | null {
  const field = formFieldOf(error.field);
  if (!isFormField(field)) return null;
  const at = (target: keyof ParcelFormValues, messageKey: ParseKeys): WizardError => ({
    kind: 'field',
    step: FIELD_STEP.get(target) ?? 0,
    field: target,
    messageKey,
  });
  if (error.rule === '3.10.5-fk' && field === 'ownerPartyId') return at(field, 'land.errors.owner');
  if (error.rule === '3.4.5-owner') return at('ownerPartyId', VALIDATION_KEYS.required);
  if (error.rule === '3.4.5-period') return at('leaseEnd', VALIDATION_KEYS.dateOrder);
  if (error.rule === '3.4.5-amount') return at(field, 'land.errors.leaseAmount');
  const isDtoRefusal = error.rule === undefined && Array.isArray(error.details);
  if (isDtoRefusal && (field === 'leaseFee' || field === 'leaseArea')) {
    return at(field, 'land.errors.leaseAmount');
  }
  return null;
}

/**
 * Where a backend rejection belongs in the wizard (LAND_SPEC 4.4): the backend owns the rules, the wizard only
 * shows its answer on the step and field the rule is about.
 */
export function wizardErrorOf(error: unknown, hasSections = true): WizardError {
  if (!isApiError(error)) return { kind: 'other' };
  // A closed period (R-52) is the caller's dated text, not «touches planted rows».
  if (error.code === 'LOCKED' && error.rule === 'R-52') return { kind: 'other' };
  if (error.code === 'LOCKED') return { kind: 'step', step: 1, messageKey: 'land.errors.locked' };
  if (error.code !== 'VALIDATION') return { kind: 'other' };
  if (error.rule === 'R-29') return { kind: 'step', step: 1, messageKey: 'land.errors.rowLength' };
  // The smaller kvartal leaves a planting no row, and its works still name it (BE parcel-impact.service.ts).
  if (error.rule === '3.5.5-work') {
    return { kind: 'step', step: 1, messageKey: 'land.errors.rowsWork' };
  }
  if (error.rule === '3.3.5-sections') {
    return { kind: 'step', step: 2, messageKey: 'land.errors.sections' };
  }
  // The place was taken meanwhile (the select offers only the backend preview's places).
  if (error.rule === '3.3.5-position') {
    return { kind: 'field', step: 0, field: 'position', messageKey: 'land.errors.position' };
  }
  if (error.rule === '3.10.5-fk' && error.field === 'productId') {
    return { kind: 'field', step: 0, field: 'productId', messageKey: 'land.errors.product' };
  }
  // A lake switched off since it was picked (the backend checks a sent lake on the create, a changed one on the edit).
  if (error.rule === '3.10.5-fk' && error.field === 'lakeId') {
    return { kind: 'field', step: 0, field: 'lakeId', messageKey: 'land.errors.lake' };
  }
  // The groups as a whole (a DTO refusal names only `rowGroups`, BE app-validation.pipe.ts) or one group's length the
  // backend cannot derive from the trees (`rowGroups.{i}.lengthCm`, BE parcel.service.ts, BR-40).
  if (error.rule === undefined && /^rowGroups(\.|$)/.test(error.field ?? '')) {
    return { kind: 'step', step: 1, messageKey: 'land.errors.rowGroups' };
  }
  // A size change past the contract's yearly sum (bx1-c:79): the owner's Q656 a text on that size field, on its step;
  // the groups and the sections have no message of their own, so the step's callout says it (as R-29, 3.3.5-sections);
  // nor has the gap of a parcel without sections (its input is shown only with sections, gate FX5 G-7).
  const size = error.rule === '3.4.5-amount' ? GEOMETRY_FIELDS.get(error.field ?? '') : undefined;
  if (size) {
    const step = FIELD_STEP.get(size) ?? 0;
    return size === 'rowGroups' || size === 'sections' || (size === 'sectionGap' && !hasSections)
      ? { kind: 'step', step, messageKey: 'land.errors.geometryAmount' }
      : { kind: 'field', step, field: size, messageKey: 'land.errors.geometryAmount' };
  }
  const tenure = tenureErrorOf(error);
  if (tenure) return tenure;
  const field = formFieldOf(error.field);
  if (isFormField(field)) {
    return { kind: 'field', step: FIELD_STEP.get(field) ?? 0, field, message: error.message };
  }
  return { kind: 'other' };
}
