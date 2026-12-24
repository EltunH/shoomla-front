import { QueryClient } from '@tanstack/react-query';
import {
  invalidateLicenceReads,
  platformApi,
  platformKeys,
} from '@/features/platform/api/platformApi';
import { usePlatformAuthStore } from '@/features/platform/store/usePlatformAuthStore';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';

// LIC2a1 (docs/inventory/drafts/lic2-licence-payments.md rows A-1 .. A-5, A-26, A-27; DOC3 BR-169, BR-170): the
// licence by payment records, read and written through the platform API against the mock.

const ymd = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000 - new Date().getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
const firstOfMonth = () => `${ymd(0).slice(0, 7)}-01`;

let uuidSeq = 0;
const uuid = () => `lic2a1-${++uuidSeq}-${Date.now()}`;

beforeEach(async () => {
  const { accessToken } = await platformApi.login({
    email: 'admin@shoomla.az',
    password: MOCK_PASSWORD,
  });
  usePlatformAuthStore.getState().startSession(accessToken);
});

describe('LIC2a1 licence on the organisation (A-1, A-2, A-26, A-27)', () => {
  test('org-1: paidUntil / lastPaidOn / daysLeft derived from the standing records; no plan (LIC2b)', async () => {
    const org = await platformApi.organization('org-1');
    expect(org.licence.paidUntil).toBe(ymd(185));
    expect(org.licence.daysLeft).toBe(185);
    expect(org.licence.lastPaidOn).toBe(firstOfMonth());
    expect(org.licence).not.toHaveProperty('plan'); // LIC2b: no plan (Q733)
    expect(org.trialUntil).toBeNull();
  });

  test('org-2 latest +5, org-4 −15, org-3 TRIAL without records with trialUntil −2', async () => {
    expect((await platformApi.organization('org-2')).licence.daysLeft).toBe(5);
    expect((await platformApi.organization('org-4')).licence.daysLeft).toBe(-15);
    const trial = await platformApi.organization('org-3');
    expect(trial.licence).toMatchObject({ paidUntil: null, daysLeft: null, lastPaidOn: null });
    expect(trial.trialUntil).toBe(ymd(-2));
  });

  test('the list row carries the same licence and trialUntil (BR-171)', async () => {
    const { items } = await platformApi.organizations({ limit: 100 });
    const org2 = items.find((o) => o.id === 'org-2');
    expect(org2?.licence.paidUntil).toBe(ymd(5));
    expect(items.find((o) => o.id === 'org-3')?.trialUntil).toBe(ymd(-2));
  });

  test('a customer made with «Yeni müştəri» has no record: all null', async () => {
    const made = await platformApi.createOrganization({
      clientUuid: uuid(),
      name: 'Təzə Bağ MMC',
      owner: { name: 'Təzə Sahib', email: 'teze@bag.az' },
    });
    const org = await platformApi.organization(made.organization.id);
    expect(org.licence).toMatchObject({ paidUntil: null, daysLeft: null, lastPaidOn: null });
    expect(org.trialUntil).toBeNull();
  });
});

describe('LIC2a1 payments list (A-3)', () => {
  test('org-1: 30 records, pages of 25, newest paidOn first, voided rows included', async () => {
    const first = await platformApi.payments('org-1', { page: 1, limit: 25 });
    expect(first.items).toHaveLength(25);
    expect(first.meta.total).toBe(30);
    expect(first.items[0]?.paidOn).toBe(firstOfMonth());
    const dates = first.items.map((p) => p.paidOn);
    expect([...dates].sort().reverse()).toEqual(dates);
    const second = await platformApi.payments('org-1', { page: 2, limit: 25 });
    expect(second.items).toHaveLength(5);
    const voided = [...first.items, ...second.items].filter((p) => p.voidedAt !== null);
    expect(voided).toHaveLength(1);
    expect(voided[0]?.voidedBy?.name).toBeTruthy();
    expect(voided[0]?.voidReason).toBeTruthy();
    expect(first.items[0]?.createdBy.name).toBeTruthy();
  });

  test('payments of an unknown organisation: 404', async () => {
    await expect(platformApi.payments('org-x', { page: 1, limit: 25 })).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('LIC2a1 record a payment (A-4, BR-170)', () => {
  const body = (over: Record<string, unknown> = {}) => ({
    clientUuid: uuid(),
    paidOn: ymd(0),
    amount: 25050,
    paidUntil: ymd(40),
    reference: 'QBZ-77',
    ...over,
  });

  test.each([
    ['amount', { amount: 0 }, 'platform-payment-amount'],
    ['amount', { amount: 12.5 }, 'platform-payment-amount'],
    ['paidOn', { paidOn: ymd(1) }, 'platform-payment-paid-on'],
    ['paidUntil', { paidOn: ymd(-3), paidUntil: ymd(-4) }, 'platform-payment-paid-until'],
  ])('422 on %s %j', async (field, over, rule) => {
    await expect(
      platformApi.recordPayment(
        'org-2',
        body(over) as Parameters<typeof platformApi.recordPayment>[1],
      ),
    ).rejects.toMatchObject({ status: 422, rule, details: { field } });
  });

  test('422 on a reference over 100 characters', async () => {
    await expect(
      platformApi.recordPayment('org-2', body({ reference: 'x'.repeat(101) }) as never),
    ).rejects.toMatchObject({ status: 422, details: { field: 'reference' } });
  });

  test('201 row; paidUntil / lastPaidOn move; blank reference stored as null; journals written', async () => {
    const auditBefore = platformDb.audit.length;
    const row = await platformApi.recordPayment('org-2', body({ reference: '   ' }));
    expect(row).toMatchObject({
      amount: 25050,
      paidOn: ymd(0),
      paidUntil: ymd(40),
      reference: null,
    });
    expect(row.voidedAt).toBeNull();
    const org = await platformApi.organization('org-2');
    expect(org.licence).toMatchObject({ paidUntil: ymd(40), lastPaidOn: ymd(0), daysLeft: 40 });
    expect(platformDb.audit).toHaveLength(auditBefore + 1);
    const lic = platformDb.audit[0];
    expect(lic).toMatchObject({ action: 'lic', orgId: 'org-2', reason: null });
    expect(lic?.diff).toEqual(
      expect.arrayContaining([
        { field: 'paidUntil', old: ymd(5), new: ymd(40) },
        { field: 'amount', old: null, new: 25050 },
        { field: 'reference', old: null, new: null },
      ]),
    );
    // Q741 b: no organisation row for a payment.
    const own = platformDb.orgs.find((o) => o.id === 'org-2')?.auditEntries ?? [];
    expect(own.map((e) => e.operation)).not.toContain('organization_payment_recorded');
  });

  test('a repeated clientUuid returns the first row and records nothing twice', async () => {
    const same = body();
    const a = await platformApi.recordPayment('org-2', same);
    const b = await platformApi.recordPayment('org-2', same);
    expect(b.id).toBe(a.id);
    const list = await platformApi.payments('org-2', { page: 1, limit: 25 });
    expect(list.meta.total).toBe(3);
  });
});

describe('LIC2a1 void a payment (A-4, BR-170 «Void»)', () => {
  test('void the latest: paidUntil back to the previous record, row marked, second void 409', async () => {
    const { items } = await platformApi.payments('org-2', { page: 1, limit: 25 });
    const latest = items[0];
    expect(latest?.paidUntil).toBe(ymd(5));
    const voided = await platformApi.voidPayment('org-2', latest!.id, {
      reason: '  Səhv məbləğ yazılıb ',
    });
    expect(voided).toMatchObject({ id: latest!.id, voidReason: 'Səhv məbləğ yazılıb' });
    expect(voided.voidedAt).not.toBeNull();
    const org = await platformApi.organization('org-2');
    expect(org.licence).toMatchObject({ paidUntil: ymd(-25), daysLeft: -25 });
    const after = await platformApi.payments('org-2', { page: 1, limit: 25 });
    expect(after.meta.total).toBe(2);
    expect(platformDb.audit[0]).toMatchObject({ action: 'lic', reason: 'Səhv məbləğ yazılıb' });
    const own = platformDb.orgs.find((o) => o.id === 'org-2')?.auditEntries ?? [];
    expect(own.map((e) => e.operation)).not.toContain('organization_payment_voided'); // Q741 b
    await expect(
      platformApi.voidPayment('org-2', latest!.id, { reason: 'İkinci dəfə ləğv' }),
    ).rejects.toMatchObject({ status: 409, rule: 'platform-payment-voided' });
  });

  test.each([['    a'], ['abcd'], ['x'.repeat(501)]])(
    'reason %j: 422 platform-reason',
    async (reason) => {
      const { items } = await platformApi.payments('org-2', { page: 1, limit: 25 });
      await expect(
        platformApi.voidPayment('org-2', items[0]!.id, { reason }),
      ).rejects.toMatchObject({
        status: 422,
        rule: 'platform-reason',
        details: { field: 'reason' },
      });
    },
  );

  test('an unknown organisation / payment pair: 404', async () => {
    const { items } = await platformApi.payments('org-2', { page: 1, limit: 25 });
    await expect(
      platformApi.voidPayment('org-1', items[0]!.id, { reason: 'Başqa müştərinin ödənişi' }),
    ).rejects.toMatchObject({ status: 404 });
  });
});

describe('LIC2a1 farm limit (A-4, BR-169)', () => {
  test('no reason: 422 platform-reason; below active farms: 422 R-51 with activeFarms', async () => {
    await expect(
      platformApi.updateFarmLimit('org-1', { farmLimit: 6, reason: 'abc' }),
    ).rejects.toMatchObject({ status: 422, rule: 'platform-reason' });
    await expect(
      platformApi.updateFarmLimit('org-1', { farmLimit: 1, reason: 'Bağ sayı azalır' }),
    ).rejects.toMatchObject({ status: 422, rule: 'R-51', details: { activeFarms: 2 } });
  });

  test('5 → 6 with a reason: saved, journalled with the reason', async () => {
    const res = await platformApi.updateFarmLimit('org-1', {
      farmLimit: 6,
      reason: 'Əlavə bağ istəyir',
    });
    expect(res).toMatchObject({ id: 'org-1', farmLimit: 6 });
    expect((await platformApi.organization('org-1')).farmLimit).toBe(6);
    expect(platformDb.audit[0]).toMatchObject({
      action: 'lic',
      reason: 'Əlavə bağ istəyir',
      diff: [{ field: 'farmLimit', old: 5, new: 6 }],
    });
    expect(platformDb.orgs.find((o) => o.id === 'org-1')?.auditEntries[0]).toMatchObject({
      reason: 'Əlavə bağ istəyir',
    });
  });
});

describe('LIC2a1 reads refreshed after a licence write (A-5)', () => {
  test('invalidateLicenceReads invalidates every read the write changes', async () => {
    const client = new QueryClient();
    const spy = vi.spyOn(client, 'invalidateQueries');
    await invalidateLicenceReads(client, 'org-2');
    const keys = spy.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([
        platformKeys.organization('org-2'),
        ['platform', 'organizations'],
        platformKeys.statistics,
        ['platform', 'alerts'],
        ['platform', 'audit'],
        platformKeys.orgAudit('org-2'),
        platformKeys.payments('org-2'),
      ]),
    );
  });
});
