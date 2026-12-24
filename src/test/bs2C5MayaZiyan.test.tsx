// Backend sync, slice C5 (docs/backend/sync-2026-12/c5.md): cost price, write-offs and inter-farm debts on the finished
// backend's answers. A «blind» reader is a role whose money switch is off: the backend leaves the money keys out.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { roleMatrixOf } from '@/mocks/roles';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MUHASIB = 'muhasib@shoomla.az';
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');
const RETRY = () => screen.queryByRole('button', { name: t('common.actions.retry') });
const MONEY = /\d ₼(?!\/)/;

function blindAccountant() {
  const row = roleMatrixOf('f1').find((item) => item.role === 'ACCOUNTANT')!;
  row.modules.finance = 'FULL';
  row.toggles = row.toggles.map((item) =>
    item.key === 'SEE_MONEY' ? { ...item, on: false } : item,
  );
}
function sent(method: string, path: RegExp) {
  const calls: { url: URL; body: Promise<unknown> }[] = [];
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url);
    if (request.method === method && path.test(url.pathname))
      calls.push({ url, body: method === 'GET' ? Promise.resolve(null) : request.clone().json() });
  });
  return calls;
}
afterEach(() => server.events.removeAllListeners('request:start'));
const refuse = (path: string, status: number, method: 'get' | 'post' = 'get') =>
  server.use(
    http[method](`${v1}${path}`, () =>
      HttpResponse.json(
        { error: { code: status < 500 ? 'VALIDATION' : 'INTERNAL', message: 'x', requestId: 'r' } },
        { status },
      ),
    ),
  );
function open(tab: string, email = SAHIB) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  return renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
}
const main = () => plain(document.querySelector('main')?.textContent);

const KVARTAL = 'Alma bağı · Kvartal 1';
async function openForecast(email = SAHIB) {
  const view = open('cost-price', email);
  await view.user.click(
    await screen.findByRole('button', { name: new RegExp(`^${t('finance.maya.forecast')}`) }),
  );
  const tons = await screen.findByRole('textbox', {
    name: t('finance.maya.fc.tons', { parcel: KVARTAL }),
  });
  const price = screen.getByRole('textbox', {
    name: t('finance.maya.fc.price', { parcel: KVARTAL }),
  });
  const save = () =>
    view.user.click(screen.getByRole('button', { name: t('finance.maya.fc.save') }));
  return { ...view, tons, price, save };
}

describe('fix 1: a loss value is written on the row’s own farm', () => {
  test('the body names the farm, and an amount over the backend’s maximum is not sent', async () => {
    const puts = sent('PUT', /\/write-offs\/[^/]+\/value$/);
    const { user } = open('write-offs');
    await user.click((await screen.findAllByText(t('finance.writeOffs.addValue')))[0]!);
    const dialog = within(await screen.findByRole('dialog'));
    const save = dialog.getByRole('button', { name: t('finance.writeOffs.save') });
    await user.type(dialog.getByRole('textbox'), '1000000001');
    expect(save).toBeDisabled();
    await user.clear(dialog.getByRole('textbox'));
    await user.type(dialog.getByRole('textbox'), '45,5');
    await user.click(save);
    expect(await screen.findByText(t('finance.writeOffs.valueSaved'))).toBeVisible();
    expect(await puts[0]?.body).toEqual({ farmId: 'f1', source: 'TREE_LOSS', value: 4_550 });
  });
});

describe('fix 2: a forecast write never touches a price the writer cannot see', () => {
  beforeEach(() => void db.mayaForecasts.set('f1k1', { expectedGram: 10_000_000, price: 50 }));

  test('a blind writer changes the tons: only they are sent, the price stays, saved is not «failed»', async () => {
    blindAccountant();
    const puts = sent('PUT', /\/maya\/forecast$/);
    const { user, tons, price, save } = await openForecast(MUHASIB);
    await waitFor(() => expect(tons).toHaveValue('10'));
    expect(price).toHaveValue('');
    expect(price).toHaveAttribute('title', t('finance.maya.fc.priceHidden'));
    await user.clear(tons);
    await user.type(tons, '12');
    expect(screen.queryByText(t('finance.maya.fc.needPrice'))).toBeNull();
    // A zero over a hidden price is no price either: nothing to send.
    await user.type(price, '0');
    await save();
    expect(await screen.findByText(t('finance.maya.fc.saved'))).toBeVisible();
    expect(await puts[0]?.body).toEqual({
      farmId: 'f1',
      seasonId: 'sz-f1-alma',
      parcelId: 'f1k1',
      expectedGram: 12_000_000,
    });
    expect(db.mayaForecasts.get('f1k1')).toEqual({ expectedGram: 12_000_000, price: 50 });
  });

  test('a visible price emptied by hand is cleared, the tons are not sent', async () => {
    const puts = sent('PUT', /\/maya\/forecast$/);
    const { user, price, save } = await openForecast();
    await waitFor(() => expect(price).toHaveValue('0,5'));
    await user.clear(price);
    await save();
    expect(await screen.findByText(t('finance.maya.fc.saved'))).toBeVisible();
    expect(await puts[0]?.body).toEqual({
      farmId: 'f1',
      seasonId: 'sz-f1-alma',
      parcelId: 'f1k1',
      expectedPrice: null,
    });
  });

  test('a failed forecast read is said and takes no write', async () => {
    refuse('/finance/maya/forecast', 422);
    const { tons, price } = await openForecast();
    expect(tons).toBeDisabled();
    expect(price).toBeDisabled();
    await waitFor(() => expect(RETRY()).toBeVisible());
  });
});

describe('fix 3: hidden money is «—», never a failed screen, 0 or «none»', () => {
  test('the maya tab: no error, no figure, no «satış yoxdur», the bars keep their names', async () => {
    blindAccountant();
    const { user } = open('cost-price', MUHASIB);
    const fruit = await screen.findByRole('button', { name: /^Alma.*sort/ });
    await user.click(fruit);
    await screen.findByText(t('finance.maya.explain.barsLabel'));
    await waitFor(() => expect(document.querySelectorAll('[aria-busy=true]')).toHaveLength(0));
    expect(RETRY()).toBeNull();
    expect(main()).not.toMatch(MONEY);
    expect(main()).not.toContain(t('finance.maya.noSale'));
    expect(main()).not.toContain('—%');
  });

  test('the write-offs: the count and trees show, a value is «—» and offers no write', async () => {
    db.writeOffValues.set('tree-ls-e2-1', 4_550);
    blindAccountant();
    const { user } = open('write-offs', MUHASIB);
    const line = (await screen.findAllByRole('button', { name: /— ətraflı$/ }))[0]!;
    expect(RETRY()).toBeNull();
    expect(screen.queryByText(t('finance.writeOffs.addValue'))).toBeNull();
    expect(screen.queryByText(t('finance.writeOffs.unpriced'))).toBeNull();
    expect(main()).not.toMatch(MONEY);
    await user.click(line);
    const card = within(await screen.findByRole('dialog'));
    expect(
      card.getByText(t('finance.writeOffs.detail.value')).nextElementSibling?.textContent,
    ).toBe('—');
  });

  test('the inter-farm section is «—» and is not asked', async () => {
    blindAccountant();
    const reads = sent('GET', /\/inter-farm$/);
    useFarmScopeStore.setState({ selection: 'f1' });
    const { user } = open('cash', MUHASIB);
    await user.click(
      await screen.findByRole('button', {
        name: new RegExp(`^${t('finance.balances.receivableInterFarm')}`),
      }),
    );
    const section = screen
      .getByRole('heading', { name: t('finance.interFarm.receivable.title') })
      .closest('section')!;
    expect(within(section).getByText('—')).toBeVisible();
    expect(reads).toHaveLength(0);
  });
});

describe('fix 4, 5: the write-off form', () => {
  async function openForm(email = SAHIB) {
    const view = open('write-offs', email);
    await view.user.click(
      await screen.findByRole('button', { name: t('finance.tabs.write-offs.action') }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.writeOffForm.title') }),
    );
    fireEvent.change(dialog.getByRole('combobox', { name: t('finance.writeOffForm.category') }), {
      target: { value: 'MATERIAL' },
    });
    return { ...view, dialog };
  }
  async function fill({ user, dialog }: Awaited<ReturnType<typeof openForm>>) {
    const box = dialog.getByRole('combobox', { name: /^Material/ });
    await user.click(box);
    await user.click((await within(box.parentElement!).findAllByRole('option'))[0]!);
    await user.type(dialog.getByRole('textbox', { name: /^Miqdar/ }), '1');
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'sel apardı');
    return dialog.getByRole('button', { name: t('finance.writeOffForm.save') });
  }

  test.each([
    [422, false],
    [500, true],
  ])('a preview answered %i: the save is open %s', async (status, isOpen) => {
    refuse('/finance/write-offs/preview', status, 'post');
    const form = await openForm();
    const previews = sent('POST', /\/write-offs\/preview$/);
    const save = await fill(form);
    await waitFor(() => expect(previews.length).toBeGreaterThan(0));
    if (isOpen) await waitFor(() => expect(save).toBeEnabled());
    else {
      expect(await form.dialog.findByText(t('common.errors.generic'))).toBeVisible();
      expect(save).toBeDisabled();
    }
  });

  test('the Mühasib has no Materials write: no store material, and the form says why', async () => {
    const { dialog } = await openForm(MUHASIB);
    expect(
      dialog.getByText(
        t('finance.writeOffForm.stockNoRight', { term: 'kvartal', Term: 'Kvartal' }),
      ),
    ).toBeVisible();
    const box = dialog.getByRole('combobox', { name: /^Material/ });
    expect(within(box.parentElement!).queryAllByRole('option')).toHaveLength(0);
  });

  test('the texts stop at the backend’s limits', async () => {
    const { user, dialog } = await openForm();
    // Store material has no description; every other loss has.
    await user.selectOptions(
      dialog.getByRole('combobox', { name: t('finance.writeOffForm.category') }),
      'OTHER',
    );
    expect(dialog.getByRole('textbox', { name: /^Nə zərər gördü/ })).toHaveAttribute(
      'maxlength',
      '500',
    );
    expect(dialog.getByRole('textbox', { name: /^Səbəb/ })).toHaveAttribute('maxlength', '200');
  });
});

describe('fix 6-8, 10: the explanation', () => {
  const bar = (source: string, categoryId: string | null, amount: number) => ({
    source,
    categoryId,
    amount,
    sharePercent: 50,
  });
  test('the record count comes from `meta.sum`; one letter searches nothing', async () => {
    const reads = sent('GET', /\/maya\/(explain|categories)$/);
    const { user } = open('cost-price');
    const count = await screen.findByText(/^\d+ qeyd/);
    expect(count.textContent).not.toMatch(/^—/);
    const search = screen.getByRole('textbox', { name: t('finance.maya.explain.search') });
    await user.type(search, 'z');
    await new Promise((done) => setTimeout(done, 500));
    expect(reads.some((call) => call.url.searchParams.has('q'))).toBe(false);
    await user.type(search, 'z');
    await waitFor(() => expect(reads.at(-1)?.url.searchParams.get('q')).toBe('zz'));
  });

  test('one category from two sources is two bars, each with its own key', async () => {
    // Live: «Yanacaq» comes from a record (EVENT) and from the fuel moves (FUEL).
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    server.use(
      http.get(`${v1}/finance/maya/categories`, () =>
        HttpResponse.json({
          data: [bar('EVENT', 'fc-f1-fuel', 700), bar('FUEL', 'fc-f1-fuel', 300)],
          meta: { requestId: 'r' },
        }),
      ),
    );
    open('cost-price');
    await waitFor(() =>
      expect(screen.getAllByTitle(t('finance.maya.explain.barTitle'))).toHaveLength(2),
    );
    expect(errors.mock.calls.filter(([text]) => String(text).includes('same key'))).toEqual([]);
    errors.mockRestore();
  });

  test('a bar without a category is no filter', async () => {
    const reads = sent('GET', /\/maya\/explain$/);
    server.use(
      http.get(`${v1}/finance/maya/categories`, () =>
        HttpResponse.json({
          data: [bar('MATERIAL', null, 700)],
          meta: { requestId: 'r' },
        }),
      ),
    );
    const { user } = open('cost-price');
    const material = await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.maya.source.MATERIAL')}`),
    });
    expect(material).toBeDisabled();
    await user.click(material);
    expect(reads.some((call) => call.url.searchParams.has('categoryId'))).toBe(false);
  });
});

describe('fix 9: the overview fails out loud', () => {
  test('its error is shown with a retry, the cost prices stay', async () => {
    refuse('/finance/maya/overview', 422);
    open('cost-price');
    expect(await screen.findByRole('button', { name: /^Alma.*sort/ })).toBeVisible();
    await waitFor(() => expect(RETRY()).toBeVisible());
  });
});

describe('fix 8, 11: the write-off figures', () => {
  test('the cards and the month header are the totals under the filters; one letter is not sent', async () => {
    db.writeOffValues.set('tree-ls-e2-1', 4_550);
    const totals = sent('GET', /\/damage-journal\/totals$/);
    const { user } = open('write-offs');
    const tile = async (key: 'value' | 'records', picked = '') =>
      plain(
        (await screen.findByText(t(`finance.writeOffs.${key}`) + picked)).parentElement
          ?.textContent,
      );
    await waitFor(async () => expect(await tile('value')).toContain(plain(formatMoney(4_550))));
    expect(await tile('records')).toMatch(/\d/);
    const month = screen
      .getAllByRole('heading', { level: 3 })
      .map((item) => plain(item.parentElement?.textContent));
    expect(month.some((text) => /\d+ qeyd · \d+ ağac/.test(text))).toBe(true);
    await user.type(screen.getByRole('textbox', { name: t('finance.writeOffs.search') }), 'q');
    await new Promise((done) => setTimeout(done, 500));
    expect(totals.every((call) => !call.url.searchParams.has('q'))).toBe(true);
    await user.type(screen.getByRole('textbox', { name: t('finance.writeOffs.search') }), 'u');
    await waitFor(() => expect(totals.at(-1)?.url.searchParams.get('q')).toBe('qu'));
  });
});
