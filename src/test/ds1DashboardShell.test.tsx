import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { USERS } from '@/mocks/fixtures';
import { apiError, ok } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// Slice DS1 (docs/inventory/drafts/ds1-shell-hero.md, behaviour table B1-1 .. B1-18): the İdarə paneli page head, the
// «İxrac» drawer, the three hero cards of `GET /v1/dashboard/summary` (backend figures, formatted only), roles and the
// view guard toast (owner Q664 a).

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
const BAXIS = 'baxis@shoomla.az';
const OPERATOR = 'operator@shoomla.az';
const AQRONOM = 'aqronom@shoomla.az';
const YENI = 'yeni@shoomla.az';
const TESKILAT = 'teskilat@shoomla.az';
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');

type Summary = { cash: number; expected: number; profit: number; year: number | null };

/** What the mock backend answers this user for this scope (the figures the cards must show, formatted). */
async function mockSummary(email: string, farmId: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}/dashboard/summary?farmId=${farmId}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return ((await response.json()) as { data: Summary }).data;
}

/** A full summary DTO with the given hero figures. */
const summaryOf = (hero: Partial<Summary>) => ({
  cash: 0,
  cashByFarm: [],
  receivable: {
    total: 0,
    parties: 0,
    ofWhichNisye: 0,
    employeeAdvances: 0,
    crewAdvances: 0,
    interFarm: 0,
    grandTotal: 0,
  },
  payable: {
    total: 0,
    parties: 0,
    employees: 0,
    wages: 0,
    noParty: 0,
    interFarm: 0,
    grandTotal: 0,
  },
  expected: 0,
  year: 2026,
  income: 0,
  expense: 0,
  profit: 0,
  capexAllYears: 0,
  lossYear: { count: 0, value: 0, trees: 0 },
  ...hero,
});
const serveSummary = (hero: Partial<Summary>) =>
  server.use(http.get(`${v1}/dashboard/summary`, () => ok(summaryOf(hero))));

function open(email = SAHIB, selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(MODULE_PATHS.dashboard);
}
const card = (label: string) => screen.findByRole('link', { name: new RegExp(`^${label}`) });
const valueOf = (link: HTMLElement) => link.querySelector('[data-value]')!;

describe('DS1 page head and roles', () => {
  test('B1-1: the Sahib lands on / and sees «İdarə paneli», with no sub since LT2 (DS1-2, DS1-3, DS1-4, LT2-5)', async () => {
    const { router } = open();
    expect(
      await screen.findByRole('heading', { name: t('shell.nav.dashboard') }),
    ).toBeInTheDocument();
    await card('Əldə olan pul');
    // LT2 (owner 2026-12-20): the page sub «Təşkilat üzrə ümumi göstəricilər» is removed.
    expect(screen.queryByText('Təşkilat üzrə ümumi göstəricilər')).toBeNull();
    expect(router.state.location.pathname).toBe('/');
  });

  test('B1-2: the Mühasib and the Viewer land on / with the hero, no read-only banner (DS1-3, DS1-7, DS1-19)', async () => {
    for (const email of [MUHASIB, BAXIS]) {
      const { router } = open(email);
      expect(await card('Əldə olan pul')).toBeInTheDocument();
      expect(router.state.location.pathname).toBe('/');
      expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull();
      router.dispose();
      cleanup();
    }
  });

  test('B1-3, B1-4: Operator and Aqronom have no nav item; / sends them on with the guard toast (DS1-19, DS1-20, Q664 a)', async () => {
    for (const [email, landing] of [
      [OPERATOR, MODULE_PATHS.fieldWork],
      [AQRONOM, MODULE_PATHS.orchards],
    ] as const) {
      const { router } = open(email);
      await waitFor(() => expect(router.state.location.pathname).toBe(landing));
      expect(await screen.findByText('Bu modul rolunuza açıq deyil.')).toBeInTheDocument();
      const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
      expect(within(nav).queryByRole('link', { name: t('shell.nav.dashboard') })).toBeNull();
      router.dispose();
      cleanup();
    }
  });
});

describe('DS1 «İxrac» drawer', () => {
  test('B1-5, B1-7: «İxrac» opens «Hesabat ixracı» on fin with the farm hint; Escape closes it untouched (owner Q717 a, OB9a), «Ləğv et» closes (DS1-5, DS1-8, DS1-10)', async () => {
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'İxrac' }));
    const drawer = await screen.findByRole('dialog', { name: 'Hesabat ixracı' });
    expect(within(drawer).getByRole('combobox')).toHaveValue('fin');
    const farm = USERS.find((item) => item.email === SAHIB)!.farms.find(
      (item) => item.id === 'f1',
    )!;
    expect(
      await within(drawer).findByText(
        new RegExp(t('exports.farmScope', { farm: farm.name }).replace(/[()]/g, '\\$&')),
      ),
    ).toBeInTheDocument();
    fireEvent.keyDown(drawer, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(await screen.findByRole('button', { name: 'İxrac' }));
    const again = await screen.findByRole('dialog', { name: 'Hesabat ixracı' });
    fireEvent.click(within(again).getByRole('button', { name: t('exports.cancel') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  test('B1-6: under «Bütün bağlar» the hint names every farm and the count reads farmId=all', async () => {
    const previews = recordRequests('GET', '/v1/exports/');
    open(TESKILAT, ALL_FARMS);
    fireEvent.click(await screen.findByRole('button', { name: 'İxrac' }));
    const drawer = await screen.findByRole('dialog', { name: 'Hesabat ixracı' });
    expect(await within(drawer).findByText(new RegExp(t('exports.allFarms')))).toBeInTheDocument();
    await waitFor(() => expect(previews.some((url) => url.includes('farmId=all'))).toBe(true));
  });
});

describe('DS1 hero cards', () => {
  test('B1-12, B1-13: three cards, labels, subs in each card «i» (LT2-6) and the backend figures formatted (DS1-12, DS1-14, DS1-16)', async () => {
    const figures = await mockSummary(SAHIB, 'f1');
    const view = open();
    const h1 = await card('Əldə olan pul');
    const h2 = await card('Olacaq pul');
    const h3 = await card(`Mənfəət — ${figures.year}`);
    // LT2 (owner 2026-12-20): each sub left the card link and sits in the «i» beside it.
    for (const [link, sub] of [
      [h1, 'indi kassada real'],
      [h2, 'əldə + alacaq − verəcək · hamısı yığılandan sonra'],
      [h3, 'gəlir − xərc · təsdiqlənmiş'],
    ] as const) {
      expect(plain(link.textContent)).not.toContain(sub);
      await view.user.click(
        within(link.parentElement!).getByRole('button', { name: t('common.explain') }),
      );
      expect(plain((await screen.findByRole('dialog')).textContent)).toContain(sub);
      await view.user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
    await waitFor(() =>
      expect(plain(valueOf(h1).textContent)).toBe(plain(formatMoney(figures.cash))),
    );
    expect(plain(valueOf(h2).textContent)).toBe(plain(formatMoney(figures.expected)));
    expect(plain(valueOf(h3).textContent)).toBe(plain(formatMoney(figures.profit)));
  });

  test('DS1-13: «Olacaq pul» is the backend `expected` as given, never a frontend sum', async () => {
    serveSummary({ cash: 10_000, expected: 99_900 });
    open();
    const h2 = await card('Olacaq pul');
    await waitFor(() => expect(plain(valueOf(h2).textContent)).toBe(plain(formatMoney(99_900))));
  });

  test('B1-12, B1-13: H1 / H2 green card at ≥ 0, white with a red value below 0; H3 never green; decimals (DS1-15)', async () => {
    serveSummary({ cash: 0, expected: -7_685_900, profit: -846_950 });
    open();
    const h1 = await card('Əldə olan pul');
    await waitFor(() => expect(plain(valueOf(h1).textContent)).toBe(plain(formatMoney(0))));
    const h2 = await card('Olacaq pul');
    const h3 = await card('Mənfəət');
    expect(h1).toHaveClass('bg-brand-50');
    expect(valueOf(h1)).toHaveClass('text-brand-700');
    expect(h2).not.toHaveClass('bg-brand-50');
    expect(valueOf(h2)).toHaveClass('text-danger');
    expect(plain(valueOf(h2).textContent)).toBe('−76 859 ₼');
    expect(plain(valueOf(h3).textContent)).toBe('−8 469,50 ₼');
    expect(valueOf(h3)).toHaveClass('text-danger');
    expect(h3).not.toHaveClass('bg-brand-50');
  });

  test('DS1-15: a profit ≥ 0 keeps the H3 card white with a green value', async () => {
    serveSummary({ profit: 1_000 });
    open();
    const h3 = await card('Mənfəət');
    await waitFor(() => expect(plain(valueOf(h3).textContent)).toBe(plain(formatMoney(1_000))));
    expect(h3).not.toHaveClass('bg-brand-50');
    expect(valueOf(h3)).toHaveClass('text-brand-700');
  });

  test('app only: a null year (no farm) shows «Mənfəət» without the year', async () => {
    serveSummary({ year: null });
    open();
    const h3 = await card('Mənfəət');
    expect(plain(h3.textContent)).not.toContain('—');
  });

  test('B1-8 .. B1-10, B1-17: the cards are links in Tab order: H1, H2 → Kassa, H3 → Gəlir (DS1-17, DS1-18)', async () => {
    const { router } = open();
    const h1 = await card('Əldə olan pul');
    const links = screen.getAllByRole('link').filter((link) => link.closest('main'));
    const h2 = await card('Olacaq pul');
    const h3 = await card('Mənfəət');
    expect(links.indexOf(h1)).toBeLessThan(links.indexOf(h2));
    expect(links.indexOf(h2)).toBeLessThan(links.indexOf(h3));
    expect(h1).toHaveAttribute('href', '/finance?tab=cash');
    expect(h2).toHaveAttribute('href', '/finance?tab=cash');
    expect(h3).toHaveAttribute('href', '/finance');
    fireEvent.click(h2);
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.finance));
    expect(router.state.location.search).toBe('?tab=cash');
  });

  test('B1-14: «Bütün bağlar» reads the summary with farmId=all and shows its figures', async () => {
    const requests = recordRequests('GET', '/v1/dashboard/summary');
    const figures = await mockSummary(TESKILAT, 'all');
    open(TESKILAT, ALL_FARMS);
    const h1 = await card('Əldə olan pul');
    await waitFor(() =>
      expect(plain(valueOf(h1).textContent)).toBe(plain(formatMoney(figures.cash))),
    );
    expect(requests.some((url) => new URL(url).searchParams.get('farmId') === 'all')).toBe(true);
  });

  test('B1-11: the empty orchard shows «0 ₼» on every card, H1 / H2 green (DS1-22)', async () => {
    open(YENI, 'f3');
    const h1 = await card('Əldə olan pul');
    await waitFor(() => expect(plain(valueOf(h1).textContent)).toBe('0 ₼'));
    const h2 = await card('Olacaq pul');
    const h3 = await card('Mənfəət');
    expect(plain(valueOf(h2).textContent)).toBe('0 ₼');
    expect(plain(valueOf(h3).textContent)).toBe('0 ₼');
    expect(h1).toHaveClass('bg-brand-50');
    expect(h2).toHaveClass('bg-brand-50');
  });

  test('B1-15: a failed summary read shows the error in the hero row with a retry; the head stays', async () => {
    let fail = true;
    server.use(
      http.get(`${v1}/dashboard/summary`, () =>
        fail ? apiError(500, 'INTERNAL', 'boom') : ok(summaryOf({ cash: 12_300 })),
      ),
    );
    open();
    // The DS3 block row reads the same summary and shows its own error below (B3-11): the hero's is the first.
    const alert = (await screen.findAllByRole('alert'))[0]!;
    expect(screen.getByRole('button', { name: 'İxrac' })).toBeInTheDocument();
    fail = false;
    fireEvent.click(within(alert).getByRole('button', { name: t('common.actions.retry') }));
    const h1 = await card('Əldə olan pul');
    await waitFor(() => expect(plain(valueOf(h1).textContent)).toBe(plain(formatMoney(12_300))));
  });

  test('app only: coming back to / reads the summary again (figures from other modules’ writes)', async () => {
    const requests = recordRequests('GET', '/v1/dashboard/summary');
    const { router } = open();
    await card('Əldə olan pul');
    await waitFor(() => expect(requests).toHaveLength(1));
    await router.navigate(MODULE_PATHS.finance);
    await screen.findByRole('heading', { name: t('shell.nav.finance') });
    await router.navigate(MODULE_PATHS.dashboard);
    await waitFor(() => expect(requests.length).toBeGreaterThanOrEqual(2));
  });
});
