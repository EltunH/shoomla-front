// S3 RC3 (inventory docs/inventory/drafts/registry-catalog-products-rc3.md): «Yeni məhsul» / «Redaktə — məhsul», the
// product detail and delete, the «Məhsul kateqoriyası» add / rename / delete from the chip strip. Built on the
// «Tövsiyəm» line of the open owner questions: Q218 a (a new category typed in the product form is matched by the
// folded name), Q219 a (a rename is checked like a create), Q220 a (an off product's name is taken), Q222 a (a used
// category is not deleted), Q223 a (a category rename reaches every orchard), Q224 a (free unit text), Q215 a (the 409
// text on the field) and Q274 a (a product that kvartals or sorts use is not deleted: records hold its id).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { FARM_SETTINGS, PRODUCTS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
const productsPath = ROUTES.registryTab('products');
const down = () =>
  HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 });
const CATEGORY_OPTIONS = [
  'Meyvə',
  'Tumlu meyvə',
  'Çəyirdəkli meyvə',
  'Giləmeyvə',
  'Qərzəkli',
  'Sitrus',
  'Üzüm',
  'Tərəvəz',
  'Dənli',
  'Digər',
  'Sirf test ucun',
  '+ Yeni kateqoriya əlavə et',
];

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;
const cellsOf = (table: HTMLElement, name: string) =>
  within(rowOf(table, name))
    .getAllByRole('cell')
    .slice(0, 4)
    .map((cell) => cell.textContent);
const strip = () => screen.getByRole('group', { name: 'Kateqoriyalar' });

async function openProducts(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(productsPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Alma')).toBeTruthy());
  return { ...rendered, table };
}

async function openCreate() {
  const rendered = await openProducts();
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni məhsul' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni məhsul' });
  return {
    ...rendered,
    dialog,
    name: within(dialog).getByLabelText(/^Ad/),
    category: within(dialog).getByLabelText<HTMLSelectElement>(/Kateqoriya/),
    unit: within(dialog).getByLabelText(/Vahid/),
    add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
  };
}

async function openEdit(name: string) {
  const rendered = await openProducts();
  await rendered.user.click(
    within(rowOf(rendered.table, name)).getByRole('button', { name: /Redaktə et/ }),
  );
  const form = await screen.findByRole('dialog', { name: 'Redaktə — məhsul' });
  return {
    ...rendered,
    form,
    name: within(form).getByLabelText(/^Ad/),
    category: within(form).getByLabelText<HTMLSelectElement>(/Kateqoriya/),
    unit: within(form).getByLabelText(/Vahid/),
    save: within(form).getByRole('button', { name: t('common.actions.save') }),
  };
}

describe('step 5: add', () => {
  test('P-16, P-18: «Yeni məhsul»: labels, placeholders, the category options with the default «Meyvə», wide card; the gate', async () => {
    const { user, dialog, name, category, unit, add } = await openCreate();
    expect(name).toHaveAttribute('placeholder', 'məs. Fındıq');
    expect(name).toHaveAttribute('maxLength', '120');
    // BW8b2 (resolved Q224 b): the unit is a select of «Vahidlər», «—» first.
    expect(unit.tagName).toBe('SELECT');
    expect((unit as HTMLSelectElement).options[0]?.text).toBe('—');
    expect(within(dialog).getByText(t('registry.form.createNote'))).toBeInTheDocument();
    await waitFor(() =>
      expect([...category.options].map((option) => option.text)).toEqual(CATEGORY_OPTIONS),
    );
    expect(category.selectedOptions[0]?.text).toBe('Meyvə');
    expect(dialog.className).toContain('880px');
    for (const [value, open] of [
      ['', false],
      ['A', false],
      [' A ', false],
      ['   ', false],
      ['Al', true],
      ['12', true],
    ] as const) {
      await user.clear(name);
      if (value) await user.type(name, value);
      if (open) expect(add).toBeEnabled();
      else expect(add).toBeDisabled();
    }
  });

  test('P-17: «+ Yeni kateqoriya…» shows the new name input; it gates the save at a trimmed 2', async () => {
    const { user, dialog, name, category, add } = await openCreate();
    await user.type(name, 'Limon');
    await waitFor(() => expect(category.options.length).toBe(CATEGORY_OPTIONS.length));
    await user.selectOptions(category, '+ Yeni kateqoriya əlavə et');
    const fresh = within(dialog).getByPlaceholderText('yeni kateqoriya adı — məs. Sitrus');
    for (const [value, open] of [
      ['', false],
      ['S', false],
      [' S ', false],
      ['Si', true],
    ] as const) {
      await user.clear(fresh);
      if (value) await user.type(fresh, value);
      if (open) expect(add).toBeEnabled();
      else expect(add).toBeDisabled();
    }
  });

  test('P-20, P-36: « Limon » + « kq » is saved trimmed for the orchard, toast «Yadda saxlanıldı», one POST on a double click', async () => {
    const posts = recordRequests('POST', '/v1/products');
    const { user, table, name, unit, add } = await openCreate();
    await user.type(name, ' Limon ');
    await waitFor(() => expect((unit as HTMLSelectElement).options.length).toBeGreaterThan(1));
    await user.selectOptions(unit, 'kq');
    await slowDoubleClick(add);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(posts).toHaveLength(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(cellsOf(table, 'Limon')).toEqual(['Limon', 'Meyvə', 'kq', '—']));
    expect(PRODUCTS.find((product) => product.name === 'Limon')).toMatchObject({
      farmId: 'f1',
      unitId: 'unit-kilogram',
      systemKey: null,
      active: true,
    });
    expect(within(strip()).getByRole('button', { name: 'Meyvə · 7' })).toBeInTheDocument();
  });

  test('P-21 (Q218 a): a typed category equal by the folded name is the existing one; a new one is created and toasted', async () => {
    const { user, table, dialog, name, category, unit, add } = await openCreate();
    await waitFor(() => expect(category.options.length).toBe(CATEGORY_OPTIONS.length));
    await user.type(name, 'Limon');
    await user.selectOptions(category, '+ Yeni kateqoriya əlavə et');
    await user.type(within(dialog).getByPlaceholderText(/yeni kateqoriya adı/), 'MEYVƏ');
    await user.click(add);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    await waitFor(() => expect(cellsOf(table, 'Limon')).toEqual(['Limon', 'Meyvə', '—', '—']));
    expect(screen.queryByText(/Kateqoriya əlavə olundu/)).toBeNull();
    // No new category: the ten system rows and «Sirf test ucun» of Quba (BW8b2: per orchard, owner Q223 b).
    expect(db.productCategories.filter((item) => item.farmId === 'f1')).toHaveLength(11);

    await user.click(screen.getByRole('button', { name: 'Yeni məhsul' }));
    const second = await screen.findByRole('dialog', { name: 'Yeni məhsul' });
    await user.type(within(second).getByLabelText(/^Ad/), 'Portağal');
    await user.selectOptions(
      within(second).getByLabelText(/Kateqoriya/),
      '+ Yeni kateqoriya əlavə et',
    );
    await user.type(within(second).getByPlaceholderText(/yeni kateqoriya adı/), ' Tropik ');
    await user.click(within(second).getByRole('button', { name: t('common.actions.add') }));
    expect(await screen.findByText('Kateqoriya əlavə olundu: Tropik')).toBeInTheDocument();
    await waitFor(() =>
      expect(cellsOf(table, 'Portağal')).toEqual(['Portağal', 'Tropik', '—', '—']),
    );
    expect(within(strip()).getByRole('button', { name: 'Tropik · 1' })).toBeInTheDocument();
    // The created category is a user one: its chip gets the pencil and × without a reload (live run 2026-11-18).
    expect(
      await within(strip()).findByRole('button', { name: 'Adı dəyiş: Tropik' }),
    ).toBeInTheDocument();
    void unit;
  });

  test('P-19 (Q216 a, Q220 a, Q215 a): a folded name of any product of the orchard or a base product keeps the modal with the field error', async () => {
    const { user, dialog, name, add } = await openCreate();
    const before = PRODUCTS.length;
    for (const [typed, text] of [
      ['alma', '«alma» adlı məhsul artıq var.'],
      ['ALMA', '«ALMA» adlı məhsul artıq var.'],
      ['Nar ', '«Nar» adlı məhsul artıq var.'],
      ['ŞAFTALI', '«ŞAFTALI» adlı məhsul artıq var.'],
      ['fındıq', '«fındıq» adlı məhsul artıq var.'],
      // A base product the orchard has no row of (the prototype's «Armud», B-10). BW8b2: by its stored English name;
      // the backend seeds the five on every farm, where the app's label check refuses «üzüm» too (Q498 a).
      ['grape', '«grape» adlı məhsul artıq var.'],
      ['heyva', '«heyva» adlı məhsul artıq var (söndürülübsə açarla yandırın).'],
    ] as const) {
      await user.clear(name);
      await user.type(name, typed);
      await user.click(add);
      expect(await within(dialog).findByText(text)).toBeInTheDocument();
      expect(dialog).toBeInTheDocument();
    }
    expect(PRODUCTS).toHaveLength(before);
    await user.type(name, 'z');
    expect(within(dialog).queryByText(/adlı məhsul artıq var/)).toBeNull();
  });

  test('P-19, B-13: another orchard’s user product name is free here (per orchard)', async () => {
    const { user, table, name, add } = await openCreate();
    await user.type(name, 'Gilas');
    await user.click(add);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'Gilas')).toBeTruthy());
  });

  test('P-37: a failed create keeps the modal and toasts the error', async () => {
    server.use(http.post(`${env.apiBaseUrl}/v1/products`, down));
    const { user, dialog, name, add } = await openCreate();
    await user.type(name, 'Limon');
    await user.click(add);
    expect(await screen.findByText(t('common.errors.unavailable'))).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
    await waitFor(() => expect(add).toBeEnabled());
  });
});

describe('step 6: edit, detail and delete', () => {
  test('P-22, P-23: the pencil edit: prefilled, edit note, «Sil»; category «Sirf test ucun» + empty unit saves; unchanged save toasts', async () => {
    const { user, table, form, name, category, unit, save } = await openEdit('Fındıq');
    expect(name).toHaveValue('Fındıq');
    expect((unit as HTMLSelectElement).selectedOptions[0]?.text).toBe('kq');
    await waitFor(() => expect(category.selectedOptions[0]?.text).toBe('Meyvə'));
    expect(within(form).getByText(t('registry.form.editNote'))).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: t('common.actions.delete') })).toBeVisible();
    await user.selectOptions(category, 'Sirf test ucun');
    await user.selectOptions(unit, '—');
    await user.click(save);
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'Fındıq' })),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(cellsOf(table, 'Fındıq')).toEqual(['Fındıq', 'Sirf test ucun', '—', '—']),
    );
    expect(within(strip()).getByRole('button', { name: 'Sirf test ucun · 1' })).toBeInTheDocument();
  });

  test('P-23 (Q219 a): a rename onto another product is refused with the rename text; a free rename saves', async () => {
    const { user, table, form, name, save } = await openEdit('Fındıq');
    await user.clear(name);
    await user.type(name, 'alma');
    await user.click(save);
    expect(
      await within(form).findByText(
        '«Alma» adlı qeyd artıq var — ad dəyişdirilmədi (hərf ölçüsü və i/ı fərqi eyni ad sayılır).',
      ),
    ).toBeInTheDocument();
    await user.clear(name);
    await user.type(name, 'Qoz');
    await user.click(save);
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'Qoz' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'Qoz')).toBeTruthy());
  });

  test('P-29, P-30: the base «Alma» detail: category, unit, source, live sorts, kvartals of every orchard, the base hint, no buttons', async () => {
    const { user, table } = await openProducts();
    await user.click(within(rowOf(table, 'Alma')).getByRole('button', { name: 'Alma' }));
    const detail = await screen.findByRole('dialog', { name: 'Alma' });
    const kvartals = db.parcels.filter(
      (parcel) =>
        parcel.status === 'ACTIVE' &&
        PRODUCTS.find((product) => product.id === parcel.productId)?.name === 'Alma' &&
        ['f1', 'f2'].includes(parcel.farmId),
    ).length;
    expect(kvartals).toBeGreaterThan(0);
    await waitFor(() =>
      expect(detail).toHaveTextContent(
        `KateqoriyaMeyvəVahidkqMənbəbaza qeydi${t('registry.related.title')}Sortlar4 sort: Golden, Fuji, Gala, RozblovKvartal${String(kvartals)} kvartal bu məhsuldadır`,
      ),
    );
    expect(
      within(detail).getByText(
        'Baza qeydidir — bu tabda baza redaktəsi «təmiz başlanğıc» işinə bağlıdır; deaktiv üçün cədvəldəki status açarı.',
      ),
    ).toBeInTheDocument();
    expect(within(detail).queryByRole('button', { name: t('common.actions.delete') })).toBeNull();
  });

  test('P-29, P-30, P-24: the user «Fındıq» detail: no sorts, no kvartals, «Sil» → free delete removes the row once', async () => {
    const deletes = recordRequests('DELETE', '/v1/products/');
    const { user, table } = await openProducts();
    await user.click(within(rowOf(table, 'Fındıq')).getByRole('button', { name: 'Fındıq' }));
    const detail = await screen.findByRole('dialog', { name: 'Fındıq' });
    await waitFor(() =>
      expect(detail).toHaveTextContent(
        'Mənbəistifadəçi əlavəsi' +
          `${t('registry.related.title')}Sortlarsort yoxdur — Sortlar tabından əlavə edinKvartalistifadə yoxdur`,
      ),
    );
    await user.click(within(detail).getByRole('button', { name: t('common.actions.delete') }));
    const confirm = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    expect(confirm).toHaveTextContent('Fındıq — Məhsullar siyahısından silinəcək.');
    expect(await within(confirm).findByText(t('registry.delete.free'))).toBeInTheDocument();
    await user.click(within(confirm).getByRole('button', { name: t('common.actions.delete') }));
    expect(
      await screen.findByText(t('registry.toast.deleted', { name: 'Fındıq' })),
    ).toBeInTheDocument();
    expect(deletes).toHaveLength(1);
    await waitFor(() => expect(rowOf(table, 'Fındıq')).toBeUndefined());
  });

  test('P-24 (Q274 b, B3): a user product kvartals use warns with the count and is deleted', async () => {
    useFarmScopeStore.setState({ selection: 'f4' });
    const { user, table } = await openProducts('sezon@shoomla.az');
    await user.click(within(rowOf(table, 'Gilas')).getByRole('button', { name: /Redaktə et/ }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — məhsul' });
    await user.click(within(form).getByRole('button', { name: t('common.actions.delete') }));
    const confirm = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    expect(
      await within(confirm).findByText(
        /^Bu qeydlə bağlı \d+ kvartal\/sort var — silinsə tarixçə köhnə adla qalır/,
      ),
    ).toBeInTheDocument();
    const remove = within(confirm).getByRole('button', { name: t('common.actions.delete') });
    expect(remove).toBeEnabled();
    await user.click(remove);
    expect(
      await screen.findByText(t('registry.toast.deleted', { name: 'Gilas' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'Gilas')).toBeUndefined());
  });

  // Owner Q128: a text with the land term carries the selected orchard's own term, no case ending after it.
  test('Q128: on an orchard with its own term the warning names it (lower-cased, no case ending)', async () => {
    FARM_SETTINGS.f4!.terminologyL2 = 'Sahə';
    useFarmScopeStore.setState({ selection: 'f4' });
    const { user, table } = await openProducts('sezon@shoomla.az');
    await user.click(within(rowOf(table, 'Gilas')).getByRole('button', { name: /Redaktə et/ }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — məhsul' });
    await user.click(within(form).getByRole('button', { name: t('common.actions.delete') }));
    const confirm = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    expect(
      await within(confirm).findByText(
        /^Bu qeydlə bağlı \d+ sahə\/sort var — silinsə tarixçə köhnə adla qalır/,
      ),
    ).toBeInTheDocument();
  });

  test('Q128: on a «Parsel» orchard the «Alma» detail counts parsels of every orchard', async () => {
    useFarmScopeStore.setState({ selection: 'f2' });
    const { user, table } = await openProducts();
    await user.click(within(rowOf(table, 'Alma')).getByRole('button', { name: 'Alma' }));
    const detail = await screen.findByRole('dialog', { name: 'Alma' });
    await waitFor(() => expect(detail).toHaveTextContent(/Parsel\d+ parsel bu məhsuldadır/));
  });

  test('Q128: under «Bütün bağlar» the «Alma» detail uses the base term', async () => {
    const { user, table } = await openProducts('teskilat@shoomla.az');
    await user.click(within(rowOf(table, 'Alma')).getByRole('button', { name: 'Alma' }));
    const detail = await screen.findByRole('dialog', { name: 'Alma' });
    await waitFor(() => expect(detail).toHaveTextContent(/Kvartal\d+ kvartal bu məhsuldadır/));
  });

  test('P-31, P-32: switching a base product off is confirmed and dims the row', async () => {
    const { user, table } = await openProducts();
    await user.click(within(rowOf(table, 'Nar')).getByRole('switch'));
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name: 'Nar' }),
    });
    await user.click(
      within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }),
    );
    expect(
      await screen.findByText(t('registry.toast.deactivated', { name: 'Nar' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'Nar')).toHaveClass('opacity-50'));
    expect(PRODUCTS.find((product) => product.id === 'prd-f1-nar')?.active).toBe(false);
  });

  test('P-31 (pre-gate live run): a base product other orchards also hold («Alma», «Şaftalı») switches off and on in this orchard only', async () => {
    const { user, table } = await openProducts();
    for (const name of ['Alma', 'Şaftalı']) {
      await user.click(within(rowOf(table, name)).getByRole('switch'));
      const confirm = await screen.findByRole('dialog', {
        name: t('registry.deactivate.title', { name }),
      });
      await user.click(
        within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }),
      );
      expect(
        await screen.findByText(t('registry.toast.deactivated', { name })),
      ).toBeInTheDocument();
      await waitFor(() => expect(rowOf(table, name)).toHaveClass('opacity-50'));
    }
    expect(PRODUCTS.find((product) => product.id === 'prd-f1-alma')?.active).toBe(false);
    expect(PRODUCTS.find((product) => product.id === 'prd-f2-alma')?.active).toBe(true);
    await user.click(within(rowOf(table, 'Alma')).getByRole('switch'));
    await waitFor(() => expect(rowOf(table, 'Alma')).not.toHaveClass('opacity-50'));
    expect(PRODUCTS.find((product) => product.id === 'prd-f1-alma')?.active).toBe(true);
  });
});

describe('step 7: product categories', () => {
  async function openCategoryCreate() {
    const rendered = await openProducts();
    await rendered.user.click(within(strip()).getByRole('button', { name: 'Yeni kateqoriya' }));
    const dialog = await screen.findByRole('dialog', { name: 'Məhsul kateqoriyası' });
    return {
      ...rendered,
      dialog,
      name: within(dialog).getByLabelText(/^Ad/),
      add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
    };
  }

  test('P-25, P-26: «Məhsul kateqoriyası»: one field, 420 card, the gate; « Tropik » adds a «Tropik · 0» chip with pencil and ×', async () => {
    const { user, dialog, name, add } = await openCategoryCreate();
    expect(name).toHaveAttribute('placeholder', 'məs. Sitrus');
    expect(within(dialog).getAllByRole('textbox')).toHaveLength(1);
    expect(dialog.className).toContain('max-w-[420px]');
    expect(dialog.className).not.toContain('880px');
    for (const [value, open] of [
      ['', false],
      ['A', false],
      [' A ', false],
      ['Ab', true],
    ] as const) {
      await user.clear(name);
      if (value) await user.type(name, value);
      if (open) expect(add).toBeEnabled();
      else expect(add).toBeDisabled();
    }
    await user.clear(name);
    await user.type(name, ' Tropik ');
    await user.click(add);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    await waitFor(() =>
      expect(within(strip()).getByRole('button', { name: 'Tropik · 0' })).toBeInTheDocument(),
    );
    expect(within(strip()).getByRole('button', { name: 'Adı dəyiş: Tropik' })).toBeInTheDocument();
    expect(within(strip()).getByRole('button', { name: 'Sil: Tropik' })).toBeInTheDocument();
  });

  // BW8b2: resolved Q345 b replaces Q215 a here (a known name picks the existing category, openapi POST).
  test('P-26 (Q345 b): a folded duplicate of a category picks that chip with «… artıq var — o seçildi»; nothing is added', async () => {
    const { user } = await openProducts();
    // Gate BG1a G-9: «Üzüm» (a base category no product uses) has no chip to pick: the prototype's own toast.
    for (const [typed, existing, key] of [
      ['MEYVƏ', 'Meyvə', 'existingPicked'],
      ['SIRF TEST UCUN', 'Sirf test ucun', 'existingPicked'],
      ['Üzüm', 'Üzüm', 'existingNoChip'],
    ] as const) {
      await user.click(within(strip()).getByRole('button', { name: 'Yeni kateqoriya' }));
      const dialog = await screen.findByRole('dialog', { name: 'Məhsul kateqoriyası' });
      await user.type(within(dialog).getByLabelText(/^Ad/), typed);
      await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
      expect(
        await screen.findByText(t(`registry.catalog.prodcat.${key}`, { name: existing })),
      ).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
    expect(db.productCategories.filter((item) => item.farmId === 'f1')).toHaveLength(11);
  });

  // BW8b2: categories are per orchard (owner Q223 b replaces Q223 a): the rename reaches this orchard's products only.
  test('P-27 (Q219 a, Q223 b): the pencil renames the category of the orchard’s products; a rename onto a base name is refused', async () => {
    const shamakhi = PRODUCTS.find((product) => product.id === 'prd-f2-alma');
    const quba = PRODUCTS.find((product) => product.id === 'prd-f1-findiq');
    if (!shamakhi || !quba) throw new Error('seed');
    shamakhi.categoryId = 'pc-f2-test';
    quba.categoryId = 'pc-f1-test';
    useFarmScopeStore.setState({ selection: 'f2' });
    const { user, table } = await openProducts();
    await user.click(
      await within(strip()).findByRole('button', { name: 'Adı dəyiş: Sirf test ucun' }),
    );
    const form = await screen.findByRole('dialog', { name: 'Redaktə — Məhsul kateqoriyası' });
    const name = within(form).getByLabelText(/^Ad/);
    const save = within(form).getByRole('button', { name: t('common.actions.save') });
    expect(name).toHaveValue('Sirf test ucun');
    expect(within(form).queryByRole('button', { name: t('common.actions.delete') })).toBeNull();
    await user.clear(name);
    await user.type(name, 'meyvə');
    await user.click(save);
    expect(
      await within(form).findByText(
        '«Meyvə» adlı qeyd artıq var — ad dəyişdirilmədi (hərf ölçüsü və i/ı fərqi eyni ad sayılır).',
      ),
    ).toBeInTheDocument();
    await user.clear(name);
    await user.type(name, 'Test kateqoriya');
    await user.click(save);
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'Test kateqoriya' })),
    ).toBeInTheDocument();
    expect(
      await within(strip()).findByRole('button', { name: 'Test kateqoriya · 1' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(cellsOf(table, 'Alma')).toEqual(['Alma', 'Test kateqoriya', 'kq', 'Golden']),
    );
    // Quba's category is its own row: it keeps its name.
    expect(db.productCategories.find((item) => item.id === quba.categoryId)?.name).toBe(
      'Sirf test ucun',
    );
  });

  test('P-28: × on an unused category: «sərbəst silinir»; «Sil» removes the chip', async () => {
    const { user } = await openProducts();
    await user.click(within(strip()).getByRole('button', { name: 'Sil: Sirf test ucun' }));
    const confirm = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    expect(confirm).toHaveTextContent(
      'Sirf test ucun — Məhsul kateqoriyaları siyahısından silinəcək.',
    );
    expect(await within(confirm).findByText(t('registry.delete.free'))).toBeInTheDocument();
    await user.click(within(confirm).getByRole('button', { name: t('common.actions.delete') }));
    expect(
      await screen.findByText(t('registry.toast.deleted', { name: 'Sirf test ucun' })),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(within(strip()).queryByRole('button', { name: /Sirf test ucun/ })).toBeNull(),
    );
  });

  test('P-28 (Q222 b, B3): a category products use warns with the count of products, «Sil» works', async () => {
    const sirf = db.productCategories.find((item) => item.name === 'Sirf test ucun');
    const findiq = PRODUCTS.find((product) => product.id === 'prd-f1-findiq');
    if (!sirf || !findiq) throw new Error('seed');
    findiq.categoryId = sirf.id;
    const { user } = await openProducts();
    await user.click(await within(strip()).findByRole('button', { name: 'Sil: Sirf test ucun' }));
    const confirm = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    expect(
      await within(confirm).findByText(
        'Bu qeydlə bağlı 1 məhsul var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).',
      ),
    ).toBeInTheDocument();
    expect(within(confirm).getByRole('button', { name: t('common.actions.delete') })).toBeEnabled();
  });
});
