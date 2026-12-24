import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import type { WorkEntry } from '@/features/field-work';
import type { Parcel } from '@/features/land';
import type { Planting, Season } from '@/features/plantings';
import { db, softDelete } from '@/mocks/db';
import { PRODUCTS, USERS } from '@/mocks/fixtures';
import { VARIETIES } from '@/mocks/plantings';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { BASE_TERMS } from './terms';

// S3 BW2b (owner Q450 a, AN-280; docs/inventory/drafts/bw2-names.md N-9 .. N-21): parcels and seasons carry their
// product name, plantings their variety name, work lines the names of their sorts; the app no longer asks for deleted
// products or varieties (`includeDeleted`, which the backend answers 422). Pickers keep reading the live lists.
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const d = (key: string) =>
  t(`plantings.drawer.${key}` as never, BASE_TERMS as never) as unknown as string;

async function call(method: string, path: string, body?: unknown) {
  const owner = USERS.find((user) => user.email === 'sahib@shoomla.az')!;
  return fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(owner.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function read<T>(path: string): Promise<T> {
  const response = await call('GET', path);
  expect(response.status).toBe(200);
  return ((await response.json()) as { data: T }).data;
}

const product = (id: string) => PRODUCTS.find((item) => item.id === id)!;
const variety = (id: string) => VARIETIES.find((item) => item.id === id)!;

const openPlantings = async (search = '') => {
  signInAs('sahib@shoomla.az');
  const app = renderApp(`${MODULE_PATHS.plantings}${search}`);
  await screen.findByRole('heading', { name: t('plantings.list.title', BASE_TERMS) });
  return app;
};

const openPanel = async (parcelId: string, name: string) => {
  const app = await openPlantings(`?parcel=${parcelId}`);
  return { ...app, panel: await screen.findByRole('region', { name }) };
};

const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

async function openJournal() {
  signInAs('sahib@shoomla.az');
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  return app;
}

test('N-9: the product and variety reads send no includeDeleted', async () => {
  const seen = recordRequests('GET', /\/v1\/(products|varieties)$/);
  await openPlantings();
  await screen.findByRole('heading', { name: 'Alma' });
  await waitFor(() => expect(seen.length).toBeGreaterThanOrEqual(2));
  for (const url of seen) expect(new URL(url).searchParams.has('includeDeleted')).toBe(false);
});

test('N-10: parcels and seasons carry their product name, plantings their variety, work lines their sorts', async () => {
  const parcels = await read<Parcel[]>('/parcels?farmId=f1');
  expect(parcels.find((item) => item.id === 'f1k1')?.productName).toBe('Alma');
  expect(parcels.find((item) => item.id === 'f1k4')?.productName).toBe('Şaftalı');
  const seasons = await read<Season[]>('/seasons?farmId=f1');
  expect(seasons.find((item) => item.id === 'sz-f1-alma')?.productName).toBe('Alma');
  const plantings = await read<Planting[]>('/plantings?farmId=f1');
  expect(plantings.find((item) => item.id === 'e2')?.varietyName).toBe('Fuji');
  const lines = await read<WorkEntry[]>('/work-entries?farmId=f1&from=2026-10-01&to=2026-10-31');
  expect(lines.find((entry) => entry.docNo === 'Sİ-024')?.names['var-f1-fuji']).toBe('Fuji');
  const split = lines.find((entry) => entry.docNo === 'Sİ-007')!;
  expect(split.names['var-f1-golden']).toBe('Golden');
  expect(split.names['var-f1-fuji']).toBe('Fuji');
});

test('N-11: a deleted product keeps its name on the land list (group header, row, phone card)', async () => {
  softDelete(product('prd-f1-alma'));
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await screen.findByRole('table');
  expect(
    await within(table).findByRole('columnheader', { name: /^Alma bağı/ }),
  ).toBeInTheDocument();
  expect(within(table).getAllByText('Alma ·').length).toBeGreaterThan(0);
  // The phone cards (rendered next to the table in jsdom) keep the group header too.
  expect(screen.getAllByText(/^Alma bağı/).length).toBeGreaterThan(1);
});

test('N-12: a deleted product keeps its name in the parcel detail', async () => {
  softDelete(product('prd-f1-alma'));
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.parcel('f1k1'));
  // The breadcrumb names the fruit group (P:10892 words): «Alma bağı».
  expect((await screen.findAllByText('Alma bağı')).length).toBeGreaterThan(0);
});

test('N-12: an archived parcel of a deleted product keeps the name on its archive row', async () => {
  softDelete(product('prd-f1-saftali'));
  db.parcels = db.parcels.map((parcel) =>
    parcel.id === 'f1k4'
      ? {
          ...parcel,
          status: 'ARCHIVED' as const,
          archivedAt: '2026-10-21T14:04:00.000Z',
          archivedBy: 'Elçin Şəfa',
          archiveReason: 'sınaq',
        }
      : parcel,
  );
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.orchards);
  await user.click(await screen.findByText('Arxivdə: 1 kvartal'));
  const row = await screen.findByTestId('archived-row');
  expect(row.textContent).toMatch(/^Şaftalı bağı · 1-ci kvartal/);
});

test('N-13: a deleted product keeps its name on the plantings list, panel and season strip', async () => {
  softDelete(product('prd-f1-alma'));
  await openPlantings();
  expect(await screen.findByRole('heading', { name: 'Alma' })).toBeInTheDocument();
  expect(await screen.findByText('Quba Bağı · Alma · 01.01.2026 → açıq')).toBeInTheDocument();
  await screen.findByRole('heading', { name: 'Şaftalı' });
  const { panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
  expect(panel).toBeInTheDocument();
});

test('N-14: a deleted variety keeps its name on the list, panel rows, row map and loss dialog', async () => {
  softDelete(variety('var-f1-fuji'));
  await openPlantings();
  expect(await screen.findByText('Golden · Fuji · Rozblov')).toBeInTheDocument();
  const { user, panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
  await user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.loss') }));
  const dialog = await screen.findByRole('dialog', { name: t('plantings.lossDialog.title') });
  expect(within(dialog).getByText('Fuji')).toBeInTheDocument();
  await user.keyboard('{Escape}');
  await user.click(within(panel).getByRole('button', { name: t('plantings.panel.tabs.rowMap') }));
  expect(within(panel).getByTitle('Fuji · cərgə 60–75')).toBeInTheDocument();
});

test('N-15: a deleted variety keeps its name on the season sort rows', async () => {
  softDelete(variety('var-f1-fuji'));
  const { user } = await openPlantings();
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  await waitFor(() =>
    expect(
      [...panel.querySelectorAll('[data-season-sort-row]')].some((row) =>
        row.textContent.startsWith('Fuji'),
      ),
    ).toBe(true),
  );
});

test('N-16: a deleted variety keeps its name in the journal and the entry detail (line sorts)', async () => {
  softDelete(variety('var-f1-fuji'));
  const { user } = await openJournal();
  await screen.findByText('Sİ-024');
  // The sub-line under the task is the line's sorts (no rows on Sİ-024); the plan text «~1 t, Fuji» is separate.
  expect(within(rowOf('Sİ-024')).getByText('Fuji')).toBeInTheDocument();
  // The harvest split comes with the detail, not with the journal row (b3.md R-8).
  await user.click(
    within(rowOf('Sİ-007')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-007' }),
    }),
  );
  expect(await screen.findByRole('dialog', { name: /Sİ-007/ })).toHaveTextContent('Fuji');
  await user.keyboard('{Escape}');
  await user.click(
    within(rowOf('Sİ-024')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-024' }),
    }),
  );
  const dialog = await screen.findByRole('dialog', { name: /Sİ-024/ });
  expect(
    within(dialog).getByText(
      new RegExp(t('fieldWork.detail.onlyVarieties', { varieties: 'Fuji' })),
    ),
  ).toBeInTheDocument();
});

test('N-17 (Q463 b): a renamed product reads its current name; a renamed variety keeps the written one on plantings', async () => {
  // A system product is never renamed (its label comes from i18n by key), so «Alma» becomes a user product first;
  // otherwise the heading reads «Alma» whatever the name read does (gate BG3 G-10).
  product('prd-f1-alma').systemKey = null;
  product('prd-f1-alma').name = 'Alma Yeni';
  variety('var-f1-fuji').name = 'Fuji Yeni';
  await openPlantings();
  expect(await screen.findByText('Golden · Fuji · Rozblov')).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Alma Yeni' })).toBeInTheDocument();
  const { panel } = await openPanel('f1k1', 'Alma Yeni · 1-ci kvartal');
  expect(within(panel).getAllByText('Fuji').length).toBeGreaterThan(0);
});

test('N-17: a planting written after a rename carries the new name', async () => {
  variety('var-f2-golden').name = 'Golden Yeni';
  const response = await call('POST', '/plantings', {
    clientUuid: crypto.randomUUID(),
    farmId: 'f2',
    parcelId: 'f2k4',
    varietyId: 'var-f2-golden',
    sectionIndex: null,
    rowRanges: [{ fromRow: 1, toRow: 2 }],
    plantDate: '2024-03-15',
    treeAge: 1,
    lifespanYears: null,
    mode: 'RETROSPECTIVE',
  });
  expect(response.status).toBe(201);
  expect(((await response.json()) as { data: Planting }).data.varietyName).toBe('Golden Yeni');
});

test('N-18: a registry list asked with includeDeleted answers 422', async () => {
  for (const path of [
    '/varieties?farmId=f1&includeDeleted=true',
    '/products?farmId=f1&includeDeleted=true',
    '/task-types?farmId=f1&includeDeleted=true',
  ]) {
    const response = await call('GET', path);
    expect(response.status).toBe(422);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe('VALIDATION');
  }
});

test('N-19: the new planting drawer no longer offers a deleted variety', async () => {
  softDelete(variety('var-f1-gala'));
  const { user } = await openPlantings();
  await user.click(screen.getByRole('button', { name: t('plantings.add') }));
  const drawer = await screen.findByRole('dialog', { name: d('newTitle') });
  const select = within(drawer).getByLabelText(new RegExp(`^${d('variety')}\\s*\\*?$`));
  await user.click(select);
  await waitFor(() => expect(screen.getAllByRole('option').length).toBeGreaterThan(1));
  const names = screen.getAllByRole('option').map((option) => option.textContent);
  expect(names).toContain('Golden');
  expect(names).not.toContain('Gala');
});

test('N-20: editing a planting whose variety was deleted keeps the variety by its stored name', async () => {
  softDelete(variety('var-f1-fuji'));
  const { user, panel } = await openPanel('f1k1', 'Alma · 1-ci kvartal');
  await user.click(within(panel).getByRole('button', { name: /Fuji/ }));
  await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
  const drawer = await screen.findByRole('dialog', { name: d('editTitle') });
  expect(within(drawer).getByLabelText(new RegExp(`^${d('variety')}\\s*\\*?$`))).toHaveDisplayValue(
    'Fuji',
  );
});
