import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { formatK } from '@/features/dashboard/chartFormat';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { apiError, ok } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// Slice DS4 (docs/inventory/drafts/ds4-income-expense-chart.md, behaviour table): the owner's 05.11 «Gəlir və xərc ·
// {il}» card from `GET /v1/dashboard/monthly-chart`. The bars and figures follow the «05.11 oracle» lines of
// `scripts/parity/ds/ds4-chart-proto.mjs` (out `ds4-chart-proto-1280.txt` / `-390.txt`): the prototype's live month sums
// put through the change file C:193-215. Owner defaults: Q659 b (empty year: «0» only), Q666 c (no future tooltip).
// LT2 (owner 2026-12-20, LT2-15): the sub under the title moved into an «i» beside it, the card's one control.

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
const MENECER = 'menecer@shoomla.az';
const BAXIS = 'baxis@shoomla.az';
const YENI = 'yeni@shoomla.az';
const TESKILAT = 'teskilat@shoomla.az';
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');

type Month = {
  month: string;
  income: number | null;
  expense: number | null;
  cumulativeIncome: number | null;
  cumulativeExpense: number | null;
};
type Chart = {
  year: number | null;
  months: Month[];
  netToDate?: number;
  crossMonth: string | null;
};

/**
 * A chart answer for 2026: `[income, expense]` qəpik per month from January, the months after `current` null (as the
 * backend sends them), the cumulatives summed here (test data, not app code).
 */
function chartOf(
  sums: Record<number, [number, number]>,
  {
    current = 12,
    ...extra
  }: { current?: number; netToDate?: number; crossMonth?: string | null } = {},
): Chart {
  let income = 0;
  let expense = 0;
  const months = Array.from({ length: 12 }, (_, index) => {
    const month = `2026-${String(index + 1).padStart(2, '0')}`;
    if (index + 1 > current) {
      return {
        month,
        income: null,
        expense: null,
        cumulativeIncome: null,
        cumulativeExpense: null,
      };
    }
    const [g, x] = sums[index + 1] ?? [0, 0];
    income += g;
    expense += x;
    return { month, income: g, expense: x, cumulativeIncome: income, cumulativeExpense: expense };
  });
  return { year: 2026, months, crossMonth: null, ...extra };
}
/** The prototype's live «Quba Bağı» months (tips of `ds4-chart-proto-1280.txt`). */
const QUBA = chartOf({
  7: [121_550, 715_800],
  8: [580_000, 301_400],
  9: [27_300, 26_000],
  10: [0, 541_900],
});
const serveChart = (chart: Chart) =>
  server.use(http.get(`${v1}/dashboard/monthly-chart`, () => ok(chart)));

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
const chart = (year = '2026') =>
  screen.findByRole('region', { name: t('dashboard.chart.title', { year }) });
const all = (root: HTMLElement, selector: string) => [
  ...root.querySelectorAll<HTMLElement>(selector),
];
const texts = (root: HTMLElement, selector: string) =>
  all(root, selector).map((el) => plain(el.textContent));
const heights = (root: HTMLElement, series: 'income' | 'expense') =>
  all(root, `[data-bar="${series}"]`).map((bar) => bar.style.height);
const pointsOf = (root: HTMLElement, series: 'income' | 'expense') =>
  (root.querySelector(`polyline[data-series="${series}"]`)?.getAttribute('points') ?? '')
    .split(' ')
    .filter(Boolean);

describe('DS4 head: title, net, legend', () => {
  test('DS4-2, DS4-3, LT2-15: title «Gəlir və xərc · {year}» from the answer, the static sub in the «i» beside it', async () => {
    serveChart(QUBA);
    const view = open();
    const card = await chart();
    const title = within(card).getByRole('heading', { level: 2 });
    expect(title).toHaveTextContent('Gəlir və xərc · 2026');
    expect(within(card).queryByText('təsdiqlənmiş · ilin əvvəlindən cəm · ₼')).toBeNull();
    await view.user.click(
      within(title.parentElement!).getByRole('button', { name: t('common.explain') }),
    );
    expect(await screen.findByRole('dialog')).toHaveTextContent(
      'təsdiqlənmiş · ilin əvvəlindən cəm · ₼',
    );
  });

  test('DS4-4, DS4-5: the net is the backend’s to-date net, coloured by sign (−, +, 0); «—» without it (AN)', async () => {
    for (const [net, text, colour] of [
      [-856_250, '−8 562,50 ₼', 'text-danger'],
      [1_000, '10 ₼', 'text-brand-700'],
      [0, '0 ₼', 'text-ink-2'],
      [undefined, '—', 'text-ink-2'],
    ] as const) {
      serveChart(net === undefined ? QUBA : { ...QUBA, netToDate: net });
      const { router } = open();
      const card = await chart();
      const value = await waitFor(() => {
        const found = card.querySelector<HTMLElement>('[data-net]');
        expect(found).not.toBeNull();
        return found!;
      });
      expect(plain(value.parentElement?.textContent)).toBe(`İlin xalisi: ${text}`);
      expect(value).toHaveClass(colour, 'font-bold');
      router.dispose();
      cleanup();
    }
  });

  test('DS4-6, DS4-7, DS4-8: legend totals are the current month’s cumulatives in k-format', async () => {
    serveChart(QUBA);
    open();
    const card = await chart();
    await waitFor(() => expect(texts(card, '[data-legend]')).toEqual(['Gəlir 7,3k', 'Xərc 15,9k']));
    const [income, expense] = all(card, '[data-legend] b');
    expect(income).toHaveClass('text-brand-700');
    expect(expense).toHaveClass('text-pending');
  });
});

describe('DS4 upper panel: axis, lines, cross mark', () => {
  test('DS4-9: ticks 0 / 6k / 12k / 18k at 0 / 33.33 / 66.67 / 100 %, the base line darker', async () => {
    serveChart(QUBA);
    open();
    const card = await chart();
    await waitFor(() => expect(texts(card, '[data-tick]')).toEqual(['0', '6k', '12k', '18k']));
    const bottoms = all(card, '[data-tick]').map((tick) => parseFloat(tick.style.bottom));
    [0, 33.3333, 66.6667, 100].forEach((pc, i) => expect(bottoms[i]).toBeCloseTo(pc, 3));
    const lines = all(card, '[data-tick-line]');
    expect(lines[0]).toHaveClass('bg-border');
    expect(lines.slice(1).every((line) => line.classList.contains('bg-divider'))).toBe(true);
  });

  test('DS4-10 (Q659 b): an empty year shows the «0» tick only', async () => {
    serveChart(chartOf({}));
    open();
    const card = await chart();
    await waitFor(() => expect(texts(card, '[data-tick]')).toEqual(['0']));
    expect(all(card, '[data-tick-line]')).toHaveLength(1);
  });

  test('DS4-11, DS4-12: two polylines, expense first, one point per month up to the current one', async () => {
    serveChart(QUBA);
    open();
    const card = await chart();
    await waitFor(() => expect(pointsOf(card, 'income')).toHaveLength(12));
    const lines = all(card, 'polyline');
    expect(lines.map((line) => line.getAttribute('stroke'))).toEqual(['#fb923c', '#16a34a']);
    expect(lines[0]!.getAttribute('vector-effect')).toBe('non-scaling-stroke');
    // Point i: ((i + .5) / 12 × 1200, 150 − v / axis × 150); axis 18 000 ₼.
    expect(pointsOf(card, 'expense')[6]).toBe('650.0,90.3');
    expect(pointsOf(card, 'income')[11]).toBe('1150.0,89.3');
    // The lines' own svg (LT2: the card's first svg is now the «i» icon).
    expect(lines[0]!.closest('svg')?.getAttribute('viewBox')).toBe('0 0 1200 150');
  });

  test('DS4-12: current month 3: three points, the months after it future', async () => {
    serveChart(chartOf({ 1: [0, 15_000], 3: [50_000, 0] }, { current: 3 }));
    open();
    const card = await chart();
    await waitFor(() => expect(pointsOf(card, 'expense')).toHaveLength(3));
    expect(pointsOf(card, 'income')).toHaveLength(3);
  });

  test('DS4-13, DS4-14: the cross mark from crossMonth; label left of the line from İyl, right before it', async () => {
    serveChart({ ...QUBA, crossMonth: '2026-09' });
    const first = open();
    let card = await chart();
    const line = await waitFor(() => {
      const found = card.querySelector<HTMLElement>('[data-cross-line]');
      expect(found).not.toBeNull();
      return found!;
    });
    expect(parseFloat(line.style.insetInlineStart)).toBeCloseTo(70.8333, 3);
    const label = card.querySelector<HTMLElement>('[data-cross-label]')!;
    expect(plain(label.textContent)).toBe('Sen: gəlir xərci keçdi');
    expect(label.dataset.side).toBe('before');
    first.router.dispose();
    cleanup();

    serveChart({ ...QUBA, crossMonth: '2026-03' });
    const second = open();
    card = await chart();
    const label3 = await waitFor(() => {
      const found = card.querySelector<HTMLElement>('[data-cross-label]');
      expect(found).not.toBeNull();
      return found!;
    });
    expect(plain(label3.textContent)).toBe('Mar: gəlir xərci keçdi');
    expect(label3.dataset.side).toBe('after');
    second.router.dispose();
    cleanup();

    serveChart({ ...QUBA, crossMonth: null });
    open();
    card = await chart();
    await waitFor(() => expect(texts(card, '[data-legend]')).toHaveLength(2));
    expect(card.querySelector('[data-cross-line]')).toBeNull();
    expect(card.querySelector('[data-cross-label]')).toBeNull();
  });
});

describe('DS4 lower panel «aylıq» (05.11)', () => {
  test('DS4-15 .. DS4-21: 12 columns × 2 bars, heights and figures as the Quba oracle', async () => {
    serveChart(QUBA);
    open();
    const card = await chart();
    await waitFor(() => expect(all(card, '[data-month]')).toHaveLength(12));
    expect(card.querySelector('[data-side]')?.textContent).toBe('aylıq');
    // oracle 1280 «Quba Bağı»: 7: gH 10 xH 58, 8: 47 / 24, 9: 2 / 2, 10: 0 / 44, every other past month 0 / 2.
    expect(heights(card, 'income')).toEqual(
      ['0', '0', '0', '0', '0', '0', '10', '47', '2', '0', '0', '0'].map((h) => `${h}px`),
    );
    expect(heights(card, 'expense')).toEqual(
      ['2', '2', '2', '2', '2', '2', '58', '24', '2', '44', '2', '2'].map((h) => `${h}px`),
    );
    expect(texts(card, '[data-g]')).toEqual([
      '',
      '',
      '',
      '',
      '',
      '',
      '1,2k',
      '5,8k',
      '273',
      '',
      '',
      '',
    ]);
    expect(texts(card, '[data-x]')).toEqual([
      '',
      '',
      '',
      '',
      '',
      '',
      '7,2k',
      '3k',
      '260',
      '5,4k',
      '',
      '',
    ]);
    expect(
      all(card, '[data-bar="income"]').every((bar) => bar.classList.contains('bg-brand-600')),
    ).toBe(true);
    expect(
      all(card, '[data-bar="expense"]').every((bar) => bar.classList.contains('bg-[#fb923c]')),
    ).toBe(true);
  });

  test('DS4-20: Test (income 10 ₼ only): the income bar 58, every expense bar 2, figure «10»', async () => {
    serveChart(chartOf({ 8: [1_000, 0] }));
    open();
    const card = await chart();
    await waitFor(() => expect(heights(card, 'income')[7]).toBe('58px'));
    expect(heights(card, 'expense').every((h) => h === '2px')).toBe(true);
    expect(texts(card, '[data-g]')[7]).toBe('10');
  });

  test('DS4-19, DS4-35: on the phone only the year’s largest income and expense figure stay', async () => {
    serveChart(QUBA);
    open();
    const card = await chart();
    await waitFor(() => expect(all(card, '[data-month]')).toHaveLength(12));
    const shownOnPhone = (selector: string) =>
      all(card, selector)
        .filter((el) => el.textContent !== '' && !el.classList.contains('max-md:hidden'))
        .map((el) => el.textContent);
    // oracle 390 «Quba Bağı»: only İyl «7,2k» (expense) and Avq «5,8k» (income).
    expect(shownOnPhone('[data-g]')).toEqual(['5,8k']);
    expect(shownOnPhone('[data-x]')).toEqual(['7,2k']);
    const panel = card.querySelector('[data-panel]')!;
    expect(panel).toHaveClass('gap-0.5', 'md:gap-1');
    expect(all(card, '[data-month-label]')[0]).toHaveClass('text-[10px]', 'md:text-[11px]');
  });

  test('DS4-22, DS4-23: future months: 2 px grey bars, no figures, light label; current bold, past grey', async () => {
    serveChart(chartOf({ 1: [0, 15_000], 3: [50_000, 0] }, { current: 3 }));
    open();
    const card = await chart();
    await waitFor(() => expect(all(card, '[data-month]')).toHaveLength(12));
    const labels = all(card, '[data-month-label]');
    expect(labels.map((label) => label.textContent)).toEqual([
      'Yan',
      'Fev',
      'Mar',
      'Apr',
      'May',
      'İyn',
      'İyl',
      'Avq',
      'Sen',
      'Okt',
      'Noy',
      'Dek',
    ]);
    expect(labels[0]).toHaveClass('text-ink-3', 'font-normal');
    expect(labels[2]).toHaveClass('text-ink', 'font-bold');
    expect(labels.slice(3).every((label) => label.classList.contains('text-disabled'))).toBe(true);
    const future = all(card, '[data-month]').slice(3);
    for (const month of future) {
      const bars = all(month, '[data-bar]');
      expect(bars.map((bar) => bar.style.height)).toEqual(['2px', '2px']);
      expect(bars.every((bar) => bar.classList.contains('bg-divider'))).toBe(true);
      expect(texts(month, '[data-g], [data-x]')).toEqual(['', '']);
    }
  });

  test('DS4-24 (Q666 c): each past and current month has the tooltip, a future month none', async () => {
    serveChart(chartOf({ 7: [121_550, 715_800] }, { current: 7 }));
    open();
    const card = await chart();
    await waitFor(() => expect(all(card, '[data-month]')).toHaveLength(12));
    const tips = all(card, '[data-month]').map((month) => month.getAttribute('title'));
    expect(plain(tips[6])).toBe('İyl: xərc 7 158 ₼ · gəlir 1 215,50 ₼');
    expect(plain(tips[0])).toBe('Yan: xərc 0 ₼ · gəlir 0 ₼');
    expect(tips.slice(7)).toEqual([null, null, null, null, null]);
  });

  test('DS4-25, LT2-15: nothing in the card is interactive but the one «i» beside the title', async () => {
    serveChart(QUBA);
    open();
    const card = await chart();
    await waitFor(() => expect(all(card, '[data-month]')).toHaveLength(12));
    const controls = all(card, 'a, button, input, select, textarea, [tabindex]');
    expect(controls).toHaveLength(1);
    expect(controls[0]).toBe(within(card).getByRole('button', { name: t('common.explain') }));
  });
});

describe('DS4 scope, states, roles, mock', () => {
  test('DS4-28: «Bütün bağlar» reads farmId=all and shows the mock’s sums of both farms', async () => {
    // The season orchards hold no finance records in the seed: one confirmed record on each, dated this month.
    const [base] = db.financeEvents;
    const today = todayIso();
    db.financeEvents.push(
      {
        ...base!,
        id: 'ds4-f4',
        farmId: 'f4',
        kind: 'INCOME',
        amount: 250_000,
        businessDate: today,
      },
      {
        ...base!,
        id: 'ds4-f5',
        farmId: 'f5',
        kind: 'EXPENSE',
        amount: 90_000,
        businessDate: today,
      },
    );
    const reads = recordRequests('GET', '/v1/dashboard/monthly-chart');
    const answer = await mockRead<Chart>(TESKILAT, '/dashboard/monthly-chart?farmId=all');
    const f4 = await mockRead<Chart>(TESKILAT, '/dashboard/monthly-chart?farmId=f4');
    const f5 = await mockRead<Chart>(TESKILAT, '/dashboard/monthly-chart?farmId=f5');
    answer.months.forEach((month, index) => {
      if (month.income === null) return;
      expect(month.income).toBe(f4.months[index]!.income! + f5.months[index]!.income!);
      expect(month.expense).toBe(f4.months[index]!.expense! + f5.months[index]!.expense!);
    });
    expect(answer.months.find((month) => month.month === today.slice(0, 7))).toMatchObject({
      income: 250_000,
      expense: 90_000,
    });
    open(TESKILAT, ALL_FARMS);
    const card = await chart(String(answer.year));
    const last = answer.months.filter((month) => month.cumulativeIncome !== null).at(-1)!;
    await waitFor(() =>
      expect(texts(card, '[data-legend]')).toEqual([
        `Gəlir ${formatK(last.cumulativeIncome!)}`,
        `Xərc ${formatK(last.cumulativeExpense!)}`,
      ]),
    );
    expect(reads.map((url) => new URL(url).searchParams.get('farmId'))).toContain('all');
  });

  test('DS4-29: the empty orchard: legend 0 / 0, flat lines on the base, expense bars 2, income bars 0', async () => {
    open(YENI);
    const card = await chart();
    await waitFor(() => expect(texts(card, '[data-legend]')).toEqual(['Gəlir 0', 'Xərc 0']));
    const current = Number(todayIso().slice(5, 7));
    expect(pointsOf(card, 'income').every((point) => point.endsWith(',150.0'))).toBe(true);
    expect(pointsOf(card, 'income')).toHaveLength(current);
    expect(heights(card, 'income').every((h) => h === '0px' || h === '2px')).toBe(true);
    expect(heights(card, 'expense').every((h) => h === '2px')).toBe(true);
    expect(texts(card, '[data-tick]')).toEqual(['0']);
  });

  test('DS4-31: the Mühasib, Menecer and Baxış read the same chart as the Owner', async () => {
    const owner = await mockRead<Chart>(SAHIB, '/dashboard/monthly-chart?farmId=f1');
    for (const email of [MUHASIB, MENECER, BAXIS]) {
      const seen = await mockRead<Chart>(email, '/dashboard/monthly-chart?farmId=f1');
      expect(seen).toEqual(owner);
    }
    open(BAXIS);
    const card = await chart();
    await waitFor(() => expect(all(card, '[data-month]')).toHaveLength(12));
  });

  test('DS4-37: the mock derives the months from its confirmed finance records, null after the current month', async () => {
    vi.useFakeTimers({ now: new Date('2026-03-15T09:00:00Z'), toFake: ['Date'] });
    try {
      const answer = await mockRead<Chart>(SAHIB, '/dashboard/monthly-chart?farmId=f1');
      expect(answer.year).toBe(2026);
      expect(answer.months.map((month) => month.month)).toEqual(
        Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`),
      );
      expect(
        answer.months.slice(3).every((month) => month.income === null && month.expense === null),
      ).toBe(true);
      const march = answer.months[2]!;
      const summed = answer.months.slice(0, 3).reduce((sum, month) => sum + month.expense!, 0);
      expect(march.cumulativeExpense).toBe(summed);
    } finally {
      vi.useRealTimers();
    }
  });

  test('DS4-34: a failed chart read shows the error with retry inside the card, the other blocks stay', async () => {
    let fail = true;
    server.use(
      http.get(`${v1}/dashboard/monthly-chart`, () =>
        fail ? apiError(500, 'INTERNAL', 'boom') : ok(QUBA),
      ),
    );
    const { user } = open();
    const box = await screen.findByTestId('dashboard-chart');
    const retry = await within(box).findByRole('button', { name: t('common.actions.retry') });
    expect(await screen.findByTestId('dashboard-blocks')).toBeInTheDocument();
    fail = false;
    await user.click(retry);
    const card = await chart();
    await waitFor(() => expect(texts(card, '[data-legend]')).toEqual(['Gəlir 7,3k', 'Xərc 15,9k']));
  });
});
