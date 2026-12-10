import i18n from 'i18next';
import { changeLine, detailParts, moduleLabel, operationBadge } from '@/features/audit';
import type { AuditEntry } from '@/features/audit/schemas';
import { platformApi } from '@/features/platform/api/platformApi';
import {
  formatPlatformAuditDetail,
  formatPlatformAuditDetailWithReason,
} from '@/features/platform/lib/platformFormat';
import type { PlatformAuditRow } from '@/features/platform/schemas';
import { usePlatformAuthStore } from '@/features/platform/store/usePlatformAuthStore';
import { db } from '@/mocks/db';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { formatMoney } from '@/shared/lib/format';

// LIC2c3 (docs/inventory/drafts/lic2-licence-payments.md rows C-12 .. C-15, B-24; behaviour c13, c18 .. c22; Q741 a,
// Q748 a, BR-166, BR-168, BR-170 «Journal»): the journal words of a payment, a void, a farm limit and a trial date, on
// the platform journal and in the customer's own journal, and the mock writes of both.

const t = i18n.t.bind(i18n);
const MONEY = formatMoney(25050); // «250,50 ₼» with the app's no-break space

let seq = 0;
function row(over: Partial<PlatformAuditRow>): PlatformAuditRow {
  seq += 1;
  return {
    id: `pa-lic2c3-${String(seq)}`,
    at: '2026-12-10T10:00:00.000Z',
    action: 'lic',
    orgId: 'org-1',
    orgName: 'Şəfa Bağları MMC',
    platformAdminId: 'pa-1',
    platformAdminName: 'Elçin Rəhimov',
    mode: null,
    sourceModule: 'platform',
    operation: null,
    sourceEntityId: 'org-1',
    reason: null,
    diff: [],
    ...over,
  };
}

const paymentDiff = (reference: string | null) => [
  { field: 'paidUntil', old: '2027-01-10', new: '2027-02-10' },
  { field: 'amount', old: null, new: 25050 },
  { field: 'reference', old: null, new: reference },
];

describe('LIC2c3 platform journal «Detal» (C-12, c18, c19)', () => {
  test('a payment: «Ödəniş 250,50 ₼ · ödənilib: old → new · qəbz: …»', () => {
    const recorded = row({
      operation: 'organization_payment_recorded',
      diff: paymentDiff('PT-123'),
    });
    expect(formatPlatformAuditDetail(recorded, t)).toBe(
      `Ödəniş ${MONEY} · ödənilib: 10.01.2027 → 10.02.2027 · qəbz: PT-123`,
    );
  });

  test('a payment with no reference and no earlier record: no «qəbz», «—» before the arrow', () => {
    const first = row({
      operation: 'organization_payment_recorded',
      diff: [
        { field: 'paidUntil', old: null, new: '2027-02-10' },
        { field: 'amount', old: null, new: 25050 },
        { field: 'reference', old: null, new: null },
      ],
    });
    expect(formatPlatformAuditDetail(first, t)).toBe(`Ödəniş ${MONEY} · ödənilib: — → 10.02.2027`);
  });

  test('a void: «Ödəniş ləğv edildi …» and the reason last', () => {
    const voided = row({
      operation: 'organization_payment_voided',
      reason: 'Səhv məbləğ yazılıb',
      diff: [
        { field: 'paidUntil', old: '2027-02-10', new: '2027-01-10' },
        { field: 'amount', old: null, new: 25050 },
        { field: 'reference', old: null, new: 'PT-123' },
      ],
    });
    expect(formatPlatformAuditDetailWithReason(voided, t)).toBe(
      `Ödəniş ləğv edildi ${MONEY} · ödənilib: 10.02.2027 → 10.01.2027 · qəbz: PT-123 · səbəb: Səhv məbləğ yazılıb`,
    );
  });

  test('a farm limit: «limit 5 → 6 · səbəb: …»', () => {
    const limit = row({
      operation: 'organization_farm_limit_changed',
      reason: 'Yeni bağ alıblar',
      diff: [{ field: 'farmLimit', old: 5, new: 6 }],
    });
    expect(formatPlatformAuditDetailWithReason(limit, t)).toBe(
      'limit 5 → 6 · səbəb: Yeni bağ alıblar',
    );
  });

  test('English words exist (no raw keys)', () => {
    const en = i18n.getFixedT('en');
    const text = formatPlatformAuditDetail(
      row({ operation: 'organization_payment_voided', diff: paymentDiff('PT-1') }),
      en,
    );
    expect(text).not.toMatch(/platform\.|Ödəniş/);
    expect(text).toContain('PT-1');
  });
});

describe('LIC2c3 status row with a trial date (C-13, c13)', () => {
  test('«Aktiv → Sınaq · sınaq: — → 20.12.2026»', () => {
    const status = row({
      action: 'status',
      operation: 'status',
      diff: [
        { field: 'status', old: 'ACTIVE', new: 'TRIAL' },
        { field: 'trialUntil', old: null, new: '2026-12-20' },
      ],
    });
    expect(formatPlatformAuditDetail(status, t)).toBe('Aktiv → Sınaq · sınaq: — → 20.12.2026');
  });

  test('a trial extension (TRIAL -> TRIAL) has only the date part', () => {
    const extend = row({
      action: 'status',
      operation: 'status',
      diff: [{ field: 'trialUntil', old: '2026-12-20', new: '2026-12-30' }],
    });
    expect(formatPlatformAuditDetail(extend, t)).toBe('sınaq: 20.12.2026 → 30.12.2026');
  });
});

describe('LIC2c3 plan leftovers removed (B-24)', () => {
  test('an old row with plan / startsOn / expiresOn: those parts are skipped, the limit stays', () => {
    const old = row({
      diff: [
        { field: 'plan', old: 'START', new: 'PRO' },
        { field: 'farmLimit', old: 2, new: 3 },
        { field: 'startsOn', old: null, new: '2026-01-01' },
        { field: 'expiresOn', old: '2026-12-31', new: '2027-12-31' },
      ],
    });
    expect(formatPlatformAuditDetail(old, t)).toBe('limit 2 → 3');
  });

  test.each([['az'], ['en']])('%s: no plan words, no plan / date audit labels', (lng) => {
    expect(i18n.exists('platform.plan.START', { lng })).toBe(false);
    for (const field of ['plan', 'startsOn', 'expiresOn']) {
      expect(i18n.exists(`platform.audit.detail.fields.${field}`, { lng })).toBe(false);
    }
  });
});

const customerRow = (operation: string, reason: string | null): AuditEntry => ({
  id: `a-${operation}`,
  occurredAt: '2026-12-10T10:00:00.000Z',
  actorKind: 'PLATFORM',
  actorId: null,
  actorName: 'Shoomla dəstək (Elçin Rəhimov)',
  actorRole: null,
  farmId: null,
  sourceModule: 'platform',
  sourceEntityId: 'org-1',
  operation,
  diff: paymentDiff('PT-123'),
  reason,
  docNo: null,
  errorCode: null,
  rule: null,
});

describe("LIC2c3 the customer's own journal (C-14, c21)", () => {
  test('a payment row: «Shoomla dəstək · yazıldı», paid-until, amount in ₼, receipt', () => {
    const entry = customerRow('organization_payment_recorded', null);
    expect(moduleLabel(entry.sourceModule, t)).toBe('Shoomla dəstək');
    expect(operationBadge(entry.operation, t)).toEqual({ label: 'yazıldı', tone: 'grey' });
    expect(changeLine(entry, t, [])).toBe(
      `Ödənilib (tarixə qədər): 10.01.2027 → 10.02.2027 · Məbləğ: — → ${MONEY} · Qəbz №: — → PT-123`,
    );
    expect(detailParts(entry, t, [])).toEqual([
      { key: 'Ödənilib (tarixə qədər)', value: '10.01.2027 → 10.02.2027' },
      { key: 'Məbləğ', value: MONEY },
      { key: 'Qəbz №', value: 'PT-123' },
    ]);
  });

  test('a void row: «ləğv edildi» red, the reason as «Səbəb»', () => {
    const entry = customerRow('organization_payment_voided', 'Səhv məbləğ yazılıb');
    expect(operationBadge(entry.operation, t)).toEqual({ label: 'ləğv edildi', tone: 'red' });
    expect(detailParts(entry, t, []).at(-1)).toEqual({
      key: 'Səbəb',
      value: 'Səhv məbləğ yazılıb',
    });
  });

  test('English field words', () => {
    const en = i18n.getFixedT('en');
    const keys = detailParts(customerRow('organization_payment_recorded', null), en, []).map(
      (p) => p.key,
    );
    expect(keys).not.toContain('paidUntil');
    expect(keys).not.toContain('reference');
  });
});

describe('LIC2c3 mock writes (C-15)', () => {
  beforeEach(async () => {
    const { accessToken } = await platformApi.login({
      email: 'admin@shoomla.az',
      password: MOCK_PASSWORD,
    });
    usePlatformAuthStore.getState().startSession(accessToken);
  });

  const today = () =>
    new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  const later = (days: number) =>
    new Date(Date.now() + days * 86_400_000 - new Date().getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, 10);

  test('a record and a void on org-1 write the tenant org-main journal, actor PLATFORM', async () => {
    const before = db.auditLog.length;
    const payment = await platformApi.recordPayment('org-1', {
      clientUuid: `lic2c3-${String(Date.now())}`,
      paidOn: today(),
      amount: 25050,
      paidUntil: later(400),
      reference: 'PT-123',
    });
    expect(db.auditLog).toHaveLength(before + 1);
    expect(db.auditLog.at(-1)).toMatchObject({
      orgId: 'org-main',
      actorKind: 'PLATFORM',
      sourceModule: 'platform',
      operation: 'organization_payment_recorded',
      farmId: null,
      reason: null,
    });
    expect(db.auditLog.at(-1)?.diff).toEqual(
      expect.arrayContaining([{ field: 'reference', old: null, new: 'PT-123' }]),
    );
    await platformApi.voidPayment('org-1', payment.id, { reason: 'Səhv məbləğ yazılıb' });
    expect(db.auditLog.at(-1)).toMatchObject({
      orgId: 'org-main',
      operation: 'organization_payment_voided',
      reason: 'Səhv məbləğ yazılıb',
    });
  });

  test('another customer keeps its own id; the platform journal search finds the detail words', async () => {
    await platformApi.recordPayment('org-2', {
      clientUuid: `lic2c3-b-${String(Date.now())}`,
      paidOn: today(),
      amount: 25050,
      paidUntil: later(300),
      reference: 'PT-777',
    });
    expect(db.auditLog.at(-1)).toMatchObject({
      orgId: 'org-2',
      operation: 'organization_payment_recorded',
    });
    const found = await platformApi.audit({ q: 'qəbz: PT-777' });
    expect(found.items.map((r) => r.operation)).toContain('organization_payment_recorded');
  });
});
