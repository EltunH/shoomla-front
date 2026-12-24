// Group OA, slice OA2 (docs/inventory/drafts/oa2-kassa-dashboard.md, behaviour O2-1 .. O2-9): the owner's 2026-12-06
// answers Q674 b (the dashboard «Verəcək» total also counts the party-less payable debt, as Kassa does) and Q684 b
// («Bütün bağlar»: one «Təchizatçısız» line per orchard with its name, as the party rows, P:8317). The app adds nothing
// up: the backend sends `payable.total` with the debt inside and `payableNoPartyByFarm` (BR-157, BR-158); the mock
// (MSW) is that backend.
import { cleanup, screen, within, type BoundFunctions, type queries } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { event } from '@/mocks/finance';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');
const LINE = () => t('finance.balances.noParty');

const summary = (extra: Record<string, unknown>) =>
  HttpResponse.json({
    data: {
      today: { payable: 0, receivable: 0, payableCount: 0, receivableCount: 0 },
      receivableExternal: 0,
      payableExternal: 340_000,
      receivableInterFarm: 0,
      payableInterFarm: 0,
      receivableAging: [],
      ...extra,
    },
  });
const ROWS = [
  {
    partyId: 'pty-s-01',
    farmId: 'f1',
    name: 'AgroKimya MMC',
    type: 'SUPPLIER',
    balance: 50_000,
    aging: null,
    overdueDays: null,
    dueToday: false,
    openCount: 1,
    lastMovementDate: '2026-07-16',
  },
  {
    partyId: 'pty-c-01',
    farmId: 'f2',
    name: 'Bakı Marketləri ASC',
    type: 'CUSTOMER',
    balance: 90_000,
    aging: null,
    overdueDays: null,
    dueToday: false,
    openCount: 1,
    lastMovementDate: '2026-07-20',
  },
];
// The orchard name comes from the user's orchards, as the party rows' (`useBalancesQuery`).
const BY_FARM = [
  { farmId: 'f1', amount: 90_000 },
  { farmId: 'f2', amount: 110_000 },
];
function serve(extra: Record<string, unknown>) {
  server.use(
    http.get(`${v1}/balances/summary`, () => summary(extra)),
    http.get(`${v1}/balances`, ({ request }) => {
      const rows = new URL(request.url).searchParams.get('side') === 'PAYABLE' ? ROWS : [];
      return HttpResponse.json({
        data: rows,
        meta: { requestId: 'r', page: 1, limit: 100, total: rows.length, totalCapped: false },
      });
    }),
  );
}

async function openPayables(selection = 'all') {
  useFarmScopeStore.setState({ selection });
  signInAs(SAHIB);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  const title = t('finance.balances.payableExternal');
  await view.user.click(
    await screen.findByRole('button', { name: (name) => name.startsWith(title) }),
  );
  const heading = await screen.findByRole('heading', {
    name: (name) => name.startsWith(t('finance.balances.payableTitle')),
  });
  return { ...view, section: within(heading.closest('section')!) };
}
const linesOf = async (section: BoundFunctions<typeof queries>) =>
  (await section.findAllByText(LINE())).map((name) => name.closest<HTMLElement>('[data-row]')!);

describe('OA2 Q684 b: «Bütün bağlar» one «Təchizatçısız» line per orchard', () => {
  test('O2-1: the breakdown → a line per orchard, the orchard name as the party rows, last, no «Ödə»', async () => {
    serve({ payableNoParty: 200_000, payableNoPartyByFarm: BY_FARM });
    const { section } = await openPayables();
    const lines = await linesOf(section);
    expect(lines).toHaveLength(2);
    expect(plain(lines[0]!.textContent)).toContain('Quba Bağı · son hərəkət —');
    expect(plain(lines[0]!.textContent)).toContain(plain(formatMoney(90_000)));
    expect(plain(lines[1]!.textContent)).toContain('Şamaxı Bağı · son hərəkət —');
    expect(plain(lines[1]!.textContent)).toContain(plain(formatMoney(110_000)));
    for (const line of lines) {
      expect(within(line).getByText(t('finance.balances.types.SUPPLIER'))).toBeVisible();
      expect(within(line).queryByRole('button')).toBeNull();
    }
    // Q675 a: after every party row.
    const rows = [...lines[0]!.parentElement!.querySelectorAll('[data-row]')];
    expect(rows.slice(-2)).toEqual(lines);
  });

  test('O2-2: no breakdown (the real backend today) → one line, the Σ, no orchard name', async () => {
    serve({ payableNoParty: 200_000 });
    const { section } = await openPayables();
    const lines = await linesOf(section);
    expect(lines).toHaveLength(1);
    expect(plain(lines[0]!.textContent)).toContain(plain(formatMoney(200_000)));
    expect(plain(lines[0]!.textContent)).not.toContain('Bağı ·');
  });

  test('O2-3: one orchard picked → one line, the orchard Σ, no orchard name, even with a breakdown', async () => {
    serve({ payableNoParty: 90_000, payableNoPartyByFarm: [BY_FARM[0]] });
    const { section } = await openPayables('f1');
    const lines = await linesOf(section);
    expect(lines).toHaveLength(1);
    expect(within(lines[0]!).getByText('son hərəkət —')).toBeVisible();
    expect(plain(lines[0]!.textContent)).not.toContain('Quba Bağı');
  });

  test('O2-4: another type chip hides every line; «Hamısı» shows them again (Q675 a)', async () => {
    serve({ payableNoParty: 200_000, payableNoPartyByFarm: BY_FARM });
    const { section, user } = await openPayables();
    expect(await linesOf(section)).toHaveLength(2);
    await user.click(section.getByRole('button', { name: t('finance.balances.types.CUSTOMER') }));
    expect(section.queryByText(LINE())).toBeNull();
    await user.click(section.getByRole('button', { name: t('finance.cashbook.all') }));
    expect(await linesOf(section)).toHaveLength(2);
  });
});

/** What the mock backend answers Sahib on a route. */
async function mockRead<T>(path: string) {
  const user = USERS.find((item) => item.email === SAHIB)!;
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return ((await response.json()) as { data: T }).data;
}
type Dash = { payable: { total: number; grandTotal: number }; expected: number };
type Kassa = {
  payableNoParty?: number;
  payableNoPartyByFarm?: { farmId: string; amount: number; lastDate?: string | null }[];
};
const seed = (farmId: string, docNo: string, amount: number) => {
  db.financeEvents = [
    event({
      farmId,
      docNo,
      kind: 'CAPEX',
      categoryId: 'fc-f1-well-water',
      amount,
      payment: 'OWED',
      partyId: null,
      note: `Tara alışı (${docNo})`,
      assignedById: 'emp-f1-1',
    }),
    ...db.financeEvents,
  ];
};

describe('OA2 the mock backend', () => {
  test('O2-5, O2-6: Q674 b: the dashboard payable total and «Olacaq pul» count the party-less debt, as Kassa', async () => {
    const before = await mockRead<Dash>('/dashboard/summary?farmId=f1');
    seed('f1', 'TA-301', 900);
    const after = await mockRead<Dash>('/dashboard/summary?farmId=f1');
    const kassa = await mockRead<Kassa>('/balances/summary?farmId=f1');
    expect(kassa.payableNoParty).toBe(900);
    expect(after.payable.total - before.payable.total).toBe(900);
    expect(after.expected - before.expected).toBe(-900);

    // The card shows the backend's figure.
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    renderApp(MODULE_PATHS.dashboard);
    const region = await screen.findByRole('region', { name: 'Borclar' });
    const card = await within(region).findByRole('link', { name: /^Verəcək/ });
    expect(plain(card.querySelector('[data-value]')?.textContent)).toBe(
      plain(formatMoney(after.payable.grandTotal)),
    );
  });

  test('O2-7: «Bütün bağlar» dashboard total counts both orchards’ party-less debt', async () => {
    const before = await mockRead<Dash>('/dashboard/summary?farmId=all');
    seed('f1', 'TA-302', 900);
    seed('f2', 'TA-303', 1_100);
    const after = await mockRead<Dash>('/dashboard/summary?farmId=all');
    expect(after.payable.total - before.payable.total).toBe(2_000);
  });

  test('O2-8, O2-9: Q684 b: the summary breaks the debt down per orchard; the Kassa list shows a line each', async () => {
    seed('f1', 'TA-304', 900);
    seed('f2', 'TA-305', 1_100);
    const kassa = await mockRead<Kassa>('/balances/summary?farmId=all');
    expect(kassa.payableNoParty).toBe(2_000);
    // OA5: each item also carries `lastDate` (BR-158); `event` dates a record 2026-09-15.
    expect(kassa.payableNoPartyByFarm).toEqual([
      { farmId: 'f1', amount: 900, lastDate: '2026-09-15' },
      { farmId: 'f2', amount: 1_100, lastDate: '2026-09-15' },
    ]);
    cleanup();
    const { section } = await openPayables();
    const lines = await linesOf(section);
    expect(lines.map((line) => plain(line.textContent))).toEqual([
      expect.stringContaining(`Quba Bağı · son hərəkət ${plain(formatDate('2026-09-15'))}`),
      expect.stringContaining(`Şamaxı Bağı · son hərəkət ${plain(formatDate('2026-09-15'))}`),
    ]);
    expect(plain(lines[0]!.textContent)).toContain('9 ₼');
    expect(plain(lines[1]!.textContent)).toContain('11 ₼');
  });
});
