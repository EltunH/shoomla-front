import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db, softDelete } from '@/mocks/db';
import { PRODUCTS } from '@/mocks/fixtures';
import { VARIETIES } from '@/mocks/plantings';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

// S3 OA3 (owner Q463 b; docs/inventory/drafts/oa3-current-product-name.md C-1 .. C-13): a kvartal and a season show
// the product's current name while the product is listed, the stored one (AN-280) only after it is deleted; plantings
// and work lines keep their written names. A system product is never renamed (its label, owner Q449 a), so f1's «Alma»
// becomes a user product before the rename.
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

const alma = () => PRODUCTS.find((item) => item.id === 'prd-f1-alma')!;
const renameAlma = () => {
  alma().systemKey = null;
  alma().name = 'Alma Yeni';
};
const renameFuji = () => {
  VARIETIES.find((item) => item.id === 'var-f1-fuji')!.name = 'Fuji Yeni';
};

const openLand = async () => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f1' });
  const app = renderApp(MODULE_PATHS.orchards);
  return { ...app, table: await screen.findByRole('table') };
};

const openPlantings = async (selection = 'f1', search = '') => {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection });
  const app = renderApp(`${MODULE_PATHS.plantings}${search}`);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  return app;
};

async function openJournal() {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f1' });
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  return app;
}

test('C-1: a renamed product reaches the land table (group header, orchard line, rows)', async () => {
  renameAlma();
  const { table } = await openLand();
  expect(
    await within(table).findByRole('columnheader', { name: /^Alma Yeni bağı/ }),
  ).toBeInTheDocument();
  expect(within(table).queryByRole('columnheader', { name: /^Alma bağı/ })).not.toBeInTheDocument();
  expect(within(table).getByText(/^Alma Yeni · Şaftalı$/)).toBeInTheDocument();
  expect(within(table).getAllByText('Alma Yeni ·')).toHaveLength(3);
  expect(within(table).queryByText('Alma ·')).not.toBeInTheDocument();
});

test('C-2: a renamed product reaches the phone card group header', async () => {
  renameAlma();
  const { table } = await openLand();
  await within(table).findAllByRole('columnheader', { name: /bağı/ });
  // The phone cards render next to the table in jsdom: the card header is the one outside the table.
  const outside = screen
    .getAllByText(/bağı/)
    .filter((node) => !table.contains(node))
    .map((node) => node.textContent);
  expect(outside.some((text) => text.startsWith('Alma Yeni bağı'))).toBe(true);
  expect(outside.some((text) => text.startsWith('Alma bağı'))).toBe(false);
});

test('C-3: a renamed product reaches the kvartal detail', async () => {
  renameAlma();
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));
  expect((await screen.findAllByText('Alma Yeni bağı')).length).toBeGreaterThan(0);
  expect(screen.queryByText('Alma bağı')).not.toBeInTheDocument();
});

test('C-4 / C-6: Əkmələr shows the new product name; the plantings keep their written sort names', async () => {
  renameAlma();
  renameFuji();
  await openPlantings();
  expect(await screen.findByRole('heading', { name: 'Alma Yeni' })).toBeInTheDocument();
  expect(await screen.findByText('Quba Bağı · Alma Yeni · 01.01.2026 → açıq')).toBeInTheDocument();
  expect(await screen.findByText('Golden · Fuji · Rozblov')).toBeInTheDocument();
});

test('C-4 / C-6: the kvartal panel reads the new product name and the written sort name', async () => {
  renameAlma();
  renameFuji();
  await openPlantings('f1', '?parcel=f1k1');
  const panel = await screen.findByRole('region', { name: 'Alma Yeni · 1-ci kvartal' });
  expect(within(panel).getAllByText('Fuji').length).toBeGreaterThan(0);
  expect(within(panel).queryByText('Fuji Yeni')).not.toBeInTheDocument();
});

test("C-17 (Q463 b, AN-41; gate BG1b G-48): after a sort rename the land row reads the plantings' written sort, as Əkmələr", async () => {
  renameFuji();
  const { table } = await openLand();
  await within(table).findAllByText('Alma ·');
  expect(within(table).queryByText(/Fuji Yeni/)).not.toBeInTheDocument();
  expect(within(table).getAllByText(/Fuji/).length).toBeGreaterThan(0);
});

test('C-17b (Q463 b; gate BG1b G-48): after a sort rename the kvartal detail rows read the written sort', async () => {
  renameFuji();
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));
  // «Sortlar» and the row list («Cərgə 60 · Fuji», «boş · əvvəl Fuji»).
  await waitFor(() => expect(screen.getAllByText(/Fuji/).length).toBeGreaterThan(2));
  expect(screen.queryByText(/Fuji Yeni/)).not.toBeInTheDocument();
});

test('C-5: the season panel names the season by the new product name', async () => {
  renameAlma();
  const { user } = await openPlantings();
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  expect((await within(panel).findAllByText('Quba Bağı · Alma Yeni')).length).toBeGreaterThan(0);
  expect(within(panel).queryByText('Quba Bağı · Alma')).not.toBeInTheDocument();
});

test('C-7 / C-8: a work line keeps its sort; its kvartal text and the kvartal picker follow the kvartal', async () => {
  renameAlma();
  renameFuji();
  await openJournal();
  await screen.findByText('Sİ-024');
  const row = screen.getByText('Sİ-024').closest('tr')!;
  expect(within(row).getByText('Fuji')).toBeInTheDocument();
  await waitFor(() =>
    expect(within(row).getByText(/Alma Yeni bağı · 1-ci kvartal/)).toBeInTheDocument(),
  );
  const picker = screen.getByRole('combobox', {
    name: t('fieldWork.journal.allParcels', { Term: 'Kvartal', term: 'kvartal' }),
  });
  const options = [...(picker as HTMLSelectElement).options].map((option) => option.text);
  expect(options).toContain('Alma Yeni bağı · 1-ci kvartal');
  expect(options).not.toContain('Alma bağı · 1-ci kvartal');
});

test('C-9: «Bütün bağlar» Əkmələr groups by the new product name', async () => {
  renameAlma();
  await openPlantings(ALL_FARMS);
  expect(await screen.findByRole('heading', { name: 'Quba Bağı · Alma Yeni' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Quba Bağı · Alma' })).not.toBeInTheDocument();
});

// A kvartal written after the rename stores the new name (mock `land.ts:697`); f1k3 stands for it.
const writtenAfter = () => {
  db.parcels = db.parcels.map((parcel) =>
    parcel.id === 'f1k3' ? { ...parcel, productName: 'Alma Yeni' } : parcel,
  );
};

test('C-10: old and new kvartals of a renamed product read one name on the land list', async () => {
  renameAlma();
  writtenAfter();
  const { table } = await openLand();
  await within(table).findByRole('columnheader', { name: /^Alma Yeni bağı/ });
  expect(within(table).queryByRole('columnheader', { name: /^Alma bağı/ })).not.toBeInTheDocument();
  expect(within(table).getAllByText('Alma Yeni ·')).toHaveLength(3);
});

test('C-11: old and new kvartals of a renamed product form one «Bütün bağlar» group', async () => {
  renameAlma();
  writtenAfter();
  await openPlantings(ALL_FARMS);
  expect(await screen.findAllByRole('heading', { name: 'Quba Bağı · Alma Yeni' })).toHaveLength(1);
  expect(screen.queryByRole('heading', { name: 'Quba Bağı · Alma' })).not.toBeInTheDocument();
});

test('C-12: a renamed product deleted afterwards reads the stored name again', async () => {
  renameAlma();
  softDelete(alma());
  const { table } = await openLand();
  expect(
    await within(table).findByRole('columnheader', { name: /^Alma bağı/ }),
  ).toBeInTheDocument();
  expect(within(table).queryByText('Alma Yeni ·')).not.toBeInTheDocument();
  expect(within(table).getAllByText('Alma ·')).toHaveLength(3);
});

test('C-13: a failed product read leaves the stored name, never blank or «—»', async () => {
  renameAlma();
  server.use(
    http.get(`${v1}/products`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  const { table } = await openLand();
  expect(
    await within(table).findByRole('columnheader', { name: /^Alma bağı/ }),
  ).toBeInTheDocument();
  expect(within(table).getAllByText('Alma ·')).toHaveLength(3);
});
