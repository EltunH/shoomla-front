// Phase OA slice OA7 (owner Q464 re-decided b, 2026-11-30; docs/inventory/drafts/oa-small-slices.md «OA7», rows S7-1 ..
// S7-16): the «Qayıtmır» tara line of the sale shows the backend's residual value from the sale preview
// (`residualValueQepik` per line, BR-08), «—» while there is none; the BW3a text stays as the explanation. The frontend
// computes nothing (Z-07 b).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { createSessionBridge } from '@/features/auth';
import { financeApi } from '@/features/finance/api/financeApi';
import { db } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const previewUrl = `${env.apiBaseUrl}/v1/finance/sales/preview`;
// The DOM matcher folds the no-break space of a money text into a plain one.
const valueLine = (amount: string) =>
  t('finance.incomeForm.taraResidualValue', { amount }).replaceAll(' ', ' ');
const explanation = () => t('finance.incomeForm.taraResidual');

async function openDrawer(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.finance);
  await screen.findByText(t('finance.income.summaryTitle'));
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.income.action') }));
  const drawer = within(await screen.findByRole('dialog', { name: t('finance.incomeForm.title') }));
  const counts = () =>
    drawer.queryAllByRole('spinbutton', { name: t('finance.incomeForm.taraQty') });
  const types = () => drawer.queryAllByRole('combobox', { name: t('finance.incomeForm.taraType') });
  const noReturn = (index = 0) =>
    view.user.click(
      drawer.getAllByRole('button', { name: t('finance.incomeForm.taraNoReturn') })[index]!,
    );
  await view.user.click(drawer.getByRole('switch', { name: t('finance.incomeForm.tara') }));
  await waitFor(() => expect(types()[0]).toHaveDisplayValue('Plastik yeşik'));
  return { ...view, drawer, counts, types, noReturn };
}
const setCount = (input: HTMLElement, value: string) =>
  fireEvent.change(input, { target: { value } });

/** A sale preview whose tara lines carry `residual(line index)`; the rest of the figures empty. */
function previewWith(residual: (index: number) => number | null | undefined) {
  server.use(
    http.post(previewUrl, async ({ request }) => {
      const body = (await request.json()) as {
        taraLines?: { typeId: string; quantityMilli: number }[];
      };
      return HttpResponse.json({
        data: {
          amount: 0,
          cashBalance: 0,
          stock: null,
          journal: null,
          lots: null,
          phi: null,
          tara: {
            types: [{ id: 'tt-f1-box', name: 'Plastik yeşik', unit: 'ədəd', inFarmMilli: 50_000 }],
            lines: (body.taraLines ?? []).map((_, index) => {
              const value = residual(index);
              return {
                balanceMilli: 50_000,
                isOver: false,
                hasPrice: true,
                ...(value === undefined ? {} : { residualValueQepik: value }),
              };
            }),
          },
          dueBeforeSale: false,
          dueLateDays: null,
          advanceOver: false,
        },
      });
    }),
  );
}

test('S7-1, S7-2: a «Qayıtmır» line shows the preview residual value and the BW3a text; it follows the count', async () => {
  const { drawer, counts, noReturn } = await openDrawer();
  await noReturn();
  setCount(counts()[0]!, '3');
  expect(await drawer.findByText(valueLine(formatMoney(900)))).toBeVisible();
  expect(drawer.getByText(explanation())).toBeVisible();
  setCount(counts()[0]!, '5');
  expect(await drawer.findByText(valueLine(formatMoney(1500)))).toBeVisible();
});

test('S7-3: a preview line without `residualValueQepik` (the backend today) shows «—»', async () => {
  previewWith(() => undefined);
  const { drawer, counts, noReturn } = await openDrawer();
  await noReturn();
  setCount(counts()[0]!, '3');
  expect(await drawer.findByText(valueLine('—'))).toBeVisible();
  expect(drawer.getByText(explanation())).toBeVisible();
});

test('S7-4: a failed preview shows «—» and the text; no figure from the frontend', async () => {
  const { drawer, counts, noReturn } = await openDrawer();
  server.use(
    http.post(previewUrl, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  await noReturn();
  setCount(counts()[0]!, '3');
  expect(await drawer.findByText(valueLine('—'))).toBeVisible();
  expect(drawer.getByText(explanation())).toBeVisible();
  expect(drawer.queryByText(valueLine(formatMoney(900)))).toBeNull();
});

// Gate BG5 G-31: the line must outlive the settled failure, not only the pending moment before it.
test('S7-4 (G-31): after the 500 has settled the «Qayıtmır» line still shows «—» and the text', async () => {
  const { drawer, counts, noReturn } = await openDrawer();
  let failed = 0;
  server.use(
    http.post(previewUrl, () => {
      failed += 1;
      return HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 });
    }),
  );
  await noReturn();
  setCount(counts()[0]!, '3');
  await waitFor(() => expect(failed).toBeGreaterThan(0));
  await new Promise((resolve) => setTimeout(resolve, 800));
  expect(drawer.getByText(valueLine('—'))).toBeVisible();
  expect(drawer.getByText(explanation())).toBeVisible();
});

test('S7-4 (G-31): a preview that answers 404 from the start (AN-96) still gives the types and the «—» line', async () => {
  server.use(
    http.post(previewUrl, () =>
      HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'no route' } }, { status: 404 }),
    ),
  );
  const { drawer, counts, noReturn } = await openDrawer();
  await noReturn();
  setCount(counts()[0]!, '3');
  expect(await drawer.findByText(valueLine('—'))).toBeVisible();
  expect(drawer.getByText(explanation())).toBeVisible();
});

test('S7-5, S7-6: the sent figure is shown as it is (1234 → 12,34 ₼; 0 → 0 ₼), never qty × price', async () => {
  let value = 1234;
  previewWith(() => value);
  const { drawer, counts, noReturn } = await openDrawer();
  await noReturn();
  setCount(counts()[0]!, '3');
  expect(await drawer.findByText(valueLine(formatMoney(1234)))).toBeVisible();
  expect(drawer.queryByText(valueLine(formatMoney(900)))).toBeNull();
  value = 0;
  setCount(counts()[0]!, '4');
  expect(await drawer.findByText(valueLine(formatMoney(0)))).toBeVisible();
});

test('S7-7, S7-8, S7-9: no count = no line; an unpriced type keeps «no price»; «Qayıdır» = no line', async () => {
  db.taraTypes = db.taraTypes.map((type) =>
    type.id === 'tt-f1-bim' ? { ...type, price: null } : type,
  );
  const { user, drawer, counts, types, noReturn } = await openDrawer();
  await noReturn();
  await new Promise((resolve) => setTimeout(resolve, 600));
  expect(drawer.queryByText(valueLine('—'))).toBeNull();
  expect(drawer.queryByText(explanation())).toBeNull();
  await user.selectOptions(types()[0]!, 'Bim');
  setCount(counts()[0]!, '2');
  expect(await drawer.findByText(t('finance.incomeForm.taraNoPrice'))).toBeVisible();
  expect(drawer.queryByText(/^Qalıq dəyəri:/)).toBeNull();
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.taraReturns') }));
  await waitFor(() => expect(drawer.queryByText(t('finance.incomeForm.taraNoPrice'))).toBeNull());
  expect(drawer.queryByText(/^Qalıq dəyəri:/)).toBeNull();
});

test('S7-10: two «Qayıtmır» lines show their own figures in line order', async () => {
  const { user, drawer, counts, types, noReturn } = await openDrawer();
  await noReturn();
  setCount(counts()[0]!, '2');
  await user.click(drawer.getByRole('button', { name: t('finance.incomeForm.taraAdd') }));
  await user.selectOptions(types()[1]!, 'Taxta palet');
  setCount(counts()[1]!, '1');
  await noReturn(1);
  expect(await drawer.findByText(valueLine(formatMoney(1500)))).toBeVisible();
  expect(drawer.getByText(valueLine(formatMoney(600)))).toBeVisible();
  expect(drawer.getAllByText(explanation())).toHaveLength(2);
});

test('S7-11: the sale body carries no residual key', async () => {
  const posts: string[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && /\/v1\/finance\/sales$/.test(new URL(request.url).pathname))
      void request
        .clone()
        .text()
        .then((text) => posts.push(text));
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  const { user, drawer, counts, noReturn } = await openDrawer();
  const pick = async (label: RegExp, query: string, option: RegExp) => {
    await user.type(drawer.getByRole('combobox', { name: label }), query);
    await user.click(await drawer.findByRole('option', { name: option }));
  };
  await pick(/^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
  await user.type(drawer.getByRole('textbox', { name: /^Miqdar/ }), '10');
  await user.type(drawer.getByRole('textbox', { name: /^Qiymət/ }), '2');
  await pick(/^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  await pick(/^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  await noReturn();
  setCount(counts()[0]!, '2');
  expect(await drawer.findByText(valueLine(formatMoney(600)))).toBeVisible();
  const save = drawer.getByRole('button', { name: t('finance.incomeForm.save') });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  await waitFor(() => expect(posts).toHaveLength(1));
  expect(posts[0]).toContain('"taraLines"');
  expect(posts[0]).not.toMatch(/residual/i);
});

test('S7-13: the Mühasib sees the same line', async () => {
  const { drawer, counts, noReturn } = await openDrawer('muhasib@shoomla.az');
  await noReturn();
  setCount(counts()[0]!, '3');
  expect(await drawer.findByText(valueLine(formatMoney(900)))).toBeVisible();
});

describe('S7-15: the mock sale preview sends the stand-in residual per line', () => {
  const sale = {
    farmId: 'f1',
    businessDate: '2026-10-20',
    payment: 'PAID' as const,
    varietyId: 'var-f1-fuji',
    quantityGram: 10_000,
    price: 200,
  };
  beforeEach(() => {
    signInAs('sahib@shoomla.az');
    configureApiAuth(createSessionBridge(() => undefined));
  });

  test('qty × catalogue price for a priced non-returning line, null otherwise', async () => {
    const lines = [
      { typeId: 'tt-f1-box', quantityMilli: 3000, returns: false },
      { typeId: 'tt-f1-box', quantityMilli: 1000, returns: true },
      { typeId: 'tt-f1-bim', quantityMilli: 2000, returns: false },
    ];
    const preview = await financeApi.incomePreview({ ...sale, taraLines: lines });
    expect(preview.tara?.lines.map((line) => line.residualValueQepik)).toEqual([900, null, 200]);
    db.taraTypes = db.taraTypes.map((type) =>
      type.id === 'tt-f1-bim' ? { ...type, price: null } : type,
    );
    const unpriced = await financeApi.incomePreview({ ...sale, taraLines: [lines[2]!] });
    expect(unpriced.tara?.lines[0]?.residualValueQepik).toBeNull();
  });
});
