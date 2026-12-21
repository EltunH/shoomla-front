import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { FARM_SETTINGS } from '@/mocks/fixtures';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 F2f (inventory docs/inventory/finance-term-expense-f2f.md, owner Q128 / Q149 a / Q157 a / Q159 a): the
// «Yeni məsrəf» and «Sərmayə» drawers name their own «Bağ» orchard's term with no case ending, also under «Bütün
// bağlar». Seed: Quba f1 base «Kvartal»; Şamaxı f2 «Parsel» (f2k1 / f2k2 «Üzüm bağı · 1-ci / 2-ci parsel», f2k3 /
// f2k4 «Alma bağı · 1-ci / 2-ci parsel», f2k4 20 rows; load GS-003 is Şamaxı's).
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) =>
  (text ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
type User = ReturnType<typeof renderApp>['user'];

async function openExpense(selection: string, farm?: string) {
  useFarmScopeStore.setState({ selection });
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await screen.findByRole('heading', { name: t('finance.expenses.allGroup') });
  await view.user.click(screen.getByRole('button', { name: t('finance.tabs.opex.action') }));
  const dialog = await screen.findByRole('dialog', { name: t('finance.expenseForm.title') });
  const drawer = within(dialog);
  if (farm)
    fireEvent.change(drawer.getByRole('combobox', { name: /^Bağ/ }), { target: { value: farm } });
  return { ...view, dialog, drawer };
}
/** Search picker: focus opens the list, a click on the option picks. */
async function pick(user: User, combobox: HTMLElement, option: string | RegExp) {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
}
async function optionsOf(user: User, combobox: HTMLElement) {
  await user.click(combobox);
  const list = await within(combobox.parentElement!).findAllByRole('option');
  const names = list.map((item) => plain(item.textContent));
  await user.keyboard('{Escape}');
  return names;
}
const subtitle = (dialog: HTMLElement) =>
  plain(document.getElementById(dialog.getAttribute('aria-describedby') ?? '')?.textContent);

test('Quba (base): I-1 .. I-3 read «Kvartal» with no case ending', async () => {
  const { user, dialog, drawer } = await openExpense('f1');
  expect(subtitle(dialog)).toBe(
    'Kvartal bölgüsü maya dəyərinə gedir; «veriləcək» təchizatçı borcu yaradır',
  );
  await user.click(drawer.getByRole('button', { name: 'Kvartal üzrə bölgü' }));
  // LT5 (owner 2026-12-20): the scope rule sits in the «i» beside «{scope}».
  await user.click(
    within(drawer.getByText(t('finance.expenseForm.scope'))).getByRole('button', {
      name: t('common.explain'),
    }),
  );
  expect(
    await screen.findByText(
      'Kvartal üzrə yazılan xərc sort mayasına gedir; kommunal, aylıq işçi kimi ümumi xərclər bağ səviyyəsində qalır.',
    ),
  ).toBeInTheDocument();
  await user.keyboard('{Escape}');
});

test('Quba screen, «Bağ» = Şamaxı: I-1 .. I-7, I-10, I-15, I-16, I-18 name «parsel», no «kvartal» word', async () => {
  const { user, dialog, drawer } = await openExpense('f1', 'f2');
  await waitFor(() =>
    expect(subtitle(dialog)).toBe(
      'Parsel bölgüsü maya dəyərinə gedir; «veriləcək» təchizatçı borcu yaradır',
    ),
  );
  await user.click(drawer.getByRole('button', { name: 'Parsel üzrə bölgü' }));
  // LT5 (owner 2026-12-20): the scope rule sits in the «i» beside «{scope}».
  await user.click(
    within(drawer.getByText(t('finance.expenseForm.scope'))).getByRole('button', {
      name: t('common.explain'),
    }),
  );
  expect(
    await screen.findByText(
      'Parsel üzrə yazılan xərc sort mayasına gedir; kommunal, aylıq işçi kimi ümumi xərclər bağ səviyyəsində qalır.',
    ),
  ).toBeInTheDocument();
  await user.keyboard('{Escape}');
  const box = drawer.getByRole('combobox', { name: 'Parsel — sətir 1' });
  expect(box).toHaveAttribute('placeholder', 'parsel axtar…');
  await waitFor(async () =>
    expect(await optionsOf(user, box)).toEqual([
      'Alma bağı — Parsel: hamısı (2)',
      'Alma bağı · 1-ci parsel',
      'Alma bağı · 2-ci parsel',
      'Şamaxı Bağı — Parsel: hamısı (4)',
      'Üzüm bağı — Parsel: hamısı (2)',
      'Üzüm bağı · 1-ci parsel',
      'Üzüm bağı · 2-ci parsel',
    ]),
  );
  await user.type(box, 'zzzz');
  expect(await within(box.parentElement!).findByText('Uyğun parsel tapılmadı.')).toBeVisible();
  await user.clear(box);
  await pick(user, box, 'Şamaxı Bağı — Parsel: hamısı (4)');
  expect(
    drawer.getByText('Qrupdakı hər parsel üzrə — sonradan sortlara yığım çəkisi ilə bölünəcək'),
  ).toBeVisible();
  expect(drawer.getByRole('button', { name: '+ Parsel əlavə et' })).toBeVisible();
  expect(dialog.textContent).not.toMatch(/kvartal/i);
});

test('Şamaxı f2k4 (20 rows): rows «1-999» read «… parsel üzrə cərgə sayını keçməməlidir» (I-8)', async () => {
  const { user, drawer } = await openExpense('f2');
  await user.click(drawer.getByRole('button', { name: 'Parsel üzrə bölgü' }));
  await pick(
    user,
    drawer.getByRole('combobox', { name: 'Parsel — sətir 1' }),
    'Alma bağı · 2-ci parsel',
  );
  await user.type(
    drawer.getByRole('textbox', { name: t('finance.expenseForm.lineAmount', { n: 1 }) }),
    '300',
  );
  await user.type(
    drawer.getByRole('textbox', { name: t('finance.expenseForm.lineRows', { n: 1 }) }),
    '1-999',
  );
  expect(
    await drawer.findByText(
      'Cərgə intervalı xətalıdır — «5» və ya «1-15» formatında olmalı, parsel üzrə cərgə sayını keçməməlidir.',
    ),
  ).toBeVisible();
});

test('a 422 on `lines` names «Parsel» in the callout (I-11)', async () => {
  const { user, drawer } = await openExpense('f2');
  await user.click(drawer.getByRole('button', { name: 'Parsel üzrə bölgü' }));
  await pick(
    user,
    drawer.getByRole('combobox', { name: 'Parsel — sətir 1' }),
    'Alma bağı · 2-ci parsel',
  );
  await user.type(
    drawer.getByRole('textbox', { name: t('finance.expenseForm.lineAmount', { n: 1 }) }),
    '300',
  );
  await user.click(drawer.getByRole('button', { name: t('finance.expenseForm.pay.RETRO') }));
  const save = drawer.getByRole('button', { name: t('finance.expenseForm.save') });
  await waitFor(() => expect(save).toBeEnabled());
  server.use(
    http.post('*/v1/finance/events', () =>
      HttpResponse.json(
        { error: { code: 'VALIDATION', message: 'x', details: { field: 'lines' } } },
        { status: 422 },
      ),
    ),
  );
  await user.click(save);
  expect(
    await drawer.findByText(
      'Parsel sətirləri xətalıdır — hər sətirdə parsel, məbləğ və cərgə xanalarını yoxlayın.',
    ),
  ).toBeVisible();
});

test('free text «Sahə Lotu» on Quba: I-9 «bütün sahə lotu üzrə» and the lot hint I-13', async () => {
  vi.useFakeTimers({ now: new Date('2026-10-30T09:00:00Z'), toFake: ['Date'] });
  onTestFinished(() => void vi.useRealTimers());
  const before = FARM_SETTINGS.f1!.terminologyL2;
  FARM_SETTINGS.f1!.terminologyL2 = 'Sahə Lotu';
  onTestFinished(() => {
    FARM_SETTINGS.f1!.terminologyL2 = before;
  });
  const { user, drawer } = await openExpense('f1');
  await user.click(await drawer.findByRole('button', { name: 'Sahə Lotu üzrə bölgü' }));
  const line = drawer.getByRole('combobox', { name: 'Sahə Lotu — sətir 1' });
  expect(line).toHaveAttribute('placeholder', 'sahə lotu axtar…');
  await pick(user, line, /^Alma bağı · 2-ci/);
  await user.type(
    drawer.getByRole('textbox', { name: t('finance.expenseForm.lineAmount', { n: 1 }) }),
    '300',
  );
  await pick(
    user,
    drawer.getByRole('combobox', { name: t('finance.expenseForm.lineVariety', { n: 1 }) }),
    'Gala',
  );
  // Gala is planted on rows 45-60 only: the backend names the rows without it (R-05).
  await user.type(
    drawer.getByRole('textbox', { name: t('finance.expenseForm.lineRows', { n: 1 }) }),
    '40-46',
  );
  expect(
    await drawer.findByText(
      '«Gala» bu cərgələrdə yoxdur: 40, 41, 42, 43, 44 — sort ilə cərgə uyğun gəlmir. Cərgə xanasını boş saxlasanız hədəf bütün sahə lotu üzrə həmin sorta düşər.',
    ),
  ).toBeVisible();
  // I-13: a lot linked from the drawer.
  await user.selectOptions(
    await drawer.findByRole('combobox', {
      name: (name) => name.startsWith(t('finance.expenseForm.lotEntry')),
    }),
    'lot-002',
  );
  await user.type(
    drawer.getByRole('textbox', {
      name: (name) => name.startsWith(t('finance.expenseForm.amount')),
    }),
    '100',
  );
  expect(
    await drawer.findByText(
      /; ona görə sahə lotu bölgüsü də yoxdur\. Lot satılanda maya satışa keçir\./,
    ),
  ).toBeVisible();
});

test('the Şamaxı load GS-003 «+ Xərc əlavə et»: the shipment hint «… ona görə parsel bölgüsü də yoxdur» (I-12)', async () => {
  // The load's own orchard: «+ Xərc əlavə et» is a write, «Bütün bağlar» is view only (OQ-2 c, BW7).
  useFarmScopeStore.setState({ selection: 'f2' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=shipments`);
  await user.click(
    await screen.findByRole('button', { name: t('finance.shipments.openOf', { docNo: 'GS-003' }) }),
  );
  const card = within(await screen.findByRole('dialog', { name: /^GS-003 · / }));
  await user.click(await card.findByRole('button', { name: t('finance.shipments.card.addCost') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('finance.expenseForm.title') }),
  );
  expect(
    await drawer.findByText(/\(ikiqat sayılmır; ona görə parsel bölgüsü də yoxdur\)/),
  ).toBeVisible();
});

describe('Sərmayə drawer (I-14 .. I-18)', () => {
  async function openCapex(selection: string) {
    useFarmScopeStore.setState({ selection });
    signInAs('sahib@shoomla.az');
    const view = renderApp(`${MODULE_PATHS.finance}?tab=capex`);
    await screen.findByText(t('finance.capex.title'));
    await view.user.click(screen.getByRole('button', { name: t('finance.tabs.capex.action') }));
    const drawer = within(
      await screen.findByRole('dialog', { name: t('finance.capexForm.title') }),
    );
    return { ...view, drawer };
  }

  test('Quba screen, «Bağ» = Şamaxı: placeholder, options «Parsel: hamısı» and «… parsel», note «4 parsel»', async () => {
    const { user, drawer } = await openCapex('f1');
    fireEvent.change(drawer.getByRole('combobox', { name: /^Bağ/ }), { target: { value: 'f2' } });
    const object = drawer.getByRole('combobox', { name: /^Obyekt/ });
    await waitFor(() => expect(object).toHaveAttribute('placeholder', 'obyekt/parsel axtar…'));
    const names = await optionsOf(user, object);
    expect(names).toEqual(
      expect.arrayContaining([
        'Şamaxı Bağı — Parsel: hamısı (4)',
        'Üzüm bağı — Parsel: hamısı (2)',
        'Üzüm bağı · 1-ci parsel',
        'Alma bağı · 2-ci parsel',
      ]),
    );
    expect(names.join(' ')).not.toMatch(/kvartal/i);
    expect(drawer.getByPlaceholderText('məs. 3 270 ağac, damla xətti 4 parsel')).toBeVisible();
  });

  // «Bütün bağlar» opens no drawer since BW7 (OQ-2 c): the drawer's own «Bağ» term is checked the other way round.
  test('Şamaxı screen, «Bağ» = Quba: the drawer takes Quba’s «Kvartal»', async () => {
    const { user, drawer } = await openCapex('f2');
    fireEvent.change(drawer.getByRole('combobox', { name: /^Bağ/ }), { target: { value: 'f1' } });
    const object = drawer.getByRole('combobox', { name: /^Obyekt/ });
    await waitFor(() => expect(object).toHaveAttribute('placeholder', 'obyekt/kvartal axtar…'));
    expect((await optionsOf(user, object)).join(' ')).not.toMatch(/parsel/i);
  });
});

// I-19 was «Bütün bağlar», «Bağ» = Şamaxı; that drawer no longer opens there (OQ-2 c, BW7): the screen's orchard and
// the drawer's differ the other way round instead.
test('Şamaxı screen, expense «Bağ» = Quba: «Kvartal» (I-19)', async () => {
  const { dialog, drawer } = await openExpense('f2', 'f1');
  await waitFor(() =>
    expect(subtitle(dialog)).toBe(
      'Kvartal bölgüsü maya dəyərinə gedir; «veriləcək» təchizatçı borcu yaradır',
    ),
  );
  expect(drawer.getByRole('button', { name: 'Kvartal üzrə bölgü' })).toBeVisible();
});

test('en locale: the Şamaxı drawer takes the term as typed (I-20)', async () => {
  await i18n.changeLanguage('en');
  try {
    const { user, drawer } = await openExpense('f2');
    await user.click(await drawer.findByRole('button', { name: 'Split by Parsel' }));
    const box = drawer.getByRole('combobox', { name: 'Parsel — line 1' });
    expect(box).toHaveAttribute('placeholder', 'search Parsel…');
    await waitFor(async () =>
      expect(await optionsOf(user, box)).toContain('Şamaxı Bağı — Parsel: all (4)'),
    );
    expect(drawer.getByRole('button', { name: '+ Add Parsel' })).toBeVisible();
  } finally {
    await i18n.changeLanguage('az');
  }
});
