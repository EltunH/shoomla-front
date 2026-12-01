// S3 RS4b (inventory docs/inventory/drafts/registry-settings-pay-rs4b.md P-1 .. P-23): Reyestr › «Tənzimləmələr» ›
// «Əmək & Ödəniş»: the worker pay period and pay day, the salary start month with its confirm. Built on the
// «Tövsiyəm» line of owner Q341 a (the chosen option as text), Q342 a (not later than the current month, written once),
// Q343 a (the typed month is cleared on an orchard switch), Q344 a (no «Brauzer yaddaşı» card) and the RS4a frame.
// Per orchard (owner §30); the start month is the Sahib's only, once (owner 25.10, `sources/wiki/log.md:204`,
// `Regression Checklist.md:455`); the backend derives the wage due dates and the salary months from them.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { todayIso } from '@/features/plantings';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { WORKER_CATEGORIES } from '@/mocks/fieldWork';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { wageRows } from '@/mocks/handlers/finance';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { formatDateTime } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const v1 = `${env.apiBaseUrl}/v1`;
const PATH = '/registry/config';
const MONTH = 'Maaş uçotunun başlanğıc ayı';
const PERIOD = 'İşçi ödəniş dövrü';
const DAY = 'Ödəniş günü (həftəlik dövrdə)';
const thisMonth = () => todayIso().slice(0, 7);
const nextMonth = () => {
  const [year, month] = thisMonth().split('-').map(Number) as [number, number];
  return month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, '0')}`;
};

async function api(email: string, path: string, init: RequestInit = {}) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
  });
  const json = (await response.json()) as {
    data?: Record<string, unknown>;
    error?: { code?: string };
  };
  return { status: response.status, json };
}
const putStart = (email: string, body: object) =>
  api(email, '/farm-settings/salary-start', { method: 'PUT', body: JSON.stringify(body) });

function countRequests(method: string, path: string) {
  const bodies: Record<string, unknown>[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === method && new URL(request.url).pathname === path)
      void request
        .clone()
        .json()
        .then((body: Record<string, unknown>) => bodies.push(body));
  });
  return bodies;
}

async function openSettings(email = 'sahib@shoomla.az', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  const view = renderApp(PATH);
  await screen.findByRole('heading', { name: 'Əmək & Ödəniş' });
  return view;
}
const monthRow = () => screen.getByText(MONTH, { selector: 'p' }).parentElement!.parentElement!;

describe('RS4b section and pay schedule (P-1 .. P-5, Q341 a)', () => {
  test('«Əmək & Ödəniş» is the third card; rows and texts', async () => {
    await openSettings();
    expect(screen.getAllByRole('heading', { level: 2 }).map((head) => head.textContent)).toEqual([
      'Bağ & Torpaq defaultları',
      'Aqro nəzarət hədləri',
      'Əmək & Ödəniş',
      'Xəbərdarlıq hədləri',
    ]);
    expect(
      screen.getByText(
        'Günəmuzd borcunun ödəniş günü bu qrafikdən törəyir; briqada istisnası Kassa & Balanslardadır.',
      ),
    ).toBeTruthy();
    expect(
      screen.getByText('Pulun verildiyi həftə günü; aylıq dövrdə ayın son günü götürülür.'),
    ).toBeTruthy();
    expect(screen.queryByText('Brauzer yaddaşı')).toBeNull();
  });

  test('period pick: one PATCH, toast «İşçi ödəniş dövrü: 2 həftəlik»; the same again sends nothing', async () => {
    const bodies = countRequests('PATCH', '/v1/farm-settings');
    await openSettings();
    const group = screen.getByRole('group', { name: PERIOD });
    expect(
      within(group).getByRole('button', { name: 'Həftəlik' }).getAttribute('aria-pressed'),
    ).toBe('true');
    fireEvent.click(within(group).getByRole('button', { name: '2 həftəlik' }));
    expect(await screen.findByText('İşçi ödəniş dövrü: 2 həftəlik')).toBeTruthy();
    await waitFor(() =>
      expect(
        within(group).getByRole('button', { name: '2 həftəlik' }).getAttribute('aria-pressed'),
      ).toBe('true'),
    );
    fireEvent.click(within(group).getByRole('button', { name: '2 həftəlik' }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    // BW8d3: the backend's name (`wagePayPeriod`, openapi `UpdateFarmSettingsRequestDTO`).
    expect(bodies).toEqual([expect.objectContaining({ farmId: 'f1', wagePayPeriod: 'BIWEEKLY' })]);
  });

  test('day pick «B.» stores Sunday as 0; toast «İşçi ödəniş günü: B.»', async () => {
    const bodies = countRequests('PATCH', '/v1/farm-settings');
    await openSettings();
    const group = screen.getByRole('group', { name: DAY });
    expect(
      within(group)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['B.e', 'Ç.a', 'Ç.', 'C.a', 'C.', 'Ş.', 'B.']);
    expect(within(group).getByRole('button', { name: 'C.' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    fireEvent.click(within(group).getByRole('button', { name: 'B.' }));
    expect(await screen.findByText('İşçi ödəniş günü: B.')).toBeTruthy();
    // BW8d3: `wagePayWeekday` on the wire; the mock keeps its own `payDay` inside.
    await waitFor(() => expect(bodies).toEqual([expect.objectContaining({ wagePayWeekday: 0 })]));
    expect(FARM_SETTINGS.f1?.payDay).toBe(0);
  });

  test('Mühasib reads the chosen period and day as text and the month row (Q341 a)', async () => {
    FARM_SETTINGS.f1!.payPeriod = 'MONTHLY';
    await openSettings('muhasib@shoomla.az');
    expect(screen.queryByRole('group', { name: PERIOD })).toBeNull();
    expect(screen.getByText('Aylıq')).toBeTruthy();
    expect(screen.getByText('C.')).toBeTruthy();
    // The seed's stamp in the machine's time zone (26.10.2026 14:25 in Baku).
    const when = formatDateTime('2026-10-26T10:25:00.000Z');
    expect(within(monthRow()).getByText(`Oktyabr 2026-dən · Elçin Şəfa · ${when}`)).toBeTruthy();
    expect(within(monthRow()).getByText('dəyişdirilmir')).toBeTruthy();
  });
});

describe('RS4b salary start month (P-6 .. P-18, Q342 a, Q343 a)', () => {
  test('«Bütün bağlar»: «Bağ seçin — hər bağın öz ayı»', async () => {
    await openSettings('sahib@shoomla.az', 'all');
    expect(within(monthRow()).getByText('Bağ seçin — hər bağın öz ayı')).toBeTruthy();
  });

  test('a manager on an orchard without a month: «yazılmayıb — yalnız Sahib yazır»', async () => {
    await openSettings('menecer@shoomla.az', 'f2');
    expect(within(monthRow()).getByText('yazılmayıb — yalnız Sahib yazır')).toBeTruthy();
    expect(within(monthRow()).queryByLabelText(MONTH)).toBeNull();
  });

  test('Sahib: empty input keeps «Təsdiqlə…» off; «Geri» sends nothing and keeps the month; confirm writes once', async () => {
    const puts = countRequests('PUT', '/v1/farm-settings/salary-start');
    await openSettings('sahib@shoomla.az', 'f2');
    const input = within(monthRow()).getByLabelText(MONTH);
    const ask = within(monthRow()).getByRole('button', { name: 'Təsdiqlə…' });
    expect(ask).toHaveProperty('disabled', true);
    fireEvent.change(input, { target: { value: '2026-08' } });
    expect(ask).toHaveProperty('disabled', false);
    fireEvent.click(ask);
    const dialog = await screen.findByRole('dialog', { name: MONTH });
    expect(dialog.textContent).toContain(
      'Şamaxı Bağı: maaş uçotu Avqust 2026-dən başlayır. Bundan əvvəlki aylar heç vaxt yoxlanmayacaq. Tarix sonra DƏYİŞDİRİLMİR.',
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Geri' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(input).toHaveProperty('value', '2026-08');
    fireEvent.click(ask);
    const again = await screen.findByRole('dialog', { name: MONTH });
    const confirm = within(again).getByRole('button', { name: 'Təsdiq edirəm' });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    expect(await screen.findByText('Maaş uçotu Avqust 2026-dən başlayır')).toBeTruthy();
    await waitFor(() =>
      expect(within(monthRow()).getByText(/^Avqust 2026-dən · Elçin Şəfa · /)).toBeTruthy(),
    );
    expect(within(monthRow()).getByText('dəyişdirilmir')).toBeTruthy();
    expect(puts).toEqual([{ farmId: 'f2', month: '2026-08' }]);
  });

  test('a month after the current one is refused before the request (Q342 a)', async () => {
    await openSettings('sahib@shoomla.az', 'f2');
    fireEvent.change(within(monthRow()).getByLabelText(MONTH), { target: { value: nextMonth() } });
    expect(within(monthRow()).getByRole('button', { name: 'Təsdiqlə…' })).toHaveProperty(
      'disabled',
      true,
    );
    expect(within(monthRow()).getByText('Cari aydan sonrakı ay seçilə bilməz.')).toBeTruthy();
  });

  test('the typed month is cleared on an orchard switch (Q343 a)', async () => {
    await openSettings('sahib@shoomla.az', 'f2');
    fireEvent.change(within(monthRow()).getByLabelText(MONTH), { target: { value: '2026-05' } });
    // Quba Bağı (its month is set), then back: the Şamaxı input starts empty again.
    act(() => {
      useFarmScopeStore.setState({ selection: 'f1' });
    });
    await waitFor(() => expect(within(monthRow()).getByText('dəyişdirilmir')).toBeTruthy());
    act(() => {
      useFarmScopeStore.setState({ selection: 'f2' });
    });
    await waitFor(() =>
      expect(within(monthRow()).getByLabelText(MONTH)).toHaveProperty('value', ''),
    );
  });

  test('a failed confirm keeps the dialog with an error toast', async () => {
    server.use(
      http.put(`${v1}/farm-settings/salary-start`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
      ),
    );
    await openSettings('sahib@shoomla.az', 'f2');
    fireEvent.change(within(monthRow()).getByLabelText(MONTH), { target: { value: '2026-08' } });
    fireEvent.click(within(monthRow()).getByRole('button', { name: 'Təsdiqlə…' }));
    const dialog = await screen.findByRole('dialog', { name: MONTH });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Təsdiq edirəm' }));
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Təsdiq edirəm' })).toHaveProperty(
        'disabled',
        false,
      ),
    );
    expect(screen.getByRole('dialog', { name: MONTH })).toBeTruthy();
  });
});

describe('RS4b mock backend (AN-272, AN-273)', () => {
  test('PUT salary-start: Sahib only, once, not after the current month, YYYY-MM', async () => {
    expect((await putStart('menecer@shoomla.az', { farmId: 'f2', month: '2026-08' })).status).toBe(
      403,
    );
    expect((await putStart('sahib@shoomla.az', { farmId: 'f1', month: '2026-08' })).status).toBe(
      409,
    );
    expect((await putStart('sahib@shoomla.az', { farmId: 'f2', month: nextMonth() })).status).toBe(
      422,
    );
    expect((await putStart('sahib@shoomla.az', { farmId: 'f2', month: '2026-13' })).status).toBe(
      422,
    );
    const saved = await putStart('sahib@shoomla.az', { farmId: 'f2', month: thisMonth() });
    expect(saved.status).toBe(200);
    // BW8d1: the backend's `salaryStartMonth`, the who as the mock extra (AN-273).
    expect(saved.json.data).toMatchObject({
      salaryStartMonth: thisMonth(),
      salaryStartSetByName: 'Elçin Şəfa',
    });
  });

  test('the «Bu gün» salary groups start at the orchard’s month', async () => {
    const groups = async () =>
      // BW8j2: «Bu gün» reads the months from `GET /v1/finance/salaries/pending` (`/balances/today` is gone).
      ((await api('sahib@shoomla.az', '/finance/salaries/pending?farmId=f1')).json.data ?? []) as {
        month: string;
      }[];
    const before = await groups();
    expect(before.every((group) => group.month >= '2026-10')).toBe(true);
    FARM_SETTINGS.f1!.salaryStart = {
      month: '2026-08',
      setByName: 'x',
      setAt: '2026-08-01T00:00:00Z',
    };
    const after = await groups();
    expect(after.some((group) => group.month < '2026-10')).toBe(true);
  });

  test('wage due dates follow the orchard’s general schedule (P:7799-7807)', () => {
    const today = todayIso();
    const dues = () =>
      wageRows(['f1'], today)
        // A category with its own schedule follows it (AN-254), not the general one.
        .filter(
          (row) => WORKER_CATEGORIES.find((item) => item.id === row.partyId)?.schedule === null,
        )
        .flatMap((row) =>
          row.items.map((item) => ({
            day: item.businessDate,
            due: item.dueDate,
            period: row.schedule.period,
          })),
        );
    FARM_SETTINGS.f1!.payPeriod = 'MONTHLY';
    const monthly = dues();
    expect(monthly.length).toBeGreaterThan(0);
    for (const { day, due, period } of monthly) {
      const [year, month] = day.split('-').map(Number) as [number, number];
      expect(due).toBe(new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10));
      expect(period).toBe('MONTHLY');
    }
    FARM_SETTINGS.f1!.payPeriod = 'WEEKLY';
    FARM_SETTINGS.f1!.payDay = 2;
    for (const { day, due } of dues()) {
      const gap = (Date.parse(due!) - Date.parse(day)) / 86_400_000;
      expect([new Date(`${due}T12:00:00Z`).getUTCDay(), gap >= 0 && gap < 7]).toEqual([2, true]);
    }
  });
});
