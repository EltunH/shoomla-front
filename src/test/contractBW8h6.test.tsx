// Group BW8h, sub-slice BW8h6 (docs/inventory/drafts/bw8h-materials-tara.md «BW8h6», rows H6-1 .. H6-18): the tara
// receipt and count writes on the backend contract (api/openapi.json at cdf4568). Every receipt kind but «qaldı» goes to
// its own `POST /v1/tara-moves/{ships,returns,sales,losses,transfers,purchases}`, the count to `POST /v1/tara-moves/counts`;
// places name parties by id (`p:{partyId}`). Owner decisions: Q543 the deposit stays on the ship / sale / return (pending
// BR-50), Q544 re-decided b the «Alış» form stays (typed total `totalQepik`, `noMoneyRecord`, pending BR-77), Q545 a the
// forms read the backend lists when a preview answers 404, Q549 a a return into another farm sends `toFarmId` (pending
// BR-83). «Qaldı» stays on the pending `POST /tara/receipts` (BR-51); both previews stay pending (BR-08).
import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { todayIso } from '@/features/plantings';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { taraCalc } from '@/mocks/tara';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
// LT (owner 2026-12-20): the tara intro moved into the journal «i»; its title marks the view.
const TARA_JOURNAL = 'Qəbz jurnalı';
const BAKI = 'Bakı Marketləri ASC';
const ELSEN = 'emp-f1-1';
const keysOf = (body: object) => Object.keys(body).toSorted();
const store = (loc: string, typeId: string) =>
  taraCalc(db.taraMoves, db.taraTypes).balanceOf(loc as never, typeId);

/** The JSON bodies of every request of this method and path, from now to the end of the test. */
function bodiesOf(method: string, path: RegExp) {
  const seen: Promise<Record<string, unknown>>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && path.test(new URL(request.url).pathname))
      seen.push(request.clone().json() as Promise<Record<string, unknown>>);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return { all: () => Promise.all(seen), count: () => seen.length };
}
const userId = (email: string) => USERS.find((item) => item.email === email)!.id;
/** The mock backend called straight, as the given user. */
async function post(email: string, path: string, body: unknown) {
  const response = await fetch(`${v1}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${issueSession(userId(email)).accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const json = (await response.json()) as {
    data?: Record<string, unknown>;
    error?: { code: string; rule?: string; details?: unknown };
  };
  return { status: response.status, data: json.data, error: json.error };
}
const refusal = (status: number, code: string, rule: string | null, field: string | null) =>
  HttpResponse.json(
    {
      error: {
        code,
        message: 'refused',
        requestId: 'r',
        ...(rule ? { rule } : {}),
        ...(field ? { details: { field } } : {}),
      },
    },
    { status },
  );
/** The whitelist refusal of an undeclared body key (the real backend; the mock guard answers the same). */
const unknownKey = (key: string) =>
  HttpResponse.json(
    {
      error: {
        code: 'VALIDATION',
        message: 'Validation failed',
        requestId: 'r',
        details: [{ field: key, constraints: [`property ${key} should not exist`] }],
      },
    },
    { status: 422 },
  );
const notFound = (path: string) =>
  server.use(
    http.post(`${v1}${path}`, () =>
      HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Cannot POST', requestId: 'r' } },
        { status: 404 },
      ),
    ),
  );

async function openTara(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(/^Yararsız kimi işarələnməyən material sistemdə mövcud görünür/);
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('heading', { name: TARA_JOURNAL });
  return view;
}
async function openForm(user: UserEvent, kind?: string) {
  await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
  const form = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
  await form.findByTestId('tara-balance');
  if (kind) await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), kind);
  return form;
}
type Form = Awaited<ReturnType<typeof openForm>>;
const save = (form: Form) => form.getByRole('button', { name: 'Qəbzi yaz' });
const qtyBox = (form: Form) => form.getByRole('spinbutton', { name: /^Say/ });
async function pick(user: UserEvent, form: Form, label: RegExp, option: string) {
  const box = form.getByRole('combobox', { name: label });
  await user.click(box);
  await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
}
async function options(user: UserEvent, form: Form, label: RegExp) {
  const box = form.getByRole('combobox', { name: label });
  await user.click(box);
  const list = (await within(box.parentElement!).findAllByRole('option')).map((o) =>
    plain(o.textContent),
  );
  await user.keyboard('{Escape}');
  return list;
}
async function write(user: UserEvent, form: Form) {
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
}
/** gonder `qty` Plastik yeşik from Quba Bağı to Bakı. */
async function ship(user: UserEvent, form: Form, qty: string) {
  await user.type(qtyBox(form), qty);
  await pick(user, form, /^Hara\b/, BAKI);
}
async function openCount(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: 'Sayım' }));
  const form = within(await screen.findByRole('dialog', { name: 'Tara sayımı' }));
  await form.findByTestId('tara-count-system');
  return form;
}
const countTotal = (form: Form) => form.getByRole('spinbutton', { name: /^İndi neçə var/ });
const countSave = (form: Form) => form.getByRole('button', { name: 'Yadda saxla' });

describe('H6-1 .. H6-6: the party moves and the transfer', () => {
  test('H6-1: «Göndərmə» 20 to Bakı: POST /v1/tara-moves/ships with the openapi keys; toast with the docNo', async () => {
    const ships = bodiesOf('POST', /\/v1\/tara-moves\/ships$/);
    const legacy = recordRequests('POST', /\/v1\/tara\/receipts$/);
    const { user } = await openTara();
    const form = await openForm(user);
    await ship(user, form, '20');
    await user.type(form.getByRole('textbox', { name: 'Qeyd' }), 'avqust');
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await ships.all();
    expect(keysOf(body!)).toEqual([
      'businessDate',
      'clientUuid',
      'farmId',
      'partyId',
      'quantityMilli',
      'reason',
      'typeId',
    ]);
    expect(body).toMatchObject({
      farmId: 'f1',
      typeId: 'tt-f1-box',
      quantityMilli: 20_000,
      partyId: 'pty-c-01',
      businessDate: todayIso(),
      reason: 'avqust',
    });
    expect(legacy).toEqual([]);
    expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
      kind: 'gonder',
      from: 'f:f1',
      to: `p:${BAKI}`,
      qtyMilli: 20_000,
      note: 'avqust',
    });
  });

  test('H6-1: one clientUuid per open form: a failed save sent again carries the same key', async () => {
    let first = true;
    server.use(
      http.post(`${v1}/tara-moves/ships`, () => {
        if (!first) return undefined;
        first = false;
        return HttpResponse.json(
          { error: { code: 'INTERNAL', message: 'boom', requestId: 'r' } },
          { status: 500 },
        );
      }),
    );
    const ships = bodiesOf('POST', /\/v1\/tara-moves\/ships$/);
    const { user } = await openTara();
    const form = await openForm(user);
    await ship(user, form, '1');
    await write(user, form);
    await waitFor(() => expect(ships.count()).toBe(1));
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [a, b] = await ships.all();
    expect(typeof a!.clientUuid).toBe('string');
    expect(b!.clientUuid).toBe(a!.clientUuid);
  });

  test('H6-1: the mock replays a clientUuid and answers TaraMoveResponseDTO', async () => {
    const body = {
      clientUuid: '6b0f2a1e-0000-4000-8000-000000000601',
      farmId: 'f1',
      typeId: 'tt-f1-box',
      businessDate: todayIso(),
      quantityMilli: 1000,
      partyId: 'pty-c-01',
    };
    const one = await post('sahib@shoomla.az', '/tara-moves/ships', body);
    const two = await post('sahib@shoomla.az', '/tara-moves/ships', body);
    expect(one.status).toBe(201);
    expect(two.status).toBe(201);
    expect(two.data?.docNo).toBe(one.data?.docNo);
    expect(one.data).toMatchObject({
      docNo: 'TA-035',
      kind: 'SHIP',
      farmId: 'f1',
      typeId: 'tt-f1-box',
      quantityMilli: 1000,
      partyId: 'pty-c-01',
      isRetro: false,
    });
    expect(db.taraMoves).toHaveLength(35);
  });

  test('H6-2: «Geri qayıtma» 10 from Bakı into Quba: /returns, the holders of the type', async () => {
    const returns = bodiesOf('POST', /\/v1\/tara-moves\/returns$/);
    const { user } = await openTara();
    const form = await openForm(user, 'qayit');
    expect(await options(user, form, /^Haradan/)).toEqual([BAKI]);
    await pick(user, form, /^Haradan/, BAKI);
    await user.type(qtyBox(form), '10');
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await returns.all();
    expect(keysOf(body!)).toEqual([
      'businessDate',
      'clientUuid',
      'farmId',
      'partyId',
      'quantityMilli',
      'typeId',
    ]);
    expect(body).toMatchObject({ farmId: 'f1', partyId: 'pty-c-01', quantityMilli: 10_000 });
  });

  test('H6-3: «Satış» 5 to a buyer: /sales, no expense record', async () => {
    const sales = bodiesOf('POST', /\/v1\/tara-moves\/sales$/);
    const records = db.financeEvents.length;
    const { user } = await openTara();
    const form = await openForm(user, 'satis');
    await ship(user, form, '5');
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await sales.all();
    expect(keysOf(body!)).toEqual([
      'businessDate',
      'clientUuid',
      'farmId',
      'partyId',
      'quantityMilli',
      'typeId',
    ]);
    expect(db.financeEvents).toHaveLength(records);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('H6-4: «İtki» 3 at the store: /losses with the reason and no partyId; at a party with its partyId', async () => {
    const losses = bodiesOf('POST', /\/v1\/tara-moves\/losses$/);
    const { user } = await openTara();
    let form = await openForm(user, 'itki');
    await user.type(qtyBox(form), '3');
    await user.type(form.getByRole('textbox', { name: /^İtki səbəbi/ }), 'qırıldı');
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı — ziyan jurnalına düşdü')).toBeVisible();
    form = await openForm(user, 'itki');
    await pick(user, form, /^Haradan/, BAKI);
    await user.type(qtyBox(form), '2');
    await user.type(form.getByRole('textbox', { name: /^İtki səbəbi/ }), 'itib');
    await write(user, form);
    expect(await screen.findByText('TA-036 yazıldı — ziyan jurnalına düşdü')).toBeVisible();
    const [atStore, atParty] = await losses.all();
    expect(keysOf(atStore!)).toEqual([
      'businessDate',
      'clientUuid',
      'farmId',
      'quantityMilli',
      'reason',
      'typeId',
    ]);
    expect(atStore).toMatchObject({ quantityMilli: 3000, reason: 'qırıldı' });
    expect(atParty).toMatchObject({ partyId: 'pty-c-01', quantityMilli: 2000, reason: 'itib' });
    expect(atParty!.clientUuid).not.toBe(atStore!.clientUuid);
  });

  test('H6-5: «Köçürmə» 10 to Şamaxı: /transfers with toFarmId; the backend picks the same-name type', async () => {
    const transfers = bodiesOf('POST', /\/v1\/tara-moves\/transfers$/);
    const { user } = await openTara();
    const form = await openForm(user, 'kocur');
    await user.type(qtyBox(form), '10');
    await pick(user, form, /^Hara\b/, 'Şamaxı Bağı');
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await transfers.all();
    expect(keysOf(body!)).toEqual([
      'businessDate',
      'clientUuid',
      'farmId',
      'quantityMilli',
      'toFarmId',
      'typeId',
    ]);
    expect(body).toMatchObject({ farmId: 'f1', toFarmId: 'f2', typeId: 'tt-f1-box' });
    expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
      kind: 'kocur',
      typeIdTo: 'tt-f2-box',
    });
  });

  test('H6-6: the inter-farm «Qaytar»: /transfers with toTypeId = the owner type, no ret key; the journal «Qaytarma»', async () => {
    const transfers = bodiesOf('POST', /\/v1\/tara-moves\/transfers$/);
    const { user } = await openTara();
    const block = within(
      (await screen.findByRole('heading', { name: 'Bağlararası köçürmə' })).closest('section')!,
    );
    const row = (await block.findByText('Bim')).closest('li')!;
    await user.click(within(row).getByRole('button', { name: 'Qaytar' }));
    const form = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
    await form.findByTestId('tara-balance');
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await transfers.all();
    expect(body).toMatchObject({
      farmId: 'f1',
      typeId: 'tt-f1-bim',
      toFarmId: 'f2',
      toTypeId: 'tt-f2-bim',
      quantityMilli: 55_000,
    });
    expect(body).not.toHaveProperty('ret');
    expect(body).not.toHaveProperty('typeIdTo');
    expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({ ret: true });
  });
});

describe('H6-7 .. H6-9: «Alış» (owner Q544 b) and «Onlarda qaldı»', () => {
  test('H6-7: «Alış» 100 with money on, Nağd: /purchases with the type price, CASH and the persons', async () => {
    const purchases = bodiesOf('POST', /\/v1\/tara-moves\/purchases$/);
    const { user } = await openTara();
    const form = await openForm(user, 'alis');
    await user.type(qtyBox(form), '100');
    await pick(user, form, /^Tapşırıq verən/, 'Elşən Quliyev');
    await pick(user, form, /^Ödəyən/, 'Rauf Hüseynov');
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı · TA-035 sərmayəyə düşdü')).toBeVisible();
    const [body] = await purchases.all();
    expect(keysOf(body!)).toEqual([
      'assignedById',
      'businessDate',
      'clientUuid',
      'farmId',
      'paidById',
      'payMethod',
      'quantityMilli',
      'typeId',
      'unitPrice',
    ]);
    expect(body).toMatchObject({
      farmId: 'f1',
      quantityMilli: 100_000,
      unitPrice: 300,
      payMethod: 'CASH',
      assignedById: ELSEN,
      paidById: 'emp-f1-2',
    });
    // The Sərmayə event shares the receipt's number (openapi: «under the same number»).
    expect(db.financeEvents.find((event) => event.docNo === 'TA-035')).toMatchObject({
      kind: 'CAPEX',
      amount: 30_000,
      payment: 'PAID',
    });
  });

  test('H6-7: credit with a typed «Cəm məbləğ»: CREDIT, the supplier, the due date and totalQepik (BR-77)', async () => {
    const purchases = bodiesOf('POST', /\/v1\/tara-moves\/purchases$/);
    const { user } = await openTara();
    const form = await openForm(user, 'alis');
    await user.type(qtyBox(form), '1');
    const amount = form.getByRole('spinbutton', { name: 'Cəm məbləğ (₼)' });
    await user.clear(amount);
    await user.type(amount, '4');
    await pick(user, form, /^Təchizatçı/, BAKI);
    await user.click(form.getByRole('button', { name: 'Nisyə (veriləcək)' }));
    await user.type(form.getByLabelText(/^Gözlənilən ödəniş tarixi/), '2026-12-20');
    await pick(user, form, /^Tapşırıq verən/, 'Elşən Quliyev');
    await write(user, form);
    expect(
      await screen.findByText('TA-035 yazıldı · TA-035 sərmayəyə düşdü (nisyə → verəcək)'),
    ).toBeVisible();
    const [body] = await purchases.all();
    expect(keysOf(body!)).toEqual([
      'assignedById',
      'businessDate',
      'clientUuid',
      'dueDate',
      'farmId',
      'partyId',
      'payMethod',
      'quantityMilli',
      'totalQepik',
      'typeId',
      'unitPrice',
    ]);
    expect(body).toMatchObject({
      payMethod: 'CREDIT',
      partyId: 'pty-c-01',
      dueDate: '2026-12-20',
      totalQepik: 400,
    });
    expect(db.financeEvents.find((event) => event.docNo === 'TA-035')).toMatchObject({
      amount: 400,
      payment: 'OWED',
    });
  });

  test('H6-8: money off, and the Menecer: noMoneyRecord (BR-77), no persons, no finance record', async () => {
    const purchases = bodiesOf('POST', /\/v1\/tara-moves\/purchases$/);
    const records = db.financeEvents.length;
    const { user } = await openTara();
    const form = await openForm(user, 'alis');
    await user.type(qtyBox(form), '2');
    await user.click(form.getByRole('switch'));
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await purchases.all();
    expect(keysOf(body!)).toEqual([
      'businessDate',
      'clientUuid',
      'farmId',
      'noMoneyRecord',
      'quantityMilli',
      'typeId',
      'unitPrice',
    ]);
    expect(body).toMatchObject({ noMoneyRecord: true, unitPrice: 300 });
    expect(db.financeEvents).toHaveLength(records);
  });

  test('H6-8: the Menecer’s «Alış» sends noMoneyRecord', async () => {
    const purchases = bodiesOf('POST', /\/v1\/tara-moves\/purchases$/);
    const { user } = await openTara('menecer@shoomla.az');
    const form = await openForm(user, 'alis');
    await user.type(qtyBox(form), '1');
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await purchases.all();
    expect(body).toMatchObject({ noMoneyRecord: true });
    expect(body).not.toHaveProperty('payMethod');
  });

  test('H6-9: «Onlarda qaldı» without the income toggle stays on POST /tara/receipts (BR-51)', async () => {
    const legacy = bodiesOf('POST', /\/v1\/tara\/receipts$/);
    const moves = recordRequests('POST', /\/v1\/tara-moves\//);
    const { user } = await openTara();
    const form = await openForm(user, 'qaldi');
    await pick(user, form, /^Haradan/, BAKI);
    await user.type(qtyBox(form), '1');
    await user.click(await form.findByRole('switch'));
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await legacy.all();
    expect(body).toMatchObject({ kind: 'qaldi', from: 'p:pty-c-01', qtyMilli: 1000 });
    expect(moves).toEqual([]);
    expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
      kind: 'qaldi',
      from: `p:${BAKI}`,
    });
  });
});

describe('H6-10 .. H6-13: deposit, another farm, refusals', () => {
  test('H6-10: «Göndərmə» with a deposit sends depositQepik and depositPersonId on /ships; the mock books the kassa', async () => {
    const ships = bodiesOf('POST', /\/v1\/tara-moves\/ships$/);
    const { user } = await openTara();
    const form = await openForm(user);
    await ship(user, form, '1');
    await user.type(form.getByRole('textbox', { name: /^Depozit/ }), '20');
    await pick(user, form, /^Qəbul edən/, 'Elşən Quliyev');
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await ships.all();
    expect(body).toMatchObject({ depositQepik: 2000, depositPersonId: ELSEN });
    expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
      depozit: 2000,
      depositKassa: { farmId: 'f1', personId: ELSEN },
    });
  });

  test('H6-10: «Geri qayıtma» with 10 ₼ back sends the deposit on /returns', async () => {
    const returns = bodiesOf('POST', /\/v1\/tara-moves\/returns$/);
    const { user } = await openTara();
    const form = await openForm(user, 'qayit');
    await pick(user, form, /^Haradan/, BAKI);
    await user.type(qtyBox(form), '1');
    await user.type(await form.findByRole('textbox', { name: /^Depozit qaytarıldı/ }), '10');
    await pick(user, form, /^Ödəyən/, 'Elşən Quliyev');
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await returns.all();
    expect(body).toMatchObject({ depositQepik: 1000, depositPersonId: ELSEN });
  });

  test('H6-10: a backend that refuses the deposit keys says «depozitsiz yazın»; the form stays', async () => {
    server.use(http.post(`${v1}/tara-moves/ships`, () => unknownKey('depositQepik')));
    const { user } = await openTara();
    const form = await openForm(user);
    await ship(user, form, '1');
    await user.type(form.getByRole('textbox', { name: /^Depozit/ }), '20');
    await pick(user, form, /^Qəbul edən/, 'Elşən Quliyev');
    await write(user, form);
    expect(await screen.findByText(t('materials.tara.move.refused.deposit'))).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Tara qəbzi' })).toBeVisible();
  });

  test('H6-11 (owner Q549 a): a party return into Şamaxı sends toFarmId; the mock lands it on the same-name type', async () => {
    const returns = bodiesOf('POST', /\/v1\/tara-moves\/returns$/);
    const before = store('f:f2', 'tt-f2-box');
    const { user } = await openTara();
    const form = await openForm(user, 'qayit');
    await pick(user, form, /^Haradan/, BAKI);
    await pick(user, form, /^Hara\b/, 'Şamaxı Bağı');
    await user.type(qtyBox(form), '2');
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await returns.all();
    expect(body).toMatchObject({ farmId: 'f1', toFarmId: 'f2', partyId: 'pty-c-01' });
    expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
      typeIdTo: 'tt-f2-box',
      to: 'f:f2',
    });
    expect(store('f:f2', 'tt-f2-box')).toBe(before + 2000);
  });

  test('H6-11: a backend that refuses toFarmId says so; the form stays', async () => {
    server.use(http.post(`${v1}/tara-moves/returns`, () => unknownKey('toFarmId')));
    const { user } = await openTara();
    const form = await openForm(user, 'qayit');
    await pick(user, form, /^Haradan/, BAKI);
    await pick(user, form, /^Hara\b/, 'Şamaxı Bağı');
    await user.type(qtyBox(form), '2');
    await write(user, form);
    expect(await screen.findByText(t('materials.tara.move.refused.toFarm'))).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Tara qəbzi' })).toBeVisible();
  });

  test('H6-12: 409 STOCK_INSUFFICIENT shows the over-balance error under «Say» without a number', async () => {
    server.use(
      http.post(`${v1}/tara-moves/ships`, () =>
        refusal(409, 'STOCK_INSUFFICIENT', '3.7.5-tara-stock', null),
      ),
    );
    const { user } = await openTara();
    const form = await openForm(user);
    await ship(user, form, '1');
    await write(user, form);
    expect(await form.findByText('Balans çatmır — Quba Bağı')).toBeVisible();
    expect(qtyBox(form)).toHaveAttribute('aria-invalid', 'true');
    expect(save(form)).toBeDisabled();
    // A new figure asks again.
    await user.clear(qtyBox(form));
    await user.type(qtyBox(form), '2');
    expect(form.queryByText('Balans çatmır — Quba Bağı')).toBeNull();
  });

  test('H6-12: the mock answers 409 STOCK_INSUFFICIENT rule 3.7.5-tara-stock', async () => {
    const answer = await post('sahib@shoomla.az', '/tara-moves/ships', {
      clientUuid: '6b0f2a1e-0000-4000-8000-000000000612',
      farmId: 'f1',
      typeId: 'tt-f1-box',
      businessDate: todayIso(),
      quantityMilli: 99_000,
      partyId: 'pty-c-01',
    });
    expect(answer.status).toBe(409);
    expect(answer.error).toMatchObject({ code: 'STOCK_INSUFFICIENT', rule: '3.7.5-tara-stock' });
  });

  test('H6-13: backdate → the date field; inactive → the type field; 423 → the lock text', async () => {
    let answer = refusal(422, 'VALIDATION', '3.7.5-tara-backdate', 'businessDate');
    server.use(http.post(`${v1}/tara-moves/ships`, () => answer.clone()));
    const { user } = await openTara();
    const form = await openForm(user);
    await ship(user, form, '1');
    await write(user, form);
    expect(await form.findByText(t('materials.tara.move.errors.backdate'))).toBeVisible();
    expect(form.getByLabelText(/^Tarix/)).toHaveAttribute('aria-invalid', 'true');
    answer = refusal(422, 'VALIDATION', '3.7.5-tara-inactive', 'typeId');
    await user.clear(qtyBox(form));
    await user.type(qtyBox(form), '2');
    await write(user, form);
    expect(await form.findByText(t('materials.tara.move.errors.inactive'))).toBeVisible();
    expect(form.getByRole('combobox', { name: /^Tara növü/ })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    answer = HttpResponse.json(
      {
        error: {
          code: 'LOCKED',
          message: 'Period is locked',
          requestId: 'r',
          rule: 'R-52',
          details: { farmId: 'f1', lockDate: '2026-12-31', field: 'businessDate' },
        },
      },
      { status: 423 },
    );
    await user.clear(qtyBox(form));
    await user.type(qtyBox(form), '3');
    await write(user, form);
    expect(await screen.findByText(/^Dövr bağlıdır \(Quba Bağı\): 31\.12\.2026/)).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Tara qəbzi' })).toBeVisible();
  });

  test('H6-13: the mock refuses a date before the type’s latest move and an inactive type', async () => {
    const base = {
      farmId: 'f1',
      typeId: 'tt-f1-box',
      quantityMilli: 1000,
      partyId: 'pty-c-01',
    };
    const old = await post('sahib@shoomla.az', '/tara-moves/ships', {
      ...base,
      clientUuid: '6b0f2a1e-0000-4000-8000-000000000613',
      businessDate: '2026-01-05',
    });
    expect(old.status).toBe(422);
    expect(old.error).toMatchObject({
      rule: '3.7.5-tara-backdate',
      details: { field: 'businessDate' },
    });
    db.taraTypes = db.taraTypes.map((type) =>
      type.id === 'tt-f1-box' ? { ...type, active: false } : type,
    );
    const off = await post('sahib@shoomla.az', '/tara-moves/ships', {
      ...base,
      clientUuid: '6b0f2a1e-0000-4000-8000-000000000614',
      businessDate: todayIso(),
    });
    expect(off.status).toBe(422);
    expect(off.error).toMatchObject({ rule: '3.7.5-tara-inactive', details: { field: 'typeId' } });
  });
});

describe('H6-14: the receipt form without its preview (owner Q545 a)', () => {
  test('H6-14: a preview 404: types from /v1/tara-types, holders from /v1/tara/balances?typeId, «var» from that row; save enabled', async () => {
    notFound('/tara/receipts/preview');
    const balances = recordRequests('GET', /\/v1\/tara\/balances$/);
    const returns = bodiesOf('POST', /\/v1\/tara-moves\/returns$/);
    const { user } = await openTara();
    await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
    const form = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
    const type = await form.findByRole('combobox', { name: /^Tara növü/ });
    // The active types as the types read lists them (no app sort).
    expect(
      within(type)
        .getAllByRole('option')
        .map((o) => plain(o.textContent)),
    ).toEqual(['Plastik yeşik · 3 ₼', 'Taxta palet · 15 ₼', 'Bim · 1 ₼']);
    await user.selectOptions(type, 'tt-f1-box');
    // The farm's active customers and suppliers, as the parties read lists them.
    expect(await options(user, form, /^Hara\b/)).toEqual(
      db.parties
        .filter(
          (party) =>
            party.farmId === 'f1' &&
            party.active &&
            (party.type === 'CUSTOMER' || party.type === 'SUPPLIER'),
        )
        .map((party) => party.name)
        .toSorted((a, b) => a.localeCompare(b, 'az')),
    );
    await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qayit');
    await waitFor(async () => expect(await options(user, form, /^Haradan/)).toEqual([BAKI]));
    await pick(user, form, /^Haradan/, BAKI);
    await waitFor(() =>
      expect(plain(form.getByTestId('tara-balance').textContent)).toBe(
        'Bakı Marketləri ASC — tərəfdə: 35 əd',
      ),
    );
    await user.type(qtyBox(form), '2');
    expect(form.queryByTestId('tara-value')).toBeNull();
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    expect(balances.some((url) => new URL(url).searchParams.get('typeId') === 'tt-f1-box')).toBe(
      true,
    );
    expect((await returns.all())[0]).toMatchObject({ partyId: 'pty-c-01', quantityMilli: 2000 });
  });
});

describe('H6-15 .. H6-17: «Tara sayımı»', () => {
  test('H6-15: the store count: POST /v1/tara-moves/counts with exactly the openapi keys', async () => {
    const counts = bodiesOf('POST', /\/v1\/tara-moves\/counts$/);
    const legacy = recordRequests('POST', /\/v1\/tara\/counts$/);
    const held = store('f:f1', 'tt-f1-box');
    const { user } = await openTara();
    const form = await openCount(user);
    await user.type(countTotal(form), String(held / 1000 + 4));
    await user.type(await form.findByRole('textbox', { name: /^Fərqin səbəbi/ }), 'sayıldı');
    await waitFor(() => expect(countSave(form)).toBeEnabled());
    await user.click(countSave(form));
    expect(await screen.findByText('Sayım yazıldı — fərq +4')).toBeVisible();
    const [body] = await counts.all();
    expect(keysOf(body!)).toEqual(['clientUuid', 'countedMilli', 'farmId', 'reason', 'typeId']);
    expect(body).toMatchObject({
      farmId: 'f1',
      typeId: 'tt-f1-box',
      countedMilli: held + 4000,
      reason: 'sayıldı',
    });
    expect(legacy).toEqual([]);
  });

  test('H6-15: a party place sends partyId; a shortfall reads «ziyana düşdü»', async () => {
    const counts = bodiesOf('POST', /\/v1\/tara-moves\/counts$/);
    const held = store(`p:${BAKI}`, 'tt-f1-box');
    const { user } = await openTara();
    const form = await openCount(user);
    await user.selectOptions(form.getByRole('combobox', { name: 'Yer' }), 'p:pty-c-01');
    await user.type(countTotal(form), String(held / 1000 - 2));
    await user.type(await form.findByRole('textbox', { name: /^Fərqin səbəbi/ }), 'itib');
    await waitFor(() => expect(countSave(form)).toBeEnabled());
    await user.click(countSave(form));
    expect(await screen.findByText('Sayım yazıldı — fərq -2 · ziyana düşdü')).toBeVisible();
    const [body] = await counts.all();
    expect(body).toMatchObject({ farmId: 'f1', partyId: 'pty-c-01', countedMilli: held - 2000 });
    // (live run 1280) the balance block's party figure follows the count.
    expect(taraCalc(db.taraMoves, db.taraTypes).ownAt(`p:${BAKI}`, 'tt-f1-box', ['f1', 'f2'])).toBe(
      held - 2000,
    );
  });

  test('H6-15: another farm’s store sends that farmId', async () => {
    const counts = bodiesOf('POST', /\/v1\/tara-moves\/counts$/);
    const { user } = await openTara();
    const form = await openCount(user);
    await user.selectOptions(form.getByRole('combobox', { name: 'Yer' }), 'f:f2');
    await waitFor(() =>
      expect(form.getByRole('combobox', { name: 'Tara növü' })).toHaveValue('tt-f2-box'),
    );
    const held = store('f:f2', 'tt-f2-box');
    await user.type(countTotal(form), String(held / 1000 + 1));
    await user.type(await form.findByRole('textbox', { name: /^Fərqin səbəbi/ }), 'tapıldı');
    await waitFor(() => expect(countSave(form)).toBeEnabled());
    await user.click(countSave(form));
    expect(await screen.findByText('Sayım yazıldı — fərq +1')).toBeVisible();
    const [body] = await counts.all();
    expect(body).toMatchObject({ farmId: 'f2', typeId: 'tt-f2-box' });
    expect(body).not.toHaveProperty('partyId');
  });

  test('H6-16: the mock refuses an equal count (3.7.5-tara-count-same) and a difference without a reason (R-12)', async () => {
    const held = store('f:f1', 'tt-f1-box');
    const same = await post('sahib@shoomla.az', '/tara-moves/counts', {
      clientUuid: '6b0f2a1e-0000-4000-8000-000000000616',
      farmId: 'f1',
      typeId: 'tt-f1-box',
      countedMilli: held,
    });
    expect(same.status).toBe(422);
    expect(same.error).toMatchObject({ rule: '3.7.5-tara-count-same' });
    const noReason = await post('sahib@shoomla.az', '/tara-moves/counts', {
      clientUuid: '6b0f2a1e-0000-4000-8000-000000000617',
      farmId: 'f1',
      typeId: 'tt-f1-box',
      countedMilli: held + 1000,
    });
    expect(noReason.status).toBe(422);
    expect(noReason.error).toMatchObject({ rule: 'R-12', details: { field: 'reason' } });
  });

  test('H6-16: the app reads count-same as «Fərq yoxdur — qəbz yazılmadı.» and R-12 under the reason', async () => {
    let answer = refusal(422, 'VALIDATION', '3.7.5-tara-count-same', 'countedMilli');
    server.use(http.post(`${v1}/tara-moves/counts`, () => answer.clone()));
    const { user } = await openTara();
    let form = await openCount(user);
    await user.type(countTotal(form), '1');
    await user.type(await form.findByRole('textbox', { name: /^Fərqin səbəbi/ }), 'abc');
    await waitFor(() => expect(countSave(form)).toBeEnabled());
    await user.click(countSave(form));
    expect(await screen.findByText('Fərq yoxdur — qəbz yazılmadı.')).toBeVisible();
    answer = refusal(422, 'VALIDATION', 'R-12', 'reason');
    form = await openCount(user);
    await user.type(countTotal(form), '1');
    const reason = await form.findByRole('textbox', { name: /^Fərqin səbəbi/ });
    await user.type(reason, 'abc');
    await waitFor(() => expect(countSave(form)).toBeEnabled());
    await user.click(countSave(form));
    expect(await form.findByText(t('materials.tara.count.reasonRefused'))).toBeVisible();
    expect(reason).toHaveAttribute('aria-invalid', 'true');
  });

  test('H6-17: a count preview 404: the system figure from the balances row, difference «—», the reason shown, save enabled', async () => {
    notFound('/tara/counts/preview');
    const counts = bodiesOf('POST', /\/v1\/tara-moves\/counts$/);
    const { user } = await openTara();
    await user.click(await screen.findByRole('button', { name: 'Sayım' }));
    const form = within(await screen.findByRole('dialog', { name: 'Tara sayımı' }));
    await user.selectOptions(await form.findByRole('combobox', { name: 'Tara növü' }), 'tt-f1-box');
    await waitFor(() =>
      expect(plain(form.getByTestId('tara-count-system').textContent)).toBe('43 əd'),
    );
    await user.type(countTotal(form), '40');
    expect(plain(form.getByTestId('tara-count-diff').textContent)).toBe('—');
    await user.type(form.getByRole('textbox', { name: /^Fərqin səbəbi/ }), 'sınıb');
    await waitFor(() => expect(countSave(form)).toBeEnabled());
    await user.click(countSave(form));
    expect(await screen.findByText('Sayım yazıldı — fərq -3 · ziyana düşdü')).toBeVisible();
    expect((await counts.all())[0]).toMatchObject({ countedMilli: 40_000, reason: 'sınıb' });
  });
});

describe('H6-18: roles', () => {
  test.each(['muhasib@shoomla.az', 'operator@shoomla.az'])(
    'H6-18: %s gets no «Yeni tara qəbzi» and no «Sayım»',
    async (email) => {
      await openTara(email);
      expect(screen.queryByRole('button', { name: 'Yeni tara qəbzi' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Sayım' })).toBeNull();
    },
  );

  test('H6-18: the Menecer writes a ship without the deposit keys', async () => {
    const ships = bodiesOf('POST', /\/v1\/tara-moves\/ships$/);
    const { user } = await openTara('menecer@shoomla.az');
    const form = await openForm(user);
    await ship(user, form, '1');
    expect(form.queryByRole('textbox', { name: /^Depozit/ })).toBeNull();
    await write(user, form);
    expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
    const [body] = await ships.all();
    expect(body).not.toHaveProperty('depositQepik');
    expect(body).not.toHaveProperty('depositPersonId');
  });
});

describe('BW8h6 drift', () => {
  test('drift: #21 removed; #22, #24 pending (BR-08), #23 pending (BR-51); the pending keys of BR-50, BR-77, BR-83; BW8h 0', () => {
    const find = (op: string, key?: string) =>
      contractDrift.find((entry) => entry.op === op && entry.key === key);
    expect(find('POST /v1/tara/counts')).toBeUndefined();
    for (const op of ['POST /v1/tara/counts/preview', 'POST /v1/tara/receipts/preview']) {
      expect(find(op)).toMatchObject({ kind: 'route', slice: 'pending' });
      expect(find(op)?.note).toContain('BR-08');
    }
    expect(find('POST /v1/tara/receipts')).toMatchObject({ kind: 'route', slice: 'pending' });
    expect(find('POST /v1/tara/receipts')?.note).toContain('BR-51');
    for (const op of ['ships', 'sales', 'returns']) {
      for (const key of ['depositQepik', 'depositPersonId']) {
        expect(find(`POST /v1/tara-moves/${op}`, key)).toMatchObject({
          kind: 'body',
          slice: 'pending',
        });
        expect(find(`POST /v1/tara-moves/${op}`, key)?.note).toContain('BR-50');
      }
    }
    expect(find('POST /v1/tara-moves/returns', 'toFarmId')?.note).toContain('BR-83');
    for (const key of ['totalQepik', 'noMoneyRecord']) {
      expect(find('POST /v1/tara-moves/purchases', key)).toMatchObject({
        kind: 'body',
        slice: 'pending',
      });
      expect(find('POST /v1/tara-moves/purchases', key)?.note).toContain('BR-77');
    }
    expect(contractDrift.filter((entry) => entry.slice === 'BW8h')).toHaveLength(0);
  });
});

test('H6-18 (live run): «Bütün bağlar» offers no receipt; Şamaxı writes its own ship', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  const ships = bodiesOf('POST', /\/v1\/tara-moves\/ships$/);
  const { user } = await openTara();
  const form = await openForm(user);
  await user.type(qtyBox(form), '1');
  const hara = await options(user, form, /^Hara\b/);
  await pick(user, form, /^Hara\b/, hara[0]!);
  await write(user, form);
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect((await ships.all())[0]).toMatchObject({ farmId: 'f2' });
});
