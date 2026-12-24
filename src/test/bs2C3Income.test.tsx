// Backend sync, slice C3 (docs/backend/sync-2026-12/c3.md, fixes 1..12): sales, income summary, other income, storage
// and bought lots, shipments on the finished backend's answers. A «blind» reader is a role whose money switch is off:
// the backend leaves the money keys out.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { createSessionBridge } from '@/features/auth';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { financeApi } from '@/features/finance/api/financeApi';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { db } from '@/mocks/db';
import { ok } from '@/mocks/respond';
import { roleMatrixOf } from '@/mocks/roles';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
const RETRY = () => screen.queryByRole('button', { name: t('common.actions.retry') });

/** The Mühasib of f1 without «Pul məbləğlərini görür»; their finance stays FULL. */
function blindAccountant() {
  const row = roleMatrixOf('f1').find((item) => item.role === 'ACCOUNTANT')!;
  row.modules.finance = 'FULL';
  row.toggles = row.toggles.map((item) =>
    item.key === 'SEE_MONEY' ? { ...item, on: false } : item,
  );
}
/** The bodies and urls sent to a path. */
function sent(method: string, path: RegExp) {
  const calls: { url: URL; body: Promise<unknown> }[] = [];
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url);
    if (request.method === method && path.test(url.pathname))
      calls.push({
        url,
        body: method === 'GET' ? Promise.resolve(null) : request.clone().json(),
      });
  });
  return calls;
}
const refuse = (path: string, status: number, error: object, method: 'post' | 'patch' = 'post') =>
  server.use(
    http[method](`${v1}${path}`, () =>
      HttpResponse.json({ error: { message: 'refused', requestId: 'r', ...error } }, { status }),
    ),
  );
afterEach(() => server.events.removeAllListeners('request:start'));

function open(tab: string, email = SAHIB) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  return renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
}
async function openSale(email = SAHIB) {
  const { user } = open('income', email);
  await user.click(await screen.findByRole('button', { name: t('finance.tabs.income.action') }));
  const form = within(await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }));
  const pick = async (label: RegExp, query: string, option: RegExp) => {
    await user.type(form.getByRole('combobox', { name: label }), query);
    await user.click(await form.findByRole('option', { name: option }));
  };
  const fill = async (variety = 'Fuji') => {
    await pick(/^Məhsul & sort/, variety, new RegExp(`^${variety} — Alma`));
    await user.type(form.getByRole('textbox', { name: /^Miqdar/ }), '10');
    await user.type(form.getByRole('textbox', { name: /^Qiymət/ }), '2');
    await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  };
  const save = () => form.getByRole('button', { name: t('finance.incomeForm.save') });
  const press = async () => {
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
  };
  return { user, form, pick, fill, save, press };
}
async function openLotForm(email = SAHIB) {
  const { user } = open('storage-lots', email);
  await user.click(
    await screen.findByRole('button', { name: t('finance.tabs.storage-lots.action') }),
  );
  const form = within(await screen.findByRole('dialog', { name: t('finance.lotForm.title') }));
  const pick = async (label: RegExp | string, option: string) => {
    const box = form.getByRole('combobox', { name: label });
    await user.click(box);
    await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
  };
  const line = async (product: string, variety: string, price?: string) => {
    await user.selectOptions(
      await form.findByRole('combobox', { name: new RegExp(`^${t('finance.lotForm.product')}`) }),
      product,
    );
    await pick(t('finance.lotForm.lineVariety', { n: 1 }), variety);
    await user.type(
      form.getByRole('textbox', { name: t('finance.lotForm.lineKg', { n: 1 }) }),
      '100',
    );
    if (price)
      await user.type(
        form.getByRole('textbox', { name: t('finance.lotForm.linePrice', { n: 1 }) }),
        price,
      );
  };
  const save = () => form.getByRole('button', { name: t('finance.lotForm.save') });
  return { user, form, pick, line, save };
}
/** A purchase lot of Quba Bağı: Armud «Konfrans» 200 kq at 0,90 ₼, cash. */
async function buyLot() {
  signInAs(SAHIB);
  configureApiAuth(createSessionBridge(() => undefined));
  const supplier = db.parties.find((item) => item.farmId === 'f1' && item.type === 'SUPPLIER')!;
  const lot = await financeApi.createPurchaseLot({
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
  const event = db.financeEvents.find((item) => item.purchaseLotId === lot.id)!;
  return { lot, event };
}

describe('1: a refused preview shuts the save and says why', () => {
  test('sale: the amount comes to 0 (rule 3.8.5-sale on the weight)', async () => {
    const sale = await openSale();
    await sale.fill();
    await waitFor(() => expect(sale.save()).toBeEnabled());
    refuse('/finance/sales/preview', 422, {
      code: 'VALIDATION',
      rule: '3.8.5-sale',
      details: { field: 'quantityGram' },
    });
    await sale.user.type(sale.form.getByRole('textbox', { name: /^Miqdar/ }), '1');
    expect(await sale.form.findByText(t('finance.incomeForm.errors.zeroSum'))).toBeVisible();
    expect(sale.save()).toBeDisabled();
  });

  test('sale: a refusal of no field shows its text; a server error leaves the save open', async () => {
    const sale = await openSale();
    await sale.fill();
    refuse('/finance/sales/preview', 403, { code: 'FORBIDDEN_SCOPE' });
    await sale.user.type(sale.form.getByRole('textbox', { name: /^Miqdar/ }), '1');
    expect(await sale.form.findByText(t('common.errors.forbidden'))).toBeVisible();
    expect(sale.save()).toBeDisabled();
    refuse('/finance/sales/preview', 503, { code: 'INTERNAL' });
    await sale.user.type(sale.form.getByRole('textbox', { name: /^Miqdar/ }), '1');
    await waitFor(() => expect(sale.save()).toBeEnabled());
  });

  test('lot: a sort the orchard does not grow', async () => {
    refuse('/finance/storage-lots/preview', 422, {
      code: 'VALIDATION',
      rule: '3.8.5-lot',
      details: { field: 'lines[0].varietyId' },
    });
    const lot = await openLotForm();
    await lot.line('Alma', 'Fuji');
    expect(await lot.form.findByText(t('finance.lotForm.errors.varietyNotGrown'))).toBeVisible();
    expect(lot.save()).toBeDisabled();
  });
});

describe('2: hidden money is «—», never 0 and never an error', () => {
  test('the income cards and the list', async () => {
    blindAccountant();
    open('income', MUHASIB);
    const title = await screen.findByText(t('finance.income.summaryTitle'));
    const card = title.closest('section') ?? title.parentElement!.parentElement!;
    await waitFor(() => expect(within(card).getAllByText('—').length).toBeGreaterThanOrEqual(3));
    await screen.findAllByText('GS-002');
    expect(RETRY()).toBeNull();
    expect(document.body.textContent).not.toMatch(/(^|[^\d,.])0,00\s₼|NaN|undefined/);
  });

  test('the shipments: no «maya natamam» for hidden money', async () => {
    blindAccountant();
    const { user } = open('shipments', MUHASIB);
    const row = (
      await screen.findByRole('button', {
        name: t('finance.shipments.openOf', { docNo: 'GS-002' }),
      })
    ).closest('tr')!;
    expect(RETRY()).toBeNull();
    expect(row).toHaveAttribute('title', t('finance.shipments.rowTitle'));
    expect(within(row).queryByText(t('finance.shipments.incomplete'))).toBeNull();
    expect(row.textContent).not.toContain('₼');
    await user.click(within(row).getByRole('button'));
    const card = await screen.findByRole('dialog', { name: /^GS-002 · / });
    await within(card).findByText((text) => text.startsWith('PARTİYA KARTI'));
    expect(within(card).queryByText(t('finance.shipments.card.netIncomplete'))).toBeNull();
    expect(card.textContent).not.toContain(t('finance.shipments.card.productionMissing'));
    expect(card.textContent).not.toMatch(/\d\s₼(?!\/)/);
  });

  test('the lots: the list and a card open without the money', async () => {
    blindAccountant();
    const { user } = open('storage-lots', MUHASIB);
    await user.click(
      await screen.findByRole('button', { name: t('finance.lots.openOf', { docNo: 'LT-001' }) }),
    );
    expect(RETRY()).toBeNull();
    const card = await screen.findByRole('dialog', { name: /^LT-001 · / });
    await within(card).findByText(t('finance.lots.costTitle'));
    expect(card.textContent).not.toContain(t('finance.shipments.card.productionMissing'));
    expect(card.textContent).not.toMatch(/\d\s₼(?!\/)/);
  });

  test('a writer without the money buys a lot on credit only', async () => {
    blindAccountant();
    const posts = sent('POST', /\/finance\/lots$/);
    const lot = await openLotForm(MUHASIB);
    await lot.user.click(
      lot.form.getByRole('button', { name: t('finance.lotForm.sourcePurchase') }),
    );
    expect(lot.form.queryByRole('option', { name: t('finance.lotForm.payCash') })).toBeNull();
    await lot.line('Armud', 'Konfrans', '0,8');
    await lot.pick(new RegExp(`^${t('finance.lotForm.seller')}`), 'Box Pak MMC');
    await lot.pick(new RegExp(`^${t('finance.lotForm.assignedBy')}`), 'Elşən Quliyev');
    fireEvent.change(
      lot.form.getByLabelText((text) => text.startsWith(t('finance.lotForm.dueDate'))),
      {
        target: { value: addDaysIso(todayIso(), 10) },
      },
    );
    await waitFor(() => expect(lot.save()).toBeEnabled());
    await lot.user.click(lot.save());
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(await posts[0]!.body).toMatchObject({ payMethod: 'CREDIT' });
    expect(await screen.findByText(t('finance.lotForm.saved', { docNo: 'LT-003' }))).toBeVisible();
  });
});

describe('3: the lists', () => {
  test('other income in the sales list has no goods: «—», not «Yerli»', async () => {
    const sale = db.financeEvents.find((item) => item.docNo === 'GS-002')!;
    db.financeEvents.push({
      ...sale,
      id: 'ev-other',
      docNo: 'GS-900',
      businessDate: todayIso(),
      product: null,
      quantityGram: null,
      categoryId: 'fc-f1-services',
    });
    open('income');
    const rows = await screen.findAllByText('GS-900');
    const row = rows.map((item) => item.closest('tr')).find((item) => item !== null)!;
    expect(within(row).queryByText(t('finance.income.channel.LOCAL'))).toBeNull();
    expect(within(row).getAllByText('—').length).toBeGreaterThan(0);
  });

  test('the search starts at 2 letters (one is a 422)', async () => {
    const reads = sent('GET', /\/finance\/(events|shipments)$/);
    const { user } = open('shipments');
    const box = await screen.findByLabelText(t('finance.shipments.search'));
    await user.type(box, 'G');
    await user.type(box, 'S');
    await waitFor(() =>
      expect(reads.some((call) => call.url.searchParams.get('q') === 'GS')).toBe(true),
    );
    expect(reads.some((call) => call.url.searchParams.get('q')?.length === 1)).toBe(false);
  });
});

describe('4: the sale form', () => {
  test('the receivers are the farm’s cash list «IN»', async () => {
    server.use(
      http.get(`${v1}/users/cash-persons`, ({ request }) =>
        new URL(request.url).searchParams.get('direction') === 'IN'
          ? HttpResponse.json({
              data: [{ id: 'usr-in', name: 'Kassir İn' }],
              meta: { page: 1, limit: 100, total: 1, totalCapped: false },
            })
          : undefined,
      ),
    );
    const sale = await openSale();
    const box = sale.form.getByRole('combobox', { name: /^Qəbul edən/ });
    await sale.user.click(box);
    const options = await within(box.parentElement!).findAllByRole('option');
    expect(options.map((item) => item.textContent)).toContain('Kassir İn');
  });

  test('a lot bought after the sale day: the toast names the day, the lot rests are read again', async () => {
    const previews = sent('POST', /\/finance\/sales\/preview$/);
    refuse('/finance/sales', 422, {
      code: 'VALIDATION',
      rule: '3.8.5-lot-backdate',
      details: { field: 'lotTakes', lotOn: '2026-10-20' },
    });
    const sale = await openSale();
    await sale.fill();
    await waitFor(() => expect(sale.save()).toBeEnabled());
    const before = previews.length;
    await sale.press();
    expect(
      await screen.findByText(
        t('finance.incomeForm.errors.lotBackdate', { date: formatDate('2026-10-20') }),
      ),
    ).toBeVisible();
    await waitFor(() => expect(previews.length).toBeGreaterThan(before));
  });

  test('a day to come without a field lands on the date', async () => {
    refuse('/finance/sales', 422, {
      code: 'VALIDATION',
      rule: '3.0.9-3',
      details: { today: todayIso() },
    });
    const sale = await openSale();
    await sale.fill();
    await sale.press();
    expect(await sale.form.findByText(t('finance.payment.errors.futureDate'))).toBeVisible();
  });

  test('a farm without a tara type asks the preview with no line', async () => {
    db.taraTypes = db.taraTypes.filter((type) => type.farmId !== 'f1');
    const previews = sent('POST', /\/finance\/sales\/preview$/);
    const sale = await openSale();
    await sale.fill();
    await waitFor(() => expect(sale.save()).toBeEnabled());
    const before = previews.length;
    await sale.user.click(sale.form.getByRole('switch', { name: t('finance.incomeForm.tara') }));
    await waitFor(() => expect(previews.length).toBeGreaterThan(before));
    const lines = await Promise.all(
      previews.map(async (call) => ((await call.body) as { taraLines?: unknown[] }).taraLines),
    );
    expect(lines.flatMap((item) => item ?? [])).toEqual([]);
  });

  test('more than 100 open lots of the sort: the list says it shows the first ones', async () => {
    const option = (n: number) => ({
      lotId: `lot-${String(n)}`,
      docNo: `LT-${String(n)}`,
      businessDate: '2026-10-01',
      place: { kind: 'OWN', name: 'Quba Bağı' },
      isPurchase: true,
      remainingGram: 50_000,
    });
    server.use(
      http.post(`${v1}/finance/sales/preview`, () =>
        ok({
          amount: 2_000,
          cashBalance: 0,
          stock: null,
          journal: null,
          lots: {
            mode: 'FORCED',
            optionsMore: true,
            options: [option(1), option(2)],
            lines: [{ isOver: false }],
            sumGram: 10_000,
            isSumOver: false,
            shortGram: 0,
            restGram: 0,
          },
          phi: null,
          tara: null,
          dueBeforeSale: false,
          dueLateDays: null,
          advanceOver: false,
        }),
      ),
    );
    const sale = await openSale();
    await sale.pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    expect(
      await sale.form.findByText(t('finance.incomeForm.lots.more', { count: 2 })),
    ).toBeVisible();
  });
});

describe('5: limits', () => {
  test('a reminder over 3650 days is not sent', async () => {
    const puts = sent('PUT', /\/reminder$/);
    const { user } = open('shipments');
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.shipments.openOf', { docNo: 'GS-002' }),
      }),
    );
    const card = within(await screen.findByRole('dialog', { name: /^GS-002 · / }));
    const days = await card.findByRole('spinbutton', {
      name: t('finance.shipments.card.reminderLabel'),
    });
    fireEvent.change(days, { target: { value: '3651' } });
    fireEvent.blur(days);
    expect(await screen.findByText(t('finance.shipments.card.reminderMin'))).toBeVisible();
    expect(puts).toHaveLength(0);
  });

  test('a lot’s warning days stop at 366', async () => {
    const lot = await openLotForm();
    await lot.line('Alma', 'Fuji');
    await waitFor(() => expect(lot.save()).toBeEnabled());
    const warn = lot.form.getByRole('spinbutton', {
      name: (name) => name.startsWith(t('finance.lotForm.warnDays')),
    });
    fireEvent.change(warn, { target: { value: '367' } });
    expect(await lot.form.findByText(t('finance.lotForm.warnRange'))).toBeVisible();
    expect(lot.save()).toBeDisabled();
    fireEvent.change(warn, { target: { value: '366' } });
    await waitFor(() => expect(lot.save()).toBeEnabled());
  });
});

describe('6: the void of a purchase row goes to its own document', () => {
  async function voidRow(docNo: string) {
    const posts = sent('POST', /\/(cancel|void)$/);
    const { user } = open('opex');
    const [button] = await screen.findAllByRole('button', {
      name: t('finance.expenses.voidOf', { docNo }),
    });
    await user.click(button!);
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    await user.type(dialog.getByRole('textbox'), 'səhv alış');
    await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
    return { posts, dialog };
  }

  test('a bought lot: `/finance/lots/{id}/cancel`, and the lot leaves the list', async () => {
    const { lot, event } = await buyLot();
    const { posts } = await voidRow(event.docNo);
    expect(
      await screen.findByText(t('finance.voidExpense.done', { docNo: event.docNo })),
    ).toBeVisible();
    expect(posts.map((call) => call.url.pathname)).toEqual([
      `${new URL(v1).pathname}/finance/lots/${lot.id}/cancel`,
    ]);
    expect(await posts[0]!.body).toEqual({ farmId: 'f1', reason: 'səhv alış' });
    expect((await financeApi.purchaseLots('f1')).some((item) => item.id === lot.id)).toBe(false);
  });

  test('a lot a sale took from stays, and the dialog says why', async () => {
    const { lot, event } = await buyLot();
    refuse(`/finance/lots/${lot.id}/cancel`, 423, { code: 'LOCKED', rule: '3.8.5-lot' });
    await voidRow(event.docNo);
    expect(await screen.findByText(t('finance.voidExpense.lotSold'))).toBeVisible();
  });

  test('a purchase of another module (fuel) has no × here', async () => {
    const { event } = await buyLot();
    server.use(
      http.get(`${v1}/finance/events`, async ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get('kind') !== 'EXPENSE') return undefined;
        const row = await financeApi.expenseDetail(event.id, 'f1');
        return HttpResponse.json({
          data: [{ ...row, sourceModule: 'fuel' }],
          meta: {
            page: 1,
            limit: 100,
            total: 1,
            totalCapped: false,
            sum: { groupTotal: row.amount, matchedTotal: 1, scopeTotal: 1 },
          },
        });
      }),
    );
    open('opex');
    expect(
      (
        await screen.findAllByRole('button', {
          name: t('finance.expenses.viewOf', { docNo: event.docNo }),
        })
      )[0],
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: t('finance.expenses.voidOf', { docNo: event.docNo }) }),
    ).toBeNull();
  });
});

describe('7: «Tarixi saxla» says what holds the day', () => {
  test.each([
    ['3.8.5-shipment', {}, () => t('finance.expenseDetail.editShipmentClosed')],
    [
      '3.8.5-lot-backdate',
      { lotOn: '2026-10-20' },
      () => t('finance.expenseDetail.editBeforeLot', { date: formatDate('2026-10-20') }),
    ],
    [
      '3.8.5-season',
      { startOn: '2026-03-01' },
      () => t('finance.expenseDetail.editBeforeSeason', { date: formatDate('2026-03-01') }),
    ],
    ['3.8.5-tara-move', {}, () => t('finance.expenseDetail.editTara')],
  ])('%s', async (rule, details, text) => {
    server.use(
      http.all(`${v1}/finance/events/:id/business-date`, () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION', message: 'v', requestId: 'r', rule, details } },
          { status: 422 },
        ),
      ),
    );
    const { user } = open('opex');
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.expenses.viewOf', { docNo: 'MS-002' }),
      }),
    );
    const dialog = within(await screen.findByRole('dialog', { name: /^MS-002 · / }));
    const date = await dialog.findByLabelText(t('finance.expenseDetail.editTitle'));
    fireEvent.change(date, { target: { value: addDaysIso(todayIso(), -1) } });
    await user.click(dialog.getByRole('button', { name: t('finance.expenseDetail.editSave') }));
    expect(await screen.findByText(text())).toBeVisible();
  });
});
