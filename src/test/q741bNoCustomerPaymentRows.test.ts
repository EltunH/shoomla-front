import i18n from 'i18next';
import { FIELD_KEYS } from '@/features/audit/change';
import { platformApi } from '@/features/platform/api/platformApi';
import { usePlatformAuthStore } from '@/features/platform/store/usePlatformAuthStore';
import { db } from '@/mocks/db';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';

// Q741 b (owner 2026-12-11, MORNING_QUESTIONS.md Q741 «Cavab: b»): a payment record and its void are written only to
// the platform journal, never to the customer organisation's own journal (`/audit`, the organisation row of BR-170).

const ymd = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000 - new Date().getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);

const PAYMENT_OPS = ['organization_payment_recorded', 'organization_payment_voided'];

beforeEach(async () => {
  const { accessToken } = await platformApi.login({
    email: 'admin@shoomla.az',
    password: MOCK_PASSWORD,
  });
  usePlatformAuthStore.getState().startSession(accessToken);
});

describe('Q741 b: payment rows only in the platform journal', () => {
  test('record + void on org-1: no payment row in the tenant journal or the organisation rows; both lic rows', async () => {
    const tenantBefore = db.auditLog.length;
    const org = platformDb.orgs.find((o) => o.id === 'org-1')!;
    const ownBefore = org.auditEntries.length;
    const payment = await platformApi.recordPayment('org-1', {
      clientUuid: `q741b-${String(Date.now())}`,
      paidOn: ymd(0),
      amount: 25050,
      paidUntil: ymd(400),
      reference: 'PT-741',
    });
    await platformApi.voidPayment('org-1', payment.id, { reason: 'Səhv məbləğ yazılıb' });

    expect(db.auditLog).toHaveLength(tenantBefore);
    expect(db.auditLog.filter((r) => PAYMENT_OPS.includes(r.operation))).toEqual([]);
    expect(org.auditEntries).toHaveLength(ownBefore);
    expect(platformDb.audit.slice(0, 2)).toMatchObject([
      { action: 'lic', operation: 'organization_payment_voided', sourceEntityId: payment.id },
      { action: 'lic', operation: 'organization_payment_recorded', sourceEntityId: payment.id },
    ]);
  });

  test.each([['az'], ['en']])('%s: the customer journal has no payment field words', (lng) => {
    for (const field of ['paidUntil', 'reference']) {
      expect(FIELD_KEYS as readonly string[]).not.toContain(field);
      expect(i18n.exists(`audit.fields.${field}`, { lng })).toBe(false);
    }
  });
});
