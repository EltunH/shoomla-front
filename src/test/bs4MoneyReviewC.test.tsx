// Backend sync BS4, money review of track C (docs/backend/sync-2026-12/c4.md «Review fixes»): voids named by a payment,
// a kassa that moved under a count, prices with a third decimal, the amount of a picked record, one key for one content.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { financeApi } from '@/features/finance/api/financeApi';
import { db } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 60_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const plain = (text: string) => text.replace(/\s/g, ' ');
const starts = (key: ParseKeys) =>
  new RegExp(`^${t(key, BASE_TERMS).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
type Body = Record<string, unknown>;

function sent(path: RegExp) {
  const calls: Promise<Body>[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && path.test(new URL(request.url).pathname))
      calls.push(request.clone().json() as Promise<Body>);
  });
  return calls;
}
const refuse = (path: string, status: number, error: object, once = false) =>
  server.use(
    http.post(
      `${v1}${path}`,
      () =>
        HttpResponse.json({ error: { message: 'refused', requestId: 'r', ...error } }, { status }),
      { once },
    ),
  );
const FAILED = { code: 'INTERNAL' };
/** A 409 of a write: the mutation reads the finance again, the form's preview with it. */
const MOVED = { code: 'STALE_UPDATE' };
afterEach(() => server.events.removeAllListeners('request:start'));

/** Direct calls to the mock as the Sahib. */
function asOwner() {
  signInAs(SAHIB);
  configureApiAuth(createSessionBridge(() => undefined));
}
function open(tab: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  return renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
}
type User = ReturnType<typeof open>['user'];
type Form = ReturnType<typeof formOf>;
function formOf(user: User, element: HTMLElement) {
  const form = within(element);
  const pick = async (label: RegExp | string, option: RegExp | string) => {
    const box = form.getByRole('combobox', { name: label });
    await user.click(box);
    await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
  };
  const box = (label: RegExp | string) => form.getByRole('textbox', { name: label });
  const type = (label: RegExp | string, text: string) => user.type(box(label), text);
  const button = (key: ParseKeys) => form.getByRole('button', { name: t(key, BASE_TERMS) });
  const press = async (key: ParseKeys) => {
    await waitFor(() => expect(button(key)).toBeEnabled());
    await user.click(button(key));
  };
  return { user, form, pick, box, type, button, press };
}
async function openForm(
  tab: 'opex' | 'capex' | 'cash' | 'income' | 'storage-lots',
  title: ParseKeys,
) {
  const { user } = open(tab);
  await user.click(await screen.findByRole('button', { name: t(`finance.tabs.${tab}.action`) }));
  return formOf(user, await screen.findByRole('dialog', { name: t(title) }));
}
const AMOUNT = /^Məbləğ/;
const ELSHEN = /^Elşən Quliyev/;
async function keysOf(posts: Promise<Body>[]) {
  return (await Promise.all(posts)).map((body) => body.clientUuid);
}
/** Presses the save and waits until its request is out. */
async function send(view: Form, save: ParseKeys, posts: Promise<Body>[]) {
  const count = posts.length + 1;
  await view.press(save);
  await waitFor(() => expect(posts).toHaveLength(count));
}

const debt = (amount: number, partyId = 'pty-s-03') =>
  financeApi.createExpense({
    kind: 'EXPENSE',
    farmId: 'f1',
    businessDate: '2026-10-20',
    categoryId: db.financeEvents.find((item) => item.docNo === 'MS-002')!.categoryId,
    amount,
    payment: 'OWED',
    partyId,
    assignedById: 'emp-f1-1',
    clientUuid: crypto.randomUUID(),
  });
const payment = (amount: number, targets: string[], partyId = 'pty-s-03') =>
  financeApi.createPayment({
    farmId: 'f1',
    partyId,
    direction: 'OUT',
    amount,
    businessDate: '2026-10-21',
    targets: targets.map((eventId) => ({ eventId })),
    assignedById: 'emp-f1-1',
    paidById: 'emp-f1-2',
    clientUuid: crypto.randomUUID(),
  });
async function openVoid(docNo: string) {
  const { user } = open('opex');
  await user.type(
    await screen.findByRole(
      'textbox',
      { name: t('finance.expenses.searchLabel') },
      { timeout: 15_000 },
    ),
    docNo,
  );
  await user.click(
    await screen.findByRole('button', { name: t('finance.expenses.voidOf', { docNo }) }),
  );
  const view = formOf(
    user,
    await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
  );
  await view.type(t('finance.voidPayment.reasonLabel'), 'səhv yazılıb');
  return view;
}

describe('1, 5, 7: the void of a record and of a movement', () => {
  test('a payment that names the debt: the text says which payment to void first', async () => {
    asOwner();
    const record = await debt(10_000);
    const paid = await payment(4_000, [record.id]);
    cleanup();
    const view = await openVoid(record.docNo);
    await view.press('finance.voidPayment.confirm');
    const text = await view.form.findByText(
      t('finance.voidExpense.paidBlock', { docNo: paid.docNo }),
    );
    expect(text.textContent).toContain(paid.docNo);
    expect(text.textContent).not.toMatch(/əks əməliyyat/);
    expect(view.button('finance.voidPayment.confirm')).toBeDisabled();
  });

  test('without the number of the payment', async () => {
    asOwner();
    const record = await debt(10_000);
    refuse(`/finance/events/${record.id}/cancel`, 423, { code: 'LOCKED', rule: '3.9.5-named' });
    cleanup();
    const view = await openVoid(record.docNo);
    await view.press('finance.voidPayment.confirm');
    expect(await view.form.findByText(t('finance.voidExpense.paidBlockNoNumber'))).toBeVisible();
  });

  test('a debt a general payment covers in part is voided: the backend holds only a named one', async () => {
    asOwner();
    for (const item of db.financeEvents)
      if (item.farmId === 'f1' && item.partyId === 'pty-s-03') item.status = 'VOID';
    const record = await debt(10_000);
    await payment(4_000, []);
    cleanup();
    const view = await openVoid(record.docNo);
    expect(view.button('finance.voidPayment.confirm')).toBeEnabled();
    await view.press('finance.voidPayment.confirm');
    expect(
      await screen.findByText(t('finance.voidExpense.done', { docNo: record.docNo })),
    ).toBeVisible();
  });

  test('a salary whose month cannot be booked again says so', async () => {
    asOwner();
    const record = await debt(10_000);
    refuse(`/finance/events/${record.id}/cancel`, 422, {
      code: 'VALIDATION',
      rule: '3.8.5-payroll',
      details: { field: 'employeeId' },
    });
    cleanup();
    const view = await openVoid(record.docNo);
    await view.press('finance.voidPayment.confirm');
    expect(await screen.findByText(t('finance.voidExpense.notMonthly'))).toBeVisible();
  });

  test('a payment of a deleted employee says so', async () => {
    asOwner();
    const paid = await payment(4_000, []);
    cleanup();
    const { user } = open('cash');
    refuse('/payments/:id/cancel', 422, {
      code: 'VALIDATION',
      rule: '3.9.5-employee',
      details: { field: 'employeeId' },
    });
    const [button] = await screen.findAllByRole('button', {
      name: t('finance.voidPayment.button', { docNo: paid.docNo }),
    });
    await user.click(button!);
    const view = formOf(
      user,
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    await view.type(t('finance.voidPayment.reasonLabel'), 'səhv yazılıb');
    await view.press('finance.voidPayment.confirm');
    expect(await screen.findByText(t('finance.voidPayment.employeeGone'))).toBeVisible();
  });
});

const COUNTED = /^Sayılan məbləğ/;
const COUNT_REASON = starts('finance.count.reason');
async function openCount() {
  const { user } = open('cash');
  await user.click(await screen.findByRole('button', { name: t('finance.cash.count') }));
  const view = formOf(
    user,
    await screen.findByRole('dialog', {
      name: t('finance.count.title', { farm: 'Quba Bağı' }),
    }),
  );
  const system = await waitFor(async () => {
    const box = (await financeApi.cash()).find((item) => item.farmId === 'f1');
    expect(box?.balance).toBeGreaterThan(0);
    return box!.balance!;
  });
  return { ...view, system };
}
const cashIn = (amount: number) =>
  financeApi.createCashOperation({
    op: 'CASH_IN',
    farmId: 'f1',
    amount,
    businessDate: todayIso(),
    receivedById: 'emp-f1-1',
    clientUuid: crypto.randomUUID(),
  });

describe('2: the kassa moved between the count’s preview and its save', () => {
  test('the new difference and the reason show; the count goes with the reason', async () => {
    const posts = sent(/\/cash-counts$/);
    const view = await openCount();
    await view.type(COUNTED, String(view.system / 100));
    expect(await view.form.findByText(t('finance.count.matched'))).toBeVisible();
    await waitFor(() => expect(view.button('finance.count.confirm')).toBeEnabled());
    await cashIn(5_000);
    await send(view, 'finance.count.confirm', posts);
    expect(await view.form.findByText(t('finance.count.reasonNeeded'))).toBeVisible();
    expect(
      view.form.getByText(t('finance.count.short', { amount: plain(formatMoney(5_000)) })),
    ).toBeVisible();
    expect(view.button('finance.count.confirm')).toBeDisabled();
    await view.type(COUNT_REASON, 'qəbz sonra yazıldı');
    await send(view, 'finance.count.confirm', posts);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await posts[1]).toMatchObject({ reason: 'qəbz sonra yazıldı' });
  });
});

const DECIMALS = () => t('validation.moneyDecimals');
async function fillPurchaseLot(view: Form, price: string) {
  await view.user.click(view.button('finance.lotForm.sourcePurchase'));
  await view.user.selectOptions(
    await view.form.findByRole('combobox', { name: starts('finance.lotForm.product') }),
    'Armud',
  );
  await view.pick(t('finance.lotForm.lineVariety', { n: 1 }), 'Konfrans');
  await view.type(t('finance.lotForm.lineKg', { n: 1 }), '100');
  await view.type(t('finance.lotForm.linePrice', { n: 1 }), price);
  await view.pick(starts('finance.lotForm.seller'), 'Box Pak MMC');
  await view.pick(starts('finance.lotForm.assignedBy'), 'Elşən Quliyev');
  await view.pick(starts('finance.lotForm.paidBy'), 'Elşən Quliyev');
}

describe('3: a price or a sum with a third decimal is an error, never rounded', () => {
  test('a bought lot', async () => {
    const posts = sent(/\/finance\/lots$/);
    const previews = sent(/\/storage-lots\/preview$/);
    const view = await openForm('storage-lots', 'finance.lotForm.title');
    await fillPurchaseLot(view, '0,455');
    expect(await view.form.findByText(DECIMALS())).toBeVisible();
    expect(view.button('finance.lotForm.save')).toBeDisabled();
    const price = view.box(t('finance.lotForm.linePrice', { n: 1 }));
    expect(price).toHaveAttribute('aria-invalid', 'true');
    await view.user.type(price, '{Backspace}');
    await send(view, 'finance.lotForm.save', posts);
    expect(view.form.queryByText(DECIMALS())).toBeNull();
    expect((await posts[0]!).lines).toEqual([expect.objectContaining({ price: 45 })]);
    const prices = (await Promise.all(previews)).flatMap((body) =>
      (body.lines as { price?: number }[]).map((line) => line.price),
    );
    expect(prices).not.toContain(46);
  });

  test('a fuel purchase', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user } = renderApp('/machinery?tab=fuel');
    await user.click(await screen.findByRole('button', { name: 'Alış (mədaxil)' }));
    const view = formOf(
      user,
      await screen.findByRole('dialog', { name: t('machinery.fuel.purchase.title') }),
    );
    await view.type(/^Litr/, '10');
    await view.type(/^Qiymət/, '1,234');
    await view.pick(/^Təchizatçı/, 'Yara Azerbaijan');
    await view.pick(/^Tapşırıq verən/, 'Elşən Quliyev');
    expect(await view.form.findByText(DECIMALS())).toBeVisible();
    expect(view.button('machinery.fuel.purchase.save')).toBeDisabled();
    await view.type(/^Qiymət/, '{Backspace}');
    await waitFor(() => expect(view.button('machinery.fuel.purchase.save')).toBeEnabled());
    expect(view.form.queryByText(DECIMALS())).toBeNull();
  });

  async function openStock() {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user } = renderApp(MODULE_PATHS.materials);
    await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
    return user;
  }

  test('a material purchase: its price and its beh', async () => {
    const previews = sent(/\/purchases\/preview$/);
    const user = await openStock();
    await user.click(screen.getByRole('button', { name: t('materials.purchase') }));
    const view = formOf(
      user,
      await screen.findByRole('dialog', { name: t('materials.purchaseForm.title') }),
    );
    const save = () => view.button('common.actions.save');
    await view.pick(starts('materials.purchaseForm.material'), 'Karbamid');
    await user.selectOptions(
      view.form.getByRole('combobox', { name: starts('materials.purchaseForm.pay') }),
      'CREDIT',
    );
    await view.type(starts('materials.purchaseForm.quantity'), '50');
    await view.type(starts('materials.purchaseForm.price'), '1,205');
    expect(await view.form.findByText(DECIMALS())).toBeVisible();
    await view.type(starts('materials.purchaseForm.price'), '{Backspace}');
    await view.pick(starts('materials.purchaseForm.assignedBy'), 'Elşən Quliyev');
    await view.pick(starts('materials.purchaseForm.supplier'), 'Yara Azerbaijan');
    await waitFor(() => expect(save()).toBeEnabled());
    await view.type(starts('materials.purchaseForm.advance'), '10,555');
    expect(await view.form.findByText(DECIMALS())).toBeVisible();
    expect(save()).toBeDisabled();
    const bodies = await Promise.all(previews);
    expect(bodies.map((body) => body.unitPrice)).not.toContain(121);
    expect(bodies.map((body) => body.advanceAmount)).not.toContain(1056);
  });

  test('the bulk price: one bad price holds the save, no row is left out silently', async () => {
    const user = await openStock();
    await user.click(screen.getByRole('button', { name: t('materials.stock.bulkPriceButton') }));
    const view = formOf(
      user,
      await screen.findByRole('dialog', { name: t('materials.bulkPrice.title') }),
    );
    const boxes = await view.form.findAllByRole('textbox');
    await user.type(boxes[0]!, '1,5');
    await waitFor(() => expect(view.button('materials.bulkPrice.save')).toBeEnabled());
    await user.type(boxes[1]!, '2,345');
    expect(view.button('materials.bulkPrice.save')).toBeDisabled();
    expect(view.form.getByText(DECIMALS())).toBeVisible();
  });
});

describe('4: the amount of a payment belongs to the picked record', () => {
  async function openPay() {
    asOwner();
    const record = await debt(10_000);
    cleanup();
    const { user } = open('cash&section=payable');
    const title = t('finance.payment.titleOut', { party: 'Box Pak MMC' });
    await user.click(await screen.findByRole('button', { name: title }));
    const view = formOf(user, await screen.findByRole('dialog', { name: title }));
    await view.pick(starts('finance.payment.assignedBy'), ELSHEN);
    if (
      view.form.getByRole<HTMLInputElement>('combobox', {
        name: starts('finance.payment.paidBy'),
      }).value === ''
    )
      await view.pick(starts('finance.payment.paidBy'), ELSHEN);
    await waitFor(() => expect(view.button('finance.payment.save')).toBeEnabled());
    const pickRecord = async () => {
      const row = view.form.getByText(record.docNo).closest('li')!;
      await user.click(
        within(row).getByRole('button', { name: t('finance.payment.breakdown.pick') }),
      );
    };
    return { ...view, record, pickRecord, amount: () => view.box(AMOUNT) as HTMLInputElement };
  }

  test('a pick empties the old amount and shuts the save until its own figures come', async () => {
    const view = await openPay();
    const old = Number(view.amount().value.replace(/\s/g, '').replace(',', '.'));
    expect(old).toBeGreaterThan(100);
    const over = String(Math.floor(old) + 1);
    let release = () => {};
    const held = new Promise<void>((done) => (release = done));
    server.use(
      http.post(`${v1}/payments/preview`, async () => {
        await held;
        return undefined;
      }),
    );
    await view.pickRecord();
    expect(view.amount().value).toBe('');
    expect(view.button('finance.payment.save')).toBeDisabled();
    // Typed before the figures: still shut.
    await view.type(AMOUNT, over);
    expect(view.button('finance.payment.save')).toBeDisabled();
    await view.user.clear(view.amount());
    release();
    await view.type(AMOUNT, over);
    expect(await view.form.findByText(/avans kimi/)).toBeVisible();
    await waitFor(() => expect(view.button('finance.payment.save')).toBeEnabled());
  });

  test('the figures of the pick fill its own open amount', async () => {
    const view = await openPay();
    await view.pickRecord();
    await waitFor(() => expect(view.amount().value).toBe('100'));
  });

  test('no answer: the amount stays empty, a typed one goes with the warning', async () => {
    const posts = sent(/\/payments$/);
    const view = await openPay();
    posts.length = 0;
    refuse('/payments/preview', 500, FAILED);
    await view.pickRecord();
    expect(await view.form.findByText(t('finance.payment.noFigures'))).toBeVisible();
    expect(view.amount().value).toBe('');
    expect(view.button('finance.payment.save')).toBeDisabled();
    await view.type(AMOUNT, '100');
    await send(view, 'finance.payment.save', posts);
    expect(await posts[0]).toMatchObject({
      amount: 10_000,
      targets: [{ eventId: view.record.id }],
    });
  });
});

describe('6: a loss of store material asks no text that is lost', () => {
  test('no description from the store, one from a kvartal', async () => {
    const { user } = open('write-offs');
    await user.click(
      await screen.findByRole('button', { name: t('finance.tabs.write-offs.action') }),
    );
    const view = formOf(
      user,
      await screen.findByRole('dialog', { name: t('finance.writeOffForm.title') }),
    );
    const description = () =>
      view.form.queryByRole('textbox', { name: starts('finance.writeOffForm.description') });
    expect(description()).not.toBeNull();
    fireEvent.change(
      view.form.getByRole('combobox', { name: t('finance.writeOffForm.category') }),
      { target: { value: 'MATERIAL' } },
    );
    expect(description()).toBeNull();
    expect(view.box(starts('finance.writeOffForm.reason'))).toBeVisible();
    await view.pick(/^Kvartal/, /^Şaftalı bağı · 1-ci/);
    expect(description()).not.toBeNull();
  });
});

async function fillExpense(view: Form) {
  await view.type(AMOUNT, '30');
  await view.pick(starts('finance.cashOp.assignedBy'), ELSHEN);
  await view.pick(starts('finance.payment.paidBy'), ELSHEN);
}
async function fillCapex(view: Form) {
  await view.pick(/^Kateqoriya/, /^Tikili \(anbar, hasar…\)$/);
  await view.type(AMOUNT, '30');
  await view.pick(starts('finance.cashOp.assignedBy'), ELSHEN);
  await view.pick(starts('finance.payment.paidBy'), ELSHEN);
}
async function fillSale(view: Form) {
  await view.pick(/^Məhsul & sort/, /^Fuji — Alma/);
  await view.type(/^Miqdar/, '10');
  await view.type(/^Qiymət/, '2');
  await view.pick(/^Müştəri/, /^Bakı Marketləri ASC$/);
  await view.pick(/^Qəbul edən/, /^Elşən Quliyev$/);
}
async function fillOwnLot(view: Form) {
  await view.user.selectOptions(
    await view.form.findByRole('combobox', { name: starts('finance.lotForm.product') }),
    'Alma',
  );
  await view.pick(t('finance.lotForm.lineVariety', { n: 1 }), 'Fuji');
  await view.type(t('finance.lotForm.lineKg', { n: 1 }), '100');
}

describe('8: a preview refused after an answer shuts the save', () => {
  test.each([
    ['income', 'finance.incomeForm', '/finance/sales', '/finance/sales/preview', fillSale],
    ['opex', 'finance.expenseForm', '/finance/events', '/finance/events/preview', fillExpense],
    ['capex', 'finance.capexForm', '/finance/events', '/finance/events/preview', fillCapex],
    [
      'storage-lots',
      'finance.lotForm',
      '/finance/storage-lots',
      '/finance/storage-lots/preview',
      fillOwnLot,
    ],
  ] as const)('%s', async (tab, keys, path, previewPath, fill) => {
    const posts = sent(new RegExp(`${path}$`));
    const view = await openForm(tab, `${keys}.title`);
    await fill(view);
    await waitFor(() => expect(view.button(`${keys}.save`)).toBeEnabled());
    refuse(previewPath, 403, { code: 'FORBIDDEN_SCOPE' });
    refuse(path, 409, MOVED);
    await send(view, `${keys}.save`, posts);
    expect(await view.form.findByText(t('common.errors.forbidden'))).toBeVisible();
    expect(view.button(`${keys}.save`)).toBeDisabled();
  });
});

const OVER = () => t('finance.lotForm.overTitle');
describe('9: the reason of a lot over the harvest without a preview', () => {
  test('the save’s own 422 opens the field; the retry carries the reason and the first key', async () => {
    const posts = sent(/\/storage-lots$/);
    refuse('/finance/storage-lots/preview', 500, FAILED);
    refuse('/finance/storage-lots', 500, FAILED, true);
    const view = await openForm('storage-lots', 'finance.lotForm.title');
    await fillOwnLot(view);
    await send(view, 'finance.lotForm.save', posts);
    refuse('/finance/storage-lots', 422, {
      code: 'VALIDATION',
      rule: '3.8.5-lot',
      details: { field: 'overReason' },
    });
    await send(view, 'finance.lotForm.save', posts);
    const reason = await view.form.findByRole('textbox', { name: OVER() });
    expect(view.button('finance.lotForm.save')).toBeDisabled();
    await view.user.type(reason, 'yığım gec yazılıb');
    await send(view, 'finance.lotForm.save', posts);
    expect(await posts[2]).toMatchObject({ overReason: 'yığım gec yazılıb' });
    await waitFor(() => expect(view.button('finance.lotForm.save')).toBeEnabled());
    await view.type(t('finance.lotForm.lineKg', { n: 1 }), '0');
    await send(view, 'finance.lotForm.save', posts);
    const keys = await keysOf(posts);
    expect(new Set(keys.slice(0, 3)).size).toBe(1);
    expect(keys[3]).not.toBe(keys[0]);
  });
});

describe('11: one content, one key', () => {
  test('an expense: a split keeps its key when the served total goes missing', async () => {
    const posts = sent(/\/finance\/events$/);
    refuse('/finance/events', 409, MOVED);
    const view = await openForm('opex', 'finance.expenseForm.title');
    await view.user.click(view.button('finance.expenseForm.scopeSplit'));
    await view.pick(
      t('finance.expenseForm.lineParcel', { ...BASE_TERMS, n: 1 }),
      /^Şaftalı bağı · 1-ci/,
    );
    await view.type(t('finance.expenseForm.lineAmount', { ...BASE_TERMS, n: 1 }), '30');
    await view.pick(starts('finance.cashOp.assignedBy'), ELSHEN);
    await view.pick(starts('finance.payment.paidBy'), ELSHEN);
    await waitFor(() => expect(view.button('finance.expenseForm.save')).toBeEnabled());
    server.use(
      http.post(`${v1}/finance/events/preview`, () =>
        HttpResponse.json({
          data: {
            total: 3_001,
            cashBalance: 900_000,
            overdraft: null,
            lateSeasons: [],
            lineErrors: [],
            shipments: [],
            lots: [],
          },
        }),
      ),
    );
    await send(view, 'finance.expenseForm.save', posts);
    await send(view, 'finance.expenseForm.save', posts);
    await waitFor(() => expect(view.button('finance.expenseForm.save')).toBeEnabled());
    await view.type(t('finance.expenseForm.lineAmount', { ...BASE_TERMS, n: 1 }), '0');
    await send(view, 'finance.expenseForm.save', posts);
    const bodies = await Promise.all(posts);
    expect(bodies.slice(0, 2).map((body) => body.amount)).toEqual([3_000, 3_001]);
    expect(bodies[1]!.clientUuid).toBe(bodies[0]!.clientUuid);
    expect(bodies[2]!.clientUuid).not.toBe(bodies[0]!.clientUuid);
  });

  test.each([
    ['capex', 'finance.capexForm', '/finance/events', fillCapex],
    [
      'cash',
      'finance.cashOp',
      '/cash-operations',
      async (view: Form) => {
        await view.user.selectOptions(
          view.form.getByRole('combobox', { name: t('finance.cashOp.kind') }),
          'CASH_IN',
        );
        await view.type(AMOUNT, '12');
        await view.pick(starts('finance.payment.receivedBy'), ELSHEN);
      },
    ],
  ] as const)('%s', async (tab, keys, path, fill) => {
    const posts = sent(new RegExp(`${path}$`));
    refuse(path, 500, FAILED);
    const view = await openForm(tab, `${keys}.title`);
    await fill(view);
    await send(view, `${keys}.save`, posts);
    await send(view, `${keys}.save`, posts);
    await waitFor(() => expect(view.button(`${keys}.save`)).toBeEnabled());
    await view.type(AMOUNT, '5');
    await send(view, `${keys}.save`, posts);
    const [first, again, changed] = await keysOf(posts);
    expect(again).toBe(first);
    expect(changed).not.toBe(first);
  });

  test('a sale: the PHI and late reasons a new answer asks for keep the key', async () => {
    const posts = sent(/\/finance\/sales$/);
    refuse('/finance/sales', 500, FAILED, true);
    const view = await openForm('income', 'finance.incomeForm.title');
    await fillSale(view);
    await send(view, 'finance.incomeForm.save', posts);
    refuse('/finance/sales', 422, {
      code: 'VALIDATION',
      rule: 'R-30',
      details: { field: 'phiReason' },
    });
    await send(view, 'finance.incomeForm.save', posts);
    await view.user.type(
      await view.form.findByRole('textbox', { name: t('finance.incomeForm.phiReason') }),
      'laboratoriya yoxladı',
    );
    await send(view, 'finance.incomeForm.save', posts);
    expect(await posts[2]).toMatchObject({ phiReason: 'laboratoriya yoxladı' });
    await waitFor(() => expect(view.button('finance.incomeForm.save')).toBeEnabled());
    await view.type(/^Miqdar/, '0');
    await send(view, 'finance.incomeForm.save', posts);
    const keys = await keysOf(posts);
    expect(new Set(keys.slice(0, 3)).size).toBe(1);
    expect(keys[3]).not.toBe(keys[0]);
  });

  test('a sale from a lot: another automatic lot row keeps the key', async () => {
    asOwner();
    const supplier = db.parties.find((item) => item.farmId === 'f1' && item.type === 'SUPPLIER')!;
    await financeApi.createPurchaseLot({
      clientUuid: crypto.randomUUID(),
      farmId: 'f1',
      businessDate: '2026-10-28',
      productId: 'prd-f1-armud',
      lines: [{ varietyId: 'var-f1-konfrans', quantityGram: 200_000, price: 90 }],
      partyId: supplier.id,
      payMethod: 'CASH',
      assignedById: 'emp-f1-1',
      paidById: 'emp-f1-1',
    });
    cleanup();
    const posts = sent(/\/finance\/sales$/);
    const previews = sent(/\/finance\/sales\/preview$/);
    const view = await openForm('income', 'finance.incomeForm.title');
    await view.pick(/^Məhsul & sort/, /^Konfrans/);
    await view.type(/^Miqdar/, '10');
    await view.type(/^Qiymət/, '2');
    await view.pick(/^Müştəri/, /^Bakı Marketləri ASC$/);
    await view.pick(/^Qəbul edən/, /^Elşən Quliyev$/);
    await waitFor(() => expect(view.button('finance.incomeForm.save')).toBeEnabled());
    // Another lot comes first now: the served answer with the lot renamed.
    const asked = (await previews.at(-1)!) as Parameters<typeof financeApi.incomePreview>[0];
    const served = JSON.stringify(await financeApi.incomePreview(asked));
    const lotId = (asked.lotTake as { lotId: string }[])[0]!.lotId;
    server.use(
      http.post(`${v1}/finance/sales/preview`, () =>
        HttpResponse.json({ data: JSON.parse(served.replaceAll(lotId, 'lot-other')) as object }),
      ),
    );
    refuse('/finance/sales', 409, MOVED);
    await send(view, 'finance.incomeForm.save', posts);
    await send(view, 'finance.incomeForm.save', posts);
    const bodies = await Promise.all(posts);
    expect(bodies.map((body) => (body.lotTakes as { lotId: string }[])[0]!.lotId)).toEqual([
      lotId,
      'lot-other',
    ]);
    expect(bodies[1]!.clientUuid).toBe(bodies[0]!.clientUuid);
  });

  test('a sale on credit: the late reason keeps the key', async () => {
    const posts = sent(/\/finance\/sales$/);
    refuse('/finance/sales', 500, FAILED, true);
    const view = await openForm('income', 'finance.incomeForm.title');
    await view.pick(/^Məhsul & sort/, /^Fuji — Alma/);
    await view.type(/^Miqdar/, '10');
    await view.type(/^Qiymət/, '2');
    await view.pick(/^Müştəri/, /^Bakı Marketləri ASC$/);
    await view.user.click(view.button('finance.incomeForm.pay.OWED'));
    fireEvent.change(view.form.getByLabelText(starts('finance.incomeForm.due')), {
      target: { value: addDaysIso(todayIso(), 10) },
    });
    await send(view, 'finance.incomeForm.save', posts);
    refuse('/finance/sales', 422, {
      code: 'VALIDATION',
      rule: '3.8.5-due',
      details: { field: 'dueLateReason' },
    });
    await send(view, 'finance.incomeForm.save', posts);
    const why = await view.form.findByRole('textbox', {
      name: starts('finance.incomeForm.dueReason'),
    });
    await view.user.type(why, 'müqavilə gec gəldi');
    await send(view, 'finance.incomeForm.save', posts);
    expect(await posts[2]).toMatchObject({ dueLateReason: 'müqavilə gec gəldi' });
    expect(new Set(await keysOf(posts)).size).toBe(1);
  });

  test('a count: the first one was written, the repeat has no difference left', async () => {
    const posts = sent(/\/cash-counts$/);
    const view = await openCount();
    await view.type(COUNTED, String(view.system / 100 - 10));
    await view.form.findByRole('textbox', { name: COUNT_REASON });
    await view.type(COUNT_REASON, 'kassada çatmır');
    await waitFor(() => expect(view.button('finance.count.confirm')).toBeEnabled());
    refuse('/cash-counts', 409, MOVED);
    server.use(
      http.post(`${v1}/cash-counts/preview`, () =>
        HttpResponse.json({ data: { systemBalance: view.system - 1_000, difference: 0 } }),
      ),
    );
    await send(view, 'finance.count.confirm', posts);
    await view.form.findByText(t('finance.count.matched'));
    await send(view, 'finance.count.confirm', posts);
    await waitFor(() => expect(view.button('finance.count.confirm')).toBeEnabled());
    await view.type(COUNTED, '1');
    await send(view, 'finance.count.confirm', posts);
    const [first, again, changed] = await keysOf(posts);
    expect(again).toBe(first);
    expect(changed).not.toBe(first);
  });
});

describe('10: what a void refreshes', () => {
  test('an expense reads the plantings again, a sale the tara', async () => {
    const { materialKeys } = await import('@/features/materials');
    const { plantingKeys } = await import('@/features/plantings');
    for (const [tab, docNo] of [
      ['opex', 'MS-001'],
      ['income', 'GS-002'],
    ] as const) {
      const { user, queryClient } = open(tab);
      const refreshed = vi.spyOn(queryClient, 'invalidateQueries');
      const [button] = await screen.findAllByRole('button', {
        name: t('finance.expenses.voidOf', { docNo }),
      });
      await user.click(button!);
      const view = formOf(
        user,
        await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
      );
      await view.type(t('finance.voidPayment.reasonLabel'), 'səhv yazılıb');
      await view.press('finance.voidPayment.confirm');
      await screen.findByText(t('finance.voidExpense.done', { docNo }));
      expect(refreshed).toHaveBeenCalledWith({
        queryKey: tab === 'opex' ? plantingKeys.farm('f1') : materialKeys.all,
      });
      cleanup();
    }
  });
});
