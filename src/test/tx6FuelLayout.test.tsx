// TX6 (docs/inventory/drafts/tx6-fuel-layout.md «Tests to write first» T1 .. T11): the «Yanacaq» tab from the mock's
// own fuel ledger (src/mocks/fuel.ts seed): tanks, the litre debts per orchard, the YN journal, the detail per kind.
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MACHINES } from '@/mocks/machinery';
import { env } from '@/shared/config/env';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const FUEL = '/machinery?tab=fuel';

function open(email = 'sahib@shoomla.az', farm = 'f1') {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  return renderApp(FUEL);
}

const row = (docNo: string) => screen.findByRole('button', { name: new RegExp(`^${docNo}\\D`) });
const text = (value: string | RegExp) => screen.findByText(value);

const tank = (over: Record<string, unknown>) => ({
  id: 'tk-x',
  createdAt: '2026-08-01T08:00:00.000Z',
  updatedAt: '2026-08-01T08:00:00.000Z',
  farmId: 'f1',
  name: 'Sınaq çəni',
  capacityMilli: 1_000_000,
  minMilli: null,
  leftMilli: 100_000,
  leftValue: 11_000,
  fillPct: 10,
  low: false,
  recountDue: false,
  ...over,
});
const serveTanks = (data: unknown[]) =>
  server.use(
    http.get(`${v1}/fuel-tanks`, () =>
      HttpResponse.json({
        data,
        meta: { page: 1, limit: 100, total: data.length, totalCapped: false },
      }),
    ),
  );

test('T1 B6-1: the fuel tab reads tanks, debts and the journal of the orchard and shows them', async () => {
  const reads = recordRequests('GET', /\/v1\/(fuel-tanks|fuel-moves|fuel\/external-debts)$/);
  open();
  expect(await screen.findByRole('heading', { name: 'Əsas çən' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Ehtiyat çən' })).toBeVisible();
  expect(screen.getByText(/^Quba Bağı · tutum 2\s000 L · min hədd 200 L$/)).toBeVisible();
  expect(screen.getByText(/^Quba Bağı · tutum yazılmayıb · min hədd 100 L$/)).toBeVisible();
  expect(screen.getByText('500 L')).toBeVisible();
  expect(screen.getByText(/^dəyəri 590,75\s₼$/)).toBeVisible();
  expect(screen.getAllByText(t('machinery.fuel.tank.batches'))).toHaveLength(2);
  expect(screen.getByText(/^150 L × 1,10\s₼\/L — 27\.08\.2026$/)).toBeVisible();
  expect(screen.getByText('+ daha 2 partiya')).toBeVisible();
  for (const name of ['purchase', 'issue', 'count', 'tank'] as const) {
    expect(screen.getByRole('button', { name: t(`machinery.fuel.actions.${name}`) })).toBeVisible();
  }
  expect(await text(t('machinery.fuel.debts.title'))).toBeVisible();
  expect(screen.getByText('Aaf Meyvə MMC')).toBeVisible();
  expect(screen.getByText('40 L')).toBeVisible();
  expect(await row('YN-013')).toBeVisible();
  expect(screen.getAllByTitle(t('machinery.fuel.journal.open'))).toHaveLength(13);
  // LT (owner 2026-12-20): the caption moved into the «i» (ltMachineryText.test.tsx reads it).
  expect(screen.queryByText(t('machinery.fuel.footer', { term: 'kvartal' }))).toBeNull();
  expect(screen.queryByText(t('machinery.footer'))).not.toBeInTheDocument();
  await waitFor(() => expect(reads.length).toBe(3));
  expect(reads.every((url) => new URL(url).searchParams.get('farmId') === 'f1')).toBe(true);
});

test('T2 B6-2 .. B6-4: capacity, low and batch variants of a tank card', async () => {
  serveTanks([
    tank({ id: 'a', name: 'Tutumsuz', capacityMilli: null, fillPct: null }),
    tank({ id: 'b', name: 'Az qalan', minMilli: 200_000, low: true, fillPct: 0 }),
    tank({ id: 'c', name: 'Dolu', fillPct: 150 }),
  ]);
  open();
  const card = async (name: string) =>
    (await screen.findByRole('heading', { name })).closest('article')!;
  expect(within(await card('Tutumsuz')).queryByTestId('fuel-fill')).toBeNull();
  expect(within(await card('Tutumsuz')).getByText(/tutum yazılmayıb/)).toBeVisible();
  const low = await card('Az qalan');
  expect(within(low).getByText('MİNİMUM HƏDDƏN AŞAĞI — qalıq 100 L, hədd 200 L')).toBeVisible();
  expect(within(low).getByTestId('fuel-fill')).toHaveStyle({ width: '2%' });
  expect(within(low).getByTestId('fuel-fill').className).toContain('bg-[#dc2626]');
  expect(within(await card('Dolu')).getByTestId('fuel-fill')).toHaveStyle({ width: '100%' });
  // No batch list served (the real backend, AN-373): no batch box.
  expect(screen.queryByText(t('machinery.fuel.tank.batches'))).not.toBeInTheDocument();
});

test('T3 B6-5, B6-6: the kənar block per orchard, gone with no debt', async () => {
  const reads = recordRequests('GET', '/v1/fuel/external-debts');
  server.use(
    http.get(`${v1}/fuel/external-debts`, () =>
      HttpResponse.json({
        data: [],
        meta: { page: 1, limit: 100, total: 0, totalCapped: false },
      }),
    ),
  );
  open();
  expect(await row('YN-013')).toBeVisible();
  await waitFor(() => expect(reads).toHaveLength(1));
  expect(new URL(reads[0]!).searchParams.get('farmId')).toBe('f1');
  expect(screen.queryByText(t('machinery.fuel.debts.title'))).not.toBeInTheDocument();
  expect(screen.queryByText(t('machinery.fuel.debts.foot'))).not.toBeInTheDocument();
});

test('T4 B6-7: the journal asks for 60 rows', async () => {
  const reads = recordRequests('GET', /\/v1\/fuel-moves$/);
  open();
  expect(await row('YN-001')).toBeVisible();
  const params = new URL(reads[0]!).searchParams;
  expect([params.get('page'), params.get('limit')]).toEqual(['1', '60']);
});

test('T5 B6-8, B6-9: journal text and detail rows of each kind; a deleted machine keeps its name', async () => {
  MACHINES.find((machine) => machine.id === 'mc-f1-mtz82')!.deletedAt = '2026-12-01T10:00:00.000Z';
  const user = userEvent.setup();
  open();
  expect(await text('300 L × 1,10 ₼/L = 330 ₼ · Yara Azerbaijan')).toBeVisible();
  expect(await text(/^50 L → Belarus MTZ-82 · sürücü .+ · FIFO 55 ₼$/)).toBeVisible();
  expect(await text(/^30 L → Generator · FIFO 33 ₼ · .+kvartal$/i)).toBeVisible();
  expect(await text('60 L → KƏNAR: Aaf Meyvə MMC · FIFO 66 ₼')).toBeVisible();
  expect(await text('20 L geri — Aaf Meyvə MMC')).toBeVisible();
  expect(
    await text('fakt 370 L · gözlənilən 380 L · fərq -10 L · itki dəyəri 11 ₼ · Buxarlanma'),
  ).toBeVisible();
  expect(await text('fakt 475 L · gözlənilən 470 L · fərq +5 L · Ölçü xətası')).toBeVisible();
  expect(await text(/^20 L → Belarus MTZ-82 · FIFO 23 ₼ · iş qeydinə bağlı · .+$/)).toBeVisible();

  const detail = async (docNo: string) => {
    await user.click(await row(docNo));
    return screen.findByRole('dialog', { name: `${docNo} — yanacaq qeydi` });
  };
  const close = async (dialog: HTMLElement) => {
    await user.click(within(dialog).getByRole('button', { name: 'Bağla' }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  };
  let dialog = await detail('YN-003');
  expect(within(dialog).getByText('Alış · 27.08.2026')).toBeVisible();
  expect(within(dialog).getByText('Əsas çən · Quba Bağı')).toBeVisible();
  expect(await within(dialog).findByText('YN-003 — ödənilib (kassadan çıxıb)')).toBeVisible();
  expect(within(dialog).getByText('Ödəyən')).toBeVisible();
  expect(within(dialog).getByText(t('machinery.fuel.detail.mayaText'))).toBeVisible();
  expect(within(dialog).getByText(/^Elçin Şəfa · 27\.08\.2026/)).toBeVisible();
  await close(dialog);
  dialog = await detail('YN-004');
  expect(
    await within(dialog).findByText('YN-004 — nisyə — tərəfin verəcəyinə düşüb'),
  ).toBeVisible();
  expect(within(dialog).queryByText('Ödəyən')).not.toBeInTheDocument();
  await close(dialog);
  dialog = await detail('YN-007');
  expect(await within(dialog).findByText('Kənar şəxs: Aaf Meyvə MMC')).toBeVisible();
  expect(within(dialog).getByText('66 ₼ — litr-borc, mayaya girmir')).toBeVisible();
  await close(dialog);
  dialog = await detail('YN-009');
  expect(await within(dialog).findByText('-10 L — itki dəyəri 11 ₼ (mayaya girmir)')).toBeVisible();
  expect(within(dialog).getByText('Buxarlanma')).toBeVisible();
  await close(dialog);
  dialog = await detail('YN-008');
  expect(await within(dialog).findByText('Kimdən')).toBeVisible();
  await close(dialog);
  dialog = await detail('YN-005');
  expect(await within(dialog).findByText('Belarus MTZ-82')).toBeVisible();
  expect(within(dialog).getByText(/^55 ₼ — maya hovuzuna düşüb/)).toBeVisible();
});

test('T6 B6-10, B6-11: a row opens the detail by click and Enter; Escape and «Bağla» close it', async () => {
  const user = userEvent.setup();
  open();
  (await row('YN-013')).focus();
  await user.keyboard('{Enter}');
  const dialog = await screen.findByRole('dialog', { name: 'YN-013 — yanacaq qeydi' });
  await user.keyboard('{Escape}');
  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  await user.click(await row('YN-012'));
  const again = await screen.findByRole('dialog', { name: 'YN-012 — yanacaq qeydi' });
  await user.click(within(again).getByRole('button', { name: 'Bağla' }));
  await waitFor(() => expect(again).not.toBeInTheDocument());
});

test('T7 B6-12: the no-tank box with «+ Çən yarat» for a writer; no debts or journal read', async () => {
  const reads = recordRequests('GET', /\/v1\/(fuel-moves|fuel\/external-debts)$/);
  open('yeni@shoomla.az', 'f3');
  expect(await text(t('machinery.fuel.noTank.title'))).toBeVisible();
  expect(screen.getByRole('button', { name: '+ Çən yarat' })).toBeVisible();
  expect(screen.queryByText(t('machinery.fuel.footer'))).not.toBeInTheDocument();
  expect(reads).toEqual([]);
});

test('T8 B6-13, B6-14: read-only roles get no write control; Menecer gets no ×', async () => {
  for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
    open(email);
    expect(await row('YN-013')).toBeVisible();
    for (const name of [
      t('machinery.fuel.actions.purchase'),
      t('machinery.fuel.tank.edit'),
      t('machinery.fuel.tank.delete'),
      t('machinery.fuel.debts.return'),
    ]) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
    cleanup();
  }
  open('menecer@shoomla.az');
  expect(await row('YN-013')).toBeVisible();
  expect(screen.getByRole('button', { name: t('machinery.fuel.actions.purchase') })).toBeVisible();
  expect(screen.getAllByRole('button', { name: t('machinery.fuel.tank.edit') })).toHaveLength(2);
  expect(screen.getByRole('button', { name: t('machinery.fuel.debts.return') })).toBeVisible();
  expect(screen.queryByRole('button', { name: t('machinery.fuel.tank.delete') })).toBeNull();
});

test('T9 B6-15: «Bütün bağlar» merges the orchards and writes nothing', async () => {
  const reads = recordRequests('GET', /\/v1\/fuel-tanks$/);
  open('teskilat@shoomla.az', 'all');
  expect(await screen.findByRole('heading', { name: 'Sezon çəni' })).toBeVisible();
  expect(await screen.findByRole('heading', { name: 'Böyük çən' })).toBeVisible();
  expect(await text(t('machinery.allFarmsNotice'))).toBeVisible();
  expect(await row('YN-002')).toBeVisible();
  // f4 four moves (AM5 added its two counts), f5 one.
  expect(screen.getAllByTitle(t('machinery.fuel.journal.open'))).toHaveLength(5);
  expect(screen.queryByRole('button', { name: t('machinery.fuel.actions.purchase') })).toBeNull();
  expect(screen.queryByRole('button', { name: t('machinery.fuel.tank.edit') })).toBeNull();
  expect(reads.map((url) => new URL(url).searchParams.get('farmId')).sort()).toEqual(['f4', 'f5']);
});

test('T10 B6-16: a failed read shows the error with a retry', async () => {
  const user = userEvent.setup();
  server.use(
    http.get(
      `${v1}/fuel-tanks`,
      () => HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 }),
      { once: true },
    ),
  );
  open();
  await user.click(await screen.findByRole('button', { name: t('common.actions.retry') }));
  expect(await screen.findByRole('heading', { name: 'Əsas çən' })).toBeVisible();
});

test('T11 B6-17: Tab order of the tab', async () => {
  const user = userEvent.setup();
  open();
  expect(await row('YN-013')).toBeVisible();
  await screen.findByText('Aaf Meyvə MMC');
  screen.getByRole('tab', { name: t('machinery.tabs.fuel') }).focus();
  const names: string[] = [];
  for (let step = 0; step < 12; step += 1) {
    await user.tab();
    names.push(
      document.activeElement?.getAttribute('aria-label') ??
        document.activeElement?.textContent ??
        '',
    );
  }
  expect(names.slice(0, 11)).toEqual([
    t('machinery.fuel.actions.purchase'),
    t('machinery.fuel.actions.issue'),
    t('machinery.fuel.actions.count'),
    t('machinery.fuel.actions.tank'),
    t('machinery.fuel.tank.edit'),
    t('machinery.fuel.tank.delete'),
    t('machinery.fuel.tank.edit'),
    t('machinery.fuel.tank.delete'),
    // LT: the «i» of the debts title, then the «i» of the journal title.
    t('common.explain'),
    t('machinery.fuel.debts.return'),
    t('common.explain'),
  ]);
  expect(names[11]).toMatch(/^YN-013/);
});
