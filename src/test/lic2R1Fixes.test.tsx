import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { platformApi } from '@/features/platform/api/platformApi';
import { usePlatformAuthStore } from '@/features/platform/store/usePlatformAuthStore';
import { MOCK_PASSWORD } from '@/mocks/fixtures';
import { platformDb } from '@/mocks/platform';
import { env } from '@/shared/config/env';
import { renderApp } from './renderApp';
import { server } from './server';

// LIC2 gate round 1 fixes (scripts/parity/gates/lic/R1-FIX-BRIEF.md; docs/inventory/gates/lic2-group.part-a/b/c.md):
// C-1, B-1, A-4, A-5, A-6, B-5, B-3.

vi.setConfig({ testTimeout: 40_000 });

const base = `${env.apiBaseUrl}/v1/platform`;
const pad = (n: number) => String(n).padStart(2, '0');
/** The local calendar day of `d` plus `offset` days, YYYY-MM-DD. */
function localDay(d: Date, offset = 0) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12);
  return `${String(x.getFullYear())}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

async function apiLogin() {
  const { accessToken } = await platformApi.login({
    email: 'admin@shoomla.az',
    password: MOCK_PASSWORD,
  });
  usePlatformAuthStore.getState().startSession(accessToken);
  return accessToken;
}

async function signIn(path: string) {
  const ctx = renderApp('/platform/login');
  await ctx.user.type(await screen.findByLabelText(/E-poçt/i), 'admin@shoomla.az');
  await ctx.user.type(screen.getByLabelText(/Şifrə/i), MOCK_PASSWORD);
  await ctx.user.click(screen.getByRole('button', { name: /Daxil ol/i }));
  await screen.findByText('Elçin Rəhimov');
  await ctx.router.navigate(path);
  return ctx;
}

async function openLicenceTab(orgId: string) {
  const ctx = await signIn(`/platform/customers/${orgId}`);
  await ctx.user.click(await screen.findByRole('tab', { name: 'Lisenziya' }));
  await screen.findByRole('heading', { name: 'Ödənişlər' });
  return ctx;
}

// The test zone's local 00:30 (east of UTC) or 23:30 (west), where the UTC date is another day than the local one.
const offset = new Date().getTimezoneOffset();
const nightTime = () => {
  const now = new Date();
  return offset < 0
    ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 30)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 30);
};

describe.skipIf(offset === 0)('C-1: the mock «today» is the local calendar day', () => {
  let night: Date;
  beforeEach(async () => {
    await apiLogin();
    night = nightTime();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(night);
    expect(night.toISOString().slice(0, 10)).not.toBe(localDay(night));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('paidOn = local today is accepted', async () => {
    const row = await platformApi.recordPayment('org-2', {
      clientUuid: crypto.randomUUID(),
      paidOn: localDay(night),
      amount: 18_000,
      paidUntil: localDay(night, 30),
      reference: null,
    });
    expect(row.paidOn).toBe(localDay(night));
  });

  test('trialUntil = local yesterday is refused 422', async () => {
    const err = (await platformApi
      .updateStatus('org-1', {
        status: 'TRIAL',
        reason: 'Pilot başlayır',
        trialUntil: localDay(night, -1),
      })
      .catch((e: unknown) => e)) as { status?: number; rule?: string };
    expect({ status: err.status, rule: err.rule }).toEqual({
      status: 422,
      rule: 'platform-trial-until-past',
    });
  });

  test('org alert days are counted by the local day', async () => {
    const org = platformDb.orgs.find((o) => o.id === 'org-2')!;
    for (const p of org.payments) if (p.voidedAt === null) p.paidUntil = localDay(night, 4);
    const alerts = (await platformApi.organization('org-2')).alerts;
    expect(alerts).toContainEqual(
      expect.objectContaining({ kind: 'PAYMENT_DUE', days: 4, date: localDay(night, 4) }),
    );
  });
});

describe('B-1 / B-5: the «Lisenziya» page', () => {
  test('B-1: row buttons «Ödəniş» / «Limit» are 44 high on every pointer', async () => {
    await signIn('/platform/licences');
    const pay = await screen.findAllByRole('button', { name: 'Ödəniş' });
    const limit = screen.getAllByRole('button', { name: 'Limit' });
    for (const b of [...pay, ...limit]) expect(b).toHaveClass('min-h-11');
  });

  test('B-5: no rows and no filter: plain empty text, no pager', async () => {
    server.use(
      http.get(`${base}/organizations`, () =>
        HttpResponse.json({
          data: [],
          meta: {
            page: 1,
            limit: 25,
            total: 0,
            totalCapped: false,
            statusCounts: { all: 0, active: 0, trial: 0, suspended: 0, attention: 0 },
            cropNames: {},
          },
        }),
      ),
    );
    await signIn('/platform/licences');
    expect(await screen.findByText('Hələ müştəri yoxdur.')).toBeInTheDocument();
    expect(screen.queryByText('Süzgəcə uyğun müştəri yoxdur.')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Növbəti/ })).not.toBeInTheDocument();
  });
});

describe('A-4 / A-5 / A-6: the profile «Lisenziya» tab', () => {
  test('A-4: the void confirm is the 540 frame with 44 px buttons, reason kept', async () => {
    const { user } = await openLicenceTab('org-2');
    const list = await screen.findByTestId('lic-payments');
    await user.click(
      within(within(list).getAllByRole('listitem')[0]!).getByRole('button', { name: 'Ləğv et' }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Ödənişi ləğv et' });
    expect(dialog.className).toContain('max-w-[540px]');
    expect(dialog.className).not.toContain('880px');
    expect(within(dialog).getByRole('button', { name: 'Ləğv et' })).toHaveClass('min-h-11');
    expect(within(dialog).getByRole('button', { name: 'İmtina' })).toHaveClass('min-h-11');
    expect(within(dialog).getByLabelText(/Səbəb/)).toBeInTheDocument();
  });

  test('A-5: farm limit stepper − / + 44 px, not below the active farms, typing kept', async () => {
    const { user } = await openLicenceTab('org-1');
    await user.click(screen.getByRole('button', { name: 'Limiti dəyiş' }));
    const dialog = await screen.findByRole('dialog', { name: 'Bağ limiti' });
    const input = within(dialog).getByRole('spinbutton');
    const dec = within(dialog).getByRole('button', { name: 'Limiti azalt' });
    const inc = within(dialog).getByRole('button', { name: 'Limiti artır' });
    expect(dec).toHaveClass('size-11');
    expect(inc).toHaveClass('size-11');
    expect(input).toHaveValue(5);
    await user.click(inc);
    expect(input).toHaveValue(6);
    for (let i = 0; i < 4; i += 1) await user.click(dec);
    // org-1 has 2 active farms (R-51): the stepper stops there.
    expect(input).toHaveValue(2);
    expect(dec).toBeDisabled();
    await user.clear(input);
    await user.type(input, '7');
    expect(input).toHaveValue(7);
    expect(dec).toBeEnabled();
  });

  test('A-6: «Ödəniş qeyd et» and «Limiti dəyiş» wrap together, apart from the heading', async () => {
    await openLicenceTab('org-1');
    const record = screen.getByRole('button', { name: 'Ödəniş qeyd et' });
    const limit = screen.getByRole('button', { name: 'Limiti dəyiş' });
    const heading = screen.getByRole('heading', { name: 'Ödənişlər' });
    expect(record.parentElement).toBe(limit.parentElement);
    expect(record.parentElement).not.toBe(heading.parentElement);
  });
});

describe('B-3: customers CSV (BR-165)', () => {
  test('list order of the sort sent, status words, whole manat', async () => {
    const token = await apiLogin();
    const list = await platformApi.organizations({ sort: 'paidUntil', page: 1, limit: 100 });
    const res = await fetch(`${base}/exports?kind=organizations&sort=paidUntil`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const [, ...lines] = ((await res.json()) as { data: { content: string } }).data.content
      .replace('﻿', '')
      .split('\r\n');
    const cells = lines.map((l) => l.slice(1, -1).split('";"'));
    expect(cells.map((c) => c[0])).toEqual(list.items.map((o) => o.name));
    for (const [i, o] of list.items.entries()) {
      expect(cells[i]![1]).toBe(
        { ACTIVE: 'Aktiv', TRIAL: 'Sınaq', SUSPENDED: 'Dondurulub' }[o.status],
      );
      expect(cells[i]![9]).toBe(String(Math.round(o.salesAmount / 100))); // LIC3: BR-165 column set
    }
  });
});
