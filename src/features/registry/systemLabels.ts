import type { TFunction } from 'i18next';

// System rows of the catalogues are stored in English with a `systemKey` (backend D16); the app shows them by that key
// in the user's language (owner Q449 a). Texts: `registry.system.<catalogue>.<KEY>` in az.json / en.json. A key the map
// does not have shows the backend's own name (BW8b B1-12).

/**
 * The backend's system units (BE registry-seed.constant.ts:18-27) in the list order of the tab (AN-202, Q202 a), and
 * «dəst» (SET), the ninth the backend is asked to seed (owner Q496 a, BR-74; OA9).
 */
const UNIT_KEYS = [
  'PIECE',
  'METRE',
  'KILOGRAM',
  'LITRE',
  'ROW',
  'HECTARE',
  'TON',
  'MANAT',
  'SET',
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
  // The prototype's units table has no «Tip» for «dəst» (P:7114-7116): «—» like metr / litr.
  SET: 'NONE',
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
 * The unit text field work's rules and lines still read (BW8b4): a system unit by the az name the records were written
 * with before BW8b1 (never by its label, so a stored value does not follow the UI language; mock `units.ts`
 * `unitTexts`), a user unit or an unknown key by its own name.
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
  SET: 'dəst',
};

/** The stored text of a unit row (see `UNIT_STORED`): a system unit's old az text, a user unit's own name. */
export function unitStoredText(unit: { systemKey: string | null; name: string }) {
  const key = unitKey(unit.systemKey);
  return key ? UNIT_STORED[key] : unit.name;
}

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

type Ordered = { systemKey: string | null; createdAt: string };
type Named = { systemKey?: string | null; name: string };

const keyIn = <K extends string>(keys: readonly K[], systemKey: string | null | undefined) =>
  keys.find((key) => key === systemKey);

/** The backend's system loss reasons (BE registry-seed.constant.ts:196-202) in the prototype's order (P:7111-7112). */
const LOSS_KEYS = [
  'DRIED_OUT',
  'UNPRODUCTIVE_REMOVED',
  'PEST_DISEASE',
  'MECHANICAL_DAMAGE',
  'FROST_HAIL',
] as const;

/** The name of a loss reason: a system row's label, else the stored name. */
export function lossReasonName(reason: Named, t: TFunction) {
  const key = keyIn(LOSS_KEYS, reason.systemKey);
  return key ? t(`registry.system.losses.${key}`) : reason.name;
}

export const orderLossReasons = <R extends Ordered>(rows: readonly R[]) =>
  systemFirst(rows, LOSS_KEYS);

/** The backend's system product categories (BE registry-seed.constant.ts:30-41) in the prototype's order (P:16329). */
const CATEGORY_KEYS = [
  'FRUIT',
  'POME_FRUIT',
  'STONE_FRUIT',
  'BERRY',
  'NUT',
  'CITRUS',
  'GRAPE',
  'VEGETABLE',
  'GRAIN',
  'OTHER',
] as const;

export function productCategoryName(category: Named, t: TFunction) {
  const key = keyIn(CATEGORY_KEYS, category.systemKey);
  return key ? t(`registry.system.prodcat.${key}`) : category.name;
}

export const orderProductCategories = <R extends Ordered>(rows: readonly R[]) =>
  systemFirst(rows, CATEGORY_KEYS);

/**
 * The chip of a category over the product list: a system category by its key, the orchard's own by its name, so the
 * «Bütün bağlar» rows of every orchard share one chip per category (the rows hold each orchard's own category id).
 */
export const categoryChipKey = (category: { systemKey: string | null; name: string }) =>
  category.systemKey === null ? `user:${category.name}` : `system:${category.systemKey}`;

/** The backend's system products (BE registry-seed.constant.ts:61-65, owner Q216 a) in its seed order. */
const PRODUCT_KEYS = ['APPLE', 'GRAPE', 'PEAR', 'PEACH', 'POMEGRANATE'] as const;

export function productName(product: Named, t: TFunction) {
  const key = keyIn(PRODUCT_KEYS, product.systemKey);
  return key ? t(`registry.system.products.${key}`) : product.name;
}

export const orderProducts = <R extends Ordered>(rows: readonly R[]) =>
  systemFirst(rows, PRODUCT_KEYS);

/** The backend's unique key (case and i / ı / I / İ folded, owner Q451 b). */
const fold = (name: string) => name.trim().replace(/[İIı]/g, 'i').toLowerCase();

/**
 * The backend's similar key (`catalogue_similar_key`, the prototype `_nrmNm` P:7747; owner Z-18 / Q451 b): no marks,
 * ə → e, ı → i, lower case, letters and digits only.
 */
const similarKey = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, '');

/** A shown name that only looks like the typed one («Kommunal.» / «Kommunal»): an «oxşar ad var» warning, no block. */
export const looksLike = (shown: string, typed: string) =>
  typed.trim().length >= 2 &&
  similarKey(shown) === similarKey(typed) &&
  fold(shown) !== fold(typed);

/**
 * The system row a typed name equals by its shown label (owner Q498 a, until AN-285): the backend compares only the
 * stored English name, so «Quruma» or «Alma» typed in az would meet no system row there; the app refuses it itself.
 */
export const systemLabelClash = <R extends { systemKey: string | null }>(
  rows: readonly R[],
  typed: string,
  label: (row: R) => string,
) => rows.find((row) => row.systemKey !== null && fold(label(row)) === fold(typed));

/**
 * The system unit a typed unit name equals by its long or its short label (owner Q498 a, Q207 a narrow key; until
 * AN-285): «Kiloqram» and «kq» both meet KILOGRAM, stored in English as «Kilogram».
 */
export const unitLabelClash = <R extends UnitLike>(
  rows: readonly R[],
  typed: string,
  t: TFunction,
) =>
  rows.find(
    (row) =>
      row.systemKey !== null &&
      [unitName(row, t), unitShort(row, t)].some((text) => fold(text) === fold(typed)),
  );

/**
 * The backend's base sorts (BE registry-seed.constant.ts:81-92) in the prototype's order (P:7095-7110). A base sort has
 * two texts (owner Q225 a): its registry name («Golden Delicious») and the chip name the pickers, chips and plantings
 * show («Golden», P:7953).
 */
const VARIETY_KEYS = [
  'GOLDEN_DELICIOUS',
  'FUJI',
  'GALA',
  'MADRASA',
  'BAYANSHIRA',
  'ROZBLOV',
  'CRESTHAVEN',
  'REDHAVEN',
  'ELEGANT_LADY',
  'CONFERENCE',
  'WILLIAMS',
  'GULOYSHA',
] as const;

/** The registry name of a sort: a base sort's label, else the stored name. */
export function varietyName(variety: Named, t: TFunction) {
  const key = keyIn(VARIETY_KEYS, variety.systemKey);
  return key ? t(`registry.system.varieties.${key}.name`) : variety.name;
}

/** The chip name of a sort (pickers, chips, plantings): a base sort's short label, else the stored name. */
export function varietyChipName(variety: Named, t: TFunction) {
  const key = keyIn(VARIETY_KEYS, variety.systemKey);
  return key ? t(`registry.system.varieties.${key}.chip`) : variety.name;
}

export const orderVarieties = <R extends Ordered>(rows: readonly R[]) =>
  systemFirst(rows, VARIETY_KEYS);

/**
 * The backend's base finance categories (BE registry-seed.constant.ts:127-151) in the prototype's order (P:7130-7134),
 * then the system rows it lists too (monthly salary, purchased goods, tara).
 */
const FIN_CATEGORY_KEYS = [
  'CROP_SALES',
  'SERVICES',
  'OPERATIONS',
  'UTILITIES',
  'LABOUR',
  'REPAIRS',
  'TRANSPORT',
  'PACKAGING',
  'LOGISTICS',
  'MATERIAL_PURCHASE',
  'WELL_WATER',
  'EARTHWORKS',
  'TRELLIS_INSTALL',
  'ORCHARD_PLANTING_LABOUR',
  'MACHINERY',
  'BUILDINGS',
  'FUEL',
  'MONTHLY_SALARY',
  'PURCHASED_GOODS',
  'TARA',
] as const;

export function finCategoryName(category: Named, t: TFunction) {
  const key = keyIn(FIN_CATEGORY_KEYS, category.systemKey);
  return key ? t(`registry.system.fincat.${key}`) : category.name;
}

export const orderFinCategories = <R extends Ordered>(rows: readonly R[]) =>
  systemFirst(rows, FIN_CATEGORY_KEYS);

/**
 * The backend's base task types (BE registry-seed.constant.ts:108-117) in the prototype's order (P:7602-7616). The
 * legacy «Fertiqasiya (suvarma+dərman)» has no backend row (field work AN-143, BW8g): it is no registry row.
 */
const TASK_KEYS = [
  'SPRAYING',
  'IRRIGATION',
  'FERTIGATION',
  'PRUNING',
  'FERTILIZING',
  'POST_SETTING',
  'TRELLIS_TYING',
  'MOWING',
  'HARVEST',
  'SCOUTING',
] as const;

/** The name of a task type: a base row's label, else the stored name. */
export function taskTypeName(task: Named, t: TFunction) {
  const key = keyIn(TASK_KEYS, task.systemKey);
  return key ? t(`registry.system.tasks.${key}`) : task.name;
}

export const orderTaskTypes = <R extends Ordered>(rows: readonly R[]) =>
  systemFirst(rows, TASK_KEYS);

/**
 * The backend's base materials (BE registry-seed.constant.ts:161-169) in the prototype's order (P:7117-7119, P:7919-7930)
 * with their «Səviyyə»: the land level and whether the map has a note (`registry.system.materials.<KEY>.note`). The
 * backend has no level column yet (BR-56): the app labels the seven base rows itself.
 */
const MATERIAL_LEVELS = {
  TRELLIS_POST: ['ROW', true],
  ANCHOR: ['ROW', true],
  WIRE: ['ROW', true],
  CABLE: ['ROW', false],
  IRRIGATION_HOSE: ['ROW', false],
  GRIPPLE: ['ROW', true],
  MAIN_LINE_PIPE: ['PARCEL', false],
} as const satisfies Record<string, readonly ['ROW' | 'PARCEL', boolean]>;
type MaterialKey = keyof typeof MATERIAL_LEVELS;
const MATERIAL_KEYS = Object.keys(MATERIAL_LEVELS) as MaterialKey[];

/** The name of a material: a base row's label, else the stored name. */
export function materialName(material: Named, t: TFunction) {
  const key = keyIn(MATERIAL_KEYS, material.systemKey);
  return key ? t(`registry.system.materials.${key}.name`) : material.name;
}

/** «Səviyyə» of a base material from the map; null for a user row or a key the map lacks. */
export function materialLevel(material: { systemKey: string | null }, t: TFunction) {
  const key = keyIn(MATERIAL_KEYS, material.systemKey);
  if (!key) return null;
  const [scope, hasNote] = MATERIAL_LEVELS[key];
  return { scope, note: hasNote ? t(`registry.system.materials.${key}.note` as never) : null };
}

export const orderMaterials = <R extends Ordered>(rows: readonly R[]) =>
  systemFirst(rows, MATERIAL_KEYS);

/**
 * The backend's system machine types (BE registry-seed.constant.ts:176-190, kept by machinery `/v1/machine-types`); the
 * labels are the prototype's (`mxNovByKind`, P:11140). Field work and finance read them on the machine options (BW8g4).
 */
const MACHINE_TYPE_KEYS = [
  'TRACTOR',
  'COMBINE',
  'TRUCK',
  'WATER_PUMP',
  'OTHER_SELF_PROPELLED',
  'PLOUGH',
  'DISC_HARROW',
  'CULTIVATOR',
  'SPRAYER',
  'SEEDER',
  'ROTARY_TILLER',
  'TRAILER',
  'OTHER_IMPLEMENT',
] as const;

/** The name of a machine type: a system row's label, else the stored name; no type row «—». */
export function machineTypeName(type: Named | null, t: TFunction) {
  if (!type) return '—';
  const key = keyIn(MACHINE_TYPE_KEYS, type.systemKey);
  return key ? t(`registry.system.machineTypes.${key}`) : type.name;
}
