// Gate BG6 G-24 / G-25 / G-26 (bw8j-finance-exports.md J-BG6-1 .. J-BG6-3; owner Q572 a, MORNING_QUESTIONS.md Q572): a
// record void reason, a payment note and a sale note stop at 200 letters with the field error «Ən çox 200 simvol yazın»
// (openapi `VoidFinanceRequestDTO` / `VoidPurchaseRequestDTO.reason`, `CreatePaymentRequestDTO.note`,
// `CreateSaleRequestDTO.note` maxLength 200), as the kassa void and count already do; a backend 422 on that field lands
// on the field, not in a generic toast.
import { screen, waitFor, within, type BoundFunctions, type queries } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const TOO_LONG = t('validation.textTooLong');
// Closeout BG6 G-50: a 422 on a text within the limits gets the plain field refusal, not the 200-letter text.
const REFUSED = t('validation.textRefused');
const startsWith = (text: string) => (name: string) => name.startsWith(text);
type Scope = BoundFunctions<typeof queries>;
type View = ReturnType<typeof renderApp>;

function countOf(method: string, path: RegExp) {
  let count = 0;
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && path.test(new URL(request.url).pathname)) count += 1;
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return () => count;
}
const refuseField = (field: string) =>
  HttpResponse.json(
    { error: { code: 'VALIDATION', message: 'v', requestId: 'r', details: { field } } },
    { status: 422 },
  );
async function paste(view: View, box: HTMLElement, text: string) {
  await view.user.clear(box);
  await view.user.click(box);
  await view.user.paste(text);
}

describe('G-24 the record void reason (Q572 a)', () => {
  async function openVoid(docNo: string) {
    signInAs('sahib@shoomla.az');
    const view = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
    const [button] = await screen.findAllByRole('button', {
      name: t('finance.expenses.voidOf', { docNo }),
    });
    await view.user.click(button!);
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    const reason = dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') });
    const confirm = dialog.getByRole('button', { name: t('finance.voidPayment.confirm') });
    return { view, dialog, reason, confirm };
  }

  test('201 letters: the field error, «Ləğv et» disabled, nothing sent; 200 letters go', async () => {
    const cancels = countOf('POST', /\/v1\/finance\/events\/[^/]+\/cancel$/);
    const { view, dialog, reason, confirm } = await openVoid('MS-001');
    await paste(view, reason, 'x'.repeat(201));
    expect(dialog.getByText(TOO_LONG)).toBeVisible();
    expect(confirm).toBeDisabled();
    await view.user.click(confirm);
    expect(cancels()).toBe(0);
    await paste(view, reason, 'x'.repeat(200));
    expect(dialog.queryByText(TOO_LONG)).toBeNull();
    await waitFor(() => expect(confirm).toBeEnabled());
    await view.user.click(confirm);
    expect(
      await screen.findByText(t('finance.voidExpense.done', { docNo: 'MS-001' })),
    ).toBeVisible();
    expect(cancels()).toBe(1);
  });

  test('a 422 on `reason` names the field and keeps the dialog (G-50: no length text for a short reason)', async () => {
    server.use(
      http.post(`${v1}/finance/events/:id/cancel`, () => refuseField('reason'), { once: true }),
    );
    const { view, dialog, reason, confirm } = await openVoid('MS-001');
    await paste(view, reason, 'səhv yazılıb');
    await view.user.click(confirm);
    expect(await dialog.findByText(REFUSED)).toBeVisible();
    expect(dialog.queryByText(TOO_LONG)).toBeNull();
    expect(screen.getByRole('dialog', { name: t('finance.voidPayment.title') })).toBeVisible();
    expect(screen.queryByText(t('common.errors.generic'))).toBeNull();
  });

  test('the mock backend refuses a 201-letter reason (VoidFinanceRequestDTO maxLength 200)', async () => {
    const user = USERS.find((item) => item.email === 'sahib@shoomla.az')!;
    const response = await fetch(`${v1}/finance/events/ev-ms-002/cancel`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${issueSession(user.id).accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ farmId: 'f1', reason: 'r'.repeat(201) }),
    });
    const body = (await response.json()) as { error: { code: string; details: { field: string } } };
    expect(response.status).toBe(422);
    expect(body.error.details.field).toBe('reason');
  });
});

describe('G-25 the payment note (Q572 a)', () => {
  async function openPay() {
    signInAs('sahib@shoomla.az');
    const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
    await view.user.click(
      await screen.findByRole('button', {
        name: startsWith(t('finance.balances.payableExternal')),
      }),
    );
    await view.user.click(
      await screen.findByRole('button', {
        name: t('finance.payment.titleOut', { party: 'AgroKimya MMC' }),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', {
        name: t('finance.payment.titleOut', { party: 'AgroKimya MMC' }),
      }),
    );
    const [first] = await dialog.findAllByRole('button', {
      name: t('finance.payment.breakdown.pick'),
    });
    await view.user.click(first!);
    const box = dialog.getByRole('combobox', { name: startsWith(t('finance.payment.assignedBy')) });
    await view.user.click(box);
    await view.user.click(
      await within(box.parentElement!).findByRole('option', { name: 'Elşən Quliyev' }),
    );
    const note = dialog.getByRole('textbox', { name: startsWith(t('finance.payment.note')) });
    const save = dialog.getByRole('button', { name: t('finance.payment.save') });
    await waitFor(() => expect(save).toBeEnabled());
    return { view, dialog, note, save };
  }

  test('201 letters: the field error and the save disabled; 200 letters save', async () => {
    const writes = countOf('POST', /\/v1\/payments$/);
    const { view, dialog, note, save } = await openPay();
    await paste(view, note, 'n'.repeat(201));
    expect(dialog.getByText(TOO_LONG)).toBeVisible();
    expect(save).toBeDisabled();
    await paste(view, note, 'n'.repeat(200));
    expect(dialog.queryByText(TOO_LONG)).toBeNull();
    await waitFor(() => expect(save).toBeEnabled());
    await view.user.click(save);
    await waitFor(() => expect(writes()).toBe(1));
  });

  test('a 422 on `note` names the field (G-50: no length text for a short note)', async () => {
    server.use(http.post(`${v1}/payments`, () => refuseField('note'), { once: true }));
    const { view, dialog, note, save } = await openPay();
    await paste(view, note, 'qeyd');
    await view.user.click(save);
    expect(await dialog.findByText(REFUSED)).toBeVisible();
    expect(dialog.queryByText(TOO_LONG)).toBeNull();
    expect(screen.queryByText(t('common.errors.generic'))).toBeNull();
  });
});

describe('G-26 the sale note (Q572 a)', () => {
  async function openSale() {
    signInAs('sahib@shoomla.az');
    const view = renderApp(MODULE_PATHS.finance);
    await screen.findByText(t('finance.income.summaryTitle'));
    await view.user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
    const drawer: Scope = within(
      await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }),
    );
    const typePick = async (label: RegExp, query: string, option: RegExp) => {
      await view.user.type(drawer.getByRole('combobox', { name: label }), query);
      await view.user.click(await drawer.findByRole('option', { name: option }));
    };
    await typePick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await view.user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '10');
    await view.user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '2');
    await typePick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await typePick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    const note = drawer.getByRole('textbox', { name: startsWith(t('finance.expenseForm.note')) });
    const save = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
    await waitFor(() => expect(save).toBeEnabled());
    return { view, drawer, note, save };
  }

  test('201 letters: the field error and the save disabled; 200 letters save', async () => {
    const writes = countOf('POST', /\/v1\/finance\/sales$/);
    const { view, drawer, note, save } = await openSale();
    await paste(view, note, 's'.repeat(201));
    expect(drawer.getByText(TOO_LONG)).toBeVisible();
    expect(save).toBeDisabled();
    await paste(view, note, 's'.repeat(200));
    expect(drawer.queryByText(TOO_LONG)).toBeNull();
    await waitFor(() => expect(save).toBeEnabled());
    await view.user.click(save);
    await waitFor(() => expect(writes()).toBe(1));
  });

  test('a 422 on `note` names the field, no generic toast (G-50: no length text for a short note)', async () => {
    server.use(http.post(`${v1}/finance/sales`, () => refuseField('note'), { once: true }));
    const { view, drawer, note, save } = await openSale();
    await paste(view, note, 'qeyd');
    await view.user.click(save);
    expect(await drawer.findByText(REFUSED)).toBeVisible();
    expect(drawer.queryByText(TOO_LONG)).toBeNull();
    expect(screen.queryByText(t('common.errors.generic'))).toBeNull();
  });
});
