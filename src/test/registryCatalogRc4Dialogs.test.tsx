// S3 RC4 (inventory docs/inventory/drafts/registry-catalog-varieties-rc4.md): the «Rəng» palette write, «Yeni sort»,
// the base and the user «Redaktə — sort», the detail and the delete. Built on the «Tövsiyəm» line of the open owner
// questions: Q228 a (one colour per sort name for the organisation), Q229 a (base ripen / keep per orchard, empty = the
// default), Q230 a (a sort plantings hold is not deleted), Q231 a (a rename is checked like a create, no suffix),
// Q232 a (a name of another product's sort is saved «{name} ({product})»), Q234 a (free text), Q235 a (base hint),
// Q215 a (the 409 text on the field) and Q128 (the orchard's own land term). BW8b3 (openapi `VarietyResponseDTO`):
// owner Q493 a (no «(məhsul)» suffix, Q232 b; the season and two whole storage months, resolved Q234 b), Q498 a (a
// base sort's label is refused by the app), Q499 a (no override marker).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { userVariety, VARIETIES } from '@/mocks/plantings';
import { ROUTES } from '@/shared/config/routes';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
const varietiesPath = ROUTES.registryTab('varieties');

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;
const cellsOf = (table: HTMLElement, name: string) =>
  within(rowOf(table, name))
    .getAllByRole('cell')
    .slice(0, 4)
    .map((cell) => cell.textContent);
const variety = (id: string) => VARIETIES.find((item) => item.id === id)!;

async function openVarieties(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(varietiesPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Fuji')).toBeTruthy());
  return { ...rendered, table };
}

async function openCreate() {
  const rendered = await openVarieties();
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni sort' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni sort' });
  return {
    ...rendered,
    dialog,
    name: within(dialog).getByLabelText(/^Sort adı/),
    product: within(dialog).getByLabelText<HTMLSelectElement>(/^Məhsul/),
    ripen: within(dialog).getByLabelText<HTMLSelectElement>(/^Yetişmə/),
    low: within(dialog).getByLabelText(/^Saxlama \(ay\) — ən az/),
    high: within(dialog).getByLabelText(/^Saxlama \(ay\) — ən çox/),
    add: within(dialog).getByRole('button', { name: t('common.actions.add') }),
  };
}

async function openEdit(name: string) {
  const rendered = await openVarieties();
  await rendered.user.click(
    within(rowOf(rendered.table, name)).getByRole('button', { name: `Redaktə et: ${name}` }),
  );
  const form = await screen.findByRole('dialog', { name: 'Redaktə — sort' });
  return {
    ...rendered,
    form,
    ripen: within(form).getByLabelText<HTMLSelectElement>(/^Yetişmə/),
    low: within(form).getByLabelText(/^Saxlama \(ay\) — ən az/),
    high: within(form).getByLabelText(/^Saxlama \(ay\) — ən çox/),
    save: within(form).getByRole('button', { name: t('common.actions.save') }),
  };
}

/** A user sort of Quba's Alma (the seed has none: every seed sort is a base one). */
const addUserSort = (name: string) => {
  const created = userVariety('f1', 'prd-f1-alma', name);
  VARIETIES.push(created);
  return created;
};

describe('step 4: palette', () => {
  test('V-12, B-2, B-3 (Q228 a): a swatch saves the colour, toasts «Yadda saxlanıldı», moves the ring; the same colour again saves again', async () => {
    const puts = recordRequests('PUT', /\/v1\/varieties\/[^/]+\/color$/);
    const { user, table } = await openVarieties();
    const palette = () =>
      within(rowOf(table, 'Fuji')).getByRole('group', {
        name: t('registry.catalog.varieties.palette', { name: 'Fuji' }),
      });
    await user.click(within(palette()).getByRole('button', { name: '#7c3aed' }));
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    await waitFor(() =>
      expect(within(palette()).getByRole('button', { pressed: true })).toHaveAttribute(
        'title',
        '#7c3aed',
      ),
    );
    expect(variety('var-f1-fuji').color).toBe('#7c3aed');
    await user.click(within(palette()).getByRole('button', { name: '#7c3aed' }));
    await waitFor(() => expect(puts).toHaveLength(2));
  });

  test('V-12, B-5 (Q228 a): a double click writes once; the colour reaches every held orchard’s sort of that name only', async () => {
    const puts = recordRequests('PUT', /\/v1\/varieties\/[^/]+\/color$/);
    const { table } = await openVarieties();
    await slowDoubleClick(
      within(rowOf(table, 'Golden Delicious')).getByRole('button', { name: '#ef4444' }),
    );
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(puts).toHaveLength(1);
    expect(variety('var-f1-golden').color).toBe('#ef4444');
    expect(variety('var-f2-golden').color).toBe('#ef4444');
    // sezon@'s orchard is another organisation in the mock.
    expect(variety('var-f4-golden').color).toBe('#16a34a');
  });
});

test('V-34: a failed colour write toasts the error and keeps the ring; a failed create keeps the modal', async () => {
  const down = () =>
    HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'down' } }, { status: 503 });
  server.use(
    http.put(`${env.apiBaseUrl}/v1/varieties/:id/color`, down),
    http.post(`${env.apiBaseUrl}/v1/varieties`, down),
  );
  const { user, table } = await openVarieties();
  await user.click(within(rowOf(table, 'Fuji')).getByRole('button', { name: '#7c3aed' }));
  expect(await screen.findByText(t('common.errors.unavailable'))).toBeInTheDocument();
  expect(within(rowOf(table, 'Fuji')).getByRole('button', { pressed: true })).toHaveAttribute(
    'title',
    '#f59e0b',
  );
  await user.click(screen.getByRole('button', { name: 'Yeni sort' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni sort' });
  await user.type(within(dialog).getByLabelText(/^Sort adı/), 'Aport');
  await user.click(within(dialog).getByRole('button', { name: t('common.actions.add') }));
  await waitFor(() =>
    expect(screen.getAllByText(t('common.errors.unavailable')).length).toBeGreaterThan(0),
  );
  expect(screen.getByRole('dialog', { name: 'Yeni sort' })).toBeInTheDocument();
});

describe('step 5: add', () => {
  test('V-18, V-19, B-7, B-17: «Yeni sort»: fields, the orchard’s live products (no «Heyva»), default «Alma»; the gate', async () => {
    const { user, dialog, name, product, ripen, low, high, add } = await openCreate();
    expect(name).toHaveAttribute('placeholder', 'məs. Qırmızı Aport');
    expect(name).toHaveAttribute('maxLength', '120');
    // BW8b2: the products list orders system rows by the label map (AN-202).
    expect([...product.options].map((option) => option.text)).toEqual([
      'Alma',
      'Armud',
      'Şaftalı',
      'Nar',
      'Fındıq',
    ]);
    expect(product).toHaveDisplayValue('Alma');
    // BW8b3 (resolved Q234 b): the season select and two whole storage months, empty by default.
    expect([...ripen.options].map((option) => option.text)).toEqual([
      '—',
      'Yay',
      'Yay sonu',
      'Payız',
    ]);
    expect(ripen).toHaveValue('');
    expect(low).toHaveValue('');
    expect(high).toHaveValue('');
    expect(within(dialog).getByText(t('registry.form.createNote'))).toBeInTheDocument();
    for (const typed of ['Q', ' Q ', '   ']) {
      await user.clear(name);
      await user.type(name, typed);
      expect(add).toBeDisabled();
    }
    await user.clear(name);
    await user.type(name, 'Qı');
    expect(add).toBeEnabled();
  });

  test.each([
    ['golden delicious', 'Alma'],
    ['GOLDEN DELICIOUS', 'Alma'],
    ['Golden', 'Alma'],
    ['GÜLÖYŞƏ', 'Nar'],
  ])(
    'V-20, B-8 (Q215 a; BW8b3 Q498 a): «%s» on %s is the product’s sort: the modal stays with the field error, no request',
    async (typed, productName) => {
      const posts = recordRequests('POST', '/v1/varieties');
      const { user, dialog, name, product, add } = await openCreate();
      await user.type(name, typed);
      await user.selectOptions(product, productName);
      await user.click(add);
      expect(
        await within(dialog).findByText(
          `«${typed}» adlı sort bu məhsulda artıq var — dublikat yaradılmadı.`,
        ),
      ).toBeInTheDocument();
      expect(screen.getByRole('dialog', { name: 'Yeni sort' })).toBeInTheDocument();
      expect(posts).toHaveLength(0);
    },
  );

  test('V-21, B-9, B-10 (BW8b3, Q232 b): «Fuji» on Armud is saved as typed, no note; «fuji» there again is refused', async () => {
    const { user, table, name, product, add } = await openCreate();
    await user.type(name, 'Fuji');
    await user.selectOptions(product, 'Armud');
    await user.click(add);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(screen.queryByText(/başqa məhsulda var/)).toBeNull();
    await waitFor(() =>
      expect(
        within(table)
          .getAllByRole('row')
          .filter((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === 'Fuji')
          .map((tr) => within(tr).getAllByRole('cell')[1]?.textContent),
      ).toEqual(['Alma', 'Armud']),
    );
    await user.click(screen.getByRole('button', { name: 'Yeni sort' }));
    const again = await screen.findByRole('dialog', { name: 'Yeni sort' });
    await user.type(within(again).getByLabelText(/^Sort adı/), 'fuji');
    await user.selectOptions(within(again).getByLabelText(/^Məhsul/), 'Armud');
    await user.click(within(again).getByRole('button', { name: t('common.actions.add') }));
    expect(
      await within(again).findByText(
        '«fuji» adlı sort bu məhsulda artıq var — dublikat yaradılmadı.',
      ),
    ).toBeInTheDocument();
  });

  test('V-22, B-13, B-14, B-15 (BW8b3, resolved Q234 b): « Qızıl Əhmədi », Payız, 4 .. 5 saved trimmed; one POST on a double click', async () => {
    const posts = recordRequests('POST', '/v1/varieties');
    const { user, table, name, ripen, low, high, add } = await openCreate();
    await user.type(name, '  Qızıl Əhmədi  ');
    await user.selectOptions(ripen, 'AUTUMN');
    await user.type(low, '4');
    await user.type(high, '5');
    await slowDoubleClick(add);
    expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
    expect(posts).toHaveLength(1);
    await waitFor(() =>
      expect(cellsOf(table, 'Qızıl Əhmədi')).toEqual(['Qızıl Əhmədi', 'Alma', 'Payız', '4-5']),
    );
    expect(VARIETIES.find((item) => item.name === 'Qızıl Əhmədi')).toMatchObject({
      farmId: 'f1',
      productId: 'prd-f1-alma',
      systemKey: null,
      ripening: 'AUTUMN',
      storageMonthsMin: 4,
      storageMonthsMax: 5,
      active: true,
    });
  });
});

describe('step 6: edit, detail and delete', () => {
  test('V-23, V-24, B-18 (Q229 a; BW8b3 B3-9): base edit: lock box, season / storage only, no «Sil»; Yay sonu + empty storage is this orchard’s', async () => {
    const { user, table, form, ripen, low, high, save } = await openEdit('Golden Delicious');
    expect(form).toHaveTextContent(
      'Golden Delicious · Alma — baza sortudur: ad və məhsul dəyişmir (rəng, çip və tarixçə ada bağlıdır). Yalnız yetişmə/saxlama redaktə olunur.',
    );
    expect(within(form).queryByLabelText(/^Sort adı/)).toBeNull();
    expect(within(form).queryByLabelText(/^Məhsul/)).toBeNull();
    expect(within(form).queryByRole('button', { name: t('common.actions.delete') })).toBeNull();
    expect(ripen).toHaveValue('AUTUMN');
    expect(low).toHaveValue('6');
    expect(high).toHaveValue('8');
    await user.selectOptions(ripen, 'LATE_SUMMER');
    await user.clear(low);
    await user.clear(high);
    await user.click(save);
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'Golden Delicious' })),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(cellsOf(table, 'Golden Delicious')).toEqual([
        'Golden Delicious',
        'Alma',
        'Yay sonu',
        '—',
      ]),
    );
    expect(variety('var-f1-golden')).toMatchObject({
      ripening: 'LATE_SUMMER',
      storageMonthsMin: null,
      storageMonthsMax: null,
    });
    expect(variety('var-f2-golden')).toMatchObject({
      ripening: 'AUTUMN',
      storageMonthsMin: 6,
      storageMonthsMax: 8,
    });
  });

  test('V-28, B-19 (BW8b3, Q499 a): the base detail reads «baza qeydi» with its own values, no override marker; an edit saves the months', async () => {
    Object.assign(variety('var-f1-fuji'), { storageMonthsMin: 10, storageMonthsMax: 10 });
    const { user, table } = await openVarieties();
    await user.click(within(rowOf(table, 'Fuji')).getByRole('button', { name: 'Fuji' }));
    const detail = await screen.findByRole('dialog', { name: 'Fuji' });
    await waitFor(() =>
      expect(detail).toHaveTextContent('MəhsulAlmaYetişməPayızSaxlama (ay)10-10Mənbəbaza qeydi'),
    );
    await user.click(within(detail).getByRole('button', { name: t('common.actions.edit') }));
    const form = await screen.findByRole('dialog', { name: 'Redaktə — sort' });
    const low = within(form).getByLabelText(/^Saxlama \(ay\) — ən az/);
    const high = within(form).getByLabelText(/^Saxlama \(ay\) — ən çox/);
    await user.clear(low);
    await user.type(low, '7');
    await user.clear(high);
    await user.type(high, '9');
    await user.click(within(form).getByRole('button', { name: t('common.actions.save') }));
    await waitFor(() => expect(cellsOf(table, 'Fuji')).toEqual(['Fuji', 'Alma', 'Payız', '7-9']));
    expect(variety('var-f1-fuji')).toMatchObject({ storageMonthsMin: 7, storageMonthsMax: 9 });
  });

  test('V-28, V-29 (Q235 a, Q128): the base detail: values, plantings of this sort, the sort hint, only «Redaktə et»', async () => {
    const plantings = db.plantings.filter((planting) => planting.varietyId === 'var-f1-fuji');
    const parcels = new Set(plantings.map((planting) => planting.parcelId)).size;
    expect(plantings.length).toBeGreaterThan(0);
    const { user, table } = await openVarieties();
    await user.click(within(rowOf(table, 'Fuji')).getByRole('button', { name: 'Fuji' }));
    const detail = await screen.findByRole('dialog', { name: 'Fuji' });
    await waitFor(() =>
      expect(detail).toHaveTextContent(
        `MəhsulAlmaYetişməPayızSaxlama (ay)7-9Mənbəbaza qeydi${t('registry.related.title')}Əkmə qeydləri${String(plantings.length)} qeyd · ${String(parcels)} kvartal`,
      ),
    );
    expect(
      within(detail).getByText(
        'Baza sortudur — ad kilidlidir, yetişmə və saxlama redaktə olunur; deaktiv üçün status açarı.',
      ),
    ).toBeInTheDocument();
    expect(within(detail).queryByRole('button', { name: t('common.actions.delete') })).toBeNull();
    await user.click(within(detail).getByRole('button', { name: t('common.actions.edit') }));
    expect(await screen.findByRole('dialog', { name: 'Redaktə — sort' })).toBeInTheDocument();
  });

  test('V-28 (Q128): on a «Parsel» orchard the plantings count names parsels', async () => {
    useFarmScopeStore.setState({ selection: 'f2' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(varietiesPath);
    const table = await screen.findByRole('table');
    await waitFor(() => expect(rowOf(table, 'Mədrəsə')).toBeTruthy());
    await user.click(within(rowOf(table, 'Mədrəsə')).getByRole('button', { name: 'Mədrəsə' }));
    const detail = await screen.findByRole('dialog', { name: 'Mədrəsə' });
    await waitFor(() => expect(detail).toHaveTextContent(/Əkmə qeydləri\d+ qeyd · \d+ parsel/));
  });

  test('V-25 (Q231 a): user edit: four fields and «Sil»; a rename onto the product’s «Fuji» is refused; a rename and a product change save', async () => {
    addUserSort('Aport');
    const { user, table, form, save } = await openEdit('Aport');
    expect(within(form).getByRole('button', { name: t('common.actions.delete') })).toBeVisible();
    const name = within(form).getByLabelText(/^Sort adı/);
    await user.clear(name);
    await user.type(name, 'fuji');
    await user.click(save);
    expect(
      await within(form).findByText(t('registry.catalog.renameDuplicate', { name: 'fuji' })),
    ).toBeInTheDocument();
    await user.clear(name);
    await user.type(name, 'Aport 2');
    await user.selectOptions(within(form).getByLabelText(/^Məhsul/), 'Armud');
    await user.click(save);
    expect(
      await screen.findByText(t('registry.toast.updated', { name: 'Aport 2' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(cellsOf(table, 'Aport 2')).toEqual(['Aport 2', 'Armud', '—', '—']));
  });

  test('V-27, B-26: a user sort no planting holds is deleted freely from its detail', async () => {
    addUserSort('Aport');
    const deletes = recordRequests('DELETE', /\/v1\/varieties\//);
    const { user, table } = await openVarieties();
    await user.click(within(rowOf(table, 'Aport')).getByRole('button', { name: 'Aport' }));
    const detail = await screen.findByRole('dialog', { name: 'Aport' });
    await waitFor(() => expect(detail).toHaveTextContent('Mənbəistifadəçi əlavəsi'));
    expect(detail).toHaveTextContent('Əkmə qeydləriəkmə yoxdur');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.delete') }));
    const confirm = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    expect(await within(confirm).findByText(t('registry.delete.free'))).toBeInTheDocument();
    await user.click(within(confirm).getByRole('button', { name: t('common.actions.delete') }));
    expect(await screen.findByText(t('registry.toast.deleted', { name: 'Aport' }))).toBeVisible();
    expect(deletes).toHaveLength(1);
    await waitFor(() => expect(rowOf(table, 'Aport')).toBeUndefined());
  });

  test('V-27 (Q230 b, B3): a user sort plantings hold warns with the count and is deleted', async () => {
    const used = addUserSort('Aport');
    const seed = db.plantings.find((planting) => planting.varietyId === 'var-f1-gala')!;
    db.plantings.push({ ...seed, id: 'planting-aport', varietyId: used.id });
    const { user } = await openEdit('Aport');
    await user.click(screen.getByRole('button', { name: t('common.actions.delete') }));
    const confirm = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    expect(
      await within(confirm).findByText(
        'Bu qeydlə bağlı 1 əkmə qeydi var — silinsə tarixçə köhnə adla qalır (kağız-dəftər prinsipi).',
      ),
    ).toBeInTheDocument();
    await user.click(within(confirm).getByRole('button', { name: t('common.actions.delete') }));
    expect(await screen.findByText(t('registry.toast.deleted', { name: 'Aport' }))).toBeVisible();
    // The planting keeps the sort's id (soft delete, R-33).
    expect(db.plantings.find((planting) => planting.id === 'planting-aport')?.varietyId).toBe(
      used.id,
    );
  });

  test('V-14 (Q226 a): switching a base sort off is confirmed, dims the row, is this orchard’s only', async () => {
    const { user, table } = await openVarieties();
    await user.click(within(rowOf(table, 'Golden Delicious')).getByRole('switch'));
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name: 'Golden Delicious' }),
    });
    await user.click(
      within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }),
    );
    expect(
      await screen.findByText(t('registry.toast.deactivated', { name: 'Golden Delicious' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(rowOf(table, 'Golden Delicious').className).toContain('opacity'));
    expect(variety('var-f1-golden').active).toBe(false);
    expect(variety('var-f2-golden').active).toBe(true);
    expect(variety('var-f4-golden').active).toBe(true);
  });

  test('B-32: a read role’s detail has no buttons', async () => {
    const { user, table } = await openVarieties('muhasib@shoomla.az');
    await user.click(within(rowOf(table, 'Fuji')).getByRole('button', { name: 'Fuji' }));
    const detail = await screen.findByRole('dialog', { name: 'Fuji' });
    expect(within(detail).queryByRole('button', { name: t('common.actions.edit') })).toBeNull();
  });
});
