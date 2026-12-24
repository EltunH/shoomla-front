import { cleanup, screen, waitFor, within } from '@testing-library/react';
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

// Slice DS3 (docs/inventory/drafts/ds3-debts-year-cards.md, behaviour table B3-1 .. B3-13): «Borclar» (B1 «Alacaq», B2
// «Verəcək») and the four year cards from `GET /v1/dashboard/summary` alone (BS2 A4: the card value is `grandTotal`, the
// bağlararası line `interFarm`; Q665 c's second read is gone); every figure the backend's, formatted only.
// LT2 (owner 2026-12-20, LT2-12 / LT2-13): the kənar / bağlararası lines and the year-card subs moved into each card's
// «i» (a popover, role dialog); the year cards have short labels «Xərc» / «Sərmayə» / «Ziyan».

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const BAXIS = 'baxis@shoomla.az';
const YENI = 'yeni@shoomla.az';
const TESKILAT = 'teskilat@shoomla.az';
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');
const money = (value: number) => plain(formatMoney(value));

type Side = { total: number; interFarm: number; grandTotal: number };
type Summary = {
  receivable: Side & { parties: number; ofWhichNisye: number; employeeAdvances: number };
  payable: Side & { parties: number; employees: number; wages: number };
  year: number | null;
  income: number;
  expense: number;
  capexAllYears: number;
  initialInvestment: number;
  capexTotal: number;
  lossYear: { count: number; value: number; trees: number };
};
type Patch = Partial<Omit<Summary, 'receivable' | 'payable'>> & {
  receivable?: Partial<Summary['receivable']>;
  payable?: Partial<Summary['payable']>;
};

/** A full summary DTO with the given parts. */
const summaryOf = (patch: Patch) => ({
  cash: 0,
  cashByFarm: [],
  expected: 0,
  year: 2026,
  income: 0,
  expense: 0,
  profit: 0,
  capexAllYears: 0,
  initialInvestment: 0,
  capexTotal: 0,
  lossYear: { count: 0, value: 0, trees: 0 },
  ...patch,
  receivable: {
    total: 0,
    parties: 0,
    ofWhichNisye: 0,
    employeeAdvances: 0,
    crewAdvances: 0,
    interFarm: 0,
    grandTotal: 0,
    ...patch.receivable,
  },
  payable: {
    total: 0,
    parties: 0,
    employees: 0,
    wages: 0,
    noParty: 0,
    interFarm: 0,
    grandTotal: 0,
    ...patch.payable,
  },
});
const serveSummary = (patch: Patch) =>
  server.use(http.get(`${v1}/dashboard/summary`, () => ok(summaryOf(patch))));
/** What the mock backend answers this user on a route (the figures the cards must show). */
async function mockRead<T>(email: string, path: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return ((await response.json()) as { data: T }).data;
}

function open(email = SAHIB, selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(MODULE_PATHS.dashboard);
}
const debts = () => screen.findByRole('region', { name: 'Borclar' });
const years = () => screen.findByRole('region', { name: 'Gəlir–xərc · Sərmayə · Ziyan' });
const card = async (region: () => Promise<HTMLElement>, label: string) =>
  within(await region()).findByRole('link', { name: new RegExp(`^${label}`) });
const valueOf = (link: HTMLElement) => plain(link.querySelector('[data-value]')?.textContent);
type View = ReturnType<typeof open>;
/** Opens the «i» beside the card link (LT2) and returns its popover. */
async function openTip(view: View, link: HTMLElement) {
  await view.user.click(
    within(link.parentElement!).getByRole('button', { name: t('common.explain') }),
  );
  return screen.findByRole('dialog');
}
async function closeTip(view: View) {
  await view.user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}
/** The year card's sub, now the text of its «i» (LT2-13); the card itself has no [data-sub]. */
async function subOf(view: View, link: HTMLElement) {
  expect(link.querySelector('[data-sub]')).toBeNull();
  const text = plain((await openTip(view, link)).textContent);
  await closeTip(view);
  return text;
}
/** Each line of a debt card's «i» as «key | value» (pass the popover; LT2-12). */
const linesOf = (tip: HTMLElement) =>
  [...tip.querySelectorAll('[data-line]')].map(
    (line) =>
      `${plain(line.querySelector('[data-key]')?.textContent)} | ${plain(line.querySelector('[data-amount]')?.textContent)}`,
  );
const barOf = (link: HTMLElement) =>
  [...link.querySelectorAll<HTMLElement>('[data-seg]')].map((seg) => seg.style.width);

const KENAR_IN = (nisye: string) => `kənar tərəflər · o cüml. nisyə ${nisye}`;
const KENAR_OUT = 'kənar tərəflər — təchizatçı, işçi/briqada, müştəri avansı';
const INTER = 'bağlararası — öz bizneslərin';

describe('DS3 «Borclar»', () => {
  test('B3-1: B1 «Alacaq» / B2 «Verəcək» labels, the backend totals and their colours (DS3-4, DS3-5, DS3-9)', async () => {
    serveSummary({
      receivable: { total: 603_000, interFarm: 648_500, grandTotal: 1_251_500 },
      payable: { total: 9_455_900, interFarm: 0, grandTotal: 9_455_900 },
    });
    open();
    const b1 = await card(debts, 'Alacaq');
    await waitFor(() => expect(valueOf(b1)).toBe(money(1_251_500)));
    expect(b1.querySelector('[data-value]')).toHaveClass('text-info');
    const b2 = await card(debts, 'Verəcək');
    expect(valueOf(b2)).toBe(money(9_455_900));
    expect(b2.querySelector('[data-value]')).toHaveClass('text-danger');
    expect(within(await debts()).getAllByRole('link')).toHaveLength(2);
    // LT2: one column below xl, two from xl (the coordinator's live check; was md:grid-cols-2).
    expect(b1.closest('.grid')).toHaveClass('grid-cols-1', 'xl:grid-cols-2');
    expect(b1.closest('.grid')).not.toHaveClass('md:grid-cols-2');
  });

  test('B3-1, LT2-12: B1 line 1 (in the card «i», not on the card) is the kənar figure with «o cüml. nisyə» from the backend (DS3-6)', async () => {
    serveSummary({
      receivable: {
        total: 603_000,
        parties: 503_000,
        ofWhichNisye: 120_050,
        employeeAdvances: 100_000,
      },
    });
    const view = open();
    const b1 = await card(debts, 'Alacaq');
    expect(b1.querySelectorAll('[data-line]')).toHaveLength(0);
    const tip = await openTip(view, b1);
    await waitFor(() =>
      expect(linesOf(tip)[0]).toBe(`${KENAR_IN(money(120_050))} | ${money(603_000)}`),
    );
  });

  test('B3-1, LT2-12: B2 line 1 (in the card «i», not on the card) is the kənar figure (DS3-10)', async () => {
    serveSummary({
      payable: { total: 9_455_900, parties: 9_000_000, employees: 400_000, wages: 55_900 },
    });
    const view = open();
    const b2 = await card(debts, 'Verəcək');
    expect(b2.querySelectorAll('[data-line]')).toHaveLength(0);
    const tip = await openTip(view, b2);
    await waitFor(() => expect(linesOf(tip)[0]).toBe(`${KENAR_OUT} | ${money(9_455_900)}`));
  });

  test('B3-1, B3-4, LT2-12: the bağlararası lines (card «i») and the bar split (card) from the inter-farm figures (DS3-7, DS3-8, DS3-11, DS3-12)', async () => {
    serveSummary({
      receivable: { total: 603_000, interFarm: 648_500, grandTotal: 1_251_500 },
      payable: { total: 0, interFarm: 140_000, grandTotal: 140_000 },
    });
    const view = open();
    const b1 = await card(debts, 'Alacaq');
    const tip1 = await openTip(view, b1);
    await waitFor(() => expect(linesOf(tip1)[1]).toBe(`${INTER} | ${money(648_500)}`));
    await closeTip(view);
    // round(6 030 / 12 515 × 100) = 48 (P:8743, live Quba 48 / 52).
    expect(barOf(b1)).toEqual(['48%', '52%']);
    const b2 = await card(debts, 'Verəcək');
    const tip2 = await openTip(view, b2);
    expect(linesOf(tip2)[1]).toBe(`${INTER} | ${money(140_000)}`);
    // Only a bağlararası debt (live Şamaxı): kənar «0 ₼», bar 0 / 100.
    expect(linesOf(tip2)[0]).toBe(`${KENAR_OUT} | 0 ₼`);
    expect(barOf(b2)).toEqual(['0%', '100%']);
  });

  test('B3-3, LT2-12: the empty orchard: «0 ₼» everywhere (card and «i» lines) and both bars an empty track (DS3-8)', async () => {
    const view = open(YENI, 'f3');
    const b1 = await card(debts, 'Alacaq');
    const tip = await openTip(view, b1);
    await waitFor(() =>
      expect(linesOf(tip)).toEqual([`${KENAR_IN('0 ₼')} | 0 ₼`, `${INTER} | 0 ₼`]),
    );
    await closeTip(view);
    expect(valueOf(b1)).toBe('0 ₼');
    expect(barOf(b1)).toEqual(['0%', '0%']);
    const b2 = await card(debts, 'Verəcək');
    expect(valueOf(b2)).toBe('0 ₼');
    expect(barOf(b2)).toEqual(['0%', '0%']);
  });

  test('B3-13 (BS2 A4): without the money right every money figure is «—», never 0, and nothing else is read', async () => {
    const balances = recordRequests('GET', '/v1/balances/summary');
    server.use(
      http.get(`${v1}/dashboard/summary`, () =>
        ok({ cashByFarm: [{ farmId: 'f1' }], year: 2026, lossYear: { count: 2, trees: 5 } }),
      ),
    );
    const view = open();
    const b1 = await card(debts, 'Alacaq');
    expect(valueOf(b1)).toBe('—');
    expect(valueOf(await card(debts, 'Verəcək'))).toBe('—');
    expect(linesOf(await openTip(view, b1))).toEqual([`${KENAR_IN('—')} | —`, `${INTER} | —`]);
    await closeTip(view);
    for (const label of ['Gəlir', 'Xərc', 'Sərmayə', 'Ziyan'])
      expect(valueOf(await card(years, label))).toBe('—');
    // The counts are not money: they stay.
    expect(await subOf(view, await card(years, 'Ziyan'))).toContain('2 qeyd · 5 ağac');
    expect(balances).toHaveLength(0);
  });
});

describe('DS3 year cards', () => {
  test('B3-7, LT2-13: I1 «Gəlir» / I2 «Xərc» values; the subs with the year (and «Xərc — illik məsrəf») in each «i» (DS3-17, DS3-18)', async () => {
    serveSummary({ year: 2026, income: 728_850, expense: 5_287_050 });
    const view = open();
    const i1 = await card(years, 'Gəlir');
    await waitFor(() => expect(valueOf(i1)).toBe(money(728_850)));
    expect(valueOf(i1)).toBe('7 288,50 ₼');
    expect(await subOf(view, i1)).toBe('təsdiqlənmiş · 2026');
    expect(i1.querySelector('[data-value]')).toHaveClass('text-ink');
    const i2 = await card(years, 'Xərc');
    expect(plain(i2.textContent)).not.toContain('illik məsrəf');
    expect(valueOf(i2)).toBe('52 870,50 ₼');
    expect(await subOf(view, i2)).toBe(
      'Xərc — illik məsrəf · təsdiqlənmiş · 2026 · maya dəyərinə girir',
    );
  });

  test('B3-5, B3-10, LT2-13: I3 «Sərmayə» is the backend’s capexTotal, «Sərmayə (capex)», its sub and the initial investment in the «i»; the Viewer too, without an initial-investment read (DS3-19, BR-111)', async () => {
    const reads = recordRequests('GET', '/v1/farm-settings/initial-investment');
    serveSummary({ capexAllYears: 9_000, initialInvestment: 1_000, capexTotal: 10_000 });
    const view = open(BAXIS);
    const i3 = await card(years, 'Sərmayə');
    expect(plain(i3.textContent)).not.toContain('(capex)');
    await waitFor(() => expect(valueOf(i3)).toBe('100 ₼'));
    expect(await subOf(view, i3)).toBe(
      'Sərmayə (capex) · birdəfəlik investisiya · bütün illər · İlkin sərmayə: 10 ₼',
    );
    expect(i3.querySelector('[data-value]')).toHaveClass('text-info');
    expect(reads).toHaveLength(0);
  });

  test('B3-6, LT2-13: I4 «Ziyan» is the backend’s lossYear value; «Ziyan — {il}», the count and the trees in the «i» (DS3-20, BR-112)', async () => {
    const reads = recordRequests('GET', '/v1/finance/damage-journal');
    serveSummary({ year: 2026, lossYear: { count: 3, value: 45_050, trees: 12 } });
    const first = open();
    const i4 = await card(years, 'Ziyan');
    await waitFor(() => expect(valueOf(i4)).toBe('450,50 ₼'));
    // The label is «Ziyan» alone: the year moved into the «i».
    expect(plain(i4.textContent)).toBe('Ziyan450,50 ₼');
    expect(await subOf(first, i4)).toBe('Ziyan — 2026 · 3 qeyd · 12 ağac · mənfəətə/mayaya girmir');
    expect(i4.querySelector('[data-value]')).toHaveClass('text-warning');
    expect(reads).toHaveLength(0);
    first.router.dispose();
    cleanup();

    // No year (no farm): the «i» has no «Ziyan — {il}».
    serveSummary({ year: null });
    const second = open();
    const noYear = await card(years, 'Ziyan');
    await waitFor(() => expect(valueOf(noYear)).toBe('0 ₼'));
    expect(await subOf(second, noYear)).toBe('0 qeyd · 0 ağac · mənfəətə/mayaya girmir');
  });
});

describe('DS3 clicks, scope, failed read', () => {
  test('B3-8, B3-9: B1 / B2 open the Kassa sections, I1 .. I4 the finance tabs; click and Enter (DS3-14, DS3-21)', async () => {
    serveSummary({});
    for (const [region, label, to, byKey] of [
      [debts, 'Alacaq', `${MODULE_PATHS.finance}?tab=cash&section=receivable`, false],
      [debts, 'Verəcək', `${MODULE_PATHS.finance}?tab=cash&section=payable`, true],
      [years, 'Gəlir', `${MODULE_PATHS.finance}?tab=income`, true],
      [years, 'Xərc', `${MODULE_PATHS.finance}?tab=opex`, false],
      [years, 'Sərmayə', `${MODULE_PATHS.finance}?tab=capex`, true],
      [years, 'Ziyan', `${MODULE_PATHS.finance}?tab=write-offs`, false],
    ] as const) {
      const { router, user } = open();
      const link = await card(region, label);
      if (byKey) {
        link.focus();
        await user.keyboard('{Enter}');
      } else {
        await user.click(link);
      }
      await waitFor(() =>
        expect(`${router.state.location.pathname}${router.state.location.search}`).toBe(to),
      );
      router.dispose();
      cleanup();
    }
  });

  test('B3-2: «Bütün bağlar» reads the summary with farmId=all and shows its figures, no second read', async () => {
    const summaries = recordRequests('GET', '/v1/dashboard/summary');
    const balances = recordRequests('GET', '/v1/balances/summary');
    const summary = await mockRead<Summary>(TESKILAT, '/dashboard/summary?farmId=all');
    const view = open(TESKILAT, ALL_FARMS);
    const b1 = await card(debts, 'Alacaq');
    await waitFor(() => expect(valueOf(b1)).toBe(money(summary.receivable.grandTotal)));
    expect(linesOf(await openTip(view, b1))[1]).toBe(
      `${INTER} | ${money(summary.receivable.interFarm)}`,
    );
    await closeTip(view);
    const b2 = await card(debts, 'Verəcək');
    expect(valueOf(b2)).toBe(money(summary.payable.grandTotal));
    expect(valueOf(await card(years, 'Gəlir'))).toBe(money(summary.income));
    expect(valueOf(await card(years, 'Sərmayə'))).toBe(money(summary.capexTotal));
    expect(valueOf(await card(years, 'Ziyan'))).toBe(money(summary.lossYear.value));
    expect(summaries.map((url) => new URL(url).searchParams.get('farmId'))).toContain('all');
    expect(balances).toHaveLength(0);
  });

  test('B3-11: a failed summary read shows the error with retry in the block row too', async () => {
    let fail = true;
    server.use(
      http.get(`${v1}/dashboard/summary`, () =>
        fail ? apiError(500, 'INTERNAL', 'boom') : ok(summaryOf({ income: 1_000 })),
      ),
    );
    const { user } = open();
    const row = await screen.findByTestId('dashboard-blocks');
    const retry = await within(row).findByRole('button', { name: t('common.actions.retry') });
    fail = false;
    await user.click(retry);
    const i1 = await card(years, 'Gəlir');
    expect(valueOf(i1)).toBe('10 ₼');
  });
});
