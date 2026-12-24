import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { delay, http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { financeApi } from '@/features/finance/api/financeApi';
import { cashbookVoidOf } from '@/features/finance/cashbook';
import { taraApi } from '@/features/materials/api/taraApi';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

// Group BW, slice BW3b (docs/inventory/drafts/bw3-tara.md T-19 .. T-23; owner Q460 a, Q467 defaults; backend request
// BR-50): the tara deposit is money and the backend (mock) books it into the farm kassa. Seed on Quba Bağı: Plastik
// yeşik 43 in the store, 35 at «Bakı Marketləri ASC» (open deposit 90 ₼), kassa 12 500 ₼; Elşən Quliyev may take money
// in and pay out, Rauf Hüseynov only pay out, the drivers neither (R-53).
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
// LT (owner 2026-12-20): the tara intro moved into the journal «i»; its title marks the view.
const TARA_JOURNAL = 'Qəbz jurnalı';
const HINT =
  'Depozit kassaya düşür: alınan depozit mədaxil, qaytarılan məxaric olur (tərəf kartında «açıq depozit»).';
const PARTY = 'Bakı Marketləri ASC';

async function openForm(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('heading', { name: TARA_JOURNAL });
  await view.user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
  const dialog = await screen.findByRole('dialog', { name: 'Tara qəbzi' });
  await within(dialog).findByTestId('tara-balance');
  return { ...view, form: within(dialog) };
}
type Form = Awaited<ReturnType<typeof openForm>>['form'];
const errorText = (form: Form) => plain(form.queryByRole('alert')?.textContent);
const save = (form: Form) => form.getByRole('button', { name: 'Qəbzi yaz' });
// Owner Q612 b: a text field taking «,» and «.» as the decimal separator.
const deposit = (form: Form) => form.getByRole('textbox', { name: /^Depozit/ });
async function pick(user: UserEvent, form: Form, label: RegExp, option: string) {
  const box = form.getByRole('combobox', { name: label });
  await user.click(box);
  await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
}
async function options(user: UserEvent, form: Form, label: RegExp) {
  const box = form.getByRole('combobox', { name: label });
  await user.click(box);
  const list = (await within(box.parentElement!).findAllByRole('option')).map((o) => o.textContent);
  await user.keyboard('{Escape}');
  return list;
}
/** gonder 1 Plastik yeşik from Quba Bağı to the party. */
async function fillShip(user: UserEvent, form: Form) {
  await user.type(form.getByRole('spinbutton', { name: /^Say/ }), '1');
  await pick(user, form, /^Hara\b/, PARTY);
}
/** qayıt 1 Plastik yeşik from the party into Quba Bağı. */
async function fillReturn(user: UserEvent, form: Form) {
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qayit');
  await user.type(form.getByRole('spinbutton', { name: /^Say/ }), '1');
  await pick(user, form, /^Haradan/, PARTY);
  await form.findByRole('textbox', { name: /^Depozit qaytarıldı/ });
}
const kassa = async () => (await financeApi.cash()).find((box) => box.farmId === 'f1')!.balance;
const depositRows = async () =>
  (await financeApi.cashbook('f1', { q: 'Tara depoziti', kind: null })).items;
const openDeposit = async () =>
  (await taraApi.balances('f1', null)).find((row) => row.partyName === PARTY)?.deposit ?? null;

test('T-19: gonder with a deposit of 20 ₼: «Qəbul edən» from the kassa-in persons, the kassa takes 20 ₼ in', async () => {
  const { user, form } = await openForm();
  const before = await kassa();
  expect(plain(form.getByText(HINT).textContent)).toBe(HINT);
  expect(form.queryByText(/kassa qeydini ayrıca yazın/)).toBeNull();
  await fillShip(user, form);
  // No deposit typed: no person field.
  expect(form.queryByRole('combobox', { name: /^Qəbul edən/ })).toBeNull();
  await user.type(deposit(form), '20');
  expect(await options(user, form, /^Qəbul edən/)).toEqual(['Elşən Quliyev']);
  await waitFor(() => expect(errorText(form)).toBe('Depoziti qəbul edəni seçin (kassaya mədaxil)'));
  expect(save(form)).toBeDisabled();
  await pick(user, form, /^Qəbul edən/, 'Elşən Quliyev');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
    kind: 'gonder',
    depozit: 2000,
  });
  expect((await taraApi.receipt('TA-035', 'f1')).depositQepik).toBe(2000);
  expect(await kassa()).toBe(before + 2000);
  expect(await depositRows()).toMatchObject([
    {
      // BW8j1: the cashbook row as `CashbookLineResponseDTO`; the tara deposit is the mock's pending row (BR-50).
      what: 'TARA_DEPOSIT',
      description: PARTY,
      docNo: 'TA-035',
      partyName: PARTY,
      executedByName: 'Elşən Quliyev',
      direction: 'IN',
      amount: 2000,
    },
  ]);
  // A receipt is put right by a counter receipt: the kassa row has no void of its own.
  expect(cashbookVoidOf((await depositRows())[0]!)).toBeNull();
  expect(await openDeposit()).toBe(11_000);
});

test('T-19 edge: an empty deposit, 0 and a cleared figure show no person field and book nothing', async () => {
  const sent = recordRequests('POST', /\/tara-moves\/ships$/);
  const bodies: unknown[] = [];
  const listen = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname.endsWith('/tara-moves/ships'))
      void request
        .clone()
        .json()
        .then((body: unknown) => bodies.push(body));
  };
  server.events.on('request:start', listen);
  onTestFinished(() => {
    server.events.removeListener('request:start', listen);
  });
  const { user, form } = await openForm();
  const before = await kassa();
  await fillShip(user, form);
  await user.type(deposit(form), '0');
  expect(form.queryByRole('combobox', { name: /^Qəbul edən/ })).toBeNull();
  await user.clear(deposit(form));
  await user.type(deposit(form), '5');
  expect(form.getByRole('combobox', { name: /^Qəbul edən/ })).toBeVisible();
  await user.clear(deposit(form));
  expect(form.queryByRole('combobox', { name: /^Qəbul edən/ })).toBeNull();
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(sent).toHaveLength(1);
  await waitFor(() => expect(bodies).toHaveLength(1));
  // BW8h6: a receipt without a deposit leaves the pending keys out.
  expect(bodies[0]).not.toHaveProperty('depositQepik');
  expect(bodies[0]).not.toHaveProperty('depositPersonId');
  expect(await kassa()).toBe(before);
  expect(await depositRows()).toEqual([]);
});

test('T-19 edge: a decimal deposit 12.5 books 12,50 ₼', async () => {
  const { user, form } = await openForm();
  const before = await kassa();
  await fillShip(user, form);
  await user.type(deposit(form), '12.5');
  await pick(user, form, /^Qəbul edən/, 'Elşən Quliyev');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(await kassa()).toBe(before + 1250);
  expect((await depositRows())[0]).toMatchObject({ direction: 'IN', amount: 1250 });
});

// Owner Q612 b (gate BG5 G-30): «12,5» is 12,50 ₼, never 125 ₼; text that is no number is a field error, nothing sent.
test('Q612: a decimal comma «12,5» books 12,50 ₼', async () => {
  const { user, form } = await openForm();
  const before = await kassa();
  await fillShip(user, form);
  await user.type(deposit(form), '12,5');
  expect(deposit(form)).toHaveValue('12,5');
  await pick(user, form, /^Qəbul edən/, 'Elşən Quliyev');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({ depozit: 1250 });
  expect(await kassa()).toBe(before + 1250);
});

test('Q612: «abc», «-3» and «1,2,3» show the number error under the field and keep the save off', async () => {
  const { user, form } = await openForm();
  await fillShip(user, form);
  for (const text of ['abc', '-3', '1,2,3']) {
    await user.clear(deposit(form));
    await user.type(deposit(form), text);
    expect(await form.findByText(t('validation.positiveNumber'))).toBeVisible();
    expect(deposit(form)).toHaveAttribute('aria-invalid', 'true');
    expect(form.queryByRole('combobox', { name: /^Qəbul edən/ })).toBeNull();
    expect(save(form)).toBeDisabled();
  }
  await user.clear(deposit(form));
  expect(form.queryByText(t('validation.positiveNumber'))).toBeNull();
  await waitFor(() => expect(save(form)).toBeEnabled());
});

test('T-20: qayıt with 10 ₼ paid back: «Ödəyən» from the kassa-out persons, the kassa pays 10 ₼, open deposit 80 ₼', async () => {
  const { user, form } = await openForm();
  const before = await kassa();
  await fillReturn(user, form);
  expect(plain(form.getByText(/^Depozit qaytarıldı/).textContent)).toBe(
    'Depozit qaytarıldı (₼) — bu tərəfdə açıq: 90 ₼',
  );
  await user.type(deposit(form), '10');
  expect(await options(user, form, /^Ödəyən/)).toEqual(['Elşən Quliyev', 'Rauf Hüseynov']);
  await waitFor(() => expect(errorText(form)).toBe('Depoziti ödəyəni seçin (kassadan məxaric)'));
  await pick(user, form, /^Ödəyən/, 'Rauf Hüseynov');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
    kind: 'qayit',
    depozit: 1000,
  });
  expect(await kassa()).toBe(before - 1000);
  expect(await depositRows()).toMatchObject([
    {
      what: 'TARA_DEPOSIT',
      description: PARTY,
      executedByName: 'Rauf Hüseynov',
      direction: 'OUT',
      amount: 1000,
    },
  ]);
  expect(await openDeposit()).toBe(8000);
});

test('T-20 edge: a kind change clears the picked person (the list changes with the direction)', async () => {
  const { user, form } = await openForm();
  await fillShip(user, form);
  await user.type(deposit(form), '20');
  await pick(user, form, /^Qəbul edən/, 'Elşən Quliyev');
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'satis');
  expect(form.getByRole('combobox', { name: /^Qəbul edən/ })).toHaveValue('');
});

test('T-22: 10 ₼ paid back when the kassa holds 5 ₼: the R-01 refusal under the deposit, nothing written', async () => {
  const { user, form } = await openForm();
  const balance = await kassa();
  db.cashOperations = [
    ...db.cashOperations,
    {
      ...db.cashOperations[0]!,
      id: 'ks-bw3b',
      docNo: 'KS-BW3B',
      op: 'CASH_OUT',
      amount: balance - 500,
      note: 'BW3b test',
    },
  ];
  const moves = db.taraMoves.length;
  await fillReturn(user, form);
  await user.type(deposit(form), '10');
  await pick(user, form, /^Ödəyən/, 'Elşən Quliyev');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(
    await form.findByText(
      'Kassada qalıq 5 ₼ — bu depoziti qaytarmaq olmaz, kassa mənfiyə düşə bilməz (R-01).',
    ),
  ).toBeVisible();
  expect(deposit(form)).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByRole('dialog', { name: 'Tara qəbzi' })).toBeVisible();
  expect(save(form)).toBeDisabled();
  expect(db.taraMoves).toHaveLength(moves);
  expect(await kassa()).toBe(500);
  // A new figure asks again: the refusal goes, 5 ₼ fits.
  await user.clear(deposit(form));
  await user.type(deposit(form), '5');
  expect(form.queryByText(/R-01/)).toBeNull();
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(await kassa()).toBe(0);
});

// Gate BG5 G-27: the deposit refusals as BR-50 asks them («422 with a rule»): each names its own reason under the field.
const refuseReturn = (status: number, error: Record<string, unknown>) =>
  server.use(
    http.post(`${env.apiBaseUrl}/v1/tara-moves/returns`, () =>
      HttpResponse.json({ error: { message: 'refused', requestId: 'r', ...error } }, { status }),
    ),
  );
async function returnWithDeposit(user: UserEvent, form: Form) {
  await fillReturn(user, form);
  await user.type(deposit(form), '10');
  await pick(user, form, /^Ödəyən/, 'Elşən Quliyev');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
}

test('G-27: 422 3.7.5-tara-deposit (over the open deposit) names the open figure under the field, not «depozitsiz yazın»', async () => {
  refuseReturn(422, {
    code: 'VALIDATION',
    rule: '3.7.5-tara-deposit',
    details: { field: 'depositQepik', openDeposit: 500 },
  });
  const { user, form } = await openForm();
  await returnWithDeposit(user, form);
  await waitFor(() =>
    expect(plain(screen.getByRole('dialog', { name: 'Tara qəbzi' }).textContent)).toContain(
      plain(t('materials.tara.move.errors.depositOver', { amount: formatMoney(500) })),
    ),
  );
  expect(deposit(form)).toHaveAttribute('aria-invalid', 'true');
  expect(screen.queryByText(t('materials.tara.move.refused.deposit'))).toBeNull();
  expect(save(form)).toBeDisabled();
});

test('G-27: the same rule without a figure still names the reason', async () => {
  refuseReturn(422, {
    code: 'VALIDATION',
    rule: '3.7.5-tara-deposit',
    details: { field: 'depositQepik' },
  });
  const { user, form } = await openForm();
  await returnWithDeposit(user, form);
  expect(await form.findByText(t('materials.tara.move.depositOverServer'))).toBeVisible();
  expect(save(form)).toBeDisabled();
});

test('G-27: 409 OVERDRAFT without `details` is the kassa refusal under the field, without a figure', async () => {
  refuseReturn(409, { code: 'OVERDRAFT', rule: 'R-01' });
  const { user, form } = await openForm();
  await returnWithDeposit(user, form);
  expect(await form.findByText(t('materials.tara.move.depositKassaShortNoFigure'))).toBeVisible();
  expect(screen.queryByText('Xəta baş verdi. Yenidən cəhd edin.')).toBeNull();
  expect(save(form)).toBeDisabled();
});

test('G-27: the mock refuses a return over the open deposit with 422 3.7.5-tara-deposit and the open figure', async () => {
  const answer = await fetch(`${env.apiBaseUrl}/v1/tara-moves/returns`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${issueSession('u-owner').accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      partyId: 'pty-c-01',
      typeId: 'tt-f1-box',
      quantityMilli: 1000,
      businessDate: todayIso(),
      depositQepik: 20_000,
      depositPersonId: 'emp-f1-1',
    }),
  });
  expect(answer.status).toBe(422);
  const body = (await answer.json()) as { error: { rule?: string; details?: unknown } };
  expect(body.error.rule).toBe('3.7.5-tara-deposit');
  expect(body.error.details).toMatchObject({ field: 'depositQepik', openDeposit: 9000 });
});

test('T-23: menecer@ writes the receipt without the deposit field (no finance write)', async () => {
  const { user, form } = await openForm('menecer@shoomla.az');
  const before = db.cashOperations.length;
  await fillShip(user, form);
  expect(form.queryByRole('textbox', { name: /^Depozit/ })).toBeNull();
  expect(form.queryByText(HINT)).toBeNull();
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(db.taraMoves.find((move) => move.id === 'TA-035')?.depozit).toBeNull();
  expect(db.cashOperations).toHaveLength(before);
});

test('T-23 edge: menecer@ on a return from a party with an open deposit sees no deposit field', async () => {
  const { user, form } = await openForm('menecer@shoomla.az');
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qayit');
  await user.type(form.getByRole('spinbutton', { name: /^Say/ }), '1');
  await pick(user, form, /^Haradan/, PARTY);
  await waitFor(() => expect(save(form)).toBeEnabled());
  expect(form.queryByRole('textbox', { name: /^Depozit/ })).toBeNull();
});

test('T-23 backend: a deposit from a role without finance write is refused 403; a person without the kassa permission 403 R-53 (BW8c4)', async () => {
  signInAs('menecer@shoomla.az');
  renderApp(MODULE_PATHS.materials);
  const body = {
    farmId: 'f1',
    kind: 'gonder' as const,
    typeId: 'tt-f1-box',
    qtyMilli: 1000,
    from: 'f:f1',
    // BW8h6: the party by its id, today (a date before the type's latest move is 422 3.7.5-tara-backdate).
    to: 'p:pty-c-01',
    date: todayIso(),
    note: '',
    depositQepik: 2000,
    depositPersonId: 'emp-f1-1',
  };
  await expect(taraApi.createMove(body)).rejects.toMatchObject({ status: 403 });
  signInAs('sahib@shoomla.az');
  await expect(taraApi.createMove({ ...body, depositPersonId: 'emp-f1-2' })).rejects.toMatchObject({
    status: 403,
    code: 'FORBIDDEN_SCOPE',
    rule: 'R-53',
    field: 'depositPersonId',
  });
  const { depositPersonId: _none, ...noPerson } = body;
  await expect(taraApi.createMove(noPerson)).rejects.toMatchObject({
    status: 422,
    field: 'depositPersonId',
  });
  expect(db.taraMoves).toHaveLength(34);
});

test('T-19 edge: a double click with a deposit writes one receipt and one kassa row', async () => {
  const sent = recordRequests('POST', /\/tara-moves\/ships$/);
  const { user, form } = await openForm();
  await fillShip(user, form);
  await user.type(deposit(form), '20');
  await pick(user, form, /^Qəbul edən/, 'Elşən Quliyev');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await slowDoubleClick(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(await depositRows()).toHaveLength(1);
});

test('T-19 edge: a failed save keeps the form with its deposit and person, books nothing', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/tara-moves/ships`, async () => {
      await delay(20);
      return HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 });
    }),
  );
  const { user, form } = await openForm();
  const before = await kassa();
  await fillShip(user, form);
  await user.type(deposit(form), '20');
  await pick(user, form, /^Qəbul edən/, 'Elşən Quliyev');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  await waitFor(() => expect(save(form)).not.toHaveAttribute('aria-busy'));
  expect(screen.getByRole('dialog', { name: 'Tara qəbzi' })).toBeVisible();
  expect(deposit(form)).toHaveValue('20');
  expect(form.getByRole('combobox', { name: /^Qəbul edən/ })).toHaveValue('Elşən Quliyev');
  expect(db.taraMoves).toHaveLength(34);
  expect(await kassa()).toBe(before);
});
