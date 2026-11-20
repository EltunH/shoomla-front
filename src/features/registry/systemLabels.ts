import type { TFunction } from 'i18next';

// System rows of the catalogues are stored in English with a `systemKey` (backend D16); the app shows them by that key
// in the user's language (owner Q449 a). Texts: `registry.system.<catalogue>.<KEY>` in az.json / en.json. A key the map
// does not have shows the backend's own name (BW8b B1-12).

/** The backend's system units (BE registry-seed.constant.ts:18-27) in the list order of the tab (AN-202, Q202 a). */
const UNIT_KEYS = [
  'PIECE',
  'METRE',
  'KILOGRAM',
  'LITRE',
  'ROW',
  'HECTARE',
  'TON',
  'MANAT',
] as const;
type UnitKey = (typeof UNIT_KEYS)[number];

/** «Tip» of a system unit (P:7114-7116; vault 3.10:30 «Tip display-dır, sxemdə yox»); none = «—». */
const UNIT_KIND: Record<UnitKey, 'WEIGHT' | 'COUNT' | 'AREA' | 'MONEY' | 'NONE'> = {
  PIECE: 'COUNT',
  METRE: 'NONE',
  KILOGRAM: 'WEIGHT',
  LITRE: 'NONE',
  ROW: 'NONE',
  HECTARE: 'AREA',
  TON: 'WEIGHT',
  MANAT: 'MONEY',
};

type UnitLike = { systemKey: string | null; name: string; shortName: string };

const unitKey = (systemKey: string | null | undefined): UnitKey | undefined =>
  UNIT_KEYS.find((key) => key === systemKey);

/** The name of a unit: a system row's label (long, owner Q346 b), else the stored name. */
export function unitName(unit: { systemKey?: string | null; name: string }, t: TFunction) {
  const key = unitKey(unit.systemKey);
  return key ? t(`registry.system.units.${key}.name`) : unit.name;
}

/** The short of a unit: a system row's label, else the stored short. */
export function unitShort(unit: UnitLike, t: TFunction) {
  const key = unitKey(unit.systemKey);
  return key ? t(`registry.system.units.${key}.short`) : unit.shortName;
}

/** A picker's text (owner Q346 b): a system unit by its short, a user unit by its name. */
export const unitOption = (unit: UnitLike, t: TFunction) =>
  unit.systemKey === null ? unit.name : unitShort(unit, t);

/**
 * The unit text a task type or material still stores until BW8b4 / BW8b5 send `unitId`: a system unit by the az name
 * the records were written with before BW8b1 (the old picker values; mock `units.ts` `unitTexts`), never by its label,
 * so the stored value does not follow the UI language; a user unit or an unknown key by its own name.
 */
const UNIT_STORED: Record<UnitKey, string> = {
  PIECE: 'ədəd',
  METRE: 'metr',
  KILOGRAM: 'kq',
  LITRE: 'litr',
  ROW: 'cərgə',
  HECTARE: 'ha',
  TON: 't',
  MANAT: '₼',
};

/** A text-unit picker's row: the stored text as the value, the label (`unitOption`) as the text. */
export function unitTextOption(unit: UnitLike, t: TFunction) {
  const key = unitKey(unit.systemKey);
  return { value: key ? UNIT_STORED[key] : unit.name, label: unitOption(unit, t) };
}

/** The stored text of a system unit, for a form's default (see `UNIT_STORED`). */
export const storedUnitText = (key: UnitKey) => UNIT_STORED[key];

/** The «Tip» key of `registry.catalog.units.kind`: USER for a user unit, NONE for an unknown system one. */
export function unitKind(unit: { systemKey: string | null }) {
  if (unit.systemKey === null) return 'USER';
  const key = unitKey(unit.systemKey);
  return key ? UNIT_KIND[key] : 'NONE';
}

/**
 * The list order of a catalogue (AN-202, owner Q202 a; the backend orders by name): the system rows in the map's
 * order (an unknown key after them), then the user rows by creation. Sorting only; nothing is computed.
 */
export function systemFirst<R extends { systemKey: string | null; createdAt: string }>(
  rows: readonly R[],
  keys: readonly string[],
) {
  const rank = (row: R) => {
    if (row.systemKey === null) return keys.length + 1;
    const index = keys.indexOf(row.systemKey);
    return index < 0 ? keys.length : index;
  };
  return rows.toSorted((a, b) => rank(a) - rank(b) || a.createdAt.localeCompare(b.createdAt));
}

/** The units in the tab's order. */
export const orderUnits = <R extends { systemKey: string | null; createdAt: string }>(
  rows: readonly R[],
) => systemFirst(rows, UNIT_KEYS);
