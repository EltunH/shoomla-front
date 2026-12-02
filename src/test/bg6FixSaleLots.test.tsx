// Gate BG6 G-34 (bw8j-finance-exports.md J6-17, J-BG6-5): without the sale preview (pending BR-08; the real backend's
// 404) the sale drawer still offers the purchase lots that hold the sort on the sale day, from the contract read
// `GET /v1/finance/lots?farmId&varietyId&on` (openapi: «the sale form's choice, P:15567»): a grown sort asks own-or-lot
// (CHOICE), a sort only in purchase lots starts on the first one (FORCED). The lines' checks stay the backend's on save
// (D-j1): no figure is made here.
import { screen, waitFor, within, type BoundFunctions, type queries } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { VARIETIES } from '@/mocks/plantings';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
type Scope = BoundFunctions<typeof queries>;
type View = ReturnType<typeof renderApp>;

function seen(method: string, path: RegExp) {
  const calls: { url: URL; body: Promise<unknown> }[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method === method && path.test(url.pathname))
      calls.push({ url, body: method === 'GET' ? Promise.resolve(null) : request.clone().json() });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return calls;
}
/** A purchase lot of Quba Bağı holding `variety`. */
function buyLot(variety: string, quantityGram: number) {
  const own = db.storageLots[0]!;
  db.storageLots.push({
    ...structuredClone(own),
    id: 'lot-buy',
    docNo: 'LT-009',
    businessDate: '2026-10-20',
    isPurchase: true,
    location: { kind: 'OWN' },
    lines: [{ varietyName: variety, quantityGram, unitPrice: 50 }],
  });
}
async function openSale(variety: RegExp, query: string) {
  server.use(
    http.post(`${v1}/finance/sales/preview`, () =>
      HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Cannot route', requestId: 'r' } },
        { status: 404 },
      ),
    ),
  );
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.finance);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.tabs.income.action') }),
  );
  const drawer: Scope = within(
    await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }),
  );
  const typePick = async (label: RegExp, text: string, option: RegExp) => {
    await view.user.type(drawer.getByRole('combobox', { name: label }), text);
    await view.user.click(await drawer.findByRole('option', { name: option }));
  };
  await typePick(/^Məhsul & sort/, query, variety);
  await view.user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '10');
  await view.user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '2');
  await typePick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  await typePick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  return { view, drawer };
}
const save = (drawer: Scope) => drawer.getByRole('button', { name: t('finance.incomeForm.save') });
async function bodyOf(view: View, drawer: Scope, calls: ReturnType<typeof seen>) {
  await waitFor(() => expect(save(drawer)).toBeEnabled());
  await view.user.click(save(drawer));
  await waitFor(() => expect(calls).toHaveLength(1));
  return (await calls[0]!.body) as Record<string, unknown>;
}

test('a grown sort with a purchase lot, preview 404: the lots read, own-or-lot, the lot line sent', async () => {
  buyLot('Golden', 400_000);
  const reads = seen('GET', /\/v1\/finance\/lots$/);
  const writes = seen('POST', /\/v1\/finance\/sales$/);
  const { view, drawer } = await openSale(/^Golden — Alma/, 'Golden');
  const lotSource = await drawer.findByRole('button', {
    name: t('finance.incomeForm.lots.sourceLot'),
  });
  expect(
    reads.some(
      (call) =>
        call.url.searchParams.get('farmId') === 'f1' &&
        call.url.searchParams.get('varietyId') === 'var-f1-golden' &&
        call.url.searchParams.get('on') === todayIso(),
    ),
  ).toBe(true);
  // CHOICE: nothing picked yet, the save waits for it (R-43).
  expect(save(drawer)).toBeDisabled();
  await view.user.click(lotSource);
  const line = drawer.getByRole('combobox', {
    name: t('finance.incomeForm.lots.lineLot', { n: 1 }),
  });
  expect(
    within(line).getByRole('option', { name: /^LT-009 · 20\.10\.2026 · / }),
  ).toBeInTheDocument();
  expect((line as HTMLSelectElement).value).toBe('lot-buy');
  const body = await bodyOf(view, drawer, writes);
  expect(body.lotTakes).toEqual([{ lotId: 'lot-buy', quantityGram: 10_000 }]);
});

test('a sort only in a purchase lot, preview 404: the first lot line starts filled', async () => {
  const golden = VARIETIES.find((item) => item.id === 'var-f1-golden')!;
  VARIETIES.push({ ...golden, id: 'var-f1-aport', name: 'Aport', systemKey: null });
  onTestFinished(() => {
    VARIETIES.splice(
      VARIETIES.findIndex((item) => item.id === 'var-f1-aport'),
      1,
    );
  });
  buyLot('Aport', 50_000);
  const writes = seen('POST', /\/v1\/finance\/sales$/);
  const { view, drawer } = await openSale(/^Aport — Alma · alış lotu/, 'Aport');
  const line = await drawer.findByRole('combobox', {
    name: t('finance.incomeForm.lots.lineLot', { n: 1 }),
  });
  expect((line as HTMLSelectElement).value).toBe('lot-buy');
  const body = await bodyOf(view, drawer, writes);
  expect(body).toMatchObject({
    varietyId: 'var-f1-aport',
    lotTakes: [{ lotId: 'lot-buy', quantityGram: 10_000 }],
  });
});

test('a grown sort without a purchase lot, preview 404: no lot block, the sale goes', async () => {
  const writes = seen('POST', /\/v1\/finance\/sales$/);
  const { view, drawer } = await openSale(/^Fuji — Alma/, 'Fuji');
  const body = await bodyOf(view, drawer, writes);
  expect(drawer.queryByRole('button', { name: t('finance.incomeForm.lots.sourceLot') })).toBeNull();
  expect(body).not.toHaveProperty('lotTakes');
});
