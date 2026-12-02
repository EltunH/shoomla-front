// Gate BG6 G-28 (bw8j-finance-exports.md J-BG6-4): a void refused with 409 OVERDRAFT keeps its «pulu artıq xərclənib»
// text when the answer carries no `details.balance` (openapi defines no `details` for it; BR-87): the text without
// the figure, the dialog kept, no generic toast. With the figure the text names it (J4-19, unchanged).
import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const overdraft = (details?: object) =>
  HttpResponse.json(
    { error: { code: 'OVERDRAFT', message: 'o', requestId: 'r', ...(details ? { details } : {}) } },
    { status: 409 },
  );

async function voidFirst(path: string, name: RegExp) {
  signInAs('sahib@shoomla.az');
  const view = renderApp(path);
  const [button] = await screen.findAllByRole('button', { name });
  await view.user.click(button!);
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
  );
  await view.user.type(
    dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
    'səhv yazılıb',
  );
  await view.user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
  return dialog;
}

test('a sale void without `details.balance`: the text without the figure', async () => {
  server.use(http.post(`${v1}/finance/events/:id/cancel`, () => overdraft(), { once: true }));
  const dialog = await voidFirst(MODULE_PATHS.finance, /^GS-\d+ — ləğv et$/);
  expect(
    await dialog.findByText(t('finance.voidExpense.spentNoFigure', { farm: 'Quba Bağı' }), {
      exact: false,
    }),
  ).toBeVisible();
  expect(screen.queryByText(t('common.errors.generic'))).toBeNull();
  expect(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') })).toBeDisabled();
});

test('a kassa operation void without `details.balance`: the text without the figure', async () => {
  server.use(http.post(`${v1}/cash-operations/:id/cancel`, () => overdraft(), { once: true }));
  const dialog = await voidFirst(
    `${MODULE_PATHS.finance}?tab=cash`,
    /^KS-\d+ əməliyyatını ləğv et$/,
  );
  expect(
    await dialog.findByText(t('finance.voidPayment.spentOpNoFigure', { farm: 'Quba Bağı' }), {
      exact: false,
    }),
  ).toBeVisible();
  expect(screen.queryByText(t('common.errors.generic'))).toBeNull();
});
