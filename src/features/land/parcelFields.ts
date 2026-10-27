import type { Parcel, ParcelFields, ParcelFormValues, ParcelTenure, TenureFields } from './types';

// Metres -> cm and manat -> qəpik are the same ×100 step. Unit conversion at the API boundary only: the backend
// stores whole cm and whole qəpik.
const HUNDRED = 100;

/** «2,2» or «2.2» -> 220. */
function toHundredths(text: string) {
  return Math.round(Number(text.replace(',', '.')) * HUNDRED);
}

/** 220 -> «2,2» for an input (Azerbaijani decimal comma). */
function fromHundredths(value: number) {
  return String(value / HUNDRED).replace('.', ',');
}

const nullIfEmpty = (value: string) => (value === '' ? null : value);

/** Wizard values -> API fields. Rules (R-29, section sums) are checked by the backend, not here. */
export function toParcelFields(values: ParcelFormValues): ParcelFields {
  return {
    rowSpacingCm: toHundredths(values.rowSpacing),
    treeSpacingCm: toHundredths(values.treeSpacing),
    irrigation: values.irrigation === '' ? null : values.irrigation,
    startPoint: values.startPoint,
    lakeId: nullIfEmpty(values.lakeId),
    rowGroups: values.rowGroups.map((group) => ({
      rowCount: Number(group.rowCount),
      lengthCm: toHundredths(group.length),
      treesPerRow: group.treesPerRow === '' ? null : Number(group.treesPerRow),
    })),
    sectionLengthsCm: values.hasSections
      ? values.sections.map((section) => toHundredths(section.length))
      : null,
    sectionGapCm:
      values.hasSections && values.sectionGap !== '' ? toHundredths(values.sectionGap) : 0,
    materialNote: nullIfEmpty(values.materialNote),
  };
}

// Prototype defaults for a new kvartal (P:7816): 2,2 m rows, 3 m trees, drip, sections 105 + 105 m. The start point
// default («Kənd tərəfi») is user-facing text, so the caller passes it translated. Settings-driven defaults wait for
// /v1/farm-settings fields (LAND_SPEC L-46).
const NEW_PARCEL_DEFAULTS = {
  rowSpacing: '2,2',
  treeSpacing: '3',
  irrigation: 'DRIP',
  section: '105',
} as const;

type TenureFormValues = Pick<
  ParcelFormValues,
  'tenure' | 'ownerPartyId' | 'leaseFee' | 'leasePay' | 'contractNo' | 'leaseStart' | 'leaseEnd'
>;

/** Tenure part of the wizard -> the segment the API expects; field sets follow 3.04 (S4:53). */
export function toTenureFields(values: ParcelFormValues): TenureFields {
  const isOwned = values.tenure === 'OWNED';
  // A share lease (pai) is paid in kind: no fee and no money schedule.
  const hasMoney = !isOwned && values.tenure !== 'SHARE_LEASE';
  return {
    tenure: values.tenure,
    ownerPartyId: isOwned ? null : nullIfEmpty(values.ownerPartyId),
    leaseFee: hasMoney && values.leaseFee !== '' ? toHundredths(values.leaseFee) : null,
    leasePay: hasMoney && values.leasePay !== '' ? values.leasePay : null,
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
    leasePay: tenure?.leasePay ?? 'ANNUAL',
    contractNo: tenure?.contractNo ?? '',
    leaseStart: tenure?.leaseStart ?? '',
    leaseEnd: tenure?.leaseEnd ?? '',
  };
}

export function toFormValues(
  parcel: Parcel | null,
  tenure: ParcelTenure | null,
  defaultStartPoint: string,
): ParcelFormValues {
  if (!parcel) {
    return {
      ...tenureFormValues(null),
      productId: '',
      rowSpacing: NEW_PARCEL_DEFAULTS.rowSpacing,
      treeSpacing: NEW_PARCEL_DEFAULTS.treeSpacing,
      irrigation: NEW_PARCEL_DEFAULTS.irrigation,
      startPoint: defaultStartPoint,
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
    productId: parcel.productId,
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
    sections: sections.map((lengthCm) => ({ length: fromHundredths(lengthCm) })),
    sectionGap: parcel.sectionGapCm > 0 ? fromHundredths(parcel.sectionGapCm) : '',
    materialNote: parcel.materialNote ?? '',
  };
}
