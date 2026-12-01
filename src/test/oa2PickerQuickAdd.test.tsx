// Slice OA2 (docs/inventory/drafts/oa2-picker-quick-add.md O-1 .. O-16). Owner Q462 b: a picker's quick add
// «+ «X» — yeni … kimi əlavə et» shows for every name that is not equal to an option under the backend name key (case
// and İ/I/ı only; «ə» and «e» are two letters, Z-18 / Q451 b, vault 3.10-registry.md:95), and a name that only looks
// like an option (equal under the prototype search fold P:7660) gets the registry forms' amber «Oxşar ad var» note
// (BW1). Owner Q436 a: the quick party add answers a used name like the full form (AU-R2, `useQuickParty`).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { db } from '@/mocks/db';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);

async function openPicker(tab: 'income' | 'opex', label: RegExp) {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=${tab}`);
  const title = tab === 'income' ? 'finance.incomeForm.title' : 'finance.expenseForm.title';
  await view.user.click(
    await screen.findByRole('button', { name: t(`finance.tabs.${tab}.action`) }),
  );
  const drawer = within(await screen.findByRole('dialog', { name: t(title) }));
  const picker = await drawer.findByRole('combobox', { name: label });
  await view.user.click(picker);
  return { ...view, drawer, picker };
}
const openCustomer = () => openPicker('income', /^Müştəri/);
const openCategory = () => openPicker('opex', /^Kateqoriya/);

const quickCustomer = (name: string) => t('finance.incomeForm.quickCustomer', { name });
const quickCategory = (name: string) => t('finance.expenseForm.quickCategory', { name });
const similar = (name: string) => t('registry.catalog.similarName', { names: `«${name}»` });
const anyQuickRow = () => screen.queryByRole('button', { name: /kimi əlavə et$/ });

describe('Q462 b: the quick add follows the backend name key', () => {
  test('O-1: «Aaf Meyvə MMC» (exact) → listed, no quick add, no note', async () => {
    const { user, picker } = await openCustomer();
    await user.type(picker, 'Aaf Meyvə MMC');
    expect(await screen.findByRole('option', { name: 'Aaf Meyvə MMC' })).toBeInTheDocument();
    expect(anyQuickRow()).toBeNull();
    expect(screen.queryByText(/^Oxşar ad var/)).toBeNull();
  });

  test('O-2 / O-3: case only and İ/I/ı only → no quick add, no note', async () => {
    const { user, picker } = await openCustomer();
    await user.type(picker, 'aaf meyvə mmc');
    expect(await screen.findByRole('option', { name: 'Aaf Meyvə MMC' })).toBeInTheDocument();
    expect(anyQuickRow()).toBeNull();
    await user.clear(picker);
    await user.type(picker, 'BAKI MARKETLƏRI ASC');
    expect(await screen.findByRole('option', { name: 'Bakı Marketləri ASC' })).toBeInTheDocument();
    expect(anyQuickRow()).toBeNull();
    expect(screen.queryByText(/^Oxşar ad var/)).toBeNull();
  });

  test('O-4 / O-5: «Aaf Meyve MMC» (ə/e) → the note and the quick add; a click creates and picks the new customer', async () => {
    const posts = recordRequests('POST', /\/v1\/parties$/);
    const { user, picker } = await openCustomer();
    await user.type(picker, 'Aaf Meyve MMC');
    expect(await screen.findByRole('option', { name: 'Aaf Meyvə MMC' })).toBeInTheDocument();
    expect(screen.getByText(similar('Aaf Meyvə MMC'))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: quickCustomer('Aaf Meyve MMC') }));
    await waitFor(() => expect(picker).toHaveValue('Aaf Meyve MMC'));
    expect(posts).toHaveLength(1);
    expect(db.parties.filter((party) => party.name === 'Aaf Meyve MMC')).toMatchObject([
      { type: 'CUSTOMER', farmId: 'f1' },
    ]);
    expect(screen.queryByText(t('common.errors.generic'))).toBeNull();
  });

  test('O-17 (gate BG1b G-45): the note follows the backend similar key: two spaces, a dot, a hyphen and ə/e', async () => {
    const { user, picker } = await openCustomer();
    for (const typed of ['aaf meyvə  mmc', 'Aaf Meyvə MMC.', 'Bakı Marketleri-ASC']) {
      await user.clear(picker);
      await user.type(picker, typed);
      const shown = typed.startsWith('Bak') ? 'Bakı Marketləri ASC' : 'Aaf Meyvə MMC';
      expect({ typed, note: screen.queryByText(similar(shown)) !== null }).toEqual({
        typed,
        note: true,
      });
    }
  });

  test('O-6: Məsrəf category «Temir» («Təmir» exists) → the note and the quick add; a click creates and picks it', async () => {
    const posts = recordRequests('POST', /\/v1\/fin-categories$/);
    const { user, picker } = await openCategory();
    await user.type(picker, 'Temir');
    expect(await screen.findByText(similar('Təmir'))).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: quickCategory('Temir') }));
    // Gate BG1a G-23 (Q265 a): the quick add of a look-alike asks «Mövcudu seç» / «Yenisini yaz» first.
    expect(posts).toHaveLength(0);
    await user.click(await screen.findByRole('button', { name: 'Yenisini yaz' }));
    await waitFor(() => expect(picker).toHaveValue('Temir'));
    expect(posts).toHaveLength(1);
  });

  test('O-7 / O-8: trailing spaces are trimmed (no add on the exact name; the row and the POST carry the trimmed name)', async () => {
    const bodies: unknown[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/v1/parties')) {
        void request
          .clone()
          .json()
          .then((body) => bodies.push(body));
      }
    });
    const { user, picker } = await openCustomer();
    await user.type(picker, 'Aaf Meyvə MMC   ');
    expect(await screen.findByRole('option', { name: 'Aaf Meyvə MMC' })).toBeInTheDocument();
    expect(anyQuickRow()).toBeNull();
    await user.clear(picker);
    await user.type(picker, 'Aaf Meyve MMC  ');
    await user.click(await screen.findByRole('button', { name: quickCustomer('Aaf Meyve MMC') }));
    await waitFor(() => expect(bodies).toMatchObject([{ name: 'Aaf Meyve MMC' }]));
    server.events.removeAllListeners('request:start');
  });

  test('O-9: an empty field and 1 character → the full-form row, no quick add, no note', async () => {
    const { user, picker } = await openCustomer();
    expect(
      screen.getByRole('button', { name: t('finance.incomeForm.addCustomer') }),
    ).toBeInTheDocument();
    await user.type(picker, 'A');
    expect(
      screen.getByRole('button', { name: t('finance.incomeForm.addCustomer') }),
    ).toBeInTheDocument();
    expect(anyQuickRow()).toBeNull();
    expect(screen.queryByText(/^Oxşar ad var/)).toBeNull();
  });

  test('O-10: the search keeps the prototype fold: «meyve» lists «Aaf Meyvə MMC»', async () => {
    const { user, picker } = await openCustomer();
    await user.type(picker, 'meyve');
    expect(await screen.findByRole('option', { name: 'Aaf Meyvə MMC' })).toBeInTheDocument();
  });

  test('O-14: Escape closes the list, the note and the quick add; nothing is written', async () => {
    const posts = recordRequests('POST', /\/v1\/parties$/);
    const { user, picker } = await openCustomer();
    await user.type(picker, 'Aaf Meyve MMC');
    expect(await screen.findByText(similar('Aaf Meyvə MMC'))).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByText(similar('Aaf Meyvə MMC'))).toBeNull();
    expect(screen.queryByRole('button', { name: quickCustomer('Aaf Meyve MMC') })).toBeNull();
    expect(posts).toHaveLength(0);
  });

  test('O-15: a double click on the quick add sends one POST', async () => {
    const posts = recordRequests('POST', /\/v1\/parties$/);
    const { user, picker } = await openCustomer();
    await user.type(picker, 'Aaf Meyve MMC');
    const row = await screen.findByRole('button', { name: quickCustomer('Aaf Meyve MMC') });
    fireEvent.click(row);
    fireEvent.click(row);
    await waitFor(() => expect(picker).toHaveValue('Aaf Meyve MMC'));
    expect(posts).toHaveLength(1);
  });

  test('O-16: clearing the typed name takes the note away', async () => {
    const { user, picker } = await openCustomer();
    await user.type(picker, 'Aaf Meyve MMC');
    expect(await screen.findByText(similar('Aaf Meyvə MMC'))).toBeInTheDocument();
    await user.clear(picker);
    expect(screen.queryByText(/^Oxşar ad var/)).toBeNull();
  });
});

describe('Q436 a: a used name in the quick party add answers like the full form', () => {
  test('O-11: «agrokimya mmc» (a supplier) in the customer picker → the clash toast, nothing picked', async () => {
    const posts = recordRequests('POST', /\/v1\/parties$/);
    const { user, picker } = await openCustomer();
    await user.type(picker, 'agrokimya mmc');
    await user.click(await screen.findByRole('button', { name: quickCustomer('agrokimya mmc') }));
    expect(
      await screen.findByText(
        t('registry.form.clash', {
          name: 'AgroKimya MMC',
          type: t('registry.form.typeLower.SUPPLIER'),
          typed: 'agrokimya mmc',
          own: t('registry.form.typeLower.CUSTOMER'),
        }),
      ),
    ).toBeInTheDocument();
    expect(picker).toHaveValue('');
    expect(posts).toHaveLength(1);
  });

  test('O-13: a failed POST (500) → the generic toast, nothing picked', async () => {
    server.use(http.post(`${env.apiBaseUrl}/v1/parties`, () => apiError(500, 'INTERNAL', 'boom')));
    const { user, picker } = await openCustomer();
    await user.type(picker, 'Aaf Meyve MMC');
    await user.click(await screen.findByRole('button', { name: quickCustomer('Aaf Meyve MMC') }));
    expect(await screen.findByText(t('common.errors.generic'))).toBeInTheDocument();
    expect(picker).toHaveValue('');
  });
});

// OA2b (owner Q436 a, «one rule for both adds»): the Alış drawer's own quick supplier answers a used name like the
// full party form and `useQuickParty` (AN-278 `details.existing`).
async function openPurchaseSupplier() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.materials);
  await view.user.click(await screen.findByRole('button', { name: t('materials.purchase') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('materials.purchaseForm.title') }),
  );
  const picker = await drawer.findByRole('combobox', {
    name: new RegExp(`^${t('materials.purchaseForm.supplier')}`),
  });
  return { ...view, drawer, picker };
}
async function quickSupplierAdd(name: string) {
  const view = await openPurchaseSupplier();
  await view.user.click(view.picker);
  await view.user.type(view.picker, name);
  await view.user.click(
    await screen.findByRole('button', {
      name: t('materials.purchaseForm.quickSupplier', { name }),
    }),
  );
  return view;
}

describe('OA2b: the Alış quick supplier on a used name (Q436 a)', () => {
  test('P-1: «Aaf Meyvə MMC» (a customer) → the clash text, nothing picked or written', async () => {
    const { picker } = await quickSupplierAdd('Aaf Meyvə MMC');
    expect(
      await screen.findByText(
        t('registry.form.clash', {
          name: 'Aaf Meyvə MMC',
          type: t('registry.form.typeLower.CUSTOMER'),
          typed: 'Aaf Meyvə MMC',
          own: t('registry.form.typeLower.SUPPLIER'),
        }),
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(t('common.errors.generic'))).toBeNull();
    expect(picker).toHaveValue('');
    expect(db.parties.filter((party) => party.name === 'Aaf Meyvə MMC')).toHaveLength(1);
  });

  test('P-2: a switched-off supplier «Box Pak MMC» → the «söndürülüb» text, nothing picked', async () => {
    const party = db.parties.find((item) => item.id === 'pty-s-03');
    if (!party) throw new Error('No seed supplier pty-s-03');
    party.active = false;
    const { picker } = await quickSupplierAdd('Box Pak MMC');
    expect(
      await screen.findByText(t('registry.form.switchedOff', { name: 'Box Pak MMC' })),
    ).toBeInTheDocument();
    expect(picker).toHaveValue('');
  });

  test('P-3: a supplier another writer added after the picker loaded → picked with «mövcud tərəf seçildi»', async () => {
    const view = await openPurchaseSupplier();
    const base = db.parties.find((item) => item.id === 'pty-s-01');
    db.parties = [...db.parties, { ...base!, id: 'pty-oa2b-late', name: 'OA2b Gec Satıcı' }];
    await view.user.click(view.picker);
    await view.user.type(view.picker, 'OA2b Gec Satıcı');
    await view.user.click(
      await screen.findByRole('button', {
        name: t('materials.purchaseForm.quickSupplier', { name: 'OA2b Gec Satıcı' }),
      }),
    );
    expect(
      await screen.findByText(
        t('registry.form.quickDuplicateSelected', { name: 'OA2b Gec Satıcı' }),
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(view.picker).toHaveValue('OA2b Gec Satıcı'));
    expect(db.parties.filter((item) => item.name === 'OA2b Gec Satıcı')).toHaveLength(1);
  });

  test('P-4: a failed POST (500) → the generic toast, nothing picked', async () => {
    server.use(http.post(`${env.apiBaseUrl}/v1/parties`, () => apiError(500, 'INTERNAL', 'boom')));
    const { picker } = await quickSupplierAdd('OA2b Yeni Satıcı');
    expect(await screen.findByText(t('common.errors.generic'))).toBeInTheDocument();
    expect(picker).toHaveValue('');
  });
});
