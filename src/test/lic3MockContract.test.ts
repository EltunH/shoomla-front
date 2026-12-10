import { platformApi } from '@/features/platform/api/platformApi';
import { usePlatformAuthStore } from '@/features/platform/store/usePlatformAuthStore';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';

// LIC3 (task_plan.md Phase LIC; docs/backend/DOC3-review-2026-12-11.md L-15): the platform mock follows DOC3
// BR-165, BR-166, BR-168, BR-170, so a test that reads the mock catches a contract break.

const ymd = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000 - new Date().getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
const dmy = (value: string) => value.split('-').reverse().join('.');
/** TextDecoder drops the UTF-8 BOM by default. */
const textOf = (content: ArrayBuffer) => new TextDecoder().decode(content);

let seq = 0;
const uuid = () => `lic3-${++seq}-${Date.now()}`;

beforeEach(async () => {
  const { accessToken } = await platformApi.login({
    email: 'admin@shoomla.az',
    password: MOCK_PASSWORD,
  });
  usePlatformAuthStore.getState().startSession(accessToken);
});

const orgOf = (id: string) => platformDb.orgs.find((o) => o.id === id)!;
const lastTenantRow = () => db.auditLog[db.auditLog.length - 1];

describe('L-15 (a) BR-166 / BR-170: a payment journals its own id as the entity', () => {
  test('record: platform row and organisation row carry sourceEntityId = payment.id', async () => {
    const row = await platformApi.recordPayment('org-2', {
      clientUuid: uuid(),
      paidOn: ymd(0),
      amount: 1000,
      paidUntil: ymd(30),
      reference: null,
    });
    expect(platformDb.audit[0]).toMatchObject({ action: 'lic', sourceEntityId: row.id });
    expect(lastTenantRow()).toMatchObject({
      operation: 'organization_payment_recorded',
      sourceEntityId: row.id,
      sourceModule: 'platform',
      actorKind: 'PLATFORM',
      farmId: null,
    });
  });

  test('void: sourceEntityId = payment.id; the farm limit keeps org.id', async () => {
    const row = await platformApi.recordPayment('org-2', {
      clientUuid: uuid(),
      paidOn: ymd(0),
      amount: 1000,
      paidUntil: ymd(30),
      reference: null,
    });
    await platformApi.voidPayment('org-2', row.id, { reason: 'Səhv yazılıb' });
    expect(platformDb.audit[0]).toMatchObject({
      operation: 'organization_payment_voided',
      sourceEntityId: row.id,
    });
    expect(lastTenantRow()).toMatchObject({ sourceEntityId: row.id });
    await platformApi.updateFarmLimit('org-2', {
      farmLimit: orgOf('org-2').farmLimit + 1,
      reason: 'Yeni bağ açılır',
    });
    expect(platformDb.audit[0]).toMatchObject({
      operation: 'organization_farm_limit_changed',
      sourceEntityId: 'org-2',
    });
  });

  test('second void: 409 STALE_UPDATE, rule platform-payment-voided (BR-170, L-12)', async () => {
    const row = await platformApi.recordPayment('org-2', {
      clientUuid: uuid(),
      paidOn: ymd(0),
      amount: 1000,
      paidUntil: ymd(30),
      reference: null,
    });
    await platformApi.voidPayment('org-2', row.id, { reason: 'Səhv yazılıb' });
    await expect(
      platformApi.voidPayment('org-2', row.id, { reason: 'Yenə ləğv' }),
    ).rejects.toMatchObject({ status: 409, code: 'STALE_UPDATE', rule: 'platform-payment-voided' });
  });

  test('reference over 100: 422 rule platform-payment-reference (BR-170, L-6)', async () => {
    await expect(
      platformApi.recordPayment('org-2', {
        clientUuid: uuid(),
        paidOn: ymd(0),
        amount: 1000,
        paidUntil: ymd(30),
        reference: 'x'.repeat(101),
      }),
    ).rejects.toMatchObject({
      status: 422,
      rule: 'platform-payment-reference',
      details: { field: 'reference' },
    });
  });
});

describe('L-15 (b) BR-168 «Audit»: a status change also writes the organisation row', () => {
  test('organization_status_changed in the customer journal with reason and diff', async () => {
    const tenantBefore = db.auditLog.length;
    await platformApi.updateStatus('org-2', { status: 'SUSPENDED', reason: 'Ödəniş gecikir' });
    expect(db.auditLog).toHaveLength(tenantBefore + 1);
    expect(lastTenantRow()).toMatchObject({
      operation: 'organization_status_changed',
      sourceModule: 'platform',
      actorKind: 'PLATFORM',
      farmId: null,
      sourceEntityId: 'org-2',
      reason: 'Ödəniş gecikir',
      diff: [{ field: 'status', old: 'ACTIVE', new: 'SUSPENDED' }],
    });
    expect(orgOf('org-2').auditEntries[0]).toMatchObject({
      operation: 'organization_status_changed',
      actorType: 'PLATFORM',
      reason: 'Ödəniş gecikir',
    });
    expect(platformDb.audit[0]).toMatchObject({ action: 'status', sourceEntityId: 'org-2' });
  });

  test('same status again writes nothing', async () => {
    const tenantBefore = db.auditLog.length;
    await platformApi.updateStatus('org-2', { status: 'ACTIVE', reason: 'Heç nə dəyişmir' });
    expect(db.auditLog).toHaveLength(tenantBefore);
  });
});

describe('L-15 (c) BR-168 «Reason»: trimmed 5 .. 500', () => {
  test('501 characters: 422 platform-reason on reason; 500 passes', async () => {
    await expect(
      platformApi.updateStatus('org-2', { status: 'SUSPENDED', reason: 'x'.repeat(501) }),
    ).rejects.toMatchObject({ status: 422, rule: 'platform-reason', details: { field: 'reason' } });
    const done = await platformApi.updateStatus('org-2', {
      status: 'SUSPENDED',
      reason: ` ${'y'.repeat(500)} `,
    });
    expect(done.statusReason).toBe('y'.repeat(500));
  });
});

describe('L-15 (d) BR-165 exports', () => {
  test('organizations: file name, columns, TRIAL writes «Sınaq: DD.MM.YYYY»', async () => {
    const file = await platformApi.exportCsv('organizations', { sort: 'name' });
    expect(file.fileName).toBe('shoomla-musteriler.csv');
    const lines = textOf(file.content).split('\r\n');
    expect(lines[0]).toBe(
      'Ad,Status,Sahib,E-poçt,Rayon,Məhsullar,Sahə ha,Əkilmiş ha,Yığım t,Satış AZN,Ödənilib (tarixə qədər),Bağ,Limit,Son aktivlik',
    );
    const trial = lines.find((l) => l.startsWith(`"${orgOf('org-3').name}"`));
    expect(trial).toContain(`"Sınaq: ${dmy(ymd(-2))}"`);
    const paid = lines.find((l) => l.startsWith(`"${orgOf('org-1').name}"`));
    expect(paid).toContain(`"${dmy(ymd(185))}"`);
    expect(paid).toMatch(/"\d{2}\.\d{2}\.\d{4}"$/); // Son aktivlik, date only
  });

  test('platform-audit: file name, Tarix DD.MM.YYYY HH:mm, Əməliyyat in words', async () => {
    const file = await platformApi.exportCsv('platform-audit', { action: 'login' });
    expect(file.fileName).toBe('shoomla-platforma-auditi.csv');
    const lines = textOf(file.content).split('\r\n');
    expect(lines[0]).toBe('Tarix,Admin,Əməliyyat,Müştəri,Rejim,Detal,Səbəb');
    expect(lines[1]).toMatch(/^"\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}","[^"]+","Panelə giriş",/);
  });
});

describe('L-15 (e) contractDrift lists the platform routes openapi.json lacks', () => {
  test.each([
    'POST /v1/platform/auth/refresh',
    'POST /v1/platform/auth/logout',
    'GET /v1/platform/session',
    'GET /v1/platform/statistics',
    'GET /v1/platform/alerts',
    'GET /v1/platform/exports',
    'GET /v1/platform/organizations/{orgId}',
    'PATCH /v1/platform/organizations/{orgId}',
    'GET /v1/platform/organizations/{orgId}/payments',
    'POST /v1/platform/organizations/{orgId}/payments',
    'POST /v1/platform/organizations/{orgId}/payments/{paymentId}/void',
    'GET /v1/platform/organizations/{orgId}/notes',
    'POST /v1/platform/organizations/{orgId}/notes',
  ])('%s', (op) => {
    expect(contractDrift.find((e) => e.op === op && e.kind === 'route')).toBeTruthy();
  });
});
