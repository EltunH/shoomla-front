// Group BW8h, sub-slice BW8h2 (docs/inventory/drafts/bw8h-materials-tara.md «BW8h2», rows H2-1 .. H2-18): the
// purchase drawer and the bulk price dialog on the backend contract (api/openapi.json at cdf4568). The purchase body
// keys are `CreatePurchaseRequestDTO`'s; the answer parses `PurchaseResponseDTO` (`retro`, `paidByUser`, `updatedAt`).
// Owner Q548 a (2026-11-30): the beh stays inside the credit purchase (`advance`, a pending key, BR-73), no second
// payment request. The purchase preview stays called (pending BR-08) and the save no longer waits for it. The bulk
// price sends `CreatePriceOverridesRequestDTO` (`clientUuid`, `farmId`, `items`, `lateReason` after a 422 R-07f, owner
// Q547 a), reads the `PriceOverrideResponseDTO` array, and names its batches by joining the stock rows.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { contractDrift } from '@/mocks/contractDrift';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { ok } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const money = (qepik: number) => formatMoney(qepik).replace(/ /g, ' ');
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const findStock = () => screen.findByText(t('materials.stock.footNote', BASE_TERMS));

type PurchaseDto = ApiSchemas['PurchaseResponseDTO'];
type BatchDto = ApiSchemas['BatchResponseDTO'];

const PURCHASE_KEYS = [
  'amount',
  'assignedById',
  'batchId',
  'businessDate',
  'createdAt',
  'docNo',
  'dueDate',
  'farmId',
  'id',
  'kind',
  'materialId',
  'paidById',
  'paidByUser',
  'partyId',
  'payMethod',
  'quantityMilli',
  'retro',
  'status',
  'unitPrice',
  'updatedAt',
  'voidReason',
  'voidedAt',
];

/** The JSON bodies of every request of this method and path, from now to the end of the test. */
function bodiesOf(method: string, path: RegExp) {
  const seen: Promise<Record<string, unknown>>[] = [];
  const urls: URL[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method !== method || !path.test(url.pathname)) return;
    urls.push(url);
    if (method !== 'GET') seen.push(request.clone().json() as Promise<Record<string, unknown>>);
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return { all: () => Promise.all(seen), urls };
}
const keysOf = (body: Record<string, unknown>) => Object.keys(body).toSorted();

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
  const json = (await response.json()) as { data?: unknown; error?: Record<string, unknown> };
  return { status: response.status, data: json.data, error: json.error };
}

const purchaseDto = (patch: Partial<PurchaseDto> = {}): PurchaseDto => ({
  id: 'pu-dto',
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
  farmId: 'f1',
  docNo: 'MA-777',
  businessDate: todayIso(),
  materialId: 'mat-f1-urea',
  batchId: 'bt-dto',
  quantityMilli: 50_000,
  unitPrice: 120,
  amount: 6_000,
  kind: 'EXPENSE',
  retro: false,
  payMethod: 'CASH',
  partyId: null,
  dueDate: null,
  assignedById: 'emp-f1-1',
  paidById: 'emp-f1-2',
  paidByUser: false,
  status: 'CONFIRMED',
  voidReason: null,
  voidedAt: null,
  ...patch,
});
/** Answers the purchase POST with exactly this DTO (no frontend-only keys). */
const answerPurchase = (dto: PurchaseDto) =>
  server.use(http.post(`${v1}/purchases`, () => ok(dto, 201)));
const refuse = (path: string, status: number, error: Record<string, unknown>) =>
  server.use(
    http.post(`${v1}${path}`, () =>
      HttpResponse.json({ error: { message: 'refused', requestId: 'r', ...error } }, { status }),
    ),
  );

async function openPurchase() {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await findStock();
  await user.click(screen.getByRole('button', { name: t('materials.purchase') }));
  const dialog = await screen.findByRole('dialog', { name: t('materials.purchaseForm.title') });
  const drawer = within(dialog);
  const field = (key: ParseKeys) => drawer.getByLabelText(new RegExp(`^${escapeRegExp(t(key))}`));
  const saveButton = () => drawer.getByRole('button', { name: t('common.actions.save') });
  const save = async () => {
    await waitFor(() => expect(saveButton()).toBeEnabled());
    await user.click(saveButton());
  };
  const pick = async (key: ParseKeys, label: string) => {
    await user.click(field(key));
    await user.click(await drawer.findByRole('option', { name: label }));
  };
  return { user, drawer, field, save, saveButton, pick };
}
type PurchaseForm = Awaited<ReturnType<typeof openPurchase>>;

/** Karbamid 50 kq × 1,20 ₼, Məsrəf, the given pay method; cash / bank name both persons. */
async function fillUrea(form: PurchaseForm, pay: 'CASH' | 'BANK_TRANSFER' | 'CREDIT') {
  const { user, field, pick } = form;
  await pick('materials.purchaseForm.material', 'Karbamid');
  await user.type(field('materials.purchaseForm.quantity'), '50');
  await user.type(field('materials.purchaseForm.price'), '1,2');
  await user.selectOptions(field('materials.purchaseForm.kind'), 'EXPENSE');
  await user.selectOptions(field('materials.purchaseForm.pay'), pay);
  await pick('materials.purchaseForm.assignedBy', 'Elşən Quliyev');
  if (pay === 'CREDIT') await pick('materials.purchaseForm.supplier', 'AgroKimya MMC');
  else await pick('materials.purchaseForm.paidBy', 'Rauf Hüseynov');
}

// Gate BG5 G-9 (bw8h-materials-tara.md §15 F-9): every open keeps the last material, Tip, Ödəniş and persons and resets
// only the quantity, price, supplier, beh, due date and the date (P:16648 `matForm:{...s.matForm, qty:'', price:'',
// party:'', beh:'', dueDate:'', date:tIso}`; map `Materials Purchase Drawer Logic.md` §2).
test('F-9: a reopened purchase drawer keeps material, Tip, Ödəniş and persons; the rest starts empty', async () => {
  const form = await openPurchase();
  await fillUrea(form, 'CREDIT');
  await form.user.click(form.drawer.getByRole('button', { name: t('common.actions.cancel') }));
  // Quantity and price typed are lost on close, so «Ləğv et» asks first (OB gate G-3, Q729 b).
  await form.user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await form.user.click(screen.getByRole('button', { name: t('materials.purchase') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('materials.purchaseForm.title') }),
  );
  const field = (key: ParseKeys) => drawer.getByLabelText(new RegExp(`^${escapeRegExp(t(key))}`));
  await waitFor(() => expect(field('materials.purchaseForm.material')).toHaveValue('Karbamid'));
  expect(field('materials.purchaseForm.kind')).toHaveValue('EXPENSE');
  expect(field('materials.purchaseForm.pay')).toHaveValue('CREDIT');
  expect(field('materials.purchaseForm.quantity')).toHaveValue('');
  expect(field('materials.purchaseForm.price')).toHaveValue('');
  // Persons and the supplier show once money moves (a price typed).
  await form.user.type(field('materials.purchaseForm.price'), '2');
  expect(field('materials.purchaseForm.assignedBy')).toHaveValue('Elşən Quliyev');
  expect(field('materials.purchaseForm.supplier')).toHaveValue('');
  expect(field('materials.purchaseForm.date')).toHaveValue(todayIso());
});

describe('H2-1 .. H2-4: the purchase body and answer', () => {
  test('H2-1: a cash purchase sends exactly the DTO keys; the DTO answer parses; the toast names the docNo', async () => {
    const posts = bodiesOf('POST', /\/v1\/purchases$/);
    answerPurchase(purchaseDto());
    const form = await openPurchase();
    await fillUrea(form, 'CASH');
    await form.save();
    expect(
      await screen.findByText(t('materials.purchaseForm.created', { docNo: 'MA-777' })),
    ).toBeVisible();
    const [body] = await posts.all();
    expect(keysOf(body!)).toEqual(
      [
        'clientUuid',
        'farmId',
        'materialId',
        'businessDate',
        'quantityMilli',
        'unitPrice',
        'kind',
        'payMethod',
        'assignedById',
        'paidById',
      ].toSorted(),
    );
    expect(body).toMatchObject({
      farmId: 'f1',
      materialId: 'mat-f1-urea',
      quantityMilli: 50_000,
      unitPrice: 120,
      kind: 'EXPENSE',
      payMethod: 'CASH',
      businessDate: todayIso(),
    });
  });

  test('H2-1: the mock answers the PurchaseResponseDTO keys (retro, paidByUser, updatedAt; no isRetro)', async () => {
    const answer = await post('sahib@shoomla.az', '/purchases', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      materialId: 'mat-f1-urea',
      businessDate: todayIso(),
      quantityMilli: 1_000,
      unitPrice: 120,
      kind: 'EXPENSE',
      payMethod: 'CASH',
      assignedById: 'emp-f1-1',
      paidById: 'emp-f1-2',
    });
    expect(answer.status).toBe(201);
    expect(Object.keys(answer.data as object).toSorted()).toEqual(PURCHASE_KEYS);
    expect(answer.data).toMatchObject({ retro: false, paidByUser: false, amount: 120 });
  });

  test('H2-2: «Köçürmə» names both persons', async () => {
    const posts = bodiesOf('POST', /\/v1\/purchases$/);
    answerPurchase(purchaseDto({ payMethod: 'BANK_TRANSFER' }));
    const bank = await openPurchase();
    await fillUrea(bank, 'BANK_TRANSFER');
    await bank.save();
    await screen.findByText(t('materials.purchaseForm.created', { docNo: 'MA-777' }));
    const [transfer] = await posts.all();
    expect(transfer).toMatchObject({
      payMethod: 'BANK_TRANSFER',
      assignedById: expect.any(String) as unknown,
      paidById: expect.any(String) as unknown,
    });
    expect(transfer).not.toHaveProperty('partyId');
  });

  test('H2-2: «Nisyə» names the supplier and the due date, no payer', async () => {
    const posts = bodiesOf('POST', /\/v1\/purchases$/);
    answerPurchase(purchaseDto({ payMethod: 'CREDIT', paidById: null, partyId: 'pty-s-01' }));
    const credit = await openPurchase();
    await fillUrea(credit, 'CREDIT');
    const due = addDaysIso(todayIso(), 10);
    fireEvent.change(credit.field('materials.purchaseForm.dueDate'), { target: { value: due } });
    await credit.save();
    await screen.findByText(t('materials.purchaseForm.created', { docNo: 'MA-777' }));
    const [onCredit] = await posts.all();
    expect(keysOf(onCredit!)).toEqual(
      [
        'clientUuid',
        'farmId',
        'materialId',
        'businessDate',
        'quantityMilli',
        'unitPrice',
        'kind',
        'payMethod',
        'partyId',
        'dueDate',
        'assignedById',
      ].toSorted(),
    );
    expect(onCredit).toMatchObject({ payMethod: 'CREDIT', dueDate: due });
  });

  test('H2-3: «Köhnə qeyd» without a price sends retro only; the unpriced DTO answer parses', async () => {
    const posts = bodiesOf('POST', /\/v1\/purchases$/);
    answerPurchase(
      purchaseDto({
        retro: true,
        unitPrice: null,
        amount: null,
        payMethod: null,
        assignedById: null,
        paidById: null,
      }),
    );
    const { user, field, pick, save } = await openPurchase();
    await pick('materials.purchaseForm.material', 'Karbamid');
    await user.type(field('materials.purchaseForm.quantity'), '5');
    await user.selectOptions(field('materials.purchaseForm.pay'), 'RETRO');
    await save();
    expect(
      await screen.findByText(t('materials.purchaseForm.created', { docNo: 'MA-777' })),
    ).toBeVisible();
    const [body] = await posts.all();
    expect(keysOf(body!)).toEqual(
      [
        'clientUuid',
        'farmId',
        'materialId',
        'businessDate',
        'quantityMilli',
        'kind',
        'retro',
      ].toSorted(),
    );
  });

  test('H2-4: a failed first POST and a second save send the same clientUuid; one purchase', async () => {
    const posts = bodiesOf('POST', /\/v1\/purchases$/);
    let calls = 0;
    server.use(
      http.post(`${v1}/purchases`, () => {
        calls += 1;
        return calls === 1 ? HttpResponse.error() : undefined;
      }),
    );
    const before = db.purchases.length;
    const form = await openPurchase();
    await fillUrea(form, 'CASH');
    await form.save();
    await waitFor(() => expect(calls).toBe(1));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await form.save();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const [first, second] = await posts.all();
    expect(second?.clientUuid).toBe(first?.clientUuid);
    expect(db.purchases).toHaveLength(before + 1);
  });

  test('H2-4: the mock replays a clientUuid: the same purchase, one row', async () => {
    const body = {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      materialId: 'mat-f1-urea',
      businessDate: todayIso(),
      quantityMilli: 1_000,
      unitPrice: 120,
      kind: 'EXPENSE',
      payMethod: 'CASH',
      assignedById: 'emp-f1-1',
      paidById: 'emp-f1-2',
    };
    const before = db.purchases.length;
    const first = await post('sahib@shoomla.az', '/purchases', body);
    const again = await post('sahib@shoomla.az', '/purchases', body);
    expect(again.status).toBe(201);
    expect((again.data as PurchaseDto).id).toBe((first.data as PurchaseDto).id);
    expect(db.purchases).toHaveLength(before + 1);
  });
});

describe('H2-5 .. H2-6: the beh stays inside the credit purchase (owner Q548 a, BR-73)', () => {
  test('H2-5: a credit purchase with a beh sends `advance` in the purchase body and no payment request', async () => {
    const posts = bodiesOf('POST', /\/v1\/purchases$/);
    const payments = bodiesOf('POST', /\/v1\/payments/);
    const form = await openPurchase();
    await fillUrea(form, 'CREDIT');
    await form.user.type(form.field('materials.purchaseForm.advance'), '20');
    await form.pick('materials.purchaseForm.paidBy', 'Rauf Hüseynov');
    await form.save();
    expect(
      await screen.findByText(t('materials.purchaseForm.createdAdvance', { amount: money(2_000) })),
    ).toBeVisible();
    const [body] = await posts.all();
    expect(keysOf(body!)).toEqual(
      [
        'clientUuid',
        'farmId',
        'materialId',
        'businessDate',
        'quantityMilli',
        'unitPrice',
        'kind',
        'payMethod',
        'partyId',
        'assignedById',
        'advance',
      ].toSorted(),
    );
    expect(body?.advance).toEqual({ amount: 2_000, paidById: expect.any(String) as unknown });
    expect(payments.urls).toHaveLength(0);
  });

  test('H2-5: the mock answers the DTO plus the BR-73 `advance` extra on a beh', async () => {
    const answer = await post('sahib@shoomla.az', '/purchases', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      materialId: 'mat-f1-urea',
      businessDate: todayIso(),
      quantityMilli: 10_000,
      unitPrice: 120,
      kind: 'EXPENSE',
      payMethod: 'CREDIT',
      partyId: 'pty-s-01',
      assignedById: 'emp-f1-1',
      advance: { amount: 500, paidById: 'emp-f1-2' },
    });
    expect(answer.status).toBe(201);
    expect(Object.keys(answer.data as object).toSorted()).toEqual(
      [...PURCHASE_KEYS, 'advance'].toSorted(),
    );
    expect(answer.data).toMatchObject({
      advance: {
        amount: 500,
        paidById: 'emp-f1-2',
        docNo: expect.stringMatching(/^ÖD-/) as unknown,
      },
    });
  });

  test('H2-6: a beh refused 409 OVERDRAFT keeps the drawer with the beh text; nothing else is posted', async () => {
    const payments = bodiesOf('POST', /\/v1\/payments/);
    refuse('/purchases', 409, { code: 'OVERDRAFT', rule: 'R-01', details: { balance: 0 } });
    const form = await openPurchase();
    await fillUrea(form, 'CREDIT');
    await form.user.type(form.field('materials.purchaseForm.advance'), '20');
    await form.pick('materials.purchaseForm.paidBy', 'Rauf Hüseynov');
    await form.save();
    expect(
      await form.drawer.findByText(t('materials.purchaseForm.errors.overdraftAdvance')),
    ).toBeVisible();
    expect(payments.urls).toHaveLength(0);
  });
});

describe('H2-7 .. H2-9: the preview stays pending; the save does not wait for it', () => {
  test('H2-7: the preview is still asked and answers the figures', async () => {
    const previews = bodiesOf('POST', /\/v1\/purchases\/preview$/);
    const form = await openPurchase();
    expect(
      await form.drawer.findByText(
        t('materials.purchaseForm.kassa', { farm: 'Quba Bağı', balance: money(1_250_000) }),
      ),
    ).toBeVisible();
    await fillUrea(form, 'CASH');
    const cost = form.drawer.getByText(t('materials.purchaseForm.cost')).nextElementSibling;
    await waitFor(() => expect(cost).toHaveTextContent(money(6_000)));
    expect(previews.urls.length).toBeGreaterThan(0);
  });

  test('H2-8: a 404 preview leaves «Xərc» and the kassa «—», no overdraft box; the complete form saves', async () => {
    server.use(
      http.post(`${v1}/purchases/preview`, () =>
        HttpResponse.json(
          { error: { code: 'NOT_FOUND', message: 'Cannot POST', requestId: 'r' } },
          { status: 404 },
        ),
      ),
    );
    const form = await openPurchase();
    await fillUrea(form, 'CASH');
    const cost = form.drawer.getByText(t('materials.purchaseForm.cost')).nextElementSibling;
    expect(cost).toHaveTextContent('—');
    expect(
      await form.drawer.findByText(
        t('materials.purchaseForm.kassa', { farm: 'Quba Bağı', balance: '—' }),
      ),
    ).toBeVisible();
    expect(form.drawer.queryByText(/bundan artıq nağd\/köçürmə alış olmaz/)).toBeNull();
    await form.save();
    expect(
      await screen.findByText(t('materials.purchaseForm.created', { docNo: 'MA-010' })),
    ).toBeVisible();
  });

  test('H2-8: a preview still on its way does not hold the save', async () => {
    const release = holdRequests('post', '/v1/purchases/preview');
    onTestFinished(release);
    const posts = bodiesOf('POST', /\/v1\/purchases$/);
    const form = await openPurchase();
    await fillUrea(form, 'CASH');
    expect(form.saveButton()).toBeEnabled();
    await form.user.click(form.saveButton());
    await waitFor(() => expect(posts.urls).toHaveLength(1));
  });

  test.each([
    ['OVERDRAFT', 'materials.purchaseForm.errors.overdraft'],
    ['HARD_CAP_RETRO', 'materials.purchaseForm.errors.hardCapRetro'],
  ] as const)('H2-9: 409 %s at save shows its text and keeps the drawer', async (code, key) => {
    refuse('/purchases', 409, { code, rule: 'R-01', details: {} });
    const form = await openPurchase();
    await fillUrea(form, 'CASH');
    await form.save();
    expect(await form.drawer.findByText(t(key))).toBeVisible();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('H2-10 .. H2-13: refusals and roles', () => {
  test('H2-10: 422 3.10.5-fk on materialId shows the inactive text under «Material»', async () => {
    refuse('/purchases', 422, {
      code: 'VALIDATION',
      rule: '3.10.5-fk',
      details: { field: 'materialId' },
    });
    const form = await openPurchase();
    await fillUrea(form, 'CASH');
    await form.save();
    expect(await form.drawer.findByText(t('materials.purchaseForm.errors.inactive'))).toBeVisible();
    expect(form.field('materials.purchaseForm.material')).toHaveAttribute('aria-invalid', 'true');
  });

  test('H2-11: 403 FORBIDDEN_SCOPE R-53 shows the cash permission text under «Ödəyən»', async () => {
    refuse('/purchases', 403, {
      code: 'FORBIDDEN_SCOPE',
      rule: 'R-53',
      details: { field: 'paidById', employeeId: 'emp-f1-2', direction: 'OUT' },
    });
    const form = await openPurchase();
    await fillUrea(form, 'CASH');
    await form.save();
    expect(
      await form.drawer.findByText(t('materials.purchaseForm.errors.noCashPermission')),
    ).toBeVisible();
    expect(form.field('materials.purchaseForm.paidBy')).toHaveAttribute('aria-invalid', 'true');
  });

  test('H2-12: 423 LOCKED R-52 shows the period lock text', async () => {
    const lockDate = addDaysIso(todayIso(), -3);
    refuse('/purchases', 423, {
      code: 'LOCKED',
      rule: 'R-52',
      details: { farmId: 'f1', lockDate },
    });
    const form = await openPurchase();
    await fillUrea(form, 'CASH');
    await form.save();
    expect(
      await screen.findByText(
        t('common.errors.periodLocked', { farm: 'Quba Bağı', date: formatDate(lockDate) }),
      ),
    ).toBeVisible();
  });

  test('H2-13: Mühasib, Viewer and Operator have no «Alış»', async () => {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az', 'operator@shoomla.az']) {
      signInAs(email);
      renderApp(MODULE_PATHS.materials);
      await findStock();
      expect(screen.queryByRole('button', { name: t('materials.purchase') })).toBeNull();
      cleanup();
    }
  });
});

// Bulk price F3.
async function openBulkPrice() {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await findStock();
  await user.click(screen.getByRole('button', { name: t('materials.stock.bulkPriceButton') }));
  const dialog = within(
    await screen.findByRole('dialog', { name: t('materials.bulkPrice.title') }),
  );
  await dialog.findAllByRole('listitem');
  const save = () => dialog.getByRole('button', { name: t('materials.bulkPrice.save') });
  const priceOf = (name: string, docNo: string) =>
    dialog.getByLabelText(t('materials.bulkPrice.priceOf', { name, docNo }));
  return { user, dialog, save, priceOf };
}

const batchDto = (patch: Partial<BatchDto>): BatchDto => ({
  id: 'b-urea',
  materialId: 'mat-f1-urea',
  receivedOn: '2026-09-10',
  source: 'PURCHASE',
  purchaseId: 'pu-x',
  docNo: 'MA-003',
  inStockMilli: 50_000,
  unusableMilli: 0,
  unpriced: true,
  unitPrice: null,
  valueInStock: null,
  ...patch,
});

describe('H2-14 .. H2-18: the bulk price', () => {
  test('H2-14: the unpriced read; DTO batches are named by the stock join, spent ones listed, none blocked', async () => {
    const reads: URL[] = [];
    server.use(
      http.get(`${v1}/materials/batches`, ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get('unpriced') !== 'true') return undefined;
        reads.push(url);
        const rows = [
          batchDto({}),
          batchDto({ id: 'b-spent', docNo: 'MA-011', inStockMilli: 0, receivedOn: '2026-10-01' }),
        ];
        return HttpResponse.json({
          data: rows,
          meta: { page: 1, limit: 100, total: rows.length, totalCapped: false },
        });
      }),
      http.post(`${v1}/price-overrides`, () =>
        ok(
          [{ id: 'po-1', batchId: 'b-spent', unitPrice: 200, createdAt: '2026-12-01T08:00:00Z' }],
          201,
        ),
      ),
    );
    const posts = bodiesOf('POST', /\/v1\/price-overrides$/);
    const { user, dialog, save, priceOf } = await openBulkPrice();
    expect(Object.keys(Object.fromEntries(reads[0]!.searchParams)).toSorted()).toEqual([
      'farmId',
      'limit',
      'page',
      'unpriced',
    ]);
    expect(reads[0]!.searchParams.get('farmId')).toBe('f1');
    expect(
      dialog.getByText(t('materials.bulkPrice.meta', { place: 'Quba Bağı anbarı', qty: '50 kq' })),
    ).toBeVisible();
    expect(
      dialog.getByText(
        t('materials.bulkPrice.meta', {
          place: 'Quba Bağı anbarı',
          qty: t('materials.bulkPrice.spent', { qty: '0 kq' }),
        }),
      ),
    ).toBeVisible();
    expect(dialog.getAllByText(t('materials.bulkPrice.unit', { unit: 'kq' }))).toHaveLength(2);
    await user.type(priceOf('Karbamid', 'MA-011'), '2');
    await user.click(save());
    expect(await screen.findByText(t('materials.bulkPrice.saved', { count: 1 }))).toBeVisible();
    expect(posts.urls).toHaveLength(1);
  });

  test('H2-15: two prices send exactly clientUuid, farmId, items; the count is the rows answered; stock re-read', async () => {
    const posts = bodiesOf('POST', /\/v1\/price-overrides$/);
    const stockReads = bodiesOf('GET', /\/v1\/materials\/stock$/);
    const { user, save, priceOf } = await openBulkPrice();
    await user.type(priceOf('Karbamid', 'MA-003'), '1,2');
    await user.type(priceOf('Parsinka (stolba)', 'MA-004'), '7');
    const readsBefore = stockReads.urls.length;
    // Parsinka MA-004 was used in a closed season (H2-16): its R-07f refusal asks a reason first.
    await user.click(save());
    const reason = await screen.findByLabelText(
      new RegExp(`^${t('materials.bulkPrice.lateReason')}`),
    );
    await user.type(reason, 'qaimə gec gəldi');
    await user.click(save());
    expect(await screen.findByText(t('materials.bulkPrice.saved', { count: 2 }))).toBeVisible();
    const [first, second] = await posts.all();
    expect(keysOf(first!)).toEqual(['clientUuid', 'farmId', 'items']);
    expect(first).toMatchObject({
      farmId: 'f1',
      items: [
        { batchId: 'bt-4', unitPrice: 120 },
        { batchId: 'bt-7', unitPrice: 700 },
      ],
    });
    expect(keysOf(second!)).toEqual(['clientUuid', 'farmId', 'items', 'lateReason']);
    await waitFor(() => expect(stockReads.urls.length).toBeGreaterThan(readsBefore));
  });

  test('H2-15: the mock takes the DTO body, answers the array, replays a clientUuid and refuses a bare array', async () => {
    const body = {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      items: [{ batchId: 'bt-4', unitPrice: 130 }],
    };
    const first = await post('sahib@shoomla.az', '/price-overrides', body);
    expect(first.status).toBe(201);
    const rows = first.data as ApiSchemas['PriceOverrideResponseDTO'][];
    expect(rows).toHaveLength(1);
    expect(Object.keys(rows[0]!).toSorted()).toEqual(['batchId', 'createdAt', 'id', 'unitPrice']);
    expect(rows[0]).toMatchObject({ batchId: 'bt-4', unitPrice: 130 });
    const again = await post('sahib@shoomla.az', '/price-overrides', body);
    expect(again.status).toBe(201);
    expect(again.data).toEqual(first.data);
    const bare = await post('sahib@shoomla.az', '/price-overrides', [
      { batchId: 'bt-4', unitPrice: 1 },
    ]);
    expect(bare.status).toBe(422);
  });

  test('H2-16: a batch used in a closed season: 422 R-07f asks «Gecikmə səbəbi» (3+), the resend carries it', async () => {
    const posts = bodiesOf('POST', /\/v1\/price-overrides$/);
    const { user, dialog, save, priceOf } = await openBulkPrice();
    expect(
      dialog.queryByLabelText(new RegExp(`^${t('materials.bulkPrice.lateReason')}`)),
    ).toBeNull();
    await user.type(priceOf('Parsinka (stolba)', 'MA-004'), '7');
    await user.click(save());
    const reason = await dialog.findByLabelText(
      new RegExp(`^${t('materials.bulkPrice.lateReason')}`),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(posts.urls).toHaveLength(1);
    await user.type(reason, 'ab');
    await user.click(save());
    expect(await dialog.findByText(t('validation.reasonTooShort'))).toBeVisible();
    expect(posts.urls).toHaveLength(1);
    await user.clear(reason);
    await user.type(reason, 'qaimə gec gəldi');
    await user.click(save());
    expect(await screen.findByText(t('materials.bulkPrice.saved', { count: 1 }))).toBeVisible();
    const [first, second] = await posts.all();
    expect(first).not.toHaveProperty('lateReason');
    expect(second).toMatchObject({ lateReason: 'qaimə gec gəldi' });
    expect(second?.clientUuid).toBe(first?.clientUuid);
  });

  test('H2-16: the mock refuses the closed-season batch without lateReason (422 R-07f on lateReason)', async () => {
    const answer = await post('sahib@shoomla.az', '/price-overrides', {
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      items: [{ batchId: 'bt-7', unitPrice: 700 }],
    });
    expect(answer.status).toBe(422);
    expect(answer.error).toMatchObject({ rule: 'R-07f', details: { field: 'lateReason' } });
  });

  test('H2-17: 423 LOCKED says the period is closed, keeps the modal and re-reads the list', async () => {
    refuse('/price-overrides', 423, { code: 'LOCKED', rule: 'R-52', details: { batchIds: [] } });
    const reads = bodiesOf('GET', /\/v1\/materials\/batches$/);
    const { user, save, priceOf } = await openBulkPrice();
    const before = reads.urls.filter((url) => url.searchParams.get('unpriced') === 'true').length;
    await user.type(priceOf('Karbamid', 'MA-003'), '3');
    await user.click(save());
    expect(await screen.findByText(t('materials.bulkPrice.lockedNow'))).toBeVisible();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await waitFor(() =>
      expect(
        reads.urls.filter((url) => url.searchParams.get('unpriced') === 'true').length,
      ).toBeGreaterThan(before),
    );
  });

  test('H2-18: «Bütün bağlar» offers neither «Alış» nor «Toplu qiymət ver»', async () => {
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: ALL_FARMS });
    renderApp(MODULE_PATHS.materials);
    await findStock();
    expect(screen.queryByRole('button', { name: t('materials.purchase') })).toBeNull();
    expect(screen.queryByRole('button', { name: t('materials.stock.bulkPriceButton') })).toBeNull();
  });
});

describe('BW8h2 drift', () => {
  test('drift: #16 `advance` and #17 the preview are pending (BR-73, BR-08); BW8h 21 → 19', () => {
    const find = (op: string, key?: string) =>
      contractDrift.find((entry) => entry.op === op && entry.key === key);
    const advance = find('POST /v1/purchases', 'advance');
    expect(advance).toMatchObject({ kind: 'body', slice: 'pending' });
    expect(advance?.note).toContain('BR-73');
    const preview = find('POST /v1/purchases/preview');
    expect(preview).toMatchObject({ kind: 'route', slice: 'pending' });
    expect(preview?.note).toContain('BR-08');
    // 19 after BW8h2; later BW8h sub-slices remove more (BW8h3: 15).
    expect(contractDrift.filter((entry) => entry.slice === 'BW8h').length).toBeLessThanOrEqual(19);
  });
});
