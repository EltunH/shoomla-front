import { MOCK_PASSWORD } from './fixtures';

export type MockPlatformAdmin = {
  id: string;
  name: string;
  email: string;
  password: string;
};

export type MockOrgStatus = 'ACTIVE' | 'TRIAL' | 'SUSPENDED';
export type MockLicencePlan = 'START' | 'STANDARD' | 'PRO';

export type MockPlatformCropFigure = {
  crop: string;
  areaM2: number;
  plantedM2: number;
  harvestGram: number;
  soldGram: number;
  salesAmount: number;
  avgPricePerKgE4: number | null;
};

export type MockPlatformFarm = {
  id: string;
  name: string;
  location: string;
  status: 'ACTIVE' | 'ARCHIVED';
  crops: string[];
  parcelCount: number;
  areaM2: number;
};

export type MockPlatformOrgUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  invitePending: boolean;
  allFarms: boolean;
  farmIds: string[];
  lastLoginAt: string | null;
};

export type MockPlatformNote = {
  id: string;
  text: string;
  createdAt: string;
  platformAdminName: string;
};

export type MockPlatformOrgAudit = {
  id: string;
  at: string;
  actorName: string;
  actorType: 'USER' | 'PLATFORM';
  sourceModule: string;
  operation: string;
  reason: string | null;
  diff: Array<{ field: string; old: unknown; new: unknown }>;
};

export type MockPlatformActor = { id: string; name: string };

export type MockPayment = {
  id: string;
  paidOn: string;
  /** qəpik */
  amount: number;
  paidUntil: string;
  reference: string | null;
  createdAt: string;
  createdBy: MockPlatformActor;
  voidedAt: string | null;
  voidedBy: MockPlatformActor | null;
  voidReason: string | null;
};

export type MockPlatformOrg = {
  id: string;
  name: string;
  status: MockOrgStatus;
  statusReason: string | null;
  statusChangedAt: string | null;
  createdAt: string;
  owner: { id: string; name: string; email: string };
  phone: string | null;
  region: string | null;
  licence: {
    plan: MockLicencePlan | null;
    startsOn: string | null;
    expiresOn: string | null;
  };
  /** BR-170: the bank transfers recorded by the panel, voided ones kept; `orgLicence` derives the licence from them. */
  payments: MockPayment[];
  /** Q737 a, BR-174: the trial's end, null unless TRIAL. */
  trialUntil: string | null;
  farmLimit: number;
  lastLoginAt: string | null;
  farms: MockPlatformFarm[];
  byCrop: MockPlatformCropFigure[];
  unplantedAreaM2: number;
  users: MockPlatformOrgUser[];
  notes: MockPlatformNote[];
  auditEntries: MockPlatformOrgAudit[];
};

export type MockPlatformSession = {
  sessionId: string;
  orgId: string;
  orgName: string;
  platformAdminId: string;
  platformAdminName: string;
  mode: 'A' | 'B';
  reason: string | null;
  startedAt: string;
  expiresAt: string;
  maxExpiresAt: string;
  endedAt: string | null;
  extensionCount: number;
};

export type MockPlatformAuditRow = {
  id: string;
  at: string;
  platformAdminId: string;
  platformAdminName: string;
  action:
    | 'login'
    | 'imp_start'
    | 'imp_extend'
    | 'imp_end'
    | 'imp_expire'
    | 'imp_change'
    | 'org_create'
    | 'org_update'
    | 'invite'
    | 'status'
    | 'lic'
    | 'note'
    | 'export';
  orgId: string | null;
  orgName: string | null;
  mode: 'A' | 'B' | null;
  sourceModule: string | null;
  operation: string | null;
  sourceEntityId: string | null;
  reason: string | null;
  diff: Array<{ field: string; old: unknown; new: unknown }>;
};

export const PLATFORM_ADMIN: MockPlatformAdmin = {
  id: 'pa-1',
  name: 'Elçin Rəhimov',
  email: 'admin@shoomla.az',
  password: MOCK_PASSWORD,
};

const PLATFORM_COOKIE_KEY = 'shoomla.mock.platform-refresh';

export const platformRefreshCookie = {
  read(): string | null {
    return sessionStorage.getItem(PLATFORM_COOKIE_KEY);
  },
  set(adminId: string) {
    sessionStorage.setItem(PLATFORM_COOKIE_KEY, adminId);
  },
  clear() {
    sessionStorage.removeItem(PLATFORM_COOKIE_KEY);
  },
};

const dayOffsetIso = (daysOffset: number): string => {
  const d = new Date(Date.now() + daysOffset * 86_400_000);
  return d.toISOString();
};

const dayOffsetYmd = (daysOffset: number): string => dayOffsetIso(daysOffset).slice(0, 10);

export function daysUntil(ymd: string | null): number | null {
  if (!ymd) return null;
  const today = new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return null;
  const targetUtc = Date.UTC(y, m - 1, d);
  return Math.round((targetUtc - todayUtc) / 86_400_000);
}

export const todayYmd = () => dayOffsetYmd(0);

/** The latest value of `key` over the standing (not voided) records, null without one. */
function latestStanding(org: MockPlatformOrg, key: 'paidOn' | 'paidUntil'): string | null {
  let latest: string | null = null;
  for (const p of org.payments) {
    if (p.voidedAt === null && (latest === null || p[key] > latest)) latest = p[key];
  }
  return latest;
}

/**
 * BR-170 «Licence on the organisation»: `paidUntil` / `lastPaidOn` from the standing records, `daysLeft` to
 * `paidUntil`; no plan (Q733, LIC2b). `org.licence` stays only for the alerts until LIC2c.
 */
export function orgLicence(org: MockPlatformOrg) {
  const paidUntil = latestStanding(org, 'paidUntil');
  return {
    paidUntil,
    daysLeft: daysUntil(paidUntil),
    lastPaidOn: latestStanding(org, 'paidOn'),
  };
}

const seedPayment = (
  id: string,
  paidOn: string,
  paidUntil: string,
  amount: number,
  reference: string | null,
  voidReason: string | null = null,
): MockPayment => {
  const admin = { id: PLATFORM_ADMIN.id, name: PLATFORM_ADMIN.name };
  return {
    id,
    paidOn,
    amount,
    paidUntil,
    reference,
    createdAt: `${paidOn}T09:00:00.000Z`,
    createdBy: admin,
    voidedAt: voidReason === null ? null : `${paidOn}T15:00:00.000Z`,
    voidedBy: voidReason === null ? null : admin,
    voidReason,
  };
};

/**
 * A-27: org-1 pays on the first of each month (one this month whatever the date), 30 records to reach the pager, the
 * third one voided; the latest reaches 185 days ahead.
 */
function seedMonthlyPayments(): MockPayment[] {
  const now = new Date();
  return Array.from({ length: 30 }, (_, i) => {
    const paidOn = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))
      .toISOString()
      .slice(0, 10);
    return seedPayment(
      `pay-1-${String(i + 1).padStart(2, '0')}`,
      paidOn,
      dayOffsetYmd(185 - 30 * i),
      25_000,
      i % 3 === 0 ? `QBZ-${1000 + i}` : null,
      i === 2 ? 'Köçürmə bank tərəfindən geri qaytarıldı' : null,
    );
  });
}

/**
 * Crop codes are the backend's (BR-173: a product's system key, `OTHER` for the orchard's own). `WALNUT` stands for a
 * code the app does not know (a later system product), sent with the backend's name (BR-181).
 */
export const MOCK_CROP_NAMES: Record<string, string> = { WALNUT: 'Qoz' };

export function cropNamesOf(codes: readonly string[]): Record<string, string> {
  return Object.fromEntries(
    codes.flatMap((code) => {
      const name = MOCK_CROP_NAMES[code];
      return name === undefined ? [] : [[code, name] as const];
    }),
  );
}

export function orgActiveFarmCount(org: MockPlatformOrg): number {
  return org.farms.filter((f) => f.status === 'ACTIVE').length;
}

export function orgFigures(org: MockPlatformOrg) {
  let areaM2 = org.unplantedAreaM2;
  let plantedM2 = 0;
  let harvestGram = 0;
  let soldGram = 0;
  let salesAmount = 0;
  for (const row of org.byCrop) {
    areaM2 += row.areaM2;
    plantedM2 += row.plantedM2;
    harvestGram += row.harvestGram;
    soldGram += row.soldGram;
    salesAmount += row.salesAmount;
  }
  const plantedBp = areaM2 > 0 ? Math.round((plantedM2 * 10_000) / areaM2) : 0;
  const avgPricePerKgE4 = soldGram > 0 ? Math.round((salesAmount * 100_000) / soldGram) : null;
  return { areaM2, plantedM2, plantedBp, harvestGram, soldGram, salesAmount, avgPricePerKgE4 };
}

export type ComputedPlatformAlert = {
  kind:
    | 'SUSPENDED'
    | 'LICENCE_EXPIRED'
    | 'LICENCE_EXPIRING'
    | 'TRIAL_EXPIRED'
    | 'TRIAL_EXPIRING'
    | 'INACTIVE'
    | 'FARM_LIMIT_REACHED';
  tone: 'RED' | 'AMBER' | 'BLUE';
  days?: number;
  date?: string;
  reason?: string | null;
  activeFarms?: number;
  farmLimit?: number;
};

export function computeOrgAlerts(org: MockPlatformOrg): ComputedPlatformAlert[] {
  const alerts: ComputedPlatformAlert[] = [];
  if (org.status === 'SUSPENDED') {
    alerts.push({
      kind: 'SUSPENDED',
      tone: 'RED',
      reason: org.statusReason,
      date: org.statusChangedAt?.slice(0, 10),
    });
  }
  // A trial ends on its trialUntil (BR-168, LIC2b B-15); the licence kinds move to payments in LIC2c.
  const end = org.status === 'TRIAL' ? org.trialUntil : org.licence.expiresOn;
  const left = daysUntil(end);
  if (left !== null && end) {
    if (left < 0) {
      alerts.push({
        kind: org.status === 'TRIAL' ? 'TRIAL_EXPIRED' : 'LICENCE_EXPIRED',
        tone: 'RED',
        days: Math.abs(left),
        date: end,
      });
    } else if (left <= 30) {
      alerts.push({
        kind: org.status === 'TRIAL' ? 'TRIAL_EXPIRING' : 'LICENCE_EXPIRING',
        tone: 'AMBER',
        days: left,
        date: end,
      });
    }
  }
  if (org.status !== 'SUSPENDED') {
    const refIso = org.lastLoginAt ?? org.createdAt;
    const inactiveDays = Math.floor((Date.now() - Date.parse(refIso)) / 86_400_000);
    if (inactiveDays >= 14) {
      alerts.push({ kind: 'INACTIVE', tone: 'AMBER', days: inactiveDays });
    }
  }
  const activeFarms = orgActiveFarmCount(org);
  if (activeFarms >= org.farmLimit) {
    alerts.push({
      kind: 'FARM_LIMIT_REACHED',
      tone: 'BLUE',
      activeFarms,
      farmLimit: org.farmLimit,
    });
  }
  return alerts;
}

export function orgHealth(alerts: ComputedPlatformAlert[]): 'OK' | 'ATTENTION' | 'RISK' {
  if (alerts.some((a) => a.tone === 'RED')) return 'RISK';
  if (alerts.some((a) => a.tone === 'AMBER')) return 'ATTENTION';
  return 'OK';
}

function seedOrgs(): MockPlatformOrg[] {
  return [
    {
      id: 'org-1',
      name: 'Şəfa Bağları MMC',
      status: 'ACTIVE',
      statusReason: null,
      statusChangedAt: null,
      createdAt: '2025-03-14T08:00:00.000Z',
      owner: { id: 'u-owner', name: 'Elçin Şəfa', email: 'owner@shoomla.az' },
      phone: '+994 50 312 44 10',
      region: 'Quba',
      licence: { plan: 'PRO', startsOn: dayOffsetYmd(-180), expiresOn: dayOffsetYmd(185) },
      payments: seedMonthlyPayments(),
      trialUntil: null,
      farmLimit: 5,
      lastLoginAt: dayOffsetIso(-1),
      unplantedAreaM2: 40_000,
      farms: [
        {
          id: 'farm-quba',
          name: 'Quba Bağları',
          location: 'Quba',
          status: 'ACTIVE',
          crops: ['APPLE', 'PEAR'],
          parcelCount: 6,
          areaM2: 480_000,
        },
        {
          id: 'farm-qusar',
          name: 'Qusar Sahəsi',
          location: 'Qusar',
          status: 'ACTIVE',
          crops: ['APPLE', 'PEACH'],
          parcelCount: 4,
          areaM2: 320_000,
        },
      ],
      byCrop: [
        {
          crop: 'APPLE',
          areaM2: 520_000,
          plantedM2: 495_000,
          harvestGram: 410_000_000,
          soldGram: 380_000_000,
          salesAmount: 45_600_000,
          avgPricePerKgE4: 12_000,
        },
        {
          crop: 'PEAR',
          areaM2: 180_000,
          plantedM2: 170_000,
          harvestGram: 85_000_000,
          soldGram: 80_000_000,
          salesAmount: 24_000_000,
          avgPricePerKgE4: 30_000,
        },
        {
          crop: 'PEACH',
          areaM2: 100_000,
          plantedM2: 92_000,
          harvestGram: 62_000_000,
          soldGram: 55_000_000,
          salesAmount: 9_900_000,
          avgPricePerKgE4: 18_000,
        },
      ],
      users: [
        {
          id: 'u-owner',
          name: 'Elçin Şəfa',
          email: 'owner@shoomla.az',
          role: 'OWNER',
          active: true,
          invitePending: false,
          allFarms: true,
          farmIds: [],
          lastLoginAt: dayOffsetIso(-1),
        },
        {
          id: 'u-agro',
          name: 'Rəşad Aqronom',
          email: 'agro@shoomla.az',
          role: 'AGRONOMIST',
          active: true,
          invitePending: false,
          allFarms: false,
          farmIds: ['farm-quba'],
          lastLoginAt: dayOffsetIso(-2),
        },
      ],
      notes: [
        {
          id: 'pn-1',
          text: 'Mövsüm açılışında Qusar bağı üçün əlavə 2 kvartal əlavə olunacaq.',
          createdAt: dayOffsetIso(-12),
          platformAdminName: PLATFORM_ADMIN.name,
        },
      ],
      auditEntries: [
        {
          id: 'oa-1',
          at: dayOffsetIso(-1),
          actorName: 'Elçin Şəfa',
          actorType: 'USER',
          sourceModule: 'finance',
          operation: 'income_created',
          reason: null,
          diff: [{ field: 'amount', old: null, new: 1250000 }],
        },
      ],
    },
    {
      id: 'org-2',
      name: 'Xaçmaz Aqro',
      status: 'ACTIVE',
      statusReason: null,
      statusChangedAt: null,
      createdAt: '2025-05-02T10:00:00.000Z',
      owner: { id: 'u-org2-1', name: 'Tural Məmmədov', email: 'tural@xacmaz-aqro.az' },
      phone: '+994 55 410 22 08',
      region: 'Xaçmaz',
      licence: { plan: 'STANDARD', startsOn: dayOffsetYmd(-350), expiresOn: dayOffsetYmd(15) },
      // A-27: the latest +5 (PAYMENT_DUE); voiding it falls back to −25 (PAYMENT_OVERDUE).
      payments: [
        seedPayment('pay-2-02', dayOffsetYmd(-25), dayOffsetYmd(5), 18_000, 'QBZ-2211'),
        seedPayment('pay-2-01', dayOffsetYmd(-55), dayOffsetYmd(-25), 18_000, null),
      ],
      trialUntil: null,
      farmLimit: 2,
      lastLoginAt: dayOffsetIso(-3),
      unplantedAreaM2: 10_000,
      farms: [
        {
          id: 'farm-x1',
          name: 'Xudat Bağı',
          location: 'Xaçmaz',
          status: 'ACTIVE',
          crops: ['OTHER', 'GRAPE'],
          parcelCount: 5,
          areaM2: 390_000,
        },
        {
          id: 'farm-x2',
          name: 'Yalama Sahəsi',
          location: 'Xaçmaz',
          status: 'ACTIVE',
          crops: ['OTHER'],
          parcelCount: 3,
          areaM2: 210_000,
        },
      ],
      byCrop: [
        {
          crop: 'OTHER',
          areaM2: 440_000,
          plantedM2: 420_000,
          harvestGram: 120_000_000,
          soldGram: 110_000_000,
          salesAmount: 55_000_000,
          avgPricePerKgE4: 50_000,
        },
        {
          crop: 'GRAPE',
          areaM2: 160_000,
          plantedM2: 150_000,
          harvestGram: 140_000_000,
          soldGram: 125_000_000,
          salesAmount: 15_000_000,
          avgPricePerKgE4: 12_000,
        },
      ],
      users: [
        {
          id: 'u-org2-1',
          name: 'Tural Məmmədov',
          email: 'tural@xacmaz-aqro.az',
          role: 'OWNER',
          active: true,
          invitePending: false,
          allFarms: true,
          farmIds: [],
          lastLoginAt: dayOffsetIso(-3),
        },
      ],
      notes: [],
      auditEntries: [],
    },
    {
      id: 'org-3',
      name: 'Göyçay Nar Təsərrüfatı',
      status: 'TRIAL',
      statusReason: '30 günlük pilot dövrü',
      statusChangedAt: dayOffsetIso(-20),
      createdAt: dayOffsetIso(-20),
      owner: { id: 'u-org3-1', name: 'Nigar Əliyeva', email: 'nigar@goycaynar.az' },
      phone: '+994 70 215 90 11',
      region: 'Göyçay',
      licence: { plan: 'START', startsOn: dayOffsetYmd(-20), expiresOn: dayOffsetYmd(10) },
      payments: [],
      trialUntil: dayOffsetYmd(-2),
      farmLimit: 1,
      lastLoginAt: dayOffsetIso(-16),
      unplantedAreaM2: 0,
      farms: [
        {
          id: 'farm-g1',
          name: 'Mərkəzi Nar Bağı',
          location: 'Göyçay',
          status: 'ACTIVE',
          crops: ['POMEGRANATE'],
          parcelCount: 3,
          areaM2: 180_000,
        },
      ],
      byCrop: [
        {
          crop: 'POMEGRANATE',
          areaM2: 180_000,
          plantedM2: 175_000,
          harvestGram: 95_000_000,
          soldGram: 80_000_000,
          salesAmount: 14_400_000,
          avgPricePerKgE4: 18_000,
        },
      ],
      users: [
        {
          id: 'u-org3-1',
          name: 'Nigar Əliyeva',
          email: 'nigar@goycaynar.az',
          role: 'OWNER',
          active: true,
          invitePending: true,
          allFarms: true,
          farmIds: [],
          lastLoginAt: dayOffsetIso(-16),
        },
      ],
      notes: [],
      auditEntries: [],
    },
    {
      id: 'org-4',
      name: 'Zaqatala Qoz-Fındıq',
      status: 'SUSPENDED',
      statusReason: 'Ödəniş gecikməsi — müqavilə yenilənməyib',
      statusChangedAt: dayOffsetIso(-8),
      createdAt: '2024-11-10T09:00:00.000Z',
      owner: { id: 'u-org4-1', name: 'Kamran Həsənov', email: 'kamran@zaqatalaqoz.az' },
      phone: '+994 51 880 14 55',
      region: 'Zaqatala',
      licence: { plan: 'STANDARD', startsOn: dayOffsetYmd(-380), expiresOn: dayOffsetYmd(-15) },
      payments: [seedPayment('pay-4-01', dayOffsetYmd(-45), dayOffsetYmd(-15), 12_000, null)],
      trialUntil: null,
      farmLimit: 3,
      lastLoginAt: dayOffsetIso(-22),
      unplantedAreaM2: 0,
      farms: [
        {
          id: 'farm-z1',
          name: 'Zaqatala Şimal',
          location: 'Zaqatala',
          status: 'ACTIVE',
          crops: ['OTHER', 'WALNUT'],
          parcelCount: 4,
          areaM2: 260_000,
        },
      ],
      byCrop: [
        {
          crop: 'OTHER',
          areaM2: 160_000,
          plantedM2: 155_000,
          harvestGram: 42_000_000,
          soldGram: 40_000_000,
          salesAmount: 19_200_000,
          avgPricePerKgE4: 48_000,
        },
        {
          crop: 'WALNUT',
          areaM2: 100_000,
          plantedM2: 95_000,
          harvestGram: 18_000_000,
          soldGram: 15_000_000,
          salesAmount: 10_500_000,
          avgPricePerKgE4: 70_000,
        },
      ],
      users: [
        {
          id: 'u-org4-1',
          name: 'Kamran Həsənov',
          email: 'kamran@zaqatalaqoz.az',
          role: 'OWNER',
          active: true,
          invitePending: false,
          allFarms: true,
          farmIds: [],
          lastLoginAt: dayOffsetIso(-22),
        },
      ],
      notes: [
        {
          id: 'pn-2',
          text: 'Mühasibatlıqla əlaqə saxlanıldı, gələn həftə yeniləyəcəklər.',
          createdAt: dayOffsetIso(-5),
          platformAdminName: PLATFORM_ADMIN.name,
        },
      ],
      auditEntries: [],
    },
  ];
}

function seedSessions(): MockPlatformSession[] {
  const s1Start = dayOffsetIso(-4);
  const s1End = new Date(Date.parse(s1Start) + 22 * 60_000).toISOString();
  const s1Exp = new Date(Date.parse(s1Start) + 30 * 60_000).toISOString();
  const s1Max = new Date(Date.parse(s1Start) + 120 * 60_000).toISOString();

  const s2Start = dayOffsetIso(-2);
  const s2Exp = new Date(Date.parse(s2Start) + 30 * 60_000).toISOString();
  const s2Max = new Date(Date.parse(s2Start) + 120 * 60_000).toISOString();

  return [
    {
      sessionId: 'ps-hist-2',
      orgId: 'org-2',
      orgName: 'Xaçmaz Aqro',
      platformAdminId: PLATFORM_ADMIN.id,
      platformAdminName: PLATFORM_ADMIN.name,
      mode: 'B',
      reason: null,
      startedAt: s2Start,
      expiresAt: s2Exp,
      maxExpiresAt: s2Max,
      // Lapsed and closed at its expiry, journalled as `imp_expire` (seed row paud-2e).
      endedAt: s2Exp,
      extensionCount: 0,
    },
    {
      sessionId: 'ps-hist-1',
      orgId: 'org-1',
      orgName: 'Şəfa Bağları MMC',
      platformAdminId: PLATFORM_ADMIN.id,
      platformAdminName: PLATFORM_ADMIN.name,
      mode: 'A',
      reason: 'Yığım xətası araşdırılması',
      startedAt: s1Start,
      expiresAt: s1Exp,
      maxExpiresAt: s1Max,
      endedAt: s1End,
      extensionCount: 0,
    },
  ];
}

function seedAudit(): MockPlatformAuditRow[] {
  return [
    {
      id: 'paud-1',
      at: dayOffsetIso(-1),
      platformAdminId: PLATFORM_ADMIN.id,
      platformAdminName: PLATFORM_ADMIN.name,
      action: 'login',
      orgId: null,
      orgName: null,
      mode: null,
      sourceModule: 'platform',
      operation: 'login',
      sourceEntityId: null,
      reason: null,
      diff: [],
    },
    // The two seed sessions' last rows (P:1019 history = the journal's imp_* rows): ps-hist-2 lapsed after 30 min,
    // ps-hist-1 ended after 22 min (seedSessions).
    {
      id: 'paud-2e',
      at: new Date(Date.parse(dayOffsetIso(-2)) + 30 * 60_000).toISOString(),
      platformAdminId: PLATFORM_ADMIN.id,
      platformAdminName: PLATFORM_ADMIN.name,
      action: 'imp_expire',
      orgId: 'org-2',
      orgName: 'Xaçmaz Aqro',
      mode: 'B',
      sourceModule: 'platform',
      operation: 'imp_expire',
      sourceEntityId: 'ps-hist-2',
      reason: null,
      diff: [{ field: 'durationMinutes', old: null, new: 30 }],
    },
    {
      id: 'paud-2',
      at: dayOffsetIso(-2),
      platformAdminId: PLATFORM_ADMIN.id,
      platformAdminName: PLATFORM_ADMIN.name,
      action: 'imp_start',
      orgId: 'org-2',
      orgName: 'Xaçmaz Aqro',
      mode: 'B',
      sourceModule: 'platform',
      operation: 'imp_start',
      sourceEntityId: 'ps-hist-2',
      reason: null,
      diff: [],
    },
    {
      id: 'paud-3e',
      at: new Date(Date.parse(dayOffsetIso(-4)) + 22 * 60_000).toISOString(),
      platformAdminId: PLATFORM_ADMIN.id,
      platformAdminName: PLATFORM_ADMIN.name,
      action: 'imp_end',
      orgId: 'org-1',
      orgName: 'Şəfa Bağları MMC',
      mode: 'A',
      sourceModule: 'platform',
      operation: 'imp_end',
      sourceEntityId: 'ps-hist-1',
      reason: null,
      diff: [{ field: 'durationMinutes', old: null, new: 22 }],
    },
    {
      id: 'paud-3',
      at: dayOffsetIso(-4),
      platformAdminId: PLATFORM_ADMIN.id,
      platformAdminName: PLATFORM_ADMIN.name,
      action: 'imp_start',
      orgId: 'org-1',
      orgName: 'Şəfa Bağları MMC',
      mode: 'A',
      sourceModule: 'platform',
      operation: 'imp_start',
      sourceEntityId: 'ps-hist-1',
      reason: 'Yığım xətası araşdırılması',
      diff: [],
    },
    {
      id: 'paud-4',
      at: dayOffsetIso(-8),
      platformAdminId: PLATFORM_ADMIN.id,
      platformAdminName: PLATFORM_ADMIN.name,
      action: 'status',
      orgId: 'org-4',
      orgName: 'Zaqatala Qoz-Fındıq',
      mode: null,
      sourceModule: 'platform',
      operation: 'status',
      sourceEntityId: 'org-4',
      reason: 'Ödəniş gecikməsi — müqavilə yenilənməyib',
      diff: [{ field: 'status', old: 'ACTIVE', new: 'SUSPENDED' }],
    },
  ];
}

export type PlatformMockState = {
  tokens: Set<string>;
  /** Org-entry token -> sessionId (used by tenant /v1/auth/me in SA6). */
  entryTokens: Map<string, string>;
  orgs: MockPlatformOrg[];
  sessions: MockPlatformSession[];
  audit: MockPlatformAuditRow[];
  createdClientUuids: Map<string, string>;
  createdNoteUuids: Map<string, MockPlatformNote>;
  createdPaymentUuids: Map<string, MockPayment>;
};

function createInitialState(): PlatformMockState {
  return {
    tokens: new Set<string>(),
    entryTokens: new Map<string, string>(),
    orgs: seedOrgs(),
    sessions: seedSessions(),
    audit: seedAudit(),
    createdClientUuids: new Map<string, string>(),
    createdNoteUuids: new Map<string, MockPlatformNote>(),
    createdPaymentUuids: new Map<string, MockPayment>(),
  };
}

export const platformDb: PlatformMockState = createInitialState();

export function resetPlatform() {
  const fresh = createInitialState();
  platformDb.tokens = fresh.tokens;
  platformDb.entryTokens = fresh.entryTokens;
  platformDb.orgs = fresh.orgs;
  platformDb.sessions = fresh.sessions;
  platformDb.audit = fresh.audit;
  platformDb.createdClientUuids = fresh.createdClientUuids;
  platformDb.createdNoteUuids = fresh.createdNoteUuids;
  platformDb.createdPaymentUuids = fresh.createdPaymentUuids;
  platformRefreshCookie.clear();
}

/**
 * BR-184 / BR-163: a session's whole minutes, at least 1, up to its end or its expiry, whichever is first (P:773
 * `Math.max(1, Math.round(...))`): one rule for every end and expiry row.
 */
export const sessionMinutes = (s: {
  startedAt: string;
  expiresAt: string;
  endedAt: string | null;
}) =>
  Math.max(
    1,
    Math.round(
      (Math.min(Date.parse(s.endedAt ?? s.expiresAt), Date.parse(s.expiresAt)) -
        Date.parse(s.startedAt)) /
        60_000,
    ),
  );

/** BR-184: an extension's added minutes and the session's total (P:768). */
export const extensionDiff = (startedAt: string, fromMs: number, toMs: number) => [
  { field: 'extendedMinutes', old: null, new: Math.round((toMs - fromMs) / 60_000) },
  { field: 'totalMinutes', old: null, new: Math.round((toMs - Date.parse(startedAt)) / 60_000) },
];

/**
 * BR-163 (amended, gate SA-A G-2): a session left to lapse is closed at its expiry with an `imp_expire` journal row
 * «N dəq · vaxt doldu» (P:545, P:772-775), once. The mock does it on its next platform read.
 */
export function expireLapsedSessions(now = Date.now()) {
  for (const s of platformDb.sessions) {
    if (s.endedAt !== null || Date.parse(s.expiresAt) > now) continue;
    s.endedAt = s.expiresAt;
    const row: MockPlatformAuditRow = {
      id: `paud-${crypto.randomUUID()}`,
      at: s.expiresAt,
      platformAdminId: s.platformAdminId,
      platformAdminName: s.platformAdminName,
      action: 'imp_expire',
      orgId: s.orgId,
      orgName: s.orgName,
      mode: s.mode,
      sourceModule: 'platform',
      operation: 'imp_expire',
      sourceEntityId: s.sessionId,
      reason: null,
      diff: [{ field: 'durationMinutes', old: null, new: sessionMinutes(s) }],
    };
    // The journal is newest first: the row goes where its time falls.
    const at = platformDb.audit.findIndex((item) => item.at <= row.at);
    platformDb.audit.splice(at === -1 ? platformDb.audit.length : at, 0, row);
  }
}

export function getLivePlatformSession(): MockPlatformSession | null {
  expireLapsedSessions();
  const now = Date.now();
  return (
    platformDb.sessions.find((s) => s.endedAt === null && Date.parse(s.expiresAt) > now) ?? null
  );
}

export function addPlatformAudit(
  entry: Omit<MockPlatformAuditRow, 'id' | 'at' | 'platformAdminId' | 'platformAdminName'>,
) {
  platformDb.audit.unshift({
    id: `paud-${crypto.randomUUID()}`,
    at: new Date().toISOString(),
    platformAdminId: PLATFORM_ADMIN.id,
    platformAdminName: PLATFORM_ADMIN.name,
    ...entry,
  });
}
