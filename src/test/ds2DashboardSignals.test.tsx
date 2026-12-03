import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { apiError, ok } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney, formatNumber } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

// Slice DS2 (docs/inventory/drafts/ds2-signals.md, behaviour table B2-1 .. B2-17): the signal strip under the hero, S0
// from `GET /v1/finance/payroll-today`, S1 .. S5 from `GET /v1/dashboard/signals` (backend figures, formatted only);
// the amber card / grey chip rule, the order, the norm window, the clicks, the failed read; owner Q660 b (S1 count «—»).

const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const BAXIS = 'baxis@shoomla.az';
const YENI = 'yeni@shoomla.az';
const TESKILAT = 'teskilat@shoomla.az';
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');
const MONTH = todayIso().slice(0, 7);

type Signals = {
  overdueReceivables: { on: boolean; partyCount: number; amountOpen: number };
  belowNorm: { on: boolean; count: number; days: number };
  serviceDue: { on: boolean; machineCount: number };
  employeeDebt: { on: boolean; amount: number; employeeCount: number; wageRowCount: number };
  attendanceMonth?: {
    month: string | null;
    workerDays: number;
    crewHeadDays: number;
    staffDays: number;
  };
};

/** A full signals DTO, every signal off, with the given parts. */
const signalsOf = (patch: Partial<Signals>): Signals => ({
  overdueReceivables: { on: false, partyCount: 0, amountOpen: 0 },
  belowNorm: { on: false, count: 0, days: 7 },
  serviceDue: { on: false, machineCount: 0 },
  employeeDebt: { on: false, amount: 0, employeeCount: 0, wageRowCount: 0 },
  attendanceMonth: { month: MONTH, workerDays: 0, crewHeadDays: 0, staffDays: 0 },
  ...patch,
});
const serveSignals = (signals: Signals) =>
  server.use(http.get(`${v1}/dashboard/signals`, () => ok(signals)));
/** `payroll-today` with one wage group of f1, due today or not (S0). */
const servePayroll = (today: boolean) =>
  server.use(
    http.get(`${v1}/finance/payroll-today`, () =>
      ok({
        wages: [
          {
            farmId: 'f1',
            scheduleCategoryId: null,
            schedule: { period: 'WEEKLY', weekday: 5 },
            count: 2,
            open: 12_000,
            oldestDueOn: todayIso(),
            overdueDays: 0,
            today,
          },
        ],
        wagesMore: false,
        employees: [],
        employeesMore: false,
        totals: { wages: 12_000, wageCount: 2, employees: 0, employeeCount: 0 },
      }),
    ),
  );

/** What the mock backend answers this user for this scope. */
async function mockSignals(email: string, query: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}/dashboard/signals?${query}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return ((await response.json()) as { data: Signals }).data;
}

function open(email = SAHIB, selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(MODULE_PATHS.dashboard);
}
const strip = () => screen.findByRole('region', { name: 'Siqnallar' });
const signal = async (label: string | RegExp) =>
  within(await strip()).findByRole('link', {
    name: typeof label === 'string' ? new RegExp(`^${label}`) : label,
  });
const valueOf = (link: HTMLElement) => plain(link.querySelector('[data-value]')!.textContent);
const kindOf = (link: HTMLElement) => link.getAttribute('data-signal');

describe('DS2 card / chip rule and texts', () => {
  test('B2-1, B2-13: the `on` signals first as amber cards, then the rest as grey chips, each in list order (DS2-2 .. DS2-4)', async () => {
    serveSignals(
      signalsOf({
        employeeDebt: { on: true, amount: 485_600, employeeCount: 2, wageRowCount: 4 },
        belowNorm: { on: true, count: 3, days: 7 },
      }),
    );
    open();
    await signal('İşçilərə borc');
    const links = within(await strip()).getAllByRole('link');
    expect(
      links.map((link) => [link.querySelector('[data-label]')!.textContent, kindOf(link)]),
    ).toEqual([
      ['İşçilərə borc', 'card'],
      ['Norma altı işlər — son 7 gün', 'card'],
      ['Gecikmiş alacaq — nisyə', 'chip'],
      ['Baxım vaxtı çatan texnika', 'chip'],
      ['Davamiyyət — cari ay', 'chip'],
    ]);
  });

  test('B2-4, B2-5 (Q660 b): S1 is «{sum} · — nəfər/briqada» when on, a chip «yoxdur» when off (DS2-6)', async () => {
    serveSignals(
      signalsOf({ employeeDebt: { on: true, amount: 485_650, employeeCount: 2, wageRowCount: 4 } }),
    );
    const first = open();
    const on = await signal('İşçilərə borc');
    expect(kindOf(on)).toBe('card');
    expect(valueOf(on)).toBe(plain(`${formatMoney(485_650)} · — nəfər/briqada`));
    expect(valueOf(on)).toBe('4 856,50 ₼ · — nəfər/briqada');
    first.router.dispose();
    cleanup();
    serveSignals(signalsOf({}));
    open();
    const off = await signal('İşçilərə borc');
    expect(kindOf(off)).toBe('chip');
    expect(valueOf(off)).toBe('yoxdur');
  });

  test('S2 text from overdueReceivables (DS2-7)', async () => {
    serveSignals(
      signalsOf({ overdueReceivables: { on: true, partyCount: 3, amountOpen: 660_000 } }),
    );
    open();
    const link = await signal('Gecikmiş alacaq — nisyə');
    expect(kindOf(link)).toBe('card');
    expect(valueOf(link)).toBe('6 600 ₼ · 3 tərəf');
  });

  test('B2-6: S3 suffix from belowNorm.days 0 / 1 / 7 / 30 and «{n} qeyd» (DS2-8)', async () => {
    for (const [days, label] of [
      [0, 'Norma altı işlər'],
      [1, 'Norma altı işlər — bu gün'],
      [7, 'Norma altı işlər — son 7 gün'],
      [30, 'Norma altı işlər — son 30 gün'],
    ] as const) {
      serveSignals(signalsOf({ belowNorm: { on: true, count: 3, days } }));
      const { router } = open();
      const link = await signal('Norma altı işlər');
      expect(link.querySelector('[data-label]')!.textContent).toBe(label);
      expect(valueOf(link)).toBe('3 qeyd');
      router.dispose();
      cleanup();
    }
  });

  test('S4 text from serviceDue (DS2-10)', async () => {
    serveSignals(signalsOf({ serviceDue: { on: true, machineCount: 1 } }));
    open();
    const link = await signal('Baxım vaxtı çatan texnika');
    expect(kindOf(link)).toBe('card');
    expect(valueOf(link)).toBe('1 maşın');
  });

  test('B2-10, B2-11: S5 is an info chip with figures, «bu ay hələ qeyd yoxdur» without, absent without the field (DS2-11)', async () => {
    serveSignals(
      signalsOf({
        attendanceMonth: { month: MONTH, workerDays: 1_234, crewHeadDays: 1_230, staffDays: 4 },
      }),
    );
    const first = open();
    const filled = await signal('Davamiyyət — cari ay');
    expect(kindOf(filled)).toBe('chip');
    expect(filled).toHaveAttribute('data-info', 'true');
    expect(valueOf(filled)).toBe(
      plain(`${formatNumber(1_234)} işçi-gün · günəmuzd ${formatNumber(1_230)} · aylıq 4`),
    );
    first.router.dispose();
    cleanup();

    serveSignals(signalsOf({}));
    const second = open();
    const empty = await signal('Davamiyyət — cari ay');
    expect(empty).toHaveAttribute('data-info', 'false');
    expect(valueOf(empty)).toBe('bu ay hələ qeyd yoxdur');
    second.router.dispose();
    cleanup();

    const { attendanceMonth: _left, ...withoutTabel } = signalsOf({});
    serveSignals(withoutTabel);
    open();
    await signal('İşçilərə borc');
    expect(within(await strip()).queryByRole('link', { name: /^Davamiyyət/ })).toBeNull();
  });

  test('B2-8, B2-9: S0 only on a pay day, amber and first; its figures «—» until the backend gives them (DS2-5, api-need)', async () => {
    serveSignals(
      signalsOf({ employeeDebt: { on: true, amount: 12_000, employeeCount: 0, wageRowCount: 2 } }),
    );
    servePayroll(true);
    const first = open();
    await signal('İşçilərə borc');
    const links = within(await strip()).getAllByRole('link');
    expect(links[0]!.querySelector('[data-label]')!.textContent).toBe('BU GÜN işçi ödəniş günüdür');
    expect(kindOf(links[0]!)).toBe('card');
    expect(valueOf(links[0]!)).toBe('— · — kateqoriya/briqada — «Bu gün» bölməsində «Ödə»');
    first.router.dispose();
    cleanup();

    servePayroll(false);
    open();
    await signal('İşçilərə borc');
    expect(within(await strip()).queryByRole('link', { name: /^BU GÜN/ })).toBeNull();
  });

  test('B2-3: the empty orchard: five grey chips «yoxdur» / «bu ay hələ qeyd yoxdur» (mock)', async () => {
    open(YENI, 'f3');
    await signal('İşçilərə borc');
    const links = within(await strip()).getAllByRole('link');
    expect(links).toHaveLength(5);
    expect(links.every((link) => kindOf(link) === 'chip')).toBe(true);
    expect(links.map(valueOf)).toEqual([
      'yoxdur',
      'yoxdur',
      'yoxdur',
      'yoxdur',
      'bu ay hələ qeyd yoxdur',
    ]);
  });

  test('B2-2: «Bütün bağlar» shows the mock backend’s figures, formatted only', async () => {
    const answer = await mockSignals(TESKILAT, 'farmId=all');
    open(TESKILAT, 'all');
    const debt = await signal('İşçilərə borc');
    expect(valueOf(debt)).toBe(
      answer.employeeDebt.on
        ? plain(`${formatMoney(answer.employeeDebt.amount)} · — nəfər/briqada`)
        : 'yoxdur',
    );
    const late = await signal('Gecikmiş alacaq — nisyə');
    expect(valueOf(late)).toBe(
      answer.overdueReceivables.on
        ? plain(
            `${formatMoney(answer.overdueReceivables.amountOpen)} · ${String(answer.overdueReceivables.partyCount)} tərəf`,
          )
        : 'yoxdur',
    );
    const norm = await signal('Norma altı işlər');
    expect(valueOf(norm)).toBe(
      answer.belowNorm.on ? `${String(answer.belowNorm.count)} qeyd` : 'yoxdur',
    );
  });

  test('B2-15: the Viewer sees the same strip with S5 (backend VIEWER reads the tabel)', async () => {
    open(BAXIS);
    expect(await signal('Davamiyyət — cari ay')).toBeInTheDocument();
    expect(await signal('İşçilərə borc')).toBeInTheDocument();
  });
});

describe('DS2 norm window', () => {
  test('S3 sends the farm’s window; none under «Bütün bağlar» (DS2-9)', async () => {
    FARM_SETTINGS.f1!.belowNormWindowDays = 30;
    const reads = recordRequests('GET', '/v1/dashboard/signals');
    const first = open();
    await signal('Norma altı işlər');
    expect(reads).toHaveLength(1);
    expect(new URL(reads[0]!).searchParams.get('farmId')).toBe('f1');
    expect(new URL(reads[0]!).searchParams.get('belowNormDays')).toBe('30');
    first.router.dispose();
    cleanup();

    reads.length = 0;
    open(TESKILAT, 'all');
    await signal('Norma altı işlər');
    expect(reads).toHaveLength(1);
    expect(new URL(reads[0]!).searchParams.get('farmId')).toBe('all');
    expect(new URL(reads[0]!).searchParams.has('belowNormDays')).toBe(false);
  });

  test('B2-7: a period pick on Xəbərdarlıqlar, then back to /: the strip reads the new window', async () => {
    FARM_SETTINGS.f1!.belowNormWindowDays = 7;
    const reads = recordRequests('GET', '/v1/dashboard/signals');
    const { router, user } = open();
    expect((await signal('Norma altı işlər')).querySelector('[data-label]')!.textContent).toBe(
      'Norma altı işlər — son 7 gün',
    );
    await router.navigate(MODULE_PATHS.alerts);
    await user.click(await screen.findByRole('button', { name: /^Sahə · \d+$/ }));
    await user.click(await screen.findByRole('button', { name: 'Bu gün' }));
    await waitFor(() => expect(FARM_SETTINGS.f1?.belowNormWindowDays).toBe(1));
    await router.navigate(MODULE_PATHS.dashboard);
    await waitFor(async () =>
      expect((await signal('Norma altı işlər')).querySelector('[data-label]')!.textContent).toBe(
        'Norma altı işlər — bu gün',
      ),
    );
    expect(reads.some((url) => new URL(url).searchParams.get('belowNormDays') === '1')).toBe(true);
  });
});

describe('DS2 clicks', () => {
  const ALL_ON = signalsOf({
    overdueReceivables: { on: true, partyCount: 1, amountOpen: 100 },
    belowNorm: { on: true, count: 1, days: 7 },
    serviceDue: { on: true, machineCount: 1 },
    employeeDebt: { on: true, amount: 100, employeeCount: 1, wageRowCount: 0 },
    attendanceMonth: { month: MONTH, workerDays: 3, crewHeadDays: 2, staffDays: 1 },
  });

  test('B2-12, B2-17: each signal goes to its target, by click or Enter (DS2-13, DS2-14, DS2-15, DS2-17)', async () => {
    serveSignals(ALL_ON);
    servePayroll(true);
    for (const [label, to, byKey] of [
      ['BU GÜN işçi ödəniş günüdür', `${MODULE_PATHS.finance}?tab=cash`, false],
      [
        'İşçilərə borc',
        `${MODULE_PATHS.finance}?tab=cash&section=payable&type=EMPLOYEE,WORKER`,
        true,
      ],
      ['Gecikmiş alacaq — nisyə', `${MODULE_PATHS.finance}?tab=cash`, false],
      ['Baxım vaxtı çatan texnika', MODULE_PATHS.machinery, true],
    ] as const) {
      const { router, user } = open();
      const link = await signal(label);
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

  test('Kassa opens «Verəcək — kənar» with every row behind `employeeDebt`: «İşçi» and «İşçi / briqada» (DS2-14, G-2)', async () => {
    serveSignals(ALL_ON);
    const { user } = open();
    await user.click(await signal('İşçilərə borc'));
    expect(await screen.findByRole('button', { name: /^Verəcək — kənar/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    // `employeeDebt.amount` = salaried employees owed + open wages (backend DTO :41): both types, nothing else.
    const section = (await screen.findByRole('heading', { name: /^Verəcək — kənar/ })).closest(
      'section',
    )!;
    const inSection = within(section);
    for (const name of ['İşçi', 'İşçi / briqada'])
      expect(await inSection.findByRole('button', { name })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    for (const name of [t('finance.cashbook.all'), t('finance.balances.types.SUPPLIER')])
      expect(inSection.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
    const typeNames = Object.values(
      t('finance.balances.types', { returnObjects: true }) as Record<string, string>,
    );
    const rowTypes = inSection
      .getAllByText(/./, { selector: 'span' })
      .map((chip) => chip.textContent)
      .filter((text) => typeNames.includes(text));
    expect(new Set(rowTypes)).toEqual(new Set(['İşçi', 'İşçi / briqada']));
  });

  test('the journal opens with the «Norma altı» status filter from the link (DS2-16)', async () => {
    serveSignals(ALL_ON);
    const { router, user } = open();
    await user.click(await signal('Norma altı işlər'));
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.fieldWork));
    expect(
      await screen.findByRole('combobox', { name: t('fieldWork.journal.allStatuses') }),
    ).toHaveValue('BELOW_NORM');
  });

  test('S5 opens «Davamiyyət tabeli» on the backend’s month (DS2-18)', async () => {
    serveSignals(ALL_ON);
    const { router, user } = open();
    await user.click(await signal('Davamiyyət — cari ay'));
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.fieldWork));
    expect(
      await screen.findByRole('button', { name: t('fieldWork.tabs.attendance') }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByLabelText(/^Ay/)).toHaveValue(MONTH);
  });
});

describe('DS2 failed read', () => {
  test('B2-14: a failed signals read shows the error with retry in the strip; the hero stays', async () => {
    let fail = true;
    server.use(
      http.get(`${v1}/dashboard/signals`, () =>
        fail ? apiError(500, 'INTERNAL', 'boom') : ok(signalsOf({})),
      ),
    );
    const { user } = open();
    const region = await strip();
    const retry = await within(region).findByRole('button', { name: t('common.actions.retry') });
    expect(await screen.findByRole('link', { name: /^Əldə olan pul/ })).toBeInTheDocument();
    fail = false;
    await user.click(retry);
    expect(await signal('İşçilərə borc')).toBeInTheDocument();
  });
});
