import { screen } from '@testing-library/react';
import { platformApi } from '@/features/platform/api/platformApi';
import { platformAlertKindSchema } from '@/features/platform/schemas';
import { usePlatformAuthStore } from '@/features/platform/store/usePlatformAuthStore';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';
import { renderApp } from './renderApp';

// LIC2c1 (docs/inventory/drafts/lic2-licence-payments.md rows C-1 .. C-4, C-9; behaviour c1 .. c7; DOC3 BR-172,
// BR-183; words Q748 a): the payment alert kinds replace the licence expiry kinds.

const ymd = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000 - new Date().getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
const dmy = (offset: number) => ymd(offset).split('-').reverse().join('.');

const org = (id: string) => platformDb.orgs.find((o) => o.id === id)!;

/** Every standing record of `id` now ends on `offset` days from today. */
function paidUntil(id: string, offset: number) {
  for (const p of org(id).payments) if (p.voidedAt === null) p.paidUntil = ymd(offset);
}

const kinds = async (id: string) => (await platformApi.organization(id)).alerts;

async function apiLogin() {
  const { accessToken } = await platformApi.login({
    email: 'admin@shoomla.az',
    password: MOCK_PASSWORD,
  });
  usePlatformAuthStore.getState().startSession(accessToken);
}

describe('LIC2c1 schema (C-1)', () => {
  test('payment kinds replace the licence kinds', () => {
    expect(platformAlertKindSchema.options).toEqual([
      'SUSPENDED',
      'PAYMENT_OVERDUE',
      'PAYMENT_DUE',
      'NO_PAYMENT',
      'TRIAL_EXPIRED',
      'TRIAL_EXPIRING',
      'INACTIVE',
      'FARM_LIMIT_REACHED',
    ]);
  });
});

describe('LIC2c1 mock alerts (C-9, BR-172)', () => {
  beforeEach(apiLogin);

  test('c1 org-2 paidUntil +5: PAYMENT_DUE amber 5 days and the limit', async () => {
    const alerts = await kinds('org-2');
    expect(alerts).toContainEqual(
      expect.objectContaining({ kind: 'PAYMENT_DUE', tone: 'AMBER', days: 5, date: ymd(5) }),
    );
    expect(alerts.map((a) => a.kind)).toContain('FARM_LIMIT_REACHED');
  });

  test('c2 paidUntil today: PAYMENT_DUE 0 days', async () => {
    paidUntil('org-2', 0);
    expect(await kinds('org-2')).toContainEqual(
      expect.objectContaining({ kind: 'PAYMENT_DUE', days: 0, date: ymd(0) }),
    );
  });

  test('c3 paidUntil +8: no payment alert (7-day window, Q736 b)', async () => {
    paidUntil('org-2', 8);
    const names = (await kinds('org-2')).map((a) => a.kind);
    expect(names).not.toContain('PAYMENT_DUE');
    expect(names).not.toContain('PAYMENT_OVERDUE');
  });

  test('c4 org-4 SUSPENDED −15: SUSPENDED and PAYMENT_OVERDUE red 15 days; INACTIVE with no status condition', async () => {
    const alerts = await kinds('org-4');
    expect(alerts.map((a) => a.kind)).toEqual(
      expect.arrayContaining(['SUSPENDED', 'PAYMENT_OVERDUE', 'INACTIVE']),
    );
    expect(alerts).toContainEqual(
      expect.objectContaining({ kind: 'PAYMENT_OVERDUE', tone: 'RED', days: 15, date: ymd(-15) }),
    );
  });

  test('c5 a new ACTIVE customer without a record: NO_PAYMENT amber, no days / date', async () => {
    const { organization: made } = await platformApi.createOrganization({
      clientUuid: `lic2c1-${Date.now()}`,
      name: 'Təzə Bağ MMC',
      owner: { name: 'Təzə Sahib', email: 'teze2c1@bag.az' },
    });
    const alerts = await kinds(made.id);
    const noPayment = alerts.find((a) => a.kind === 'NO_PAYMENT');
    expect(noPayment).toMatchObject({ tone: 'AMBER' });
    expect(noPayment?.days).toBeUndefined();
    expect(noPayment?.date).toBeUndefined();
  });

  test('c6 the same customer in TRIAL or SUSPENDED: no NO_PAYMENT', async () => {
    const { organization: made } = await platformApi.createOrganization({
      clientUuid: `lic2c1-b-${Date.now()}`,
      name: 'Sınaq Bağ MMC',
      owner: { name: 'Sınaq Sahib', email: 'sinaq2c1@bag.az' },
    });
    org(made.id).status = 'TRIAL';
    org(made.id).trialUntil = ymd(30);
    expect((await kinds(made.id)).map((a) => a.kind)).not.toContain('NO_PAYMENT');
    org(made.id).status = 'SUSPENDED';
    org(made.id).trialUntil = null;
    expect((await kinds(made.id)).map((a) => a.kind)).not.toContain('NO_PAYMENT');
  });

  test('c7 org-3 TRIAL −2: TRIAL_EXPIRED red 2 days, no payment kind', async () => {
    const alerts = await kinds('org-3');
    expect(alerts).toContainEqual(
      expect.objectContaining({ kind: 'TRIAL_EXPIRED', tone: 'RED', days: 2, date: ymd(-2) }),
    );
    for (const k of ['PAYMENT_OVERDUE', 'PAYMENT_DUE', 'NO_PAYMENT']) {
      expect(alerts.map((a) => a.kind)).not.toContain(k);
    }
  });

  test('trial window 0 .. 7: +7 TRIAL_EXPIRING, +8 none', async () => {
    org('org-3').trialUntil = ymd(7);
    expect(await kinds('org-3')).toContainEqual(
      expect.objectContaining({ kind: 'TRIAL_EXPIRING', tone: 'AMBER', days: 7 }),
    );
    org('org-3').trialUntil = ymd(8);
    expect((await kinds('org-3')).map((a) => a.kind)).not.toContain('TRIAL_EXPIRING');
  });

  test('INACTIVE: none when lastLoginAt is null, even with an old createdAt', async () => {
    org('org-1').lastLoginAt = null;
    org('org-1').createdAt = new Date(Date.now() - 400 * 86_400_000).toISOString();
    expect((await kinds('org-1')).map((a) => a.kind)).not.toContain('INACTIVE');
  });

  test('statistics dueSoon / overdue count the alert kinds (BR-183)', async () => {
    const stats = await platformApi.statistics();
    const { items } = await platformApi.organizations({ limit: 100 });
    const count = (names: string[]) =>
      items.filter((o) => o.alerts.some((a) => names.includes(a.kind))).length;
    expect(stats.dueSoonCount).toBe(count(['PAYMENT_DUE', 'TRIAL_EXPIRING']));
    expect(stats.overdueCount).toBe(count(['PAYMENT_OVERDUE', 'TRIAL_EXPIRED']));
    expect([stats.dueSoonCount, stats.overdueCount]).toEqual([1, 2]);
  });
});

async function openProfile(orgId: string) {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  await ctx.router.navigate(`/platform/customers/${orgId}`);
  await screen.findByRole('tablist');
}

const alertBox = (title: string) =>
  screen.getByText(title, { selector: 'strong' }).closest('div') as HTMLElement;

describe('LIC2c1 profile words (C-2 .. C-4, Q748 a)', () => {
  test('C-3 org-2: amber «Ödəniş yaxınlaşır · 5 gün qalıb · date»', async () => {
    await openProfile('org-2');
    const box = alertBox('Ödəniş yaxınlaşır');
    expect(box.textContent).toBe(`Ödəniş yaxınlaşır · 5 gün qalıb · ${dmy(5)}`);
    expect(box).toHaveClass('bg-amber-50');
  });

  test('C-2 org-4: red «Ödəniş gecikib · 15 gün keçib · date»', async () => {
    await openProfile('org-4');
    const box = alertBox('Ödəniş gecikib');
    expect(box.textContent).toBe(`Ödəniş gecikib · 15 gün keçib · ${dmy(-15)}`);
    expect(box).toHaveClass('bg-red-50');
  });

  test('C-4 ACTIVE without a record: «Ödəniş qeydi yoxdur · aktiv hesab, köçürmə qeyd olunmayıb»', async () => {
    org('org-1').payments = [];
    await openProfile('org-1');
    const box = alertBox('Ödəniş qeydi yoxdur');
    expect(box.textContent).toBe('Ödəniş qeydi yoxdur · aktiv hesab, köçürmə qeyd olunmayıb');
    expect(box).toHaveClass('bg-amber-50');
  });
});
