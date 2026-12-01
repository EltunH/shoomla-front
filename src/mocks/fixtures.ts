import type { CurrentUser, Role } from '@/features/auth';
import type { Parcel, Product } from '@/features/land';
import type { Party } from '@/features/registry';
import type { ApiSchemas } from '@/shared/api';

// Demo data adapted from the prototype seed (docs/design/REGISTRY_SPEC.md section 6). Mock only.

export const MOCK_PASSWORD = 'demo1234';

export const FARMS: CurrentUser['farms'] = [
  { id: 'f1', name: 'Quba Bağı', status: 'ACTIVE' },
  { id: 'f2', name: 'Şamaxı Bağı', status: 'ACTIVE' },
];

/** Drops the orchards a «Yeni bağ» added to the demo organisation (AU3); first in `resetMockDb`, the seeds read FARMS. */
export function resetFarms() {
  FARMS.splice(2);
}

/** Mock farm limits per organisation (R-51, 3.03-land.md:136): one more than the seed, so the limit is reachable. */
export const FARM_LIMITS: Record<string, number> = {
  'org-main': 3,
  'org-test': 2,
  'org-season': 3,
};

const allFarms = { farmIds: [], farms: FARMS };

/**
 * An orchard with no parcel, outside FARMS so no other module's seed or total changes; only yeni@ sees it. Reaches the
 * empty Əkmələr state live (zero KPIs, «Kvartal tapılmadı.», gate A3-PLL G-11).
 */
const EMPTY_FARM = {
  id: 'f3',
  name: 'Test Bağı',
  status: 'ACTIVE',
} satisfies CurrentUser['farms'][number];

/**
 * Land list paging states (S3 B12b, seed S-2 .. S-6), outside FARMS like EMPTY_FARM; only sezon@ sees them. «Sezon
 * Bağı» repeats the owner data's QA-SEZON groups (10, 6, 8, 5, 5, 4 kvartals), every parcel owned (B12a B-4); «Böyük
 * Bağ» has a group of 40 (more than one «Daha 25» step) and a small group after it, with the «Parsel» term.
 */
const SEASON_FARMS = [
  { id: 'f4', name: 'Sezon Bağı', status: 'ACTIVE' },
  { id: 'f5', name: 'Böyük Bağ', status: 'ACTIVE' },
] satisfies CurrentUser['farms'];

/**
 * Every seeded orchard: FARMS, «Test Bağı» and the season orchards. The backend seeds the system catalogue rows on each
 * farm (registry-seed.constant.ts:127-169), so the mock's base materials and finance categories cover all five (gate
 * BG1a G-18, DoD 5; the task types do the same, `fieldWork.ts` TASK_FARMS).
 */
export const SEEDED_FARM_IDS = ['f1', 'f2', EMPTY_FARM.id, ...SEASON_FARMS.map((farm) => farm.id)];

/**
 * The accounts (3.02-users.md `users`); their status, link, kassa flags and organisation live in `mocks/users.ts`. The
 * last three (S3 RS3a seed S-1) cannot sign in: a locked operator linked to the staff person «Elşən Quliyev», a
 * deactivated manager over two orchards, an accountant whose invite is pending.
 */
/** A system role code or the id of a role the Sahib created (group RE3, owner Q482 a; AN-310, pending BR-10). */
export type MockRoleId = Role | `role-${string}`;

/**
 * A mock account in the session shape; the delegate flag and the organisation live in `ACCOUNTS` (users.ts), and `/me`
 * adds them with `allFarms` (an empty `farmIds`). Its role may be a custom one (RE3); such an account signs in once its
 * role sees a module on one of its farms (RE4-14), its data endpoints wait for RE5.
 */
export type MockUser = Omit<
  CurrentUser,
  'periodLockDelegate' | 'orgId' | 'allFarms' | 'role' | 'roleName'
> & {
  role: MockRoleId;
  /**
   * The role on each scope farm when the roles differ per farm (group RE4, Müzakirə 2026-11-19 1b, owner Q486 a; AN-312,
   * pending BR-11); absent = `role` on every farm.
   */
  farmRoles?: { farmId: string; role: MockRoleId }[] | undefined;
};

const seedUsers = (): MockUser[] => [
  { id: 'u-owner', name: 'Elçin Şəfa', email: 'sahib@shoomla.az', role: 'OWNER', ...allFarms },
  {
    id: 'u-new',
    name: 'Nihad Kərimov',
    email: 'yeni@shoomla.az',
    role: 'OWNER',
    farmIds: [EMPTY_FARM.id],
    farms: [EMPTY_FARM],
  },
  {
    id: 'u-season',
    name: 'Səbinə Rzayeva',
    email: 'sezon@shoomla.az',
    role: 'OWNER',
    farmIds: SEASON_FARMS.map((farm) => farm.id),
    farms: SEASON_FARMS,
  },
  // A view role on the same orchards, so «Göstər» is reachable live for a role that cannot write (gate B12b G-5).
  {
    id: 'u-season-view',
    name: 'Kamran Əsgərov',
    email: 'sezonbaxis@shoomla.az',
    role: 'VIEWER',
    farmIds: SEASON_FARMS.map((farm) => farm.id),
    farms: SEASON_FARMS,
  },
  // «Bütün bağlar» over many kvartals (one paging budget across orchards, mixed words) and over no kvartal at all
  // (S3 B13a, seed S-2 / S-3). An empty `farmIds` = every orchard of the organisation, here the `farms` listed.
  {
    id: 'u-org',
    name: 'Fidan Abbasova',
    email: 'teskilat@shoomla.az',
    role: 'OWNER',
    farmIds: [],
    farms: SEASON_FARMS,
  },
  {
    id: 'u-org-empty',
    name: 'Orxan Vəliyev',
    email: 'bos@shoomla.az',
    role: 'OWNER',
    farmIds: [],
    farms: [EMPTY_FARM],
  },
  {
    id: 'u-acc',
    name: 'Leyla Məmmədova',
    email: 'muhasib@shoomla.az',
    role: 'ACCOUNTANT',
    ...allFarms,
  },
  { id: 'u-man', name: 'Tural Quliyev', email: 'menecer@shoomla.az', role: 'MANAGER', ...allFarms },
  {
    id: 'u-agr',
    name: 'Zaur Əliyev',
    email: 'aqronom@shoomla.az',
    role: 'AGRONOMIST',
    ...allFarms,
  },
  {
    id: 'u-op',
    name: 'Rəşad Hüseynov',
    email: 'operator@shoomla.az',
    role: 'OPERATOR',
    farmIds: ['f1'],
    farms: FARMS.filter((farm) => farm.id === 'f1'),
  },
  { id: 'u-view', name: 'Nigar Həsənova', email: 'baxis@shoomla.az', role: 'VIEWER', ...allFarms },
  {
    id: 'u-elsen',
    name: 'Elşən Quliyev',
    email: 'elsen@shoomla.az',
    role: 'OPERATOR',
    farmIds: ['f1'],
    farms: FARMS.filter((farm) => farm.id === 'f1'),
  },
  {
    id: 'u-sebuhi',
    name: 'Səbuhi Nəsirov',
    email: 'sebuhi@shoomla.az',
    role: 'MANAGER',
    farmIds: ['f1', 'f2'],
    farms: FARMS,
  },
  {
    id: 'u-aysel',
    name: 'Aysel Quliyeva',
    email: 'aysel@shoomla.az',
    role: 'ACCOUNTANT',
    ...allFarms,
  },
];

export const USERS: MockUser[] = seedUsers();

/** Back to the seed (mock reset): drops the accounts a test created, undoes role / scope edits. */
export function resetUsers() {
  USERS.splice(0, USERS.length, ...seedUsers());
}

export const STAMP = '2026-09-24T08:00:00.000Z';

export type PayPeriod = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';

/**
 * The backend's value of a setting nobody wrote (3.16-cross-cutting.md:44-45, prototype state P:6963): what GET answers
 * for a null column and what a PATCH null goes back to (owner Q337 a). AN-269.
 */
export const SETTING_DEFAULTS = {
  defaultStartPoint: 'Kənd tərəfi',
  defaultRowSpacingCm: 220,
  dosePct: 20,
  normPct: 20,
  leaseWarnDays: 180,
  taraWarnDays: 30,
  fuelTolPct: 2,
  lotWarnDays: 90,
  belowNormWindowDays: 7,
  payPeriod: 'WEEKLY' as PayPeriod,
  // Friday (P:7802 `cfgPayDay` else 5); 0 = Sunday.
  payDay: 5,
};
export type SettingKey = keyof typeof SETTING_DEFAULTS;

type FarmSettingsSeed = {
  terminologyL2: string | null;
  terminologyL3: string | null;
  lockDate: string | null;
  updatedAt: string;
  /** Salary start month, written once by the Sahib (AN-109, AN-273); null = not set. */
  salaryStart: { month: string; setByName: string; setAt: string } | null;
  /**
   * Z-20 (openapi `LockNoticeDTO`): a delegate's forward move the Sahib has not seen yet (who, when, from, to); one per
   * orchard, cleared by «Gördüm». Absent = none.
   */
  lockNotice?: { byUserId: string; at: string; oldDate: string | null; newDate: string } | null;
} & {
  /** Registry → Tənzimləmələr (AN-23, AN-269): null = the default above. */
  [key in SettingKey]: (typeof SETTING_DEFAULTS)[key] | null;
};

/** A setting of one orchard as the backend reads it: the stored value, else the default. */
export function settingOf<K extends SettingKey>(farmId: string, key: K) {
  return FARM_SETTINGS[farmId]?.[key] ?? SETTING_DEFAULTS[key];
}

const UNSET = {
  dosePct: null,
  normPct: null,
  leaseWarnDays: null,
  taraWarnDays: null,
  fuelTolPct: null,
  lotWarnDays: null,
  belowNormWindowDays: null,
  payPeriod: null,
  payDay: null,
  salaryStart: null,
};

/** A new orchard's settings (AU3): nothing stored, every value its default, the base terms. */
export const newFarmSettings = (): Omit<FarmSettingsSeed, 'updatedAt'> => ({
  terminologyL2: null,
  terminologyL3: null,
  lockDate: null,
  ...UNSET,
  defaultRowSpacingCm: null,
  defaultStartPoint: null,
});

/**
 * Per-farm settings (3.16). No farm starts locked: the seed's September records stay voidable for the demo and the
 * tests; the Sahib sets a lock through F9 (FINANCE_SPEC 7 seeded f1 2026-09-30, dropped in 17n).
 */
export const seedFarmSettings = (): Record<string, FarmSettingsSeed> => ({
  f1: {
    terminologyL2: null,
    terminologyL3: null,
    lockDate: null,
    updatedAt: STAMP,
    ...UNSET,
    defaultRowSpacingCm: 220,
    defaultStartPoint: 'Kənd tərəfi',
    // The «Bu gün» salary groups start here (AN-109); Şamaxı has none, so its row shows the month input.
    salaryStart: { month: '2026-10', setByName: 'Elçin Şəfa', setAt: '2026-10-26T10:25:00.000Z' },
  },
  f2: {
    terminologyL2: 'Parsel',
    terminologyL3: 'Blok',
    lockDate: null,
    updatedAt: STAMP,
    ...UNSET,
    defaultRowSpacingCm: 200,
    defaultStartPoint: 'Yol tərəfi',
  },
  f3: {
    terminologyL2: null,
    terminologyL3: null,
    lockDate: null,
    updatedAt: STAMP,
    ...UNSET,
    defaultRowSpacingCm: 220,
    defaultStartPoint: 'Kənd tərəfi',
  },
  f4: {
    terminologyL2: null,
    terminologyL3: null,
    lockDate: null,
    updatedAt: STAMP,
    ...UNSET,
    defaultRowSpacingCm: 400,
    defaultStartPoint: 'Kənd tərəfi',
  },
  f5: {
    terminologyL2: 'Parsel',
    terminologyL3: 'Blok',
    lockDate: null,
    updatedAt: STAMP,
    ...UNSET,
    defaultRowSpacingCm: 400,
    defaultStartPoint: 'Yol tərəfi',
  },
});

/** Mutable: the lock PUT and tests change it; `resetMockDb` puts the seed back. */
export const FARM_SETTINGS = seedFarmSettings();

type PartySeed = Pick<Party, 'id' | 'farmId' | 'type' | 'name'> & Partial<Party>;

function party(seed: PartySeed): Party {
  return {
    legalForm: null,
    category: null,
    phone: null,
    address: null,
    taxId: null,
    note: null,
    active: true,
    balance: null,
    source: 'USER',
    createdAt: STAMP,
    updatedAt: STAMP,
    ...seed,
  };
}

export function seedParties(): Party[] {
  return [
    // (mock, BG1b G-2, DoD point 5) The orchard owes Kamran Əliyev 1 600 ₼ as the owner data owes its Quba staff: the
    // staff delete's B3 «open balance» block is reachable. The finance ledger's copy of a staff person
    // (`ensureEmployeeParty`), no registry party.
    party({
      id: 'emp-f1-4',
      farmId: 'f1',
      type: 'EMPLOYEE' as Party['type'],
      name: 'Kamran Əliyev',
      balance: -160_000,
    }),
    party({
      id: 'pty-c-01',
      farmId: 'f1',
      type: 'CUSTOMER',
      name: 'Bakı Marketləri ASC',
      legalForm: 'LEGAL',
      phone: '+994 12 555 10 20',
      balance: 1_240_000,
    }),
    party({
      id: 'pty-c-02',
      farmId: 'f1',
      type: 'CUSTOMER',
      name: 'Aaf Meyvə MMC',
      legalForm: 'LEGAL',
      phone: '+994 12 408 77 33',
      balance: 820_000,
    }),
    party({
      id: 'pty-c-05',
      farmId: 'f1',
      type: 'CUSTOMER',
      name: 'Fermer Kooperativi',
      legalForm: 'LEGAL',
      phone: '+994 70 100 22 88',
      active: false,
      balance: 0,
    }),
    party({
      id: 'pty-c-06',
      farmId: 'f1',
      type: 'CUSTOMER',
      name: 'Araz Market ASC',
      phone: '012 345 67 89',
      address: 'Bakı',
      taxId: '1409876543',
      note: 'sezon alıcısı',
    }),
    party({
      id: 'pty-c-03',
      farmId: 'f2',
      type: 'CUSTOMER',
      name: 'Şərab Zavodu №2',
      legalForm: 'LEGAL',
      phone: '+994 50 333 44 55',
    }),
    party({
      id: 'pty-c-04',
      farmId: 'f2',
      type: 'CUSTOMER',
      name: 'Gənclik Şərab MMC',
      legalForm: 'LEGAL',
      phone: '+994 55 212 90 11',
      balance: 1_560_000,
    }),
    party({
      id: 'pty-s-01',
      farmId: 'f1',
      type: 'SUPPLIER',
      name: 'AgroKimya MMC',
      category: 'Dərman/gübrə',
      phone: '+994 12 447 00 12',
      balance: -640_000,
    }),
    party({
      id: 'pty-s-02',
      farmId: 'f1',
      type: 'SUPPLIER',
      name: 'Yara Azerbaijan',
      category: 'Gübrə',
      phone: '+994 12 310 55 66',
    }),
    party({
      id: 'pty-s-03',
      farmId: 'f1',
      type: 'SUPPLIER',
      name: 'Box Pak MMC',
      category: 'Tara',
      phone: '+994 50 210 40 40',
      balance: -120_000,
    }),
    party({
      id: 'pty-l-01',
      farmId: 'f1',
      type: 'LANDOWNER',
      name: 'Quba Bələdiyyəsi',
      address: 'Quba rayonu',
      note: 'icarə müqaviləsi 2031-ə qədər',
    }),
    // The same name as a Quba customer: another orchard's own party (P:9837 «digər bağda eyni ad AYRI tərəfdir»), so
    // «Bütün bağlar» shows two rows with their own balances (S3 RP3 I-18).
    party({
      id: 'pty-c-07',
      farmId: 'f2',
      type: 'CUSTOMER',
      name: 'Bakı Marketləri ASC',
      legalForm: 'LEGAL',
      phone: '+994 12 555 10 20',
    }),
    party({ id: 'pty-l-02', farmId: 'f2', type: 'LANDOWNER', name: 'Şamaxı Bələdiyyəsi' }),
    party({ id: 'pty-l-03', farmId: 'f2', type: 'LANDOWNER', name: 'Vüqar Nəsibov' }),
  ];
}

// Orchards & Land seed (docs/design/LAND_SPEC.md section 6), backend units: cm, m². Derived figures are added by
// the mock (mocks/land.ts) the way the backend derives them in SQL.

/**
 * A stored product of one orchard (openapi `ProductResponseDTO`, BW8b2): its category of the same orchard (owner Q223 b)
 * and unit of «Vahidlər» (Q224 b) by id, `systemKey` for a system product (switched, never renamed or deleted). `name`
 * is the az text the other mock records name it by (land, plantings, finance, field work keep it until their own BW8
 * slices, decision D-1); the registry endpoint answers a system product's English name (`productApiName`).
 */
export type ProductRecord = Product & {
  categoryId: string;
  unitId: string | null;
  systemKey: string | null;
  createdAt: string;
  updatedAt: string;
};

type ProductSeed = [
  id: string,
  farmId: string,
  name: string,
  lifespanYears: number | null,
  systemKey: string | null,
  category: string,
  unitId: string | null,
  active?: boolean,
];

/**
 * The backend's English names of its five system products (BE registry-seed.constant.ts:61-65, owner Q216 a). [Verified
 * only for APPLE «Apple» (openapi example); the other four are this mock's own.]
 */
const PRODUCT_API_NAMES: Record<string, string> = {
  APPLE: 'Apple',
  GRAPE: 'Grape',
  PEAR: 'Pear',
  PEACH: 'Peach',
  POMEGRANATE: 'Pomegranate',
};

/** (mock) The name `GET /v1/products` answers: a system product's English name, a user product's own. */
export const productApiName = (product: ProductRecord) =>
  (product.systemKey && PRODUCT_API_NAMES[product.systemKey]) || product.name;

// Base rows carry the prototype's category and unit (P:7090-7094: Alma, Üzüm «kq / ton», Nar «kq»; a unit of
// «Vahidlər» since Q224 b: «kq / ton» is the Kilogram row); Armud and Şaftalı, the prototype's row-less base products
// (owner Q216 a), have no unit in the prototype: «—». `category` is the orchard's own category row (`pc-{farm}-{key}`).
const PRODUCT_SEED: ProductSeed[] = [
  ['prd-f1-alma', 'f1', 'Alma', 25, 'APPLE', 'fruit', 'unit-kilogram'],
  ['prd-f1-saftali', 'f1', 'Şaftalı', 18, 'PEACH', 'fruit', null],
  // No parcel grows these yet: the planting drawer «Məhsul» list of the owner data (Nar, Armud) and a product with no
  // variety, which the drawer answers with «Digər sort…» (P:13282, A3-PD).
  ['prd-f1-nar', 'f1', 'Nar', 20, 'POMEGRANATE', 'fruit', 'unit-kilogram'],
  ['prd-f1-armud', 'f1', 'Armud', 25, 'PEAR', 'fruit', null],
  // The owner data's user product «QA-Fındıq» (P:7092: Meyvə, kq): free to delete (no sort, no kvartal).
  ['prd-f1-findiq', 'f1', 'Fındıq', 25, null, 'fruit', 'unit-kilogram'],
  // A switched-off user product (S3 RC3 seed S-1): the dimmed row, the «Deaktiv» card; no picker shows it.
  ['prd-f1-heyva', 'f1', 'Heyva', null, null, 'fruit', null, false],
  ['prd-f2-uzum', 'f2', 'Üzüm', 30, 'GRAPE', 'fruit', 'unit-kilogram'],
  // Same name as on f1, so a «Bağ» change in the wizard can keep the fruit (P:13067, I-143).
  ['prd-f2-alma', 'f2', 'Alma', 25, 'APPLE', 'fruit', 'unit-kilogram'],
  // sezon@ orchards (S3 B12b): QA-SEZON's six fruit groups in its order, and «Böyük Bağ». Gilas, Qoz-fındıq, Albalı are
  // the owner data's user products (live `rc3-products-1280-allfarms.txt`).
  ['prd-f4-alma', 'f4', 'Alma', 25, 'APPLE', 'fruit', 'unit-kilogram'],
  ['prd-f4-armud', 'f4', 'Armud', 25, 'PEAR', 'fruit', null],
  ['prd-f4-gilas', 'f4', 'Gilas', 20, null, 'stone_fruit', 'unit-kilogram'],
  ['prd-f4-saftali', 'f4', 'Şaftalı', 18, 'PEACH', 'fruit', null],
  ['prd-f4-qoz', 'f4', 'Qoz-fındıq', 40, null, 'nut', 'unit-kilogram'],
  ['prd-f4-albali', 'f4', 'Albalı', 20, null, 'stone_fruit', 'unit-kilogram'],
  ['prd-f5-alma', 'f5', 'Alma', 25, 'APPLE', 'fruit', 'unit-kilogram'],
  ['prd-f5-armud', 'f5', 'Armud', 25, 'PEAR', 'fruit', null],
];

const seedProducts = (): ProductRecord[] =>
  PRODUCT_SEED.map(
    ([id, farmId, name, lifespanYears, systemKey, category, unitId, active = true], index) => ({
      id,
      farmId,
      name,
      lifespanYears,
      active,
      systemKey,
      categoryId: `pc-${farmId}-${category}`,
      unitId,
      // In seed order: the tab lists user products by creation (AN-202).
      createdAt: new Date(Date.parse(STAMP) + index * 60_000).toISOString(),
      updatedAt: STAMP,
    }),
  );

/**
 * Products of every orchard. One array, changed in place by the registry writes (S3 RC3), so every mock reader that
 * looks a product up by id sees a rename or a switch, like the backend's join.
 */
export const PRODUCTS: ProductRecord[] = seedProducts();

/**
 * A seed product's name, which the seed parcels and seasons store (AN-280, R-25). Read from the seed, not PRODUCTS: the
 * mock reset reseeds the parcels before it resets the products, after a test may have renamed one.
 */
export const seedProductName = (id: string) =>
  PRODUCT_SEED.find(([productId]) => productId === id)?.[2] ?? null;

/** Back to the seed (mock reset). */
export function resetProducts() {
  PRODUCTS.splice(0, PRODUCTS.length, ...seedProducts());
}

/** sezon@ group sizes per product (S3 B12b seed S-2 .. S-4), in list order. */
const SEASON_GROUPS: [farmId: string, productId: string, count: number][] = [
  ['f4', 'prd-f4-alma', 10],
  ['f4', 'prd-f4-armud', 6],
  ['f4', 'prd-f4-gilas', 8],
  ['f4', 'prd-f4-saftali', 5],
  ['f4', 'prd-f4-qoz', 5],
  ['f4', 'prd-f4-albali', 4],
  ['f5', 'prd-f5-alma', 40],
  ['f5', 'prd-f5-armud', 3],
];

/**
 * Lakes (FIELD_WORK_SPEC 11.6): f1 «Göl №1» (form placeholder P:3533) irrigates f1k1 and f1k2 (parcel `lakeId`); the
 * second f1 lake (mock) lists f1k1 and f1k3 as the kvartals it serves (`kvIds`, P:10696; S3 B15a seed S-3); f2 has
 * none, so its irrigation offers only «Göl yoxdur». `parcelIds` and `archived` stay inside the mock (AN-180).
 */
// `source` (AN-131) uses the prototype's lake source names (P:10311). IR3: the lake card keys (W12, absent = null /
// ACTIVE) and `sources`, the four kinds of «Necə dolur» (AN-320, not in the backend yet); the irrigation module writes
// them (`POST /v1/lakes`, `PATCH`, `DELETE`), so the lakes are reset after every test.
export type LakeSeed = {
  id: string;
  farmId: string;
  name: string;
  source: string | null;
  parcelIds?: string[];
  archived?: boolean;
  status?: 'PLANNED' | 'UNDER_CONSTRUCTION' | 'ACTIVE';
  volumeMilli?: number | null;
  dimensions?: { widthCm: number; lengthCm: number; depthCm: number } | null;
  note?: string | null;
  sources?: string[];
  archiveReason?: string | null;
  archivedAt?: string | null;
  archivedById?: string | null;
  updatedAt?: string;
};

const seedLakes = (): LakeSeed[] => [
  {
    id: 'lake-f1-1',
    farmId: 'f1',
    name: 'Göl №1',
    source: 'Kanal / çay',
    // The prototype's «QA-Göl» (live `irr-proto` «goller»): 50 × 80 × 3 m = 12 000 m³.
    dimensions: { widthCm: 5000, lengthCm: 8000, depthCm: 300 },
    volumeMilli: 12_000_000,
    sources: ['CANAL'],
  },
  {
    id: 'lake-f1-2',
    farmId: 'f1',
    name: 'Göl №2',
    source: 'Quyu / artezian',
    parcelIds: ['f1k1', 'f1k3'],
    status: 'UNDER_CONSTRUCTION',
    note: 'Yayda quyudan doldurulur',
  },
];

export const LAKES: LakeSeed[] = seedLakes();

/** The seed lakes again, in the same array (tests and handlers hold it). */
export function resetLakes() {
  LAKES.splice(0, LAKES.length, ...seedLakes());
}

export type ParcelSeed = Omit<
  Parcel,
  'areaM2' | 'treeCount' | 'rowCount' | 'rowLengthCm' | 'groupSectionCounts'
>;

function parcelSeed(
  seed: Pick<
    ParcelSeed,
    'id' | 'farmId' | 'productId' | 'position' | 'rowSpacingCm' | 'treeSpacingCm' | 'rowGroups'
  > &
    Partial<ParcelSeed>,
): ParcelSeed {
  return {
    sectionLengthsCm: null,
    sectionGapCm: 0,
    irrigation: 'DRIP',
    lakeId: null,
    startPoint: 'Kənd tərəfi',
    materialNote: null,
    status: 'ACTIVE',
    createdAt: STAMP,
    updatedAt: STAMP,
    productName: seedProductName(seed.productId),
    ...seed,
  };
}

export function seedParcels(): ParcelSeed[] {
  const alma = { farmId: 'f1', productId: 'prd-f1-alma', rowSpacingCm: 220, treeSpacingCm: 300 };
  const uzum = { farmId: 'f2', productId: 'prd-f2-uzum', rowSpacingCm: 200, treeSpacingCm: 150 };
  return [
    parcelSeed({
      ...alma,
      id: 'f1k1',
      position: 1,
      rowGroups: [{ rowCount: 84, lengthCm: 21_000 }],
      sectionLengthsCm: [10_500, 10_500],
      lakeId: 'lake-f1-1',
    }),
    parcelSeed({
      ...alma,
      id: 'f1k2',
      position: 2,
      rowGroups: [{ rowCount: 60, lengthCm: 30_000 }],
      lakeId: 'lake-f1-1',
    }),
    parcelSeed({
      ...alma,
      id: 'f1k3',
      position: 3,
      rowGroups: [{ rowCount: 44, lengthCm: 19_000 }],
      sectionLengthsCm: [9_500, 9_500],
      irrigation: 'TANK',
    }),
    parcelSeed({
      id: 'f1k4',
      farmId: 'f1',
      productId: 'prd-f1-saftali',
      position: 1,
      rowSpacingCm: 400,
      treeSpacingCm: 400,
      rowGroups: [{ rowCount: 40, lengthCm: 9_000 }],
    }),
    parcelSeed({
      ...uzum,
      id: 'f2k1',
      position: 1,
      rowGroups: [{ rowCount: 130, lengthCm: 20_500 }],
      sectionLengthsCm: [11_000, 9_500],
    }),
    parcelSeed({
      ...uzum,
      id: 'f2k2',
      position: 2,
      rowGroups: [{ rowCount: 96, lengthCm: 11_500 }],
    }),
    // States the plantings panel must reach (CLAUDE.md DoD 5): a young parcel with section plantings of one variety
    // twice (f2k3) and a parcel with no planting (f2k4).
    parcelSeed({
      farmId: 'f2',
      productId: 'prd-f2-alma',
      id: 'f2k3',
      position: 1,
      rowSpacingCm: 400,
      treeSpacingCm: 200,
      rowGroups: [{ rowCount: 30, lengthCm: 12_000 }],
      sectionLengthsCm: [6_000, 6_000],
    }),
    parcelSeed({
      farmId: 'f2',
      productId: 'prd-f2-alma',
      id: 'f2k4',
      position: 2,
      rowSpacingCm: 400,
      treeSpacingCm: 200,
      // Two row lengths and two sections, so the drawer's «avto 30–50» and a row too short for a section (avto 0, clip)
      // are reachable like in the owner data (gate D3 G-10).
      rowGroups: [
        { rowCount: 10, lengthCm: 10_000 },
        { rowCount: 10, lengthCm: 6_000 },
      ],
      sectionLengthsCm: [6_000, 4_000],
    }),
    // sezon@ (S3 B12b): 20 rows of 100 m each, ids f4k1.. / f5k1.. in list order; no tenure row, so all owned (S-6).
    ...SEASON_GROUPS.flatMap(([farmId, productId, count], groupIndex) =>
      Array.from({ length: count }, (_, index) =>
        parcelSeed({
          farmId,
          productId,
          id: `${farmId}k${SEASON_GROUPS.slice(0, groupIndex)
            .filter(([farm]) => farm === farmId)
            .reduce((sum, [, , size]) => sum + size, index + 1)}`,
          position: index + 1,
          rowSpacingCm: 400,
          treeSpacingCm: 300,
          rowGroups: [{ rowCount: 20, lengthCm: 10_000 }],
          // f4k3 (S3 B16a): two sections (60 + 40 m keep the 33 trees a row), Golden on section 1 of rows 1-6 only:
          // the empty-section chip and the empty-row banner of the rows card (land-rows-list-b16a.md S-2).
          ...(farmId === 'f4' &&
            groupIndex === 0 &&
            index === 2 && {
              sectionLengthsCm: [6_000, 4_000],
            }),
        }),
      ),
    ),
    // Gate land-b16-b17 G-2 (B17 S-11): one archived kvartal with who, when and why, so the archive section can be
    // read live by sezon@ (restore), sezonbaxis@ (the note) and teskilat@ («Bütün bağlar») without archiving first.
    parcelSeed({
      farmId: 'f5',
      productId: 'prd-f5-armud',
      id: 'f5k44',
      position: 4,
      rowSpacingCm: 400,
      treeSpacingCm: 300,
      rowGroups: [{ rowCount: 20, lengthCm: 10_000 }],
      status: 'ARCHIVED',
      archivedAt: '2026-10-21T14:04:00.000Z',
      archivedBy: 'Səbinə Rzayeva',
      archiveReason: 'QA-S arxiv sınağı',
    }),
  ];
}

/** A stored tenure segment (`ParcelTenureFieldsDTO`, every key) and its lock token. */
export type TenureSeed = Required<ApiSchemas['ParcelTenureFieldsDTO']> & {
  updatedAt: string | null;
};

// Tenure rows (LAND_SPEC 6.4); parcels without a row are OWNED. Fees in qəpik per ha per year.
export function seedTenures(): Map<string, TenureSeed> {
  const lease = (seed: Partial<TenureSeed>): TenureSeed => ({
    tenure: 'LEASE',
    ownerPartyId: null,
    leaseFee: null,
    leasePay: null,
    contractNo: null,
    leaseStart: null,
    leaseEnd: null,
    contractAreaM2: null,
    updatedAt: STAMP,
    ...seed,
  });
  return new Map([
    [
      'f1k2',
      lease({
        ownerPartyId: 'pty-l-01',
        leaseFee: 12_000,
        leasePay: 'ANNUAL',
        leaseStart: '2021-03-01',
        leaseEnd: '2031-03-01',
      }),
    ],
    [
      'f1k3',
      lease({
        ownerPartyId: 'pty-l-01',
        leaseFee: 11_000,
        leasePay: 'ANNUAL',
        leaseStart: '2016-11-15',
        leaseEnd: '2026-11-15',
      }),
    ],
    [
      'f2k1',
      lease({
        ownerPartyId: 'pty-l-02',
        leaseFee: 9_500,
        // About 5 % over the system area 53 300 m²: the contract basis and the mismatch warning (S3 B15a seed S-5).
        contractAreaM2: 56_000,
        leasePay: 'ANNUAL',
        leaseStart: '2019-05-01',
        leaseEnd: '2029-05-01',
      }),
    ],
    [
      'f2k2',
      lease({
        tenure: 'SHARE_LEASE',
        ownerPartyId: 'pty-l-03',
        leaseStart: '2022-01-10',
        leaseEnd: '2027-01-10',
      }),
    ],
  ]);
}
