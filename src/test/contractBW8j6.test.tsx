// Group BW8j, sub-slice BW8j6 (docs/inventory/drafts/bw8j-finance-exports.md «BW8j6», rows J6-1 .. J6-18): the shipments
// and the storage lots on the backend contract (api/openapi.json at cdf4568). A load card is `GET /v1/finance/sales/{id}
// /card?farmId` (`ShipmentCardResponseDTO`); close, reopen and the reminder send `{farmId}`, `{farmId, reason}`,
// `{farmId, days}`. Purchase lots are `GET / POST /v1/finance/lots` (+ `/{id}`), by `productId` / `varietyId` (owner Q567
// a); the own-harvest lots, the lot form's options and figures, the closing and the shipment list stay on their pending
// routes (BR-59, BR-08, BR-61), a 404 shows «—». Owner rule «frontend logic first»: the cost lines, the per-kq figures,
// the closer's name, a purchase lot's place, age and closing stay and read the pending keys when sent.
import {
  cleanup,
  screen,
  waitFor,
  within,
  type BoundFunctions,
  type queries,
} from '@testing-library/react';
import i18n from 'i18next';
import { delay, http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { createSessionBridge } from '@/features/auth';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { financeApi } from '@/features/finance/api/financeApi';
import { percentText } from '@/features/finance/records';
import { todayIso } from '@/features/plantings';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDateTime, formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');
const money = (qepik: number) => formatMoney(qepik).replace(/\u00a0/g, ' ');
const keysOf = (value: unknown) => Object.keys(value as object).toSorted();
const driftOf = (op: string, key?: string) =>
  contractDrift.find((entry) => entry.op === op && entry.key === key);
function expectPending(note: RegExp, op: string, key?: string) {
  const entry = driftOf(op, key);
  expect(entry?.slice).toBe('pending');
  expect(entry?.note).toMatch(note);
}
const refuse = (status: number, code: string, extra: Record<string, unknown> = {}) =>
  HttpResponse.json({ error: { code, message: code, requestId: 'r', ...extra } }, { status });
const missing = () => refuse(404, 'NOT_FOUND');

type Call = { url: URL; body: Promise<unknown> };
/** Every request of this method and path from now to the end of the test (url and JSON body). */
function sent(method: string, path: RegExp) {
  const seen: Call[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method !== method || !path.test(url.pathname)) return;
    seen.push({ url, body: method === 'GET' ? Promise.resolve(null) : request.clone().json() });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}
const queryOf = (url: URL) => Object.fromEntries(url.searchParams);

type Scope = BoundFunctions<typeof queries>;
type View = ReturnType<typeof renderApp>;
async function pick(view: View, scope: Scope, label: RegExp | string, option: RegExp | string) {
  const box = scope.getByRole('combobox', { name: label });
  await view.user.click(box);
  await view.user.click(await within(box.parentElement!).findByRole('option', { name: option }));
}

/** A sale's load card from the Göndərmələr list, in its own orchard (writes need one, OQ-2 c). */
async function openLoad(docNo: string, email = 'sahib@shoomla.az') {
  signInAs(email);
  useFarmScopeStore.setState({ selection: docNo === 'GS-003' ? 'f2' : 'f1' });
  const view = renderApp(`${MODULE_PATHS.finance}?tab=shipments`);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.shipments.openOf', { docNo }) }),
  );
  const box = await screen.findByRole('dialog', { name: new RegExp(`^${docNo} · `) });
  const dialog = within(box);
  await dialog.findByText((text) => text.startsWith('PARTİYA KARTI'));
  return { ...view, box, dialog };
}
const closedPrefix = () => t('finance.shipments.card.titleClosed', { when: '|' }).split('|')[0]!;

/** openapi `ShipmentCardResponseDTO` of GS-002 with nothing pending (the real backend's answer). */
const CARD_DTO = {
  saleId: 'ev-gs-002',
  docNo: 'GS-002',
  businessDate: '2026-09-25',
  weightGram: 2_000_000,
  revenue: 150_000,
  productionCost: 81_280,
  fullCost: 81_280,
  net: 68_720,
  marginBp: 4581,
  costKnown: true,
  closed: false,
  closedAt: null,
  closedBy: null,
  reminderDays: 30,
  ageDays: 35,
  overdue: true,
};

/** A purchase lot of Quba Bağı bought through the backend route: Armud «Konfrans» 200 kq at 0,90 ₼, cash. */
async function buyLot(
  lines = [{ varietyId: 'var-f1-konfrans', quantityGram: 200_000, price: 90 }],
) {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const supplier = db.parties.find((item) => item.farmId === 'f1' && item.type === 'SUPPLIER')!;
  return financeApi.createPurchaseLot({
    clientUuid: crypto.randomUUID(),
    farmId: 'f1',
    businessDate: '2026-10-28',
    productId: 'prd-f1-armud',
    lines,
    partyId: supplier.id,
    payMethod: 'CASH',
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-1',
  });
}
async function openLots(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
  await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) });
  return view;
}
async function openLotForm() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
  await view.user.click(
    await screen.findByRole('button', { name: t('finance.tabs.storage-lots.action') }),
  );
  const form = within(await screen.findByRole('dialog', { name: t('finance.lotForm.title') }));
  return { ...view, form };
}

/** openapi `CreateLotRequestDTO` keys. */
const LOT_KEYS = [
  'assignedById',
  'businessDate',
  'clientUuid',
  'dueDate',
  'farmId',
  'lines',
  'note',
  'paidById',
  'partyId',
  'payMethod',
  'productId',
];

describe('BW8j6 shipments', () => {
  test('J6-1', async () => {
    expectPending(/BR-61/, 'GET /v1/finance/shipments');
    server.use(http.get(`${v1}/finance/shipments`, missing));
    signInAs('sahib@shoomla.az');
    renderApp(`${MODULE_PATHS.finance}?tab=shipments`);
    expect(await screen.findByText(t('finance.shipments.empty'))).toBeVisible();
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    // The three stat tiles show «—» (Q455 a).
    for (const label of [
      'finance.shipments.statCount',
      'finance.shipments.statRevenue',
      'finance.shipments.statNet',
    ] as const) {
      const tiles = screen.getAllByText(t(label)).map((item) => item.parentElement!);
      expect(tiles.some((tile) => within(tile).queryByText('—') !== null)).toBe(true);
    }
  });

  test('J6-2', async () => {
    const cards = sent('GET', /\/card$/);
    const old = sent('GET', /\/v1\/finance\/shipments\/[^/]+$/);
    const { dialog } = await openLoad('GS-002');
    expect(old).toHaveLength(0);
    expect(cards.length).toBeGreaterThan(0);
    for (const call of cards) {
      expect(call.url.pathname).toBe(`${new URL(v1).pathname}/finance/sales/ev-gs-002/card`);
      expect(queryOf(call.url)).toEqual({ farmId: 'f1' });
    }
    expect(driftOf('GET /v1/finance/shipments/{id}')).toBeUndefined();
    // The margin is the backend's basis points as a percent (no frontend division of money).
    const card = await financeApi.shipmentCard('ev-gs-002', 'f1');
    expect(card.marginPercent).not.toBeNull();
    expect(
      dialog.getByText(
        t('finance.shipments.margin', { percent: percentText(card.marginPercent!) }),
      ),
    ).toBeVisible();
    // Golden 0,2845 ₼/kq since the 5 t harvest (gate BG3 G-26).
    expect(dialog.getByText(`+${money(73_100)}`)).toBeVisible();
  });

  test('J6-3', async () => {
    server.use(
      http.get(`${v1}/finance/sales/:id/card`, () => HttpResponse.json({ data: CARD_DTO })),
    );
    const { box, dialog } = await openLoad('GS-002');
    // No cost lines from the backend (BR-61): the production row is its `productionCost`, the per-kq figures «—».
    expect(dialog.getAllByText(money(81_280)).length).toBeGreaterThan(0);
    expect(dialog.getByText(`+${money(68_720)}`)).toBeVisible();
    expect(
      dialog.getByText(t('finance.shipments.margin', { percent: percentText(45.81) })),
    ).toBeVisible();
    // Party and destination from the sale record (`GET /v1/finance/events/{id}?farmId`).
    const sale = db.financeEvents.find((item) => item.id === 'ev-gs-002')!;
    const party = db.parties.find((item) => item.id === sale.partyId)!;
    expect(plain(box.textContent)).toContain(party.name);
    expect(dialog.getByText(t('finance.income.channel.LOCAL'))).toBeVisible();
  });

  test('J6-4', async () => {
    const closes = sent('POST', /\/close$/);
    const first = await openLoad('GS-003');
    await first.user.click(
      first.dialog.getByRole('button', { name: t('finance.shipments.card.close') }),
    );
    expect(await screen.findByText(t('finance.shipments.card.closeIncomplete'))).toBeVisible();
    expect(closes).toHaveLength(0);
    cleanup();
    // The backend refuses a card whose cost is not known: 422 `3.8.5-shipment` → the same words.
    server.use(
      http.post(`${v1}/finance/sales/:id/close`, () =>
        refuse(422, 'VALIDATION', { rule: '3.8.5-shipment' }),
      ),
    );
    const { user, dialog } = await openLoad('GS-002');
    await user.click(dialog.getByRole('button', { name: t('finance.shipments.card.close') }));
    const ask = within(
      await screen.findByRole('dialog', { name: t('finance.shipments.card.closeTitle') }),
    );
    await user.click(ask.getByRole('button', { name: t('finance.shipments.card.confirm') }));
    expect(
      (await screen.findAllByText(t('finance.shipments.card.closeIncomplete'))).length,
    ).toBeGreaterThan(0);
  });

  test('J6-5', async () => {
    const puts = sent('PUT', /\/reminder$/);
    const { user, dialog } = await openLoad('GS-002');
    const days = dialog.getByRole('spinbutton', {
      name: t('finance.shipments.card.reminderLabel'),
    });
    await user.clear(days);
    await user.type(days, '45');
    await user.tab();
    // The toast follows the PUT; under the pre-push load it came after the default 1 s wait (2026-12-01).
    expect(
      await screen.findByText(
        t('finance.shipments.card.reminderSaved', { count: 45 }),
        {},
        { timeout: 5_000 },
      ),
    ).toBeVisible();
    expect(puts).toHaveLength(1);
    expect(puts[0]!.url.pathname).toMatch(/\/v1\/finance\/sales\/ev-gs-002\/reminder$/);
    expect(await puts[0]!.body).toEqual({ farmId: 'f1', days: 45 });
    expect(driftOf('PUT /v1/finance/shipments/{id}/reminder')).toBeUndefined();
    // A sale the reminder does not watch: 422 `3.8.5-shipment-unwatched` → its own words.
    server.use(
      http.put(`${v1}/finance/sales/:id/reminder`, () =>
        refuse(422, 'VALIDATION', { rule: '3.8.5-shipment-unwatched' }),
      ),
    );
    const again = dialog.getByRole('spinbutton', {
      name: t('finance.shipments.card.reminderLabel'),
    });
    await waitFor(() => expect(again).toBeEnabled());
    await user.clear(again);
    await user.type(again, '50');
    await user.tab();
    expect(
      await screen.findByText(t('finance.shipments.card.unwatched'), {}, { timeout: 5_000 }),
    ).toBeVisible();
  });

  // The saved toast does not hang on the order of the refetches: the card's new days remount the reminder line
  // (`key={reminderDays}`) before the last refetch lands; the toast still comes (pre-push J6-5 failures, 2026-12-04).
  test('J6-5 the saved toast comes when the card refetch lands before the list refetch', async () => {
    let held = false;
    server.use(
      http.get(`${v1}/finance/shipments`, async () => {
        if (held) await delay(800);
      }),
    );
    const { user, dialog } = await openLoad('GS-002');
    const days = dialog.getByRole('spinbutton', {
      name: t('finance.shipments.card.reminderLabel'),
    });
    await user.clear(days);
    await user.type(days, '45');
    held = true;
    await user.tab();
    expect(
      await screen.findByText(
        t('finance.shipments.card.reminderSaved', { count: 45 }),
        {},
        { timeout: 5_000 },
      ),
    ).toBeVisible();
  });

  test('J6-6', async () => {
    const closes = sent('POST', /\/close$/);
    const { user, dialog } = await openLoad('GS-002');
    await user.click(dialog.getByRole('button', { name: t('finance.shipments.card.close') }));
    const ask = within(
      await screen.findByRole('dialog', { name: t('finance.shipments.card.closeTitle') }),
    );
    await user.click(ask.getByRole('button', { name: t('finance.shipments.card.confirm') }));
    expect(
      await screen.findByText(t('finance.shipments.card.closedToast', { docNo: 'GS-002' })),
    ).toBeVisible();
    expect(closes).toHaveLength(1);
    expect(closes[0]!.url.pathname).toMatch(/\/v1\/finance\/sales\/ev-gs-002\/close$/);
    expect(await closes[0]!.body).toEqual({ farmId: 'f1' });
    expect(await dialog.findByText((text) => text.startsWith(closedPrefix()))).toBeVisible();
    expect(driftOf('POST /v1/finance/shipments/{id}/close')).toBeUndefined();
  });

  test('J6-7', async () => {
    const reopens = sent('POST', /\/reopen$/);
    const { user, dialog } = await openLoad('GS-002');
    await user.click(dialog.getByRole('button', { name: t('finance.shipments.card.close') }));
    const ask = within(
      await screen.findByRole('dialog', { name: t('finance.shipments.card.closeTitle') }),
    );
    await user.click(ask.getByRole('button', { name: t('finance.shipments.card.confirm') }));
    await user.click(
      await dialog.findByRole('button', { name: t('finance.shipments.card.reopen') }),
    );
    const reopen = within(
      await screen.findByRole('dialog', { name: t('finance.shipments.card.reopenTitle') }),
    );
    await user.type(reopen.getByLabelText(t('finance.shipments.card.reason')), 'hesab dəyişdi');
    await user.click(reopen.getByRole('button', { name: t('finance.shipments.card.confirm') }));
    expect(
      await screen.findByText(t('finance.shipments.card.reopened', { docNo: 'GS-002' })),
    ).toBeVisible();
    expect(reopens).toHaveLength(1);
    expect(reopens[0]!.url.pathname).toMatch(/\/v1\/finance\/sales\/ev-gs-002\/reopen$/);
    expect(await reopens[0]!.body).toEqual({ farmId: 'f1', reason: 'hesab dəyişdi' });
    expect(driftOf('POST /v1/finance/shipments/{id}/reopen')).toBeUndefined();
    // Not closed (someone reopened it meanwhile): 409 `3.8.5-shipment` → «dəyişib» words.
    configureApiAuth(createSessionBridge(() => undefined));
    await expect(
      financeApi.reopenShipment('ev-gs-002', 'f1', 'yenə də açılsın'),
    ).rejects.toMatchObject({ status: 409, rule: '3.8.5-shipment' });
  });

  test('J6-8', async () => {
    const { dialog } = await openLoad('GS-002', 'muhasib@shoomla.az');
    expect(dialog.queryByRole('button', { name: t('finance.shipments.card.close') })).toBeNull();
    configureApiAuth(createSessionBridge(() => undefined));
    await expect(financeApi.closeShipment('ev-gs-002', 'f1')).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN_SCOPE',
    });
  });

  test('J6-9', async () => {
    const closedAt = '2026-10-30T09:00:00.000Z';
    server.use(
      http.get(`${v1}/finance/sales/:id/card`, () =>
        HttpResponse.json({
          data: { ...CARD_DTO, closed: true, closedAt, closedBy: 'usr-owner', overdue: false },
        }),
      ),
    );
    const { box } = await openLoad('GS-002');
    // The closer is a user id (AN-305): the name is «—», the time is shown.
    expect(plain(box.textContent)).toContain(
      plain(t('finance.shipments.card.hintClosed', { when: formatDateTime(closedAt), who: '—' })),
    );
  });
});

describe('BW8j6 storage lots', () => {
  test('J6-10', async () => {
    expectPending(/BR-59/, 'GET /v1/finance/storage-lots');
    const lot = await buyLot();
    const lots = sent('GET', /\/v1\/finance\/lots$/);
    const own = sent('GET', /\/v1\/finance\/storage-lots$/);
    await openLots();
    const row = await screen.findByRole('button', {
      name: t('finance.lots.openOf', { docNo: lot.docNo }),
    });
    expect(within(row.closest('tr')!).getByText(t('finance.lots.purchase'))).toBeVisible();
    expect(queryOf(lots[0]!.url)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    expect(own.length).toBeGreaterThan(0);
    // One table by date, newest first: the purchase (28.10) before LT-002 (05.10) and LT-001 (20.07).
    const docs = screen.getAllByRole('row').map((item) => plain(item.textContent));
    const at = (docNo: string) => docs.findIndex((text) => text.startsWith(docNo));
    expect(at(lot.docNo)).toBeLessThan(at('LT-002'));
    expect(at('LT-002')).toBeLessThan(at('LT-001'));
    // The count line is the pending route's, over every lot of the farm (BR-59).
    expect(screen.getByText(t('finance.lots.count', { count: 3, open: 3 }))).toBeVisible();
    cleanup();

    // Without the pending own-lot route the purchase lots still show; the count line is «—».
    server.use(http.get(`${v1}/finance/storage-lots`, missing));
    signInAs('sahib@shoomla.az');
    renderApp(`${MODULE_PATHS.finance}?tab=storage-lots`);
    expect(
      await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: lot.docNo }) }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
    expect(screen.queryByText(t('finance.lots.count', { count: 3, open: 3 }))).toBeNull();
  });

  test('J6-11', async () => {
    const lot = await buyLot();
    // The backend lot alone (no pending keys): product, variety and supplier joined by id.
    server.use(
      http.get(`${v1}/finance/lots`, () =>
        HttpResponse.json({
          data: [only(lot, LOT_DTO_KEYS)],
          meta: { page: 1, limit: 100, total: 1, totalCapped: false },
        }),
      ),
    );
    await openLots();
    const row = (
      await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: lot.docNo }) })
    ).closest('tr')!;
    expect(plain(row.textContent)).toContain('Armud');
    expect(plain(row.textContent)).toContain('Konfrans');
    expect(plain(row.textContent)).toContain('200');
  });

  test('J6-12', async () => {
    const posts = sent('POST', /\/v1\/finance\/lots$/);
    const { user, form } = await openLotForm();
    await user.click(form.getByRole('button', { name: t('finance.lotForm.sourcePurchase') }));
    await user.selectOptions(
      await form.findByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.product')}`) }),
      'Armud',
    );
    const view = { user } as View;
    await pick(view, form, t('finance.lotForm.lineVariety', { n: 1 }), 'Konfrans');
    await user.type(
      form.getByRole('textbox', { name: t('finance.lotForm.lineKg', { n: 1 }) }),
      '100',
    );
    await user.type(
      form.getByRole('textbox', { name: t('finance.lotForm.linePrice', { n: 1 }) }),
      '0,8',
    );
    await pick(view, form, new RegExp(`^${t('finance.lotForm.seller')}`), 'Box Pak MMC');
    await pick(view, form, new RegExp(`^${t('finance.lotForm.assignedBy')}`), 'Elşən Quliyev');
    await pick(view, form, new RegExp(`^${t('finance.lotForm.paidBy')}`), 'Elşən Quliyev');
    // The kassa moved meanwhile: 409 OVERDRAFT names it, the form stays.
    server.use(
      http.post(`${v1}/finance/lots`, () => refuse(409, 'OVERDRAFT', { rule: 'R-01' }), {
        once: true,
      }),
    );
    const save = form.getByRole('button', { name: t('finance.lotForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(await form.findByText(t('finance.lotForm.overdraft'))).toBeVisible();
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(await screen.findByText(t('finance.lotForm.saved', { docNo: 'LT-003' }))).toBeVisible();
    const body = (await posts.at(-1)!.body) as Record<string, unknown>;
    expect(keysOf(body).every((key) => LOT_KEYS.includes(key))).toBe(true);
    expect(body).toMatchObject({
      farmId: 'f1',
      productId: 'prd-f1-armud',
      lines: [{ varietyId: 'var-f1-konfrans', quantityGram: 100_000, price: 80 }],
      partyId: 'pty-s-03',
      payMethod: 'CASH',
      assignedById: 'emp-f1-1',
      paidById: 'emp-f1-1',
    });
    expect(keysOf((body.lines as object[])[0])).toEqual(['price', 'quantityGram', 'varietyId']);
  });

  test('J6-12 an outside place and own warning days ride on the purchase (pending BR-59)', async () => {
    const posts = sent('POST', /\/v1\/finance\/lots$/);
    const lot = await buyLot();
    expect(keysOf(await posts[0]!.body)).not.toContain('location');
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
    const supplier = db.parties.find((item) => item.farmId === 'f1' && item.type === 'SUPPLIER')!;
    const outside = await financeApi.createPurchaseLot({
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      businessDate: '2026-10-28',
      productId: 'prd-f1-armud',
      lines: [{ varietyId: 'var-f1-konfrans', quantityGram: 10_000, price: 90 }],
      partyId: supplier.id,
      payMethod: 'CREDIT',
      dueDate: todayIso(),
      assignedById: 'emp-f1-1',
      location: { kind: 'EXTERNAL', partyName: 'Xaçmaz Soyuducu' },
      warnDays: 45,
    });
    expect(outside.id).not.toBe(lot.id);
    expect(db.storageLots.find((item) => item.id === outside.id)).toMatchObject({
      location: { kind: 'EXTERNAL', partyName: 'Xaçmaz Soyuducu' },
      warnDays: 45,
    });
  });

  test('J6-13', async () => {
    expectPending(/BR-59/, 'POST /v1/finance/storage-lots');
    const posts = sent('POST', /\/v1\/finance\/storage-lots$/);
    const { user, form } = await openLotForm();
    await user.selectOptions(
      await form.findByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.product')}`) }),
      'Alma',
    );
    await pick({ user } as View, form, t('finance.lotForm.lineVariety', { n: 1 }), 'Fuji');
    await user.type(
      form.getByRole('textbox', { name: t('finance.lotForm.lineKg', { n: 1 }) }),
      '100',
    );
    const save = form.getByRole('button', { name: t('finance.lotForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(await screen.findByText(t('finance.lotForm.saved', { docNo: 'LT-003' }))).toBeVisible();
    // The sorts by catalogue id, not by name (data never depends on the UI language).
    expect(await posts[0]!.body).toMatchObject({
      productId: 'prd-f1-alma',
      lines: [{ varietyId: 'var-f1-fuji', quantityGram: 100_000 }],
    });
    expect(db.storageLots[0]).toMatchObject({
      product: 'Alma',
      lines: [{ varietyName: 'Fuji', quantityGram: 100_000 }],
    });
  });

  test('J6-14', async () => {
    expectPending(/BR-08/, 'POST /v1/finance/storage-lots/preview');
    server.use(http.post(`${v1}/finance/storage-lots/preview`, missing));
    const { user, form } = await openLotForm();
    await user.selectOptions(
      await form.findByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.product')}`) }),
      'Alma',
    );
    await pick({ user } as View, form, t('finance.lotForm.lineVariety', { n: 1 }), 'Fuji');
    await user.type(
      form.getByRole('textbox', { name: t('finance.lotForm.lineKg', { n: 1 }) }),
      '100',
    );
    // No figures (D-j1): no error box, the save still goes and the backend decides.
    const save = form.getByRole('button', { name: t('finance.lotForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    expect(form.queryByText(t('common.states.errorTitle'))).toBeNull();
    await user.click(save);
    expect(await screen.findByText(t('finance.lotForm.saved', { docNo: 'LT-003' }))).toBeVisible();
  });

  test('J6-15', async () => {
    expectPending(/BR-59/, 'POST /v1/finance/storage-lots/{id}/close');
    expectPending(/BR-59/, 'POST /v1/finance/storage-lots/{id}/reopen');
    const lot = await buyLot();
    const closes = sent('POST', /\/storage-lots\/[^/]+\/close$/);
    const view = await openLots();
    await view.user.click(
      screen.getByRole('button', { name: t('finance.lots.openOf', { docNo: lot.docNo }) }),
    );
    const card = within(
      await screen.findByRole('dialog', { name: new RegExp(`^${lot.docNo} · `) }),
    );
    // A purchase lot closes like an own one (owner rule «frontend logic first», BR-59).
    await view.user.click(await card.findByRole('button', { name: t('finance.lots.close') }));
    const ask = within(await screen.findByRole('dialog', { name: t('finance.lots.closeTitle') }));
    await view.user.click(ask.getByRole('button', { name: t('finance.lots.close') }));
    await waitFor(() => expect(closes).toHaveLength(1));
    expect(closes[0]!.url.pathname).toMatch(new RegExp(`/storage-lots/${lot.id}/close$`));
    expect(await closes[0]!.body).toEqual({ farmId: 'f1' });
    expect(db.storageLots.find((item) => item.id === lot.id)?.status).toBe('CLOSED');
  });

  // FINAL-2026-12 FF-g-4 (docs/inventory/drafts/ff-frontend-fixes.md FF-g4): the own lot card names the lot's farm.
  test('FF-g-4: the own storage-lot card is read with the row farm `?farmId`', async () => {
    const ownReads = sent('GET', /\/v1\/finance\/storage-lots\/[^/]+$/);
    const view = await openLots();
    await view.user.click(
      screen.getByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
    );
    await screen.findByRole('dialog', { name: /^LT-001 · / });
    await waitFor(() => expect(ownReads.length).toBeGreaterThan(0));
    expect(ownReads[0]!.url.searchParams.get('farmId')).toBe('f1');
  });

  test('J6-16', async () => {
    expectPending(/BR-59/, 'GET /v1/finance/storage-lots/{id}');
    const lot = await buyLot();
    const reads = sent('GET', /\/v1\/finance\/lots\/[^/]+$/);
    const ownReads = sent('GET', /\/v1\/finance\/storage-lots\/[^/]+$/);
    const view = await openLots();
    await view.user.click(
      screen.getByRole('button', { name: t('finance.lots.openOf', { docNo: lot.docNo }) }),
    );
    const card = within(
      await screen.findByRole('dialog', { name: new RegExp(`^${lot.docNo} · `) }),
    );
    expect(
      await card.findByText(t('finance.lots.linePurchase', { variety: 'Konfrans' })),
    ).toBeVisible();
    expect(reads.length).toBeGreaterThan(0);
    expect(reads[0]!.url.pathname).toMatch(new RegExp(`/v1/finance/lots/${lot.id}$`));
    expect(queryOf(reads[0]!.url)).toEqual({ farmId: 'f1' });
    expect(ownReads.filter((call) => call.url.pathname.endsWith(lot.id))).toHaveLength(0);
  });

  test('J6-17', async () => {
    expectPending(/BR-59/, 'GET /v1/finance/storage-lots/options');
    await buyLot();
    const lots = sent('GET', /\/v1\/finance\/lots$/);
    const previews = sent('POST', /\/v1\/finance\/sales\/preview$/);
    signInAs('sahib@shoomla.az');
    const view = renderApp(`${MODULE_PATHS.finance}?tab=income`);
    await view.user.click(
      await screen.findByRole('button', { name: t('finance.tabs.income.action') }),
    );
    const drawer = within(
      await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }),
    );
    await view.user.type(drawer.getByRole('combobox', { name: /^Məhsul & sort/ }), 'Konfrans');
    await view.user.click(
      await drawer.findByRole('option', {
        name: t('finance.incomeForm.productLotOnly', { variety: 'Konfrans', product: 'Armud' }),
      }),
    );
    await view.user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '50');
    await waitFor(async () => {
      const bodies = await Promise.all(previews.map((call) => call.body));
      expect(
        bodies.some((body) => (body as { varietyId?: string }).varietyId === 'var-f1-konfrans'),
      ).toBe(true);
    });
    const bodies = (await Promise.all(previews.map((call) => call.body))) as object[];
    for (const body of bodies) expect(body).not.toHaveProperty('lotVariety');
    expect(lots.some((call) => call.url.searchParams.get('farmId') === 'f1')).toBe(true);
  });

  test('J6-18', async () => {
    const lots = sent('GET', /\/v1\/finance\/lots$/);
    const own = sent('GET', /\/v1\/finance\/storage-lots$/);
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    const view = await openLots();
    expect(lots.every((call) => call.url.searchParams.get('farmId') === 'all')).toBe(true);
    expect(lots.length).toBeGreaterThan(0);
    expect(own.every((call) => call.url.searchParams.get('farmId') === 'all')).toBe(true);
    expect(
      screen.queryByRole('button', { name: t('finance.tabs.storage-lots.action') }),
    ).toBeNull();
    await view.user.click(
      screen.getByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
    );
    const card = within(await screen.findByRole('dialog', { name: /^LT-001 · / }));
    await card.findByText(t('finance.lots.sourceOwn'));
    expect(card.queryByRole('button', { name: t('finance.lots.close') })).toBeNull();
  });

  test('J6 drift: the backend routes are gone, the pending ones name their BR', () => {
    for (const op of [
      'GET /v1/finance/shipments/{id}',
      'POST /v1/finance/shipments/{id}/close',
      'POST /v1/finance/shipments/{id}/reopen',
      'PUT /v1/finance/shipments/{id}/reminder',
    ]) {
      expect(driftOf(op)).toBeUndefined();
    }
    expect(
      contractDrift.filter(
        (entry) => entry.slice === 'BW8j' && /shipments|storage-lots/.test(entry.op),
      ),
    ).toEqual([]);
    // A purchase lot's own place and warning days ride on the backend route only when set (BR-59).
    expectPending(/BR-59/, 'POST /v1/finance/lots', 'location');
    expectPending(/BR-59/, 'POST /v1/finance/lots', 'warnDays');
    expect(todayIso()).toBeTruthy();
  });
});

/** openapi `LotResponseDTO` keys. */
const LOT_DTO_KEYS = [
  'id',
  'farmId',
  'docNo',
  'businessDate',
  'source',
  'productId',
  'partyId',
  'payMethod',
  'dueDate',
  'amount',
  'note',
  'lines',
] as const;
const only = (value: object, keys: readonly string[]) =>
  Object.fromEntries(Object.entries(value).filter(([key]) => keys.includes(key)));
