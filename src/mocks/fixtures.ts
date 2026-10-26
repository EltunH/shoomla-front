import type { CurrentUser } from '@/features/auth';
import type { Party } from '@/features/registry';

// Demo data adapted from the prototype seed (docs/design/REGISTRY_SPEC.md section 6). Mock only.

export const MOCK_PASSWORD = 'demo1234';

export const FARMS = [
  { id: 'f1', name: 'Quba Bağı', status: 'ACTIVE' },
  { id: 'f2', name: 'Şamaxı Bağı', status: 'ACTIVE' },
] satisfies CurrentUser['farms'];

const allFarms = { farmIds: [], farms: FARMS };

export const USERS: CurrentUser[] = [
  { id: 'u-owner', name: 'Elçin Şəfa', email: 'sahib@shoomla.az', role: 'OWNER', ...allFarms },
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
];

export const FARM_SETTINGS: Record<
  string,
  { terminologyL2: string | null; terminologyL3: string | null }
> = {
  f1: { terminologyL2: null, terminologyL3: null },
  f2: { terminologyL2: 'Parsel', terminologyL3: 'Blok' },
};

const STAMP = '2026-09-24T08:00:00.000Z';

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
    createdAt: STAMP,
    updatedAt: STAMP,
    ...seed,
  };
}

export function seedParties(): Party[] {
  return [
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
  ];
}
