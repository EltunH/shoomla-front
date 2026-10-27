import type { Parcel, ParcelFields, ParcelFormValues } from './types';

const CM_PER_METRE = 100;

/** «2,2» or «2.2» metres -> 220 cm. Unit conversion at the API boundary; the backend stores whole cm. */
function toCm(metres: string) {
  return Math.round(Number(metres.replace(',', '.')) * CM_PER_METRE);
}

/** 220 cm -> «2,2» for an input (Azerbaijani decimal comma). */
function toMetresText(cm: number) {
  return String(cm / CM_PER_METRE).replace('.', ',');
}

const nullIfEmpty = (value: string) => (value === '' ? null : value);

/** Wizard values -> API fields. Rules (R-29, section sums) are checked by the backend, not here. */
export function toParcelFields(values: ParcelFormValues): ParcelFields {
  return {
    rowSpacingCm: toCm(values.rowSpacing),
    treeSpacingCm: toCm(values.treeSpacing),
    irrigation: values.irrigation === '' ? null : values.irrigation,
    startPoint: values.startPoint,
    lakeId: nullIfEmpty(values.lakeId),
    rowGroups: values.rowGroups.map((group) => ({
      rowCount: Number(group.rowCount),
      lengthCm: toCm(group.length),
      treesPerRow: group.treesPerRow === '' ? null : Number(group.treesPerRow),
    })),
    sectionLengthsCm: values.hasSections
      ? values.sections.map((section) => toCm(section.length))
      : null,
    sectionGapCm: values.hasSections && values.sectionGap !== '' ? toCm(values.sectionGap) : 0,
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

export function toFormValues(parcel: Parcel | null, defaultStartPoint: string): ParcelFormValues {
  if (!parcel) {
    return {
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
    productId: parcel.productId,
    rowSpacing: toMetresText(parcel.rowSpacingCm),
    treeSpacing: toMetresText(parcel.treeSpacingCm),
    irrigation: parcel.irrigation ?? '',
    startPoint: parcel.startPoint,
    lakeId: parcel.lakeId ?? '',
    rowGroups: parcel.rowGroups.map((group) => ({
      rowCount: String(group.rowCount),
      treesPerRow: group.treesPerRow ? String(group.treesPerRow) : '',
      length: toMetresText(group.lengthCm),
    })),
    hasSections: sections.length > 0,
    sections: sections.map((lengthCm) => ({ length: toMetresText(lengthCm) })),
    sectionGap: parcel.sectionGapCm > 0 ? toMetresText(parcel.sectionGapCm) : '',
    materialNote: parcel.materialNote ?? '',
  };
}
