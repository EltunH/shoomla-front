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
// .. S5 from `GET /v1/dashboard/signals` (backend figures, formatted only; S0 = `todayWages`, BR-108, BS2 A4);
// the amber card / grey chip rule, the order, the norm window, the clicks, the failed read; owner Q660 b (S1 count «—»).
// LT2 (owner 2026-12-20, docs/inventory/drafts/lt2-dashboard-text.md LT2-7 .. LT2-11): off signals leave no chip, S5
// only with days; one muted line [data-clear] «Başqa siqnal yoxdur» / «Siqnal yoxdur»; S1 is the sum alone; S0 lost
// its «Bu gün … Ödə» tail.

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
  employeeDebt: {
    on: boolean;
    amount: number;
    employeeCount: number;
    wageRowCount: number;
    partyCount?: number;
  };
  todayWages?: { total: number; groupCount: number; names: string[] };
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
  attendanceMonth: { month: MONTH, workerDays: 0, crewHeadDays: 0, staffDays: 0 },
  todayWages: { total: 0, groupCount: 0, names: [] },
  ...patch,
  employeeDebt: {
    on: false,
    amount: 0,
    employeeCount: 0,
    wageRowCount: 0,
    partyCount: 0,
    ...patch.employeeDebt,
  },
});
const serveSignals = (signals: Signals) =>
  server.use(http.get(`${v1}/dashboard/signals`, () => ok(signals)));
/** A pay day of two crews (S0). */
const PAY_DAY = { total: 12_050, groupCount: 2, names: ['Budama', 'Yığım'] };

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
/** The strip once its signals read has answered (a signal or the muted line is there). */
async function settled() {
  const region = await strip();
  await waitFor(() => expect(region.querySelector('[data-signal], [data-clear]')).not.toBeNull());
  return region;
}
const clearLine = (region: HTMLElement) => region.querySelector('[data-clear]')?.textContent;
const queryLink = (region: HTMLElement, label: RegExp) =>
  within(region).queryByRole('link', { name: label });

describe('DS2 card / chip rule and texts', () => {
  test('B2-1, B2-13, LT2-7: the `on` signals first as amber cards in list order, then the S5 info chip; off ones leave no chip, one muted line «Başqa siqnal yoxdur» (DS2-2 .. DS2-4)', async () => {
    serveSignals(
      signalsOf({
        employeeDebt: { on: true, amount: 485_600, employeeCount: 2, wageRowCount: 4 },
        belowNorm: { on: true, count: 3, days: 7 },
        attendanceMonth: { month: MONTH, workerDays: 3, crewHeadDays: 2, staffDays: 1 },
      }),
    );
    open();
    await signal('İşçilərə borc');
    const region = await strip();
    const links = within(region).getAllByRole('link');
    expect(
      links.map((link) => [link.querySelector('[data-label]')!.textContent, kindOf(link)]),
    ).toEqual([
      ['İşçilərə borc', 'card'],
      ['Norma altı işlər — son 7 gün', 'card'],
      ['Davamiyyət — cari ay', 'chip'],
    ]);
    // S2 and S4 are off: no grey chip, the muted line after the chips says the rest are clear.
    expect(queryLink(region, /^Gecikmiş alacaq/)).toBeNull();
    expect(queryLink(region, /^Baxım vaxtı/)).toBeNull();
    expect(clearLine(region)).toBe('Başqa siqnal yoxdur');
    expect(region.lastElementChild).toHaveAttribute('data-clear');
  });

  test('B2-4, B2-5, LT2-10, LT2-7: S1 is the sum alone when on (count unknown, AN-336), no chip when off, only the muted line (DS2-6)', async () => {
    serveSignals(
      signalsOf({ employeeDebt: { on: true, amount: 485_650, employeeCount: 2, wageRowCount: 4 } }),
    );
    const first = open();
    const on = await signal('İşçilərə borc');
    expect(kindOf(on)).toBe('card');
    expect(valueOf(on)).toBe(plain(formatMoney(485_650)));
    expect(valueOf(on)).toBe('4 856,50 ₼');
    first.router.dispose();
    cleanup();
    serveSignals(signalsOf({}));
    open();
    const region = await settled();
    expect(queryLink(region, /^İşçilərə borc/)).toBeNull();
    expect(within(region).queryByText(t('dashboard.signals.none'))).toBeNull();
    expect(clearLine(region)).toBe('Siqnal yoxdur');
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

  test('B2-10, B2-11, LT2-9, LT2-7: S5 is an info chip with figures; without days or without the field it is absent, the muted line counts it (DS2-11)', async () => {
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
    const region = await settled();
    expect(queryLink(region, /^Davamiyyət/)).toBeNull();
    expect(within(region).queryByText('bu ay hələ qeyd yoxdur')).toBeNull();
    expect(clearLine(region)).toBe('Siqnal yoxdur');
    second.router.dispose();
    cleanup();

    const { attendanceMonth: _left, ...withoutTabel } = signalsOf({
      employeeDebt: { on: true, amount: 100, employeeCount: 1, wageRowCount: 0 },
    });
    serveSignals(withoutTabel);
    open();
    await signal('İşçilərə borc');
    expect(within(await strip()).queryByRole('link', { name: /^Davamiyyət/ })).toBeNull();
  });

  test('B2-8, B2-9, LT2-11: S0 only on a pay day, amber and first, with the backend’s sum and count and no second read (DS2-5, BR-108)', async () => {
    const payroll = recordRequests('GET', '/v1/finance/payroll-today');
    const employeeDebt = { on: true, amount: 12_000, employeeCount: 0, wageRowCount: 2 };
    serveSignals(signalsOf({ employeeDebt, todayWages: PAY_DAY }));
    const first = open();
    await signal('İşçilərə borc');
    const links = within(await strip()).getAllByRole('link');
    expect(links[0]!.querySelector('[data-label]')!.textContent).toBe('BU GÜN işçi ödəniş günüdür');
    expect(kindOf(links[0]!)).toBe('card');
    expect(valueOf(links[0]!)).toBe('120,50 ₼ · 2 kateqoriya/briqada');
    first.router.dispose();
    cleanup();

    serveSignals(signalsOf({ employeeDebt }));
    const second = open();
    await signal('İşçilərə borc');
    expect(within(await strip()).queryByRole('link', { name: /^BU GÜN/ })).toBeNull();
    second.router.dispose();
    cleanup();

    // Without the money right the backend leaves the key out: no S0, no «0 ₼».
    const { todayWages: _left, ...hidden } = signalsOf({
      belowNorm: { on: true, count: 1, days: 7 },
    });
    serveSignals(hidden);
    open();
    await signal('Norma altı işlər');
    expect(within(await strip()).queryByRole('link', { name: /^BU GÜN/ })).toBeNull();
    expect(payroll).toHaveLength(0);
  });

  test('BS2-A4 mock: `todayWages` counts the crews with a wage due today, each at most its balance', async () => {
    const { todayWages, employeeDebt } = await mockSignals(SAHIB, 'farmId=all');
    expect(todayWages!.names).toHaveLength(todayWages!.groupCount);
    expect(todayWages!.total).toBeLessThanOrEqual(employeeDebt.amount);
  });

  test('B2-3, LT2-7: the empty orchard: no chip at all, only the muted line «Siqnal yoxdur» (mock)', async () => {
    open(YENI, 'f3');
    const region = await settled();
    expect(within(region).queryAllByRole('link')).toHaveLength(0);
    expect(region.querySelectorAll('[data-signal]')).toHaveLength(0);
    expect(clearLine(region)).toBe('Siqnal yoxdur');
  });

  test('B2-2, LT2-7: «Bütün bağlar» shows the mock backend’s figures, formatted only; an off signal has no chip', async () => {
    const answer = await mockSignals(TESKILAT, 'farmId=all');
    open(TESKILAT, 'all');
    const region = await settled();
    const shown = (label: RegExp) => {
      const link = queryLink(region, label);
      return link && valueOf(link);
    };
    expect(shown(/^İşçilərə borc/)).toBe(
      answer.employeeDebt.on ? plain(formatMoney(answer.employeeDebt.amount)) : null,
    );
    expect(shown(/^Gecikmiş alacaq — nisyə/)).toBe(
      answer.overdueReceivables.on
        ? plain(
            `${formatMoney(answer.overdueReceivables.amountOpen)} · ${String(answer.overdueReceivables.partyCount)} tərəf`,
          )
        : null,
    );
    expect(shown(/^Norma altı işlər/)).toBe(
      answer.belowNorm.on ? `${String(answer.belowNorm.count)} qeyd` : null,
    );
  });

  test('B2-15: the Viewer sees the same strip with S5 (backend VIEWER reads the tabel; LT2: S5 shows with days)', async () => {
    // The mock backend gives the Viewer the tabel field (S5 exists for this reader) ...
    expect((await mockSignals(BAXIS, 'farmId=f1')).attendanceMonth).toBeDefined();
    // ... and with days and an `on` signal the Viewer's strip shows both, as the Sahib's.
    serveSignals(
      signalsOf({
        employeeDebt: { on: true, amount: 100, employeeCount: 1, wageRowCount: 0 },
        attendanceMonth: { month: MONTH, workerDays: 3, crewHeadDays: 2, staffDays: 1 },
      }),
    );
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
    // LT2: S3 off in the mock has no chip, so wait for the strip's answer instead.
    await settled();
    expect(reads).toHaveLength(1);
    expect(new URL(reads[0]!).searchParams.get('farmId')).toBe('f1');
    expect(new URL(reads[0]!).searchParams.get('belowNormDays')).toBe('30');
    first.router.dispose();
    cleanup();

    reads.length = 0;
    open(TESKILAT, 'all');
    await settled();
    expect(reads).toHaveLength(1);
    expect(new URL(reads[0]!).searchParams.get('farmId')).toBe('all');
    expect(new URL(reads[0]!).searchParams.has('belowNormDays')).toBe(false);
  });

  test('B2-7: a period pick on Xəbərdarlıqlar, then back to /: the strip reads the new window', async () => {
    FARM_SETTINGS.f1!.belowNormWindowDays = 7;
    // LT2: an off S3 has no chip, so the backend answers S3 on, with the window the request sent (as the backend does).
    server.use(
      http.get(`${v1}/dashboard/signals`, ({ request }) =>
        ok(
          signalsOf({
            belowNorm: {
              on: true,
              count: 1,
              days: Number(new URL(request.url).searchParams.get('belowNormDays') ?? 0),
            },
          }),
        ),
      ),
    );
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
    todayWages: PAY_DAY,
  });

  test('B2-12, B2-17: each signal goes to its target, by click or Enter (DS2-13, DS2-14, DS2-15, DS2-17)', async () => {
    serveSignals(ALL_ON);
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
    // The link's tab is set by an effect after the first render.
    const tab = await screen.findByRole('button', { name: t('fieldWork.tabs.attendance') });
    await waitFor(() => expect(tab).toHaveAttribute('aria-pressed', 'true'));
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
    // LT2: every signal off after the retry, so the strip shows the muted line, not an «İşçilərə borc» chip.
    expect(await within(region).findByText('Siqnal yoxdur')).toBeInTheDocument();
    expect(queryLink(region, /^İşçilərə borc/)).toBeNull();
  });
});
