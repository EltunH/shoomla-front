import { PARCEL_LIMIT, isEmptyGroup, parseDecimal } from './schemas';
import type {
  CreateParcelFields,
  MaterialUnit,
  Parcel,
  ParcelFields,
  ParcelFormValues,
  ParcelPreviewRequest,
  ParcelTenure,
  TenureFields,
  TrellisInterval,
  TrellisRequest,
} from './types';

// Metres -> cm and manat -> qəpik are the same ×100 step. Unit conversion at the API boundary only: the backend
// stores whole cm and whole qəpik.
const HUNDRED = 100;
const M2_PER_HA = 10_000;
const MILLI = 1000;

/** «2,2» or «2.2» -> 220. */
function toHundredths(text: string) {
  return Math.round(parseDecimal(text) * HUNDRED);
}

/** 220 -> «2,2» for an input (Azerbaijani decimal comma). */
function fromHundredths(value: number) {
  return String(value / HUNDRED).replace('.', ',');
}

/** An optional typed number scaled for the API; null when empty or not a number. */
function scaledOrNull(text: string, scale: number) {
  if (text.trim() === '') return null;
  const value = parseDecimal(text);
  return Number.isFinite(value) ? Math.round(value * scale) : null;
}

/** As `scaledOrNull`, and null for what rounds to 0: the preview's minimum is 1 (`parcel-preview-request.dto.ts`). */
const positiveOrNull = (text: string, scale: number) => scaledOrNull(text, scale) || null;

const nullIfEmpty = (value: string) => (value === '' ? null : value);

/**
 * Wizard values -> the edit's fields (`UpdateParcelRequestDTO`: `null` clears irrigation, the lake and the sections,
 * `''` the note). Rules (R-29, section sums) are checked by the backend, not here.
 */
export function toParcelFields(values: ParcelFormValues): ParcelFields {
  return {
    rowSpacingCm: toHundredths(values.rowSpacing),
    treeSpacingCm: toHundredths(values.treeSpacing),
    irrigation: values.irrigation === '' ? null : values.irrigation,
    startPoint: values.startPoint,
    lakeId: nullIfEmpty(values.lakeId),
    // An untouched group is left out (P:12941); an empty length is derived by the backend (AN-21, BR-40); an empty
    // trees per row is left out (the DTO's key is not nullable).
    rowGroups: values.rowGroups
      .filter((group) => !isEmptyGroup(group))
      .map((group) => ({
        rowCount: Number(group.rowCount),
        lengthCm: scaledOrNull(group.length, HUNDRED),
        ...(group.treesPerRow !== '' && { treesPerRow: Number(group.treesPerRow) }),
      })),
    sectionLengthsCm: values.hasSections
      ? values.sections.map((section) => toHundredths(section.length))
      : null,
    sectionGapCm:
      values.hasSections && values.sectionGap !== '' ? toHundredths(values.sectionGap) : 0,
    materialNote: values.materialNote,
  };
}

/** The create's fields: `CreateParcelRequestDTO` takes no `null`, so an empty optional value is left out (E3-2). */
export function toCreateFields(values: ParcelFormValues): CreateParcelFields {
  const { irrigation, lakeId, sectionLengthsCm, materialNote, ...fields } = toParcelFields(values);
  return {
    ...fields,
    ...(irrigation !== null && { irrigation }),
    ...(lakeId !== null && { lakeId }),
    ...(sectionLengthsCm !== null && { sectionLengthsCm }),
    ...(materialNote !== '' && { materialNote }),
  };
}

// ---- Step 4 trellis state (AN-128) ----

export type IntervalInput = { from: string; to: string; per: string };
/** One norm line of a row group, keyed `${group}.${key}` by its place in the form; only what the user changed. */
export type TrellisLineInput = {
  isOff?: boolean;
  quantity?: string;
  note?: string;
  intervals?: IntervalInput[];
};
export type TrellisCustomInput = {
  name: string;
  perRow: string;
  unit: MaterialUnit;
  rows: string;
  intervals?: IntervalInput[];
};
export type TrellisInput = {
  wireRows: string;
  cablesPerRow: string;
  lines: Record<string, TrellisLineInput>;
  custom: TrellisCustomInput[];
};

/** Prototype defaults: 2 wire rows, 1 cable per row (P:7925). */
export const NEW_TRELLIS: TrellisInput = {
  wireRows: '2',
  cablesPerRow: '1',
  lines: {},
  custom: [],
};

export const lineKey = (group: number, key: string) => `${String(group)}.${key}`;

const wholeOrNull = (text: string) => scaledOrNull(text, 1);

/** Whole part of a count, like the prototype's `parseInt` (P:7936): «2,5» wire rows = 2. */
const truncOrNull = (text: string) => {
  const value = parseDecimal(text);
  return Number.isFinite(value) ? Math.trunc(value) : null;
};

/** A step 4 number input holds a decimal or nothing (owner OQ-19 a); other text shows a message. */
export const isNumberText = (text: string | undefined) =>
  text === undefined || text.trim() === '' || !Number.isNaN(parseDecimal(text));

/** Wire rows and cables per row stop at the backend's limit. */
export const isPerRowOverLimit = (text: string) =>
  parseDecimal(text) >= PARCEL_LIMIT.perRowCount + 1;

/**
 * Every step 4 number input of the shown row groups holds a number or nothing; otherwise the create stays grey
 * (input shape only, the quantities are the backend's, AN-128).
 */
export function isTrellisInputValid(input: TrellisInput, kept: readonly number[]) {
  const intervalsOk = (intervals: IntervalInput[] | undefined) =>
    (intervals ?? []).every((interval) =>
      [interval.from, interval.to, interval.per].every(isNumberText),
    );
  return (
    isNumberText(input.wireRows) &&
    isNumberText(input.cablesPerRow) &&
    !isPerRowOverLimit(input.wireRows) &&
    !isPerRowOverLimit(input.cablesPerRow) &&
    Object.entries(input.lines).every(
      ([id, line]) =>
        !kept.includes(Number(id.split('.')[0])) ||
        (isNumberText(line.quantity) && intervalsOk(line.intervals)),
    ) &&
    input.custom.every((line) => isNumberText(line.perRow) && intervalsOk(line.intervals))
  );
}

const toIntervals = (intervals: IntervalInput[] | undefined): TrellisInterval[] | null =>
  intervals
    ? intervals.map((interval) => ({
        fromRow: wholeOrNull(interval.from),
        toRow: wholeOrNull(interval.to),
        perRowMilli: scaledOrNull(interval.per, MILLI),
      }))
    : null;

/**
 * The places in the form of the row groups the backend keeps, in its order (`trellis.groups`, which a line's `group`
 * counts in): a row count and a length, typed or derived from the trees.
 */
export const keptGroups = (groups: ParcelFormValues['rowGroups']) =>
  groups.flatMap((group, index) =>
    positiveOrNull(group.rowCount, 1) !== null &&
    (positiveOrNull(group.length, HUNDRED) ?? positiveOrNull(group.treesPerRow, 1)) !== null
      ? [index]
      : [],
  );

/** A row group is removed from the form: its lines go with it, those of the later groups keep their group. */
export const withoutGroup = (input: TrellisInput, removed: number): TrellisInput => ({
  ...input,
  lines: Object.fromEntries(
    Object.entries(input.lines).flatMap(([id, line]) => {
      const [group = '0', key = ''] = id.split('.');
      const at = Number(group);
      return at === removed ? [] : [[lineKey(at > removed ? at - 1 : at, key), line]];
    }),
  ),
});

/** `kept` (`keptGroups`): a changed line of a group not in it is left out; the backend answers it as invalid. */
export function toTrellisRequest(input: TrellisInput, kept: readonly number[]): TrellisRequest {
  return {
    wireRows: truncOrNull(input.wireRows),
    cablesPerRow: truncOrNull(input.cablesPerRow),
    lines: Object.entries(input.lines).flatMap(([id, line]) => {
      const [group = '0', key = ''] = id.split('.');
      const at = kept.indexOf(Number(group));
      if (at < 0) return [];
      return {
        group: at,
        key,
        isOff: line.isOff ?? false,
        // null = untouched (the norm counts); a cleared field counts 0 (P:13008).
        quantityMilli:
          line.quantity === undefined ? null : (scaledOrNull(line.quantity, MILLI) ?? 0),
        note: line.note?.trim() ? line.note.trim() : null,
        intervals: toIntervals(line.intervals),
      };
    }),
    custom: input.custom.map((line) => ({
      name: line.name,
      unit: line.unit,
      perRowMilli: scaledOrNull(line.perRow, MILLI),
      rows: line.rows,
      intervals: toIntervals(line.intervals),
    })),
  };
}

/** The wizard as typed, for the backend dry run (AN-15): nothing is computed here. */
export function toPreviewRequest(
  values: ParcelFormValues,
  parcelId: string | null,
  trellis: TrellisInput | null,
): ParcelPreviewRequest {
  return {
    farmId: values.farmId,
    productId: values.productId,
    parcelId,
    position: values.position === '' ? null : Number(values.position),
    rowSpacingCm: positiveOrNull(values.rowSpacing, HUNDRED),
    treeSpacingCm: positiveOrNull(values.treeSpacing, HUNDRED),
    rowGroups: values.rowGroups.map((group) => ({
      rowCount: positiveOrNull(group.rowCount, 1),
      lengthCm: positiveOrNull(group.length, HUNDRED),
      treesPerRow: positiveOrNull(group.treesPerRow, 1),
    })),
    sectionLengthsCm: values.hasSections
      ? values.sections.map((section) => scaledOrNull(section.length, HUNDRED) ?? 0)
      : null,
    sectionGapCm: values.hasSections ? (scaledOrNull(values.sectionGap, HUNDRED) ?? 0) : 0,
    trellis: trellis ? toTrellisRequest(trellis, keptGroups(values.rowGroups)) : null,
  };
}

// Prototype defaults for a new kvartal (P:7925): 3 m trees, drip, sections 105 + 105 m. Row spacing and start point
// come from the farm settings (AN-23); the fallbacks are the prototype base values 2.2 m and «Kənd tərəfi», the
// latter user-facing text the caller passes translated.
const NEW_PARCEL_DEFAULTS = {
  rowSpacingCm: 220,
  treeSpacing: '3',
  irrigation: 'DRIP',
  section: '105',
} as const;

export type NewParcelDefaults = {
  farmId: string;
  rowSpacingCm: number | null | undefined;
  startPoint: string;
};

type TenureFormValues = Pick<
  ParcelFormValues,
  | 'tenure'
  | 'ownerPartyId'
  | 'leaseFee'
  | 'leaseArea'
  | 'leasePay'
  | 'contractNo'
  | 'leaseStart'
  | 'leaseEnd'
>;

/**
 * Tenure part of the wizard -> the segment the API expects; field sets follow 3.04 (S4:53), except that a share lease
 * (pai) keeps its fee and schedule (owner OQ-8 a, Q523 a, BR-38). A pai without a fee
 * sends no schedule either, so a plain pai is not refused for a pay it does not have (Q581). The contract area «0» or
 * empty is none (prototype 0 = the system area, P:10689; the backend's minimum is 1 m², D-e4). A writer the backend hides
 * the money from leaves both money keys out: sending one, even null, is a 403, left out the stored ones stay
 * (BE tenure.service.ts).
 */
export function toTenureFields(values: ParcelFormValues, seesMoney: boolean): TenureFields {
  const isOwned = values.tenure === 'OWNED';
  const hasFee = !isOwned && values.leaseFee !== '';
  const contractAreaM2 = isOwned ? null : scaledOrNull(values.leaseArea, M2_PER_HA);
  const isPaiWithoutFee = values.tenure === 'SHARE_LEASE' && !hasFee;
  return {
    tenure: values.tenure,
    ownerPartyId: isOwned ? null : nullIfEmpty(values.ownerPartyId),
    ...(seesMoney && {
      leaseFee: hasFee ? toHundredths(values.leaseFee) : null,
      leasePay: !isOwned && !isPaiWithoutFee && values.leasePay !== '' ? values.leasePay : null,
    }),
    contractAreaM2: contractAreaM2 === 0 ? null : contractAreaM2,
    contractNo: isOwned ? null : nullIfEmpty(values.contractNo),
    leaseStart: isOwned ? null : nullIfEmpty(values.leaseStart),
    leaseEnd: isOwned ? null : nullIfEmpty(values.leaseEnd),
  };
}

function tenureFormValues(tenure: ParcelTenure | null): TenureFormValues {
  return {
    tenure: tenure?.tenure ?? 'OWNED',
    ownerPartyId: tenure?.ownerPartyId ?? '',
    leaseFee: tenure?.leaseFee == null ? '' : fromHundredths(tenure.leaseFee),
    leaseArea:
      tenure?.contractAreaM2 == null
        ? ''
        : String(tenure.contractAreaM2 / M2_PER_HA).replace('.', ','),
    leasePay: tenure?.leasePay ?? 'ANNUAL',
    contractNo: tenure?.contractNo ?? '',
    leaseStart: tenure?.leaseStart ?? '',
    leaseEnd: tenure?.leaseEnd ?? '',
  };
}

export function toFormValues(
  parcel: Parcel | null,
  tenure: ParcelTenure | null,
  defaults: NewParcelDefaults,
): ParcelFormValues {
  if (!parcel) {
    return {
      ...tenureFormValues(null),
      farmId: defaults.farmId,
      productId: '',
      position: '',
      rowSpacing: fromHundredths(defaults.rowSpacingCm ?? NEW_PARCEL_DEFAULTS.rowSpacingCm),
      treeSpacing: NEW_PARCEL_DEFAULTS.treeSpacing,
      irrigation: NEW_PARCEL_DEFAULTS.irrigation,
      startPoint: defaults.startPoint,
      lakeId: '',
      rowGroups: [{ rowCount: '', treesPerRow: '', length: '' }],
      hasSections: false,
      sections: [{ length: NEW_PARCEL_DEFAULTS.section }, { length: NEW_PARCEL_DEFAULTS.section }],
      sectionGap: '',
      materialNote: '',
    };
  }
  const sections = parcel.sectionLengthsCm ?? [];
  return {
    ...tenureFormValues(tenure),
    farmId: parcel.farmId,
    productId: parcel.productId,
    position: '',
    rowSpacing: fromHundredths(parcel.rowSpacingCm),
    treeSpacing: fromHundredths(parcel.treeSpacingCm),
    irrigation: parcel.irrigation ?? '',
    startPoint: parcel.startPoint,
    lakeId: parcel.lakeId ?? '',
    rowGroups: parcel.rowGroups.map((group) => ({
      rowCount: String(group.rowCount),
      treesPerRow: group.treesPerRow ? String(group.treesPerRow) : '',
      length: fromHundredths(group.lengthCm),
    })),
    hasSections: sections.length > 0,
    // An undivided parcel offers one 105 m section when the user turns the division on (P:10607).
    sections:
      sections.length > 0
        ? sections.map((lengthCm) => ({ length: fromHundredths(lengthCm) }))
        : [{ length: NEW_PARCEL_DEFAULTS.section }],
    sectionGap: parcel.sectionGapCm > 0 ? fromHundredths(parcel.sectionGapCm) : '',
    materialNote: parcel.materialNote ?? '',
  };
}
