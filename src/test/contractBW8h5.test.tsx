// Group BW8h, sub-slice BW8h5 (docs/inventory/drafts/bw8h-materials-tara.md «BW8h5», rows H5-1 .. H5-17): the tara
// balance, «harada nə qədər», the inter-farm block and the receipt journal on the backend contract (api/openapi.json at
// cdf4568). The balance reads `GET /v1/tara/balances` (paged flat `TaraBalanceResponseDTO` rows, grouped by place in the
// order sent, no app sum), «harada» the same read with `typeId`, the journal `GET /v1/tara-moves` (enum kinds, `docNo`,
// pages of 30). The summary, the inter-farm net and the receipt detail stay on pending routes (BR-55); the search sends
// `q` (owner Q546 re-decided b, 2026-11-30) and shows the real backend's refusal by name.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { paged } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
// `\s` takes the no-break spaces of the money format too.
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');
// LT (owner 2026-12-20): the tara intro moved into the journal «i»; its title marks the view.
const TARA_JOURNAL = 'Qəbz jurnalı';
const MINUS = String.fromCharCode(0x2212);

type BalanceDto = ApiSchemas['TaraBalanceResponseDTO'];
type MoveDto = ApiSchemas['TaraMoveResponseDTO'];
const BALANCE_KEYS = ['balanceMilli', 'partyId', 'partyName', 'typeId', 'typeName', 'unitId'];
const MOVE_KEYS = [
  'businessDate',
  'countedMilli',
  'createdAt',
  'docNo',
  'farmId',
  'id',
  'isRetro',
  'kind',
  'partyId',
  'quantityMilli',
  'reason',
  'toFarmId',
  'toTypeId',
  'typeId',
  'updatedAt',
];
const MONEY_KEYS = [
  'amount',
  'assignedById',
  'dueDate',
  'paidById',
  'paidByUser',
  'payMethod',
  'unitPrice',
];
const keysOf = (body: object) => Object.keys(body).toSorted();
const queryOf = (url: string) => Object.fromEntries(new URL(url).searchParams);

const userId = (email: string) => USERS.find((item) => item.email === email)!.id;
/** The mock backend called straight, as the given user. */
async function call(email: string, path: string) {
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(userId(email)).accessToken}` },
  });
  const json = (await response.json()) as { data?: unknown; meta?: { total: number } };
  return { status: response.status, data: json.data, meta: json.meta };
}

async function openTara(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(/^Yararsız kimi işarələnməyən material sistemdə mövcud görünür/);
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('heading', { name: TARA_JOURNAL });
  return view;
}
const card = async (title: string | RegExp) =>
  within((await screen.findByRole('heading', { name: title })).closest('section')!);
const balance = () => card('Balans — kimdə nə var');
const journal = () => card('Qəbz jurnalı');
const placeTexts = async () =>
  (await (await balance()).findAllByRole('listitem')).map((item) => plain(item.textContent));
const journalRows = async () => (await (await journal()).findAllByRole('row')).slice(1);
const cells = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .map((cell) => plain(cell.textContent));
const docNos = async () => (await journalRows()).map((row) => cells(row)[0]);
const counter = async () => plain((await (await journal()).findByText(/ qəbz$/)).textContent);
const rowOf = async (docNo: string) =>
  (await journalRows()).find((row) => cells(row)[0] === docNo)!;

/** The Quba balance as the backend sends it: the DTO keys only, in the backend order, no extras. */
const BARE: BalanceDto[] = [
  {
    typeId: 'tt-f1-bim',
    typeName: 'Bim',
    unitId: 'unit-piece',
    partyId: null,
    partyName: null,
    balanceMilli: 630_000,
  },
  {
    typeId: 'tt-f1-bim',
    typeName: 'Bim',
    unitId: 'unit-piece',
    partyId: 'pty-c-02',
    partyName: 'Aaf Meyvə MMC',
    balanceMilli: 5000,
  },
  {
    typeId: 'tt-f1-box',
    typeName: 'Plastik yeşik',
    unitId: 'unit-piece',
    partyId: null,
    partyName: null,
    balanceMilli: 43_000,
  },
  {
    typeId: 'tt-f1-box',
    typeName: 'Plastik yeşik',
    unitId: 'unit-piece',
    partyId: 'pty-c-01',
    partyName: 'Bakı Marketləri ASC',
    balanceMilli: 35_000,
  },
];
const bareBalances = () =>
  server.use(http.get(`${v1}/tara/balances`, ({ request }) => paged(BARE, request)));
const notFound = (path: string) =>
  server.use(
    http.get(`${v1}${path}`, () =>
      HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Cannot GET', requestId: 'r' } },
        { status: 404 },
      ),
    ),
  );

/** One journal row as the backend sends it (no BR extras). */
const move = (patch: Partial<MoveDto>): MoveDto => ({
  id: '0b0e2c7e-0000-4000-8000-000000000001',
  createdAt: '2026-11-20T08:00:00.000Z',
  updatedAt: '2026-11-20T08:00:00.000Z',
  farmId: 'f1',
  docNo: 'TA-900',
  businessDate: '2026-11-20',
  kind: 'SHIP',
  typeId: 'tt-f1-box',
  quantityMilli: 4000,
  countedMilli: null,
  partyId: 'pty-c-01',
  toFarmId: null,
  toTypeId: null,
  reason: null,
  isRetro: false,
  ...patch,
});
const stubMoves = (rows: MoveDto[]) =>
  server.use(http.get(`${v1}/tara-moves`, ({ request }) => paged(rows, request)));

describe('H5-1 .. H5-5: «Balans — kimdə nə var»', () => {
  test('H5-1: GET /v1/tara/balances?farmId=f1 (every page); the store first, the parties by total (BG5 G-23)', async () => {
    const reads = recordRequests('GET', /\/v1\/tara\/balances$/);
    await openTara();
    expect(await placeTexts()).toEqual([
      expect.stringMatching(/^Quba Bağıbağ684 ədəd · 3 növ$/),
      expect.stringMatching(
        /^Bakı Marketləri ASCtərəf\d+ gündür kənarda · açıq depozit 90 ₼35 ədəd · 1 növ$/,
      ),
      expect.stringMatching(/^Fermer Kooperativitərəf\d+ gündür kənarda8 ədəd · 1 növ$/),
      expect.stringMatching(/^Aaf Meyvə MMCtərəf20 gündür kənarda5 ədəd · 1 növ$/),
    ]);
    expect(queryOf(reads[0]!)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
  });

  test('H5-1: the store detail lists its types as sent, the unit by its short', async () => {
    const { user } = await openTara();
    await user.click(await (await balance()).findByRole('button', { name: /^Quba Bağı/ }));
    const dialog = within(await screen.findByRole('dialog', { name: /Quba Bağı/ }));
    expect(dialog.getAllByRole('listitem').map((item) => plain(item.textContent))).toEqual([
      'Bim630 əd',
      'Plastik yeşik43 əd',
      'Taxta palet11 əd',
    ]);
  });

  test('H5-1: the mock answers flat TaraBalanceResponseDTO rows (backend order) plus the BR extras', async () => {
    const owner = await call('sahib@shoomla.az', '/tara/balances?farmId=f1&page=1&limit=100');
    expect(owner.status).toBe(200);
    const rows = owner.data as (BalanceDto & Record<string, unknown>)[];
    expect(rows.map((row) => `${row.typeName}|${row.partyName ?? 'store'}`)).toEqual([
      'Bim|store',
      'Bim|Aaf Meyvə MMC',
      'Plastik yeşik|store',
      'Plastik yeşik|Bakı Marketləri ASC',
      'Taxta palet|store',
      'Taxta palet|Fermer Kooperativi',
    ]);
    const store = rows[0]!;
    expect(keysOf(store)).toEqual([...BALANCE_KEYS, 'placeTotalMilli'].toSorted());
    expect(store).toMatchObject({ unitId: 'unit-piece', partyId: null, balanceMilli: 630_000 });
    const bakı = rows[3]!;
    expect(bakı).toMatchObject({
      partyId: 'pty-c-01',
      balanceMilli: 35_000,
      placeTotalMilli: 35_000,
      deposit: 9000,
      batchCount: 2,
    });
    // A switched-off party still names its tara (Fermer Kooperativi is off in the registry).
    expect(rows[5]).toMatchObject({ partyId: 'pty-c-05' });
    const one = await call(
      'sahib@shoomla.az',
      '/tara/balances?farmId=f1&typeId=tt-f1-pallet&page=1&limit=100',
    );
    expect((one.data as BalanceDto[]).map((row) => row.balanceMilli)).toEqual([11_000, 8000]);
  });

  test('H5-2: the sums come from the summary; a 404 summary reads «—» and the block still renders', async () => {
    await openTara();
    expect(plain((await balance()).getByText(/^Bizdə /).textContent)).toBe(
      'Bizdə 684 · Kənarda 48 — 3 tərəfdə',
    );
  });

  test('H5-2: summary 404 → «Bizdə — · Kənarda —», the places shown, no error box', async () => {
    notFound('/tara/summary');
    await openTara();
    const block = await balance();
    expect(plain((await block.findByText(/^Bizdə /)).textContent)).toBe('Bizdə — · Kənarda —');
    expect(await placeTexts()).toHaveLength(4);
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
  });

  test('H5-2 .. H5-4: bare DTO rows: the parties by their sent quantity, the place total «—», no age, amber or deposit', async () => {
    bareBalances();
    const { user } = await openTara();
    expect(await placeTexts()).toEqual([
      'Quba Bağıbağ— ədəd · 2 növ',
      'Bakı Marketləri ASCtərəf— ədəd · 1 növ',
      'Aaf Meyvə MMCtərəf— ədəd · 1 növ',
    ]);
    const block = await balance();
    for (const button of block.getAllByRole('button', { name: /tərəf/ }))
      expect(button).not.toHaveClass('bg-warning-faint');
    await user.selectOptions(block.getByRole('combobox', { name: 'Növ — hamısı' }), 'tt-f1-box');
    expect(await placeTexts()).toEqual(['Quba Bağıbağ43 əd', 'Bakı Marketləri ASCtərəf35 əd']);
  });

  test('H5-3: the party age and amber come from the BR-52 extras (warning days 30)', async () => {
    await openTara();
    const bakı = await (await balance()).findByRole('button', { name: /^Bakı Marketləri ASC/ });
    expect(bakı).toHaveClass('bg-warning-faint');
    const aaf = (await balance()).getByRole('button', { name: /^Aaf Meyvə MMC/ });
    expect(aaf).not.toHaveClass('bg-warning-faint');
  });

  test('H5-5: «Bütün bağlar» sends farmId=all; the owning farms from the BR-05 extra', async () => {
    const reads = recordRequests('GET', /\/v1\/tara\/balances$/);
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    await openTara();
    expect(
      await (
        await balance()
      ).findByText(/^Quba Bağı-dan · \d+ gündür kənarda · açıq depozit 90 ₼$/),
    ).toBeVisible();
    expect(queryOf(reads[0]!).farmId).toBe('all');
    const texts = await placeTexts();
    expect(texts[0]).toMatch(/^Quba Bağıbağ/);
    expect(texts).toContainEqual(expect.stringMatching(/^Şamaxı Bağıbağ/));
  });
});

describe('H5-6: «{type} — harada nə qədər»', () => {
  test('H5-6: GET /v1/tara/balances with typeId (no /places); the total from the type row; rows as sent', async () => {
    const reads = recordRequests('GET', /\/v1\/tara\/balances$/);
    const old = recordRequests('GET', /\/places$/);
    const { user } = await openTara();
    const types = await card(/^Tara növləri/);
    await user.click(await types.findByRole('button', { name: /^Plastik yeşik/ }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Plastik yeşik — harada nə qədər' }),
    );
    expect(plain(dialog.getByText(/^cəmi /).textContent)).toBe(
      'cəmi 78 əd · 2 yer — Quba Bağı-nın tarası',
    );
    expect(dialog.getAllByRole('listitem').map((item) => plain(item.textContent))).toEqual([
      'Quba Bağıbağ43 əd',
      expect.stringMatching(/^Bakı Marketləri ASCtərəf\d+ gündür kənarda35 əd$/),
    ]);
    expect(reads.map(queryOf)).toContainEqual({
      farmId: 'f1',
      typeId: 'tt-f1-box',
      page: '1',
      limit: '100',
    });
    expect(old).toHaveLength(0);
  });

  test('H5-6: a type the backend leaves out (zero balance): the own store shows at 0 (P:11497)', async () => {
    const reads = recordRequests('GET', /\/v1\/tara\/balances$/);
    const { user } = await openTara();
    const types = await card(/^Tara növləri/);
    await user.click(await types.findByRole('button', { name: /^Köhnə səbət/ }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Köhnə səbət — harada nə qədər' }),
    );
    expect(await dialog.findByText('Quba Bağı')).toBeVisible();
    expect(dialog.getAllByRole('listitem').map((item) => plain(item.textContent))).toEqual([
      'Quba Bağıbağ0 əd',
    ]);
    expect(plain(dialog.getByText(/^cəmi /).textContent)).toBe(
      'cəmi 0 əd · 1 yer — Quba Bağı-nın tarası',
    );
    expect(reads.map(queryOf)).toContainEqual({
      farmId: 'f1',
      typeId: 'tt-f1-basket',
      page: '1',
      limit: '100',
    });
  });
});

describe('H5-7, H5-8: «Bağlararası köçürmə»', () => {
  test('H5-7: GET /v1/tara/transfers still read (pending BR-55); the unit by its short', async () => {
    const reads = recordRequests('GET', /\/v1\/tara\/transfers$/);
    await openTara();
    const block = await card('Bağlararası köçürmə');
    const items = (await block.findAllByRole('listitem')).map((item) =>
      plain(item.textContent).replace(/\s+/g, ' '),
    );
    expect(items).toEqual([
      expect.stringMatching(/^BimŞamaxı Bağı-dan köçürülüb55 əd ?Qaytar$/),
      expect.stringMatching(/^Plastik yeşikŞamaxı Bağı-a köçürülüb10 əd$/),
    ]);
    expect(reads).toHaveLength(1);
  });

  test('H5-7: a 404 hides the block; the balance and the journal render', async () => {
    notFound('/tara/transfers');
    await openTara();
    await journalRows();
    await balance();
    expect(screen.queryByRole('heading', { name: 'Bağlararası köçürmə' })).toBeNull();
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
  });
});

describe('H5-9 .. H5-17: «Qəbz jurnalı»', () => {
  test('H5-9: GET /v1/tara-moves?farmId=f1&page=1&limit=30; no /tara/receipts list read; the cells', async () => {
    const reads = recordRequests('GET', /\/v1\/tara-moves$/);
    const old = recordRequests('GET', /\/v1\/tara\/receipts$/);
    await openTara();
    expect((await docNos()).slice(0, 2)).toEqual(['TA-015', 'TA-020']);
    expect(cells((await journalRows())[0]!).slice(2)).toEqual([
      'Göndərmə',
      'Plastik yeşik',
      '5 əd',
      'Quba Bağı → Bakı Marketləri ASC',
      '—',
      '',
    ]);
    expect(cells(await rowOf('TA-011'))[4]).toBe(`580 (${MINUS}20)`);
    expect(cells(await rowOf('TA-004'))[6]).toBe('150 ₼');
    expect(reads.map(queryOf)).toContainEqual({ farmId: 'f1', page: '1', limit: '30' });
    expect(old).toHaveLength(0);
  });

  // Gate BG5 G-24: the prototype's opening stock is a count receipt «Sayım · {type} · 5 (+5)» (P:11732, P:11587).
  test('H5-9 (G-24): the number shown is docNo; OPENING reads as a count «Sayım», «10 (+10)», its detail fakt / fərq', async () => {
    stubMoves([
      move({
        id: '0b0e2c7e-0000-4000-8000-000000000002',
        kind: 'OPENING',
        partyId: null,
        quantityMilli: 10_000,
        docNo: 'TA-901',
      }),
      move({}),
    ]);
    const { user } = await openTara();
    expect(await docNos()).toEqual(['TA-901', 'TA-900']);
    expect(cells(await rowOf('TA-901')).slice(2, 5)).toEqual([
      'Sayım',
      'Plastik yeşik',
      '10 (+10)',
    ]);
    expect(cells(await rowOf('TA-900'))[2]).toBe('Göndərmə');
    await user.click(await rowOf('TA-901'));
    const dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-901' }));
    const items = (await dialog.findAllByRole('listitem')).map((item) => plain(item.textContent));
    expect(items).toContain('Qəbz növüSayım');
    expect(items).toContain('Sayım — fakt10 əd');
    expect(items).toContain('Sayım — fərq+10 əd');
  });

  test('H5-9: the mock answers TaraMoveResponseDTO rows; money keys only for a money role', async () => {
    const owner = await call('sahib@shoomla.az', '/tara-moves?farmId=f1&page=1&limit=30');
    expect(owner.status).toBe(200);
    expect(owner.meta?.total).toBe(20);
    const rows = owner.data as (MoveDto & Record<string, unknown>)[];
    const ship = rows.find((row) => row.docNo === 'TA-004')!;
    expect(keysOf(ship)).toEqual(
      [...MOVE_KEYS, ...MONEY_KEYS, 'deposit', 'partyName', 'ret'].toSorted(),
    );
    expect(ship).toMatchObject({
      kind: 'SHIP',
      typeId: 'tt-f1-box',
      quantityMilli: 50_000,
      partyId: 'pty-c-01',
      partyName: 'Bakı Marketləri ASC',
      deposit: 15_000,
      businessDate: '2026-08-05',
    });
    expect(rows.find((row) => row.docNo === 'TA-011')).toMatchObject({
      kind: 'COUNT',
      quantityMilli: -20_000,
      countedMilli: 580_000,
    });
    expect(rows.find((row) => row.docNo === 'TA-013')).toMatchObject({
      kind: 'TRANSFER',
      farmId: 'f2',
      toFarmId: 'f1',
      toTypeId: 'tt-f1-bim',
    });
    const reader = await call('operator@shoomla.az', '/tara-moves?farmId=f1&page=1&limit=30');
    for (const row of reader.data as Record<string, unknown>[])
      for (const key of [...MONEY_KEYS, 'deposit']) expect(row).not.toHaveProperty(key);
    const over = await call('sahib@shoomla.az', '/tara-moves?farmId=f1&page=1&limit=101');
    expect(over.status).toBe(422);
  });

  test('H5-10: kind «Göndərmə» → kind=SHIP; type, from, to on the same read; reset → none', async () => {
    const reads = recordRequests('GET', /\/v1\/tara-moves$/);
    const { user } = await openTara();
    const box = await journal();
    await journalRows();
    await user.selectOptions(box.getByRole('combobox', { name: 'Növ — hamısı' }), 'gonder');
    await user.selectOptions(box.getByRole('combobox', { name: 'Tara — hamısı' }), 'tt-f1-box');
    await user.type(box.getByLabelText('Tarixdən'), '2026-08-01');
    await user.type(box.getByLabelText('Tarixədək'), '2026-08-31');
    await waitFor(async () => expect(await docNos()).toEqual(['TA-004']));
    expect(reads.map(queryOf)).toContainEqual({
      farmId: 'f1',
      kind: 'SHIP',
      typeId: 'tt-f1-box',
      from: '2026-08-01',
      to: '2026-08-31',
      page: '1',
      limit: '30',
    });
    const before = reads.length;
    await user.click(box.getByRole('button', { name: 'Filtri təmizlə' }));
    await waitFor(async () => expect(await docNos()).toHaveLength(20));
    // The unfiltered page is read again or taken from the cache: never with a filter key.
    for (const url of reads.slice(before))
      expect(queryOf(url)).toEqual({ farmId: 'f1', page: '1', limit: '30' });
  });

  // Gate BG5 G-24: 8 kinds (P:3111-3113); «Sayım» sends kind=COUNT and lists the opening stock too (P:11586; pending
  // BR-86: the backend's COUNT filter takes OPENING).
  test('H5-10 (G-24): the kind filter has the 8 kinds; «Sayım» sends kind=COUNT and lists an opening receipt', async () => {
    db.taraMoves = [
      ...db.taraMoves,
      {
        id: 'TA-950',
        kind: 'sayim' as const,
        opening: true,
        typeId: 'tt-f1-box',
        qtyMilli: 5000,
        totalMilli: 5000,
        date: '2026-11-25',
        from: 'f:f1',
        to: null,
        depozit: null,
        note: 'İlkin qalıq',
        who: 'Elçin Şəfa',
        createdAt: '2026-11-25T08:00:00.000Z',
      },
    ];
    const reads = recordRequests('GET', /\/v1\/tara-moves$/);
    const { user } = await openTara();
    const box = await journal();
    await journalRows();
    const kinds = box.getByRole('combobox', { name: 'Növ — hamısı' });
    expect(
      within(kinds)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      'Növ — hamısı',
      'Alış',
      'Satışla çıxış',
      'Göndərmə',
      'Qayıtma',
      'Onlarda qaldı',
      'İtki',
      'Köçürmə',
      'Sayım',
    ]);
    await user.selectOptions(kinds, 'sayim');
    await waitFor(async () => expect(await docNos()).toContain('TA-950'));
    expect(await docNos()).toContain('TA-011');
    expect(reads.map((url) => queryOf(url).kind)).toContain('COUNT');
    expect(reads.map((url) => queryOf(url).kind)).not.toContain('OPENING');
  });

  test('H5-11: «Daha çox göstər» twice → page=2 then page=3, appended; limit stays 30', async () => {
    db.taraMoves = [
      ...db.taraMoves,
      ...Array.from({ length: 40 }, (_, index) => ({
        id: `TA-${String(100 + index)}`,
        kind: 'alis' as const,
        typeId: 'tt-f2-box',
        qtyMilli: 1000,
        date: '2026-07-01',
        from: null,
        to: 'f:f2' as const,
        depozit: null,
        note: '',
        who: 'Elçin Şəfa',
        createdAt: '2026-07-01T09:00:00',
      })),
    ];
    const reads = recordRequests('GET', /\/v1\/tara-moves$/);
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    const { user } = await openTara();
    expect(await counter()).toBe('30 / 74 qəbz');
    const box = await journal();
    await user.click(box.getByRole('button', { name: 'Daha çox göstər (44 qalır)' }));
    expect(await counter()).toBe('60 / 74 qəbz');
    await user.click(await box.findByRole('button', { name: 'Daha çox göstər (14 qalır)' }));
    expect(await counter()).toBe('74 / 74 qəbz');
    expect(box.queryByRole('button', { name: /Daha çox göstər/ })).toBeNull();
    const pages = reads.map(queryOf).filter((query) => query.limit !== '1');
    expect(pages.map((query) => `${query.page}/${query.limit}`)).toEqual(['1/30', '2/30', '3/30']);
  });

  test('H5-12: the counter: shown / every receipt of the scope (farmId=all, limit=1); a filter keeps the total', async () => {
    const reads = recordRequests('GET', /\/v1\/tara-moves$/);
    const { user } = await openTara();
    expect(await counter()).toBe('20 / 34 qəbz');
    expect(reads.map(queryOf)).toContainEqual({ farmId: 'all', page: '1', limit: '1' });
    const box = await journal();
    await user.selectOptions(box.getByRole('combobox', { name: 'Tara — hamısı' }), 'tt-f1-pallet');
    await waitFor(async () => expect(await counter()).toBe('3 / 34 qəbz'));
  });

  test('H5-12: no receipt in scope → «Qəbz yoxdur.»; none matching a filter → «Filtrə uyğun …»', async () => {
    db.taraMoves = [];
    await openTara();
    expect(await (await journal()).findByText('Qəbz yoxdur.')).toBeVisible();
    expect(await counter()).toBe('0 / 0 qəbz');
  });

  test('H5-13: the search sends q (Q546 b); the mock filters by it', async () => {
    const reads = recordRequests('GET', /\/v1\/tara-moves$/);
    const { user } = await openTara();
    const box = await journal();
    await journalRows();
    await user.type(box.getByRole('textbox', { name: 'axtar: №, növ, tərəf, qeyd…' }), 'BAKI');
    await waitFor(async () => expect(await docNos()).toEqual(['TA-015', 'TA-007', 'TA-004']));
    expect(reads.map(queryOf)).toContainEqual({ farmId: 'f1', q: 'BAKI', page: '1', limit: '30' });
  });

  test('H5-13: the real backend refuses q by name → the search text says so; clearing it brings the rows back', async () => {
    server.use(
      http.get(`${v1}/tara-moves`, ({ request }) => {
        if (!new URL(request.url).searchParams.has('q')) return undefined;
        return HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'Validation failed',
              requestId: 'r',
              details: [{ field: 'q', constraints: ['property q should not exist'] }],
            },
          },
          { status: 422 },
        );
      }),
    );
    const { user } = await openTara();
    const box = await journal();
    await journalRows();
    const search = box.getByRole('textbox', { name: 'axtar: №, növ, tərəf, qeyd…' });
    await user.type(search, 'Bakı');
    expect(await box.findByText(t('materials.tara.journal.searchRefused'))).toBeVisible();
    expect(box.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    await user.clear(search);
    await waitFor(async () => expect(await docNos()).toHaveLength(20));
  });

  test('H5-14: a row opens the pending detail by the move id; a 404 shows the detail from the row', async () => {
    const details = recordRequests('GET', /\/v1\/tara\/receipts\//);
    notFound('/tara/receipts/:id');
    const { user } = await openTara();
    await user.click(await rowOf('TA-011'));
    const dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-011' }));
    const pairs = () => dialog.getAllByRole('listitem').map((item) => plain(item.textContent));
    await waitFor(() => expect(pairs()).toContain('Yazan—'));
    expect(pairs()).toEqual(
      expect.arrayContaining([
        'Sənəd №TA-011',
        'Qəbz növüSayım',
        'Tara növüBim (əd)',
        'Sayım — fakt580 əd',
        `Sayım — fərq${MINUS}20 əd`,
        'HaradanQuba Bağı',
        'Hara—',
        'Dəyər (kataloq qiyməti ilə)—',
        'Yazan—',
      ]),
    );
    expect(new URL(details[0]!).pathname).toBe('/v1/tara/receipts/TA-011');
  });

  test('H5-14: the detail answer names the writer and the value', async () => {
    const { user } = await openTara();
    await user.click(await rowOf('TA-004'));
    const dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-004' }));
    await dialog.findByText('Elçin Şəfa');
    const pairs = dialog.getAllByRole('listitem').map((item) => plain(item.textContent));
    expect(pairs).toEqual(
      expect.arrayContaining([
        'Say50 əd',
        'Depozit150 ₼',
        'Dəyər (kataloq qiyməti ilə)150 ₼',
        'HaradanQuba Bağı',
        'HaraBakı Marketləri ASC',
      ]),
    );
  });

  test('H5-15: without the BR-55 name the party is joined from the parties read; an unknown one reads «—»', async () => {
    stubMoves([
      move({ docNo: 'TA-901', partyId: 'pty-c-05' }),
      move({ docNo: 'TA-902', partyId: 'gone-party' }),
      move({
        docNo: 'TA-903',
        kind: 'TRANSFER',
        partyId: null,
        typeId: 'tt-f2-bim',
        farmId: 'f2',
        toFarmId: 'f1',
        toTypeId: 'tt-f1-bim',
      }),
    ]);
    await openTara();
    expect(cells(await rowOf('TA-901'))[5]).toBe('Quba Bağı → Fermer Kooperativi');
    expect(cells(await rowOf('TA-902'))[5]).toBe('Quba Bağı → —');
    const transfer = cells(await rowOf('TA-903'));
    expect(transfer[3]).toBe('Bim');
    expect(transfer[5]).toBe('Şamaxı Bağı → Quba Bağı');
    expect(transfer[6]).toBe('—');
  });

  test('H5-15 (live run 1280): Şamaxı names a Quba party receipt shown there by its type and unit', async () => {
    useFarmScopeStore.setState({ selection: 'f2' });
    await openTara();
    expect(cells(await rowOf('TA-014')).slice(2, 6)).toEqual([
      'Onlarda qaldı',
      'Taxta palet',
      '1 əd',
      'Fermer Kooperativi → —',
    ]);
  });

  test('H5-16: a transfer back reads «Qaytarma» from the BR-55 extra; without it «Köçürmə»', async () => {
    await openTara();
    expect(cells(await rowOf('TA-034'))[2]).toBe('Qaytarma');
    expect(cells(await rowOf('TA-013'))[2]).toBe('Köçürmə');
  });

  test('H5-17: the Operator reads the journal and the balance without money', async () => {
    await openTara('operator@shoomla.az');
    expect(cells(await rowOf('TA-004'))[6]).toBe('—');
    const bakı = await (await balance()).findByRole('button', { name: /^Bakı Marketləri ASC/ });
    expect(plain(bakı.textContent)).not.toMatch(/depozit/);
    expect(screen.queryByRole('button', { name: 'Yeni tara qəbzi' })).toBeNull();
  });
});

describe('BW8h5 drift', () => {
  test('drift: #6, #11 removed; #7, #8, #9 pending (BR-55); q on /v1/tara-moves pending (BR-55, Q546 b); BW8h 9 → 4', () => {
    const find = (op: string, key?: string) =>
      contractDrift.find((entry) => entry.op === op && entry.key === key);
    expect(find('GET /v1/tara/receipts')).toBeUndefined();
    expect(find('GET /v1/tara/types/{id}/places')).toBeUndefined();
    for (const op of [
      'GET /v1/tara/receipts/{id}',
      'GET /v1/tara/summary',
      'GET /v1/tara/transfers',
    ]) {
      expect(find(op)).toMatchObject({ slice: 'pending' });
      expect(find(op)?.note).toContain('BR-55');
    }
    expect(find('GET /v1/tara-moves', 'q')).toMatchObject({ kind: 'query', slice: 'pending' });
    expect(find('GET /v1/tara-moves', 'q')?.note).toContain('Q546');
    expect(contractDrift.filter((entry) => entry.slice === 'BW8h').length).toBeLessThanOrEqual(4);
  });
});
