// Group BW8b, sub-slice BW8b5 (docs/inventory/drafts/bw8b-registry-catalogues.md «BW8b5», rows B5-1 .. B5-15): the
// material catalogue (with the purchase drawer's reader) reads and writes the backend's DTOs (api/openapi.json at
// 82533ed). Owner questions on their «Tövsiyəm»: Q449 a (base materials by `systemKey` through the label map, their
// «Səviyyə» too), Q494 a (= Q-BW8b-2: the stock relations and the delete impact the backend lacks show «—» / the plain
// confirm; the tara-like preview keeps being called), Q495 a (= Q-BW8b-3: «+ Yeni vahid» writes the unit first, then the
// material; hidden for a caller who cannot write units), Q498 a (a typed base label is refused by the app); OPEN Q252 a
// (no forced reason), Q253 a (whole numbers in the form), Q257 a (an app-only confirm before the prep values clear).
// AU-fix: a write never depends on the UI language (the unit goes by id), a reader shows the unit row's label.
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { FARMS, USERS } from '@/mocks/fixtures';
import { MATERIALS } from '@/mocks/materials';
import { issueSession } from '@/mocks/session';
import { ACCOUNTS } from '@/mocks/users';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const materialsPath = ROUTES.registryTab('materials');
const CATALOG = /\/v1\/materials\/catalog$/;
const ONE = /\/v1\/materials\/catalog\/[^/]+$/;

/** openapi `MaterialResponseDTO`: every key, all required. */
const DTO_KEYS = [
  'active',
  'activeIngredient',
  'createdAt',
  'doseNormMilli',
  'doseUnit',
  'farmId',
  'id',
  'isPreparation',
  'minQuantityMilli',
  'name',
  'phiDays',
  'reiHandDays',
  'reiMachineDays',
  'seedlingProductId',
  'systemKey',
  'unitId',
  'updatedAt',
  'washHours',
];

type Sent = { url: string; body: Record<string, unknown> | null };

/** Every request of this method to a path under /v1 that matches `path`, with its JSON body. */
function recordBodies(method: string, path: RegExp) {
  const seen: Sent[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    const entry: Sent = { url: request.url, body: null };
    seen.push(entry);
    void request
      .clone()
      .text()
      .then((text) => {
        entry.body = text ? (JSON.parse(text) as Record<string, unknown>) : null;
      });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

/** Every mocked answer to this method and path, with its status and JSON. */
function recordAnswers(method: string, path: RegExp) {
  const seen: { url: string; status: number; json: unknown }[] = [];
  const on = ({ request, response }: { request: Request; response: Response }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    const entry = { url: request.url, status: response.status, json: null as unknown };
    seen.push(entry);
    void response
      .clone()
      .text()
      .then((text) => {
        entry.json = text ? JSON.parse(text) : null;
      });
  };
  server.events.on('response:mocked', on);
  onTestFinished(() => {
    server.events.removeListener('response:mocked', on);
  });
  return seen;
}

const keysOf = (body: Record<string, unknown> | null) => Object.keys(body ?? {}).toSorted();
const queryOf = (url: string) => Object.fromEntries(new URL(url).searchParams);

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const json = (text ? JSON.parse(text) : {}) as {
    data?: unknown;
    error?: { code: string; rule?: string; details?: { field?: string } };
  };
  return { status: response.status, ...json };
}

const inEnglish = async () => {
  await i18n.changeLanguage('en');
  onTestFinished(async () => {
    await i18n.changeLanguage('az');
  });
};

const cellTexts = (row: HTMLElement, cells: number) =>
  within(row)
    .getAllByRole('cell')
    .slice(0, cells)
    .map((cell) => cell.textContent.trim());
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent.trim() === name) as HTMLElement;
const detailRows = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll('dl > div')].map((row) =>
    [...row.children].map((part) => part.textContent).join(' | '),
  );
/** The error text a field control names (its `-error` description), or null. */
const errorOf = (control: HTMLElement | null) => {
  const id = control
    ?.getAttribute('aria-describedby')
    ?.split(' ')
    .find((item) => item.endsWith('-error'));
  return id ? (document.getElementById(id)?.textContent ?? null) : null;
};
const optionsOf = (select: HTMLSelectElement) => [...select.options].map((option) => option.text);
const material = (farmId: string, name: string) =>
  MATERIALS.find((item) => item.farmId === farmId && item.name === name);

async function openMaterials(email = 'sahib@shoomla.az', first = 'Anker') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const rendered = renderApp(materialsPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, first)).toBeTruthy());
  return { ...rendered, table };
}

type FormLabel =
  'crop' | 'phi' | 'reEntryHand' | 'reEntryMachine' | 'wash' | 'doseNorm' | 'doseUnit';

function formOf(dialog: HTMLElement) {
  const field = (label: FormLabel) => () =>
    within(dialog).queryByLabelText<HTMLInputElement>(
      new RegExp(`^${t(`registry.catalog.materials.form.${label}`).replace(/[()]/g, '\\$&')}`),
    );
  return {
    name: within(dialog).getByLabelText<HTMLInputElement>(
      new RegExp(`^${t('registry.catalog.materials.form.name')}`),
    ),
    unit: within(dialog).getByLabelText<HTMLSelectElement>(
      new RegExp(`^${t('registry.catalog.materials.form.unit')}`),
    ),
    category: within(dialog).getByLabelText<HTMLSelectElement>(
      new RegExp(`^${t('registry.catalog.materials.form.category')}`),
    ),
    minStock: within(dialog).getByLabelText<HTMLInputElement>(
      new RegExp(`^${t('registry.catalog.materials.form.minStock')}`),
    ),
    crop: field('crop') as () => HTMLSelectElement | null,
    phi: field('phi'),
    hand: field('reEntryHand'),
    machine: field('reEntryMachine'),
    wash: field('wash'),
    dose: field('doseNorm'),
    doseUnit: field('doseUnit') as () => HTMLSelectElement | null,
    save: within(dialog).getByRole('button', {
      name: new RegExp(`^(${t('common.actions.add')}|${t('common.actions.save')})$`),
    }),
  };
}

async function openCreate(email?: string, first?: string) {
  const rendered = await openMaterials(email, first);
  await rendered.user.click(
    screen.getByRole('button', { name: t('registry.catalog.primary.materials') }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: t('registry.catalog.newTitle.materials'),
  });
  const form = formOf(dialog);
  await waitFor(() => expect(form.unit).toBeEnabled());
  return { ...rendered, dialog, ...form };
}

async function openEdit(name: string) {
  const rendered = await openMaterials();
  await rendered.user.click(
    within(rowOf(rendered.table, name)).getByRole('button', {
      name: `${t('common.actions.edit')}: ${name}`,
    }),
  );
  const dialog = await screen.findByRole('dialog', {
    name: t('registry.catalog.editTitle.materials'),
  });
  const form = formOf(dialog);
  await waitFor(() => expect(form.unit).toBeEnabled());
  return { ...rendered, dialog, ...form };
}

/** A writer of one orchard only: units are written by a caller who covers every farm (D20). */
function managerOfOneFarm() {
  const manager = USERS.find((user) => user.email === 'menecer@shoomla.az')!;
  USERS.push({
    ...manager,
    id: 'u-man-f1-b5',
    email: 'menecer-f1-b5@shoomla.az',
    farmIds: ['f1'],
    farms: FARMS.filter((farm) => farm.id === 'f1'),
  });
  ACCOUNTS['u-man-f1-b5'] = { ...ACCOUNTS['u-man']! };
  return 'menecer-f1-b5@shoomla.az';
}

/** One page of `GET /v1/materials/catalog` exactly as openapi answers it (no BR-56 `stock`). */
const dtoRow = (row: Partial<Record<string, unknown>> & { id: string; name: string }) => ({
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  farmId: 'f1',
  systemKey: null,
  unitId: 'unit-piece',
  minQuantityMilli: null,
  isPreparation: false,
  phiDays: null,
  activeIngredient: null,
  doseNormMilli: null,
  doseUnit: null,
  reiHandDays: null,
  reiMachineDays: null,
  washHours: null,
  seedlingProductId: null,
  active: true,
  ...row,
});
function answerCatalog(rows: ReturnType<typeof dtoRow>[]) {
  server.use(
    http.get(`${v1}/materials/catalog`, () =>
      HttpResponse.json({
        data: rows,
        meta: { page: 1, limit: 100, total: rows.length, totalCapped: false },
      }),
    ),
  );
}

describe('BW8b5 material catalogue', () => {
  test('B5-1: Quba «Materiallar»: one paged read; base rows by label and level, the unit short label', async () => {
    const reads = recordBodies('GET', CATALOG);
    const { table } = await openMaterials();
    expect(queryOf(reads[0]!.url)).toEqual({ farmId: 'f1', page: '1', limit: '100' });
    const user = t('registry.catalog.materials.userLevel');
    expect(
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => cellTexts(row, 3).join(' ¦ ')),
    ).toEqual([
      'Parsinka (stolba) ¦ əd ¦ Cərgə · 10 m-ə bir',
      'Anker ¦ əd ¦ Cərgə · 2 × seksiya',
      'Məftil ¦ metr ¦ Cərgə · 2→7 sıra',
      'Tros ¦ metr ¦ Cərgə',
      'Suvarma şlanqı ¦ metr ¦ Cərgə',
      'Gripler ¦ əd ¦ Cərgə · məftil sırası × seksiya',
      'Ana xətt turba (160-lıq) ¦ metr ¦ Kvartal',
      `Topaz 100 EC ¦ L ¦ ${user}`,
      `Bordo qarışığı ¦ kq ¦ ${user}`,
      `Karbamid ¦ kq ¦ ${user}`,
      `Alma tingi (M9) ¦ əd ¦ ${user}`,
      `Əlcək ¦ əd ¦ ${user}`,
      `Mis kuporosu ¦ kq ¦ ${user}`,
    ]);
  });

  test('B5-1: the API answers MaterialResponseDTO: the unit by id, no category / crop / dose / level', async () => {
    const rows = (await send('sahib@shoomla.az', 'GET', '/materials/catalog?farmId=f1&limit=100'))
      .data as Record<string, unknown>[];
    for (const row of rows) {
      expect(keysOf(row).filter((key) => key !== 'stock')).toEqual(DTO_KEYS);
    }
    const byKey = (key: string) => rows.find((row) => row.systemKey === key);
    expect(byKey('WIRE')).toMatchObject({ name: 'Wire', unitId: 'unit-metre' });
    expect(byKey('TRELLIS_POST')).toMatchObject({ unitId: 'unit-piece', isPreparation: false });
    expect(rows.find((row) => row.id === 'mat-f1-topaz')).toMatchObject({
      unitId: 'unit-litre',
      isPreparation: true,
      phiDays: 14,
      reiHandDays: 7,
      reiMachineDays: 3,
      washHours: 6,
      doseNormMilli: 40_000,
      doseUnit: 'ML_PER_100L',
      seedlingProductId: null,
    });
    expect(rows.find((row) => row.id === 'mat-f1-seedling')).toMatchObject({
      isPreparation: false,
      seedlingProductId: 'prd-f1-alma',
      unitId: 'unit-piece',
    });
    expect(rows.find((row) => row.id === 'mat-f1-glove')).toMatchObject({
      minQuantityMilli: 10_000,
    });
  });

  test('B5-1: the category is read from the DTO: Gübrə-dərman = isPreparation, Ting = seedlingProductId, else İnventar', async () => {
    const topaz = await openEdit('Topaz 100 EC');
    expect(topaz.category.value).toBe('AGROCHEMICAL');
    await topaz.user.click(within(topaz.dialog).getByRole('button', { name: 'Ləğv et' }));
    for (const [name, category, crop] of [
      ['Alma tingi (M9)', 'SEEDLING', 'Alma'],
      ['Əlcək', 'INVENTORY', null],
    ] as const) {
      await topaz.user.click(
        within(rowOf(topaz.table, name)).getByRole('button', {
          name: `${t('common.actions.edit')}: ${name}`,
        }),
      );
      const dialog = await screen.findByRole('dialog', {
        name: t('registry.catalog.editTitle.materials'),
      });
      const form = formOf(dialog);
      expect(form.category.value).toBe(category);
      if (crop) expect(form.crop()!.selectedOptions[0]?.text).toBe(crop);
      await topaz.user.click(within(dialog).getByRole('button', { name: 'Ləğv et' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
  });

  test('B5-1 (AU-fix, en): base rows, levels and units by their English labels', async () => {
    await inEnglish();
    const { table } = await openMaterials('sahib@shoomla.az', 'Anchor');
    expect(cellTexts(rowOf(table, 'Trellis post'), 3)).toEqual([
      'Trellis post',
      'pcs',
      'Row · 1 per 10 m',
    ]);
    expect(cellTexts(rowOf(table, 'Wire'), 2)[1]).toBe('m');
    expect(cellTexts(rowOf(table, 'Bordo qarışığı'), 2)[1]).toBe('kg');
  });

  test('B5-2, B5-3 (Q494 a): openapi rows without stock parse; a base row by the map, an unknown key by its name; the stock relations «—»', async () => {
    answerCatalog([
      dtoRow({ id: 'm-post', systemKey: 'TRELLIS_POST', name: 'Trellis post' }),
      dtoRow({ id: 'm-foo', systemKey: 'FOO', name: 'Foo' }),
      dtoRow({
        id: 'm-user',
        name: 'Lent',
        unitId: 'unit-metre',
        minQuantityMilli: 2_500,
        isPreparation: true,
        phiDays: 0,
        doseNormMilli: 500,
        doseUnit: 'ML_PER_100L',
      }),
    ]);
    const { table, user } = await openMaterials('sahib@shoomla.az', 'Parsinka (stolba)');
    expect(cellTexts(rowOf(table, 'Parsinka (stolba)'), 3)).toEqual([
      'Parsinka (stolba)',
      'əd',
      'Cərgə · 10 m-ə bir',
    ]);
    expect(cellTexts(rowOf(table, 'Foo'), 3)).toEqual(['Foo', 'əd', '—']);
    await user.click(within(rowOf(table, 'Lent')).getByRole('button', { name: 'Lent' }));
    const dialog = await screen.findByRole('dialog', { name: 'Lent' });
    expect(detailRows(dialog)).toEqual([
      `${t('registry.catalog.materials.columns.unit')} | metr`,
      `${t('registry.catalog.materials.detail.prep')} | bəli · PHI 0 gün · doza 0,5 ml/100L`,
      `${t('registry.catalog.materials.detail.minStock')} | 2,5`,
      `${t('registry.detail.source')} | ${t('registry.detail.sourceKind.USER')}`,
      `${t('registry.catalog.materials.detail.batches')} | —`,
      `${t('registry.catalog.materials.detail.states')} | —`,
    ]);
  });

  test('B5-4: «Topaz-2» Gübrə-dərman, L, PHI 0, dose 0,5 ml/100L, REI 1 / 2, wash 6, min 10: the openapi keys, the unit by id', async () => {
    const posts = recordBodies('POST', CATALOG);
    const form = await openCreate();
    const { user } = form;
    await user.type(form.name, 'Topaz-2');
    await user.selectOptions(form.unit, 'L');
    await user.selectOptions(form.category, 'Gübrə-dərman');
    await user.type(form.phi()!, '0');
    await user.type(form.hand()!, '1');
    await user.type(form.machine()!, '2');
    await user.type(form.wash()!, '6');
    await user.type(form.dose()!, '0,5');
    await user.type(form.minStock, '10');
    await user.click(form.save);
    await waitFor(() => expect(material('f1', 'Topaz-2')).toBeDefined());
    expect(keysOf(posts[0]!.body)).toEqual([
      'clientUuid',
      'doseNormMilli',
      'doseUnit',
      'farmId',
      'isPreparation',
      'minQuantityMilli',
      'name',
      'phiDays',
      'reiHandDays',
      'reiMachineDays',
      'unitId',
      'washHours',
    ]);
    expect(posts[0]!.body).toMatchObject({
      farmId: 'f1',
      name: 'Topaz-2',
      unitId: 'unit-litre',
      isPreparation: true,
      phiDays: 0,
      doseNormMilli: 500,
      doseUnit: 'ML_PER_100L',
      reiHandDays: 1,
      reiMachineDays: 2,
      washHours: 6,
      minQuantityMilli: 10_000,
    });
    // The record keeps the language-independent unit text the other mocks read (AU-fix, D-1).
    expect(material('f1', 'Topaz-2')).toMatchObject({
      unit: 'litr',
      category: 'AGROCHEMICAL',
      phiDays: 0,
      dose: { unit: 'ML_PER_100L', normMilli: 500 },
      minStockMilli: 10_000,
    });
  });

  test('B5-4 (AU-fix): an inventory material in en sends the same unit id; no prep keys', async () => {
    await inEnglish();
    const posts = recordBodies('POST', CATALOG);
    const form = await openCreate(undefined, 'Anchor');
    expect(form.unit).toHaveDisplayValue('pcs');
    await form.user.type(form.name, 'QA-B5 en');
    await form.user.selectOptions(form.unit, 'kg');
    await form.user.click(form.save);
    await waitFor(() => expect(material('f1', 'QA-B5 en')).toBeDefined());
    expect(keysOf(posts[0]!.body)).toEqual([
      'clientUuid',
      'farmId',
      'isPreparation',
      'minQuantityMilli',
      'name',
      'unitId',
    ]);
    expect(posts[0]!.body).toMatchObject({
      unitId: 'unit-kilogram',
      isPreparation: false,
      minQuantityMilli: null,
    });
    expect(material('f1', 'QA-B5 en')?.unit).toBe('kq');
  });

  test('B5-5 (Q253 a): PHI «1,5» is the whole-number field error; «-1» the PHI text with save off; letters never land; no request', async () => {
    const posts = recordBodies('POST', CATALOG);
    const form = await openCreate();
    const { user } = form;
    await user.type(form.name, 'Topaz-3');
    await user.selectOptions(form.category, 'Gübrə-dərman');
    await user.type(form.phi()!, 'abc');
    expect(form.phi()).toHaveValue('');
    await user.type(form.phi()!, '1,5');
    await user.type(form.hand()!, '2.5');
    await user.click(form.save);
    expect(errorOf(form.phi())).toBe(t('validation.nonNegativeWhole'));
    expect(errorOf(form.hand())).toBe(t('validation.nonNegativeWhole'));
    await user.clear(form.phi()!);
    await user.type(form.phi()!, '-1');
    expect(errorOf(form.phi())).toBe(t('registry.catalog.materials.phiNegative'));
    expect(form.save).toBeDisabled();
    expect(posts).toHaveLength(0);
  });

  test('B5-5: a dose or minimum that does not read is its field error; no request', async () => {
    const posts = recordBodies('POST', CATALOG);
    const form = await openCreate();
    const { user } = form;
    await user.type(form.name, 'Topaz-4');
    await user.selectOptions(form.category, 'Gübrə-dərman');
    await user.type(form.dose()!, '1.2.3');
    await user.type(form.minStock, '.');
    await user.click(form.save);
    expect(errorOf(form.dose())).toBe(t('validation.positiveNumber'));
    expect(errorOf(form.minStock)).toBe(t('validation.nonNegativeNumber'));
    expect(posts).toHaveLength(0);
  });

  test('B5-6: a prep material without a dose sends no dose unit; the backend refusing the unit is the field error under «Doza vahidi»', async () => {
    const posts = recordBodies('POST', CATALOG);
    const form = await openCreate();
    const { user } = form;
    await user.type(form.name, 'Mis-2');
    await user.selectOptions(form.category, 'Gübrə-dərman');
    await user.type(form.phi()!, '3');
    await user.click(form.save);
    await waitFor(() => expect(material('f1', 'Mis-2')).toBeDefined());
    expect(posts[0]!.body).toMatchObject({ doseNormMilli: null, doseUnit: null, phiDays: 3 });
    server.use(
      http.post(`${v1}/materials/catalog`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'dose unit',
              rule: '3.7.5-preparation',
              details: { field: 'doseUnit' },
            },
          },
          { status: 422 },
        ),
      ),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(screen.getByRole('button', { name: t('registry.catalog.primary.materials') }));
    const second = formOf(
      await screen.findByRole('dialog', { name: t('registry.catalog.newTitle.materials') }),
    );
    await waitFor(() => expect(second.unit).toBeEnabled());
    await user.type(second.name, 'Mis-3');
    await user.selectOptions(second.category, 'Gübrə-dərman');
    await user.type(second.dose()!, '0,5');
    await user.click(second.save);
    await waitFor(() => expect(errorOf(second.doseUnit())).toBe(t('validation.required')));
  });

  test('B5-7: Ting for Armud sends seedlingProductId and the Piece unit; kq is 3.7.5-seedling under «Vahid»', async () => {
    const posts = recordBodies('POST', CATALOG);
    const form = await openCreate();
    const { user } = form;
    await user.type(form.name, 'Armud tingi');
    await user.selectOptions(form.category, 'Ting');
    await user.selectOptions(form.crop()!, 'Armud');
    await user.selectOptions(form.unit, 'kq');
    await user.click(form.save);
    await waitFor(() =>
      expect(errorOf(form.unit)).toBe(t('registry.catalog.materials.form.seedlingUnit')),
    );
    expect(posts[0]!.body).toMatchObject({
      isPreparation: false,
      seedlingProductId: 'prd-f1-armud',
      unitId: 'unit-kilogram',
    });
    expect(material('f1', 'Armud tingi')).toBeUndefined();
    await user.selectOptions(form.unit, 'əd');
    await user.click(form.save);
    await waitFor(() => expect(material('f1', 'Armud tingi')).toBeDefined());
    expect(keysOf(posts[1]!.body)).toEqual([
      'clientUuid',
      'farmId',
      'isPreparation',
      'minQuantityMilli',
      'name',
      'seedlingProductId',
      'unitId',
    ]);
    expect(posts[1]!.body).toMatchObject({ unitId: 'unit-piece' });
    expect(material('f1', 'Armud tingi')).toMatchObject({
      category: 'SEEDLING',
      productId: 'prd-f1-armud',
    });
  });

  test('B5-7: a second seedling of Alma is 3.7.5-seedling under the crop (one per product)', async () => {
    const form = await openCreate();
    await form.user.type(form.name, 'Alma tingi (MM106)');
    await form.user.selectOptions(form.category, 'Ting');
    await form.user.selectOptions(form.crop()!, 'Alma');
    await form.user.click(form.save);
    await waitFor(() =>
      expect(errorOf(form.crop())).toBe(t('registry.catalog.materials.form.seedlingTaken')),
    );
    expect(material('f1', 'Alma tingi (MM106)')).toBeUndefined();
  });

  test('B5-8 (Q252 a, Q494 a): a tara-like inventory name warns without a reason field; no similarReason is sent', async () => {
    const previews = recordBodies('POST', /\/v1\/materials\/catalog\/preview$/);
    const posts = recordBodies('POST', CATALOG);
    const form = await openCreate();
    await form.user.type(form.name, 'Plastik yeşik qutusu');
    expect(
      await within(form.dialog).findByText(
        t('registry.catalog.materials.taraWarning', { tara: 'Plastik yeşik' }),
      ),
    ).toBeInTheDocument();
    expect(t('registry.catalog.materials.taraWarning', { tara: 'X' })).not.toMatch(/səbəb/);
    expect(within(form.dialog).queryByPlaceholderText(/səbəb/)).toBeNull();
    expect(form.save).toBeEnabled();
    expect(previews.length).toBeGreaterThan(0);
    await form.user.click(form.save);
    await waitFor(() => expect(material('f1', 'Plastik yeşik qutusu')).toBeDefined());
    expect(posts[0]!.body).not.toHaveProperty('similarReason');
  });

  test('B5-9: «Topaz 100ec» asks ?farmId&similarTo and shows the hint', async () => {
    const reads = recordBodies('GET', CATALOG);
    const form = await openCreate();
    await form.user.type(form.name, 'Topaz 100ec');
    expect(
      await within(form.dialog).findByText(
        t('registry.catalog.similarName', { names: '«Topaz 100 EC»' }),
      ),
    ).toBeInTheDocument();
    expect(reads.map((read) => queryOf(read.url)).find((query) => 'similarTo' in query)).toEqual({
      farmId: 'f1',
      similarTo: 'Topaz 100ec',
    });
  });

  test('B5-10 (Q257 a): Topaz Gübrə-dərman → İnventar: the app confirm; cancel sends nothing; confirm clears the label fields in one PATCH', async () => {
    const patches = recordBodies('PATCH', ONE);
    const form = await openEdit('Topaz 100 EC');
    const { user } = form;
    await user.selectOptions(form.category, 'İnventar');
    await user.click(form.save);
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.catalog.materials.clear.title'),
    });
    expect(
      within(confirm).getByText(
        t('registry.catalog.materials.clear.body', {
          category: 'İnventar',
          list: 'PHI 14 gün · əl işi 7 gün · maşın işi 3 gün · suvarma 6 saat · doza 40 ml/100L',
        }),
      ),
    ).toBeInTheDocument();
    await user.click(within(confirm).getByRole('button', { name: 'Ləğv et' }));
    expect(patches).toHaveLength(0);
    await user.click(form.save);
    const again = await screen.findByRole('dialog', {
      name: t('registry.catalog.materials.clear.title'),
    });
    await user.click(
      within(again).getByRole('button', { name: t('registry.catalog.materials.clear.confirm') }),
    );
    expect(await screen.findByText('Topaz 100 EC yeniləndi')).toBeInTheDocument();
    expect(patches).toHaveLength(1);
    expect(keysOf(patches[0]!.body)).toEqual([
      'activeIngredient',
      'doseNormMilli',
      'doseUnit',
      'farmId',
      'isPreparation',
      'minQuantityMilli',
      'name',
      'phiDays',
      'reiHandDays',
      'reiMachineDays',
      'seedlingProductId',
      'unitId',
      'updatedAt',
      'washHours',
    ]);
    expect(patches[0]!.body).toMatchObject({
      farmId: 'f1',
      unitId: 'unit-litre',
      isPreparation: false,
      seedlingProductId: null,
      phiDays: null,
      activeIngredient: null,
      doseNormMilli: null,
      doseUnit: null,
      reiHandDays: null,
      reiMachineDays: null,
      washHours: null,
    });
    expect(material('f1', 'Topaz 100 EC')).toMatchObject({ category: 'INVENTORY', dose: null });
    expect(material('f1', 'Topaz 100 EC')?.phiDays).toBeUndefined();
    // The stored unit text stays as it was (the unit did not change).
    expect(material('f1', 'Topaz 100 EC')?.unit).toBe('L');
  });

  test('B5-10: the mock refuses isPreparation false with a label value left (422 3.7.5-preparation)', async () => {
    const rows = (await send('sahib@shoomla.az', 'GET', '/materials/catalog?farmId=f1&limit=100'))
      .data as { id: string; updatedAt: string }[];
    const refused = await send('sahib@shoomla.az', 'PATCH', '/materials/catalog/mat-f1-topaz', {
      farmId: 'f1',
      updatedAt: rows.find((row) => row.id === 'mat-f1-topaz')!.updatedAt,
      isPreparation: false,
    });
    expect([refused.status, refused.error?.rule]).toEqual([422, '3.7.5-preparation']);
  });

  test('B5-11 (Q495 a): «+ Yeni vahid» posts the unit first, then the material with its id', async () => {
    const units = recordBodies('POST', /\/v1\/units$/);
    const posts = recordBodies('POST', CATALOG);
    const form = await openCreate();
    const { user, dialog } = form;
    await user.type(form.name, 'Damcı lenti');
    await user.selectOptions(form.unit, t('registry.catalog.tasks.form.unitNew'));
    await user.type(within(dialog).getByRole('textbox', { name: 'Yeni vahid adı' }), 'rulon');
    await user.type(within(dialog).getByRole('textbox', { name: 'Qısaltma' }), 'rl');
    await user.click(form.save);
    await waitFor(() => expect(material('f1', 'Damcı lenti')).toBeDefined());
    expect(keysOf(units[0]!.body)).toEqual(['clientUuid', 'name', 'shortName']);
    const created = db.units.find((item) => item.name === 'rulon')!;
    expect(posts[0]!.body).toMatchObject({ unitId: created.id });
    expect(material('f1', 'Damcı lenti')?.unit).toBe('rulon');
    expect(await screen.findByText('Vahid əlavə olundu: rulon (rl)')).toBeInTheDocument();
  });

  test('B5-11 (Q495 a): a material the backend refuses keeps its new unit; the select holds it', async () => {
    server.use(
      http.post(`${v1}/materials/catalog`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
      ),
    );
    const form = await openCreate();
    const { user, dialog } = form;
    await user.type(form.name, 'Damcı lenti 2');
    await user.selectOptions(form.unit, t('registry.catalog.tasks.form.unitNew'));
    await user.type(within(dialog).getByRole('textbox', { name: 'Yeni vahid adı' }), 'kisə');
    await user.type(within(dialog).getByRole('textbox', { name: 'Qısaltma' }), 'ks');
    await user.click(form.save);
    expect(await screen.findByText(t('common.errors.generic'))).toBeInTheDocument();
    const created = db.units.find((item) => item.name === 'kisə');
    expect(created).toBeDefined();
    await waitFor(() => expect(form.unit).toHaveValue(created!.id));
    expect(within(dialog).queryByRole('textbox', { name: 'Yeni vahid adı' })).toBeNull();
  });

  test('B5-11 (Q495 a): a writer of one orchard sees no «+ Yeni vahid»', async () => {
    const email = managerOfOneFarm();
    const { unit } = await openCreate(email);
    expect(optionsOf(unit)).not.toContain(t('registry.catalog.tasks.form.unitNew'));
  });

  test('B5-12: a unit change on «Topaz 100 EC» (batches) sends unitId; 422 3.7.5-unit is the field error under «Vahid»', async () => {
    const patches = recordBodies('PATCH', ONE);
    const form = await openEdit('Topaz 100 EC');
    expect(form.unit).toHaveValue('unit-litre');
    expect(form.unit).toHaveDisplayValue('L');
    await form.user.selectOptions(form.unit, 'kq');
    await form.user.click(form.save);
    await waitFor(() =>
      expect(errorOf(form.unit)).toBe(t('registry.catalog.materials.form.unitLocked')),
    );
    expect(patches[0]!.body).toMatchObject({ farmId: 'f1', unitId: 'unit-kilogram' });
    expect(material('f1', 'Topaz 100 EC')?.unit).toBe('L');
  });

  test('B5-13: switching «Anker» off sends {farmId, updatedAt, active}; the purchase drawer no longer offers it', async () => {
    const patches = recordBodies('PATCH', ONE);
    const { user, table } = await openMaterials();
    await user.click(within(rowOf(table, 'Anker')).getByRole('switch'));
    const confirm = await screen.findByRole('dialog', {
      name: t('registry.deactivate.title', { name: 'Anker' }),
    });
    await user.click(
      within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }),
    );
    await waitFor(() => expect(material('f1', 'Anker')?.active).toBe(false));
    expect(keysOf(patches[0]!.body)).toEqual(['active', 'farmId', 'updatedAt']);
    expect(patches[0]!.body).toMatchObject({ farmId: 'f1', active: false });
    cleanup();
    const purchase = renderApp(MODULE_PATHS.materials);
    await purchase.user.click(await screen.findByRole('button', { name: t('materials.purchase') }));
    const drawer = await screen.findByRole('dialog', { name: t('materials.purchaseForm.title') });
    await purchase.user.click(
      within(drawer).getByLabelText(new RegExp(`^${t('materials.purchaseForm.material')}`)),
    );
    await within(drawer).findAllByRole('option');
    const options = within(drawer)
      .getAllByRole('option')
      .map((option) => option.textContent);
    expect(options).toContain('Məftil');
    expect(options).not.toContain('Anker');
  });

  // FINAL-2026-12 FF-b-3 (docs/inventory/drafts/ff-frontend-fixes.md FF-b3): `stock.unit` is the unit's stored short;
  // the dialog labels the stock by the material's own unit, a system unit in the app language.
  test('FF-b-3: the stock block labels the quantity by the material row unit, not the stored short', async () => {
    server.use(
      http.get(`${v1}/materials/catalog/:id/delete-impact`, () =>
        HttpResponse.json({
          data: { linkedCount: 0, blocked: true, stock: { milli: 4_000, unit: 'litres' } },
        }),
      ),
    );
    const form = await openEdit('Topaz 100 EC');
    await form.user.click(
      within(form.dialog).getByRole('button', { name: t('common.actions.delete') }),
    );
    const confirm = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    // Topaz is measured in the system litre: «L» from the app's label, not the sent «litres».
    expect(
      await within(confirm).findByText(t('registry.catalog.blocked.materialStock', { qty: '4 L' })),
    ).toBeInTheDocument();
  });

  test('B5-14 (Q494 a): Topaz (stock left), no impact route: the plain confirm, DELETE ?farmId=f1 → 422 3.7.5-stock → error toast', async () => {
    server.use(
      http.get(`${v1}/materials/catalog/:id/delete-impact`, () =>
        HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'no route' } }, { status: 404 }),
      ),
    );
    const answers = recordAnswers('DELETE', ONE);
    const form = await openEdit('Topaz 100 EC');
    await form.user.click(
      within(form.dialog).getByRole('button', { name: t('common.actions.delete') }),
    );
    const confirm = await screen.findByRole('dialog', { name: t('registry.delete.title') });
    const button = within(confirm).getByRole('button', { name: t('common.actions.delete') });
    await waitFor(() => expect(button).toBeEnabled());
    await form.user.click(button);
    expect(
      await screen.findByText(t('registry.catalog.blocked.materialStockRefused')),
    ).toBeInTheDocument();
    await waitFor(() => expect(answers[0]?.json).not.toBeNull());
    expect(queryOf(answers[0]!.url)).toEqual({ farmId: 'f1' });
    expect([
      answers[0]!.status,
      (answers[0]!.json as { error: { rule: string } }).error.rule,
    ]).toEqual([422, '3.7.5-stock']);
    expect(material('f1', 'Topaz 100 EC')).toBeDefined();
  });

  test('B5-14: a free material answers 200 with the row as it was deleted; a base row 422 R-33', async () => {
    const deleted = await send(
      'sahib@shoomla.az',
      'DELETE',
      '/materials/catalog/mat-f1-glove?farmId=f1',
    );
    expect(deleted.status).toBe(200);
    expect(
      keysOf(deleted.data as Record<string, unknown>).filter((key) => key !== 'stock'),
    ).toEqual(DTO_KEYS);
    expect(deleted.data).toMatchObject({ id: 'mat-f1-glove', name: 'Əlcək' });
    const base = await send(
      'sahib@shoomla.az',
      'DELETE',
      '/materials/catalog/mat-f1-anchor?farmId=f1',
    );
    expect([base.status, base.error?.rule]).toEqual([422, 'R-33']);
  });

  test('B5-15: the purchase drawer reads the DTO (base rows by label); openapi rows without extras parse', async () => {
    answerCatalog([
      dtoRow({ id: 'm-wire', systemKey: 'WIRE', name: 'Wire', unitId: 'unit-metre' }),
      dtoRow({ id: 'm-lent', name: 'Lent' }),
      dtoRow({ id: 'm-off', name: 'Söndürülmüş', active: false }),
    ]);
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f1' });
    const { user } = renderApp(MODULE_PATHS.materials);
    await user.click(await screen.findByRole('button', { name: t('materials.purchase') }));
    const drawer = await screen.findByRole('dialog', { name: t('materials.purchaseForm.title') });
    await user.click(
      within(drawer).getByLabelText(new RegExp(`^${t('materials.purchaseForm.material')}`)),
    );
    await within(drawer).findAllByRole('option');
    const options = within(drawer)
      .getAllByRole('option')
      .map((option) => option.textContent);
    expect(options).toEqual(expect.arrayContaining(['Məftil', 'Lent']));
    expect(options).not.toContain('Wire');
    expect(options).not.toContain('Söndürülmüş');
  });

  test('B5-15 (en): the purchase drawer names a base material in English', async () => {
    await inEnglish();
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f1' });
    const { user } = renderApp(MODULE_PATHS.materials);
    await user.click(await screen.findByRole('button', { name: t('materials.purchase') }));
    const drawer = await screen.findByRole('dialog', { name: t('materials.purchaseForm.title') });
    await user.click(
      within(drawer).getByLabelText(new RegExp(`^${t('materials.purchaseForm.material')}`)),
    );
    await within(drawer).findAllByRole('option');
    const options = within(drawer)
      .getAllByRole('option')
      .map((option) => option.textContent);
    expect(options).toContain('Anchor');
    expect(options).not.toContain('Anker');
  });

  test('Q498 a: a typed base label («məftil») is refused by the app: create toasts the base row, rename is the field error; nothing is sent', async () => {
    const posts = recordBodies('POST', CATALOG);
    const patches = recordBodies('PATCH', ONE);
    const form = await openCreate();
    await form.user.type(form.name, 'məftil');
    await form.user.click(form.save);
    expect(
      await screen.findByText(t('registry.catalog.materials.duplicate', { name: 'Məftil' })),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await form.user.click(
      within(rowOf(form.table, 'Əlcək')).getByRole('button', {
        name: `${t('common.actions.edit')}: Əlcək`,
      }),
    );
    const edit = formOf(
      await screen.findByRole('dialog', { name: t('registry.catalog.editTitle.materials') }),
    );
    await form.user.clear(edit.name);
    await form.user.type(edit.name, 'MƏFTİL');
    await form.user.click(edit.save);
    await waitFor(() =>
      expect(errorOf(edit.name)).toBe(t('registry.catalog.renameDuplicate', { name: 'Məftil' })),
    );
    expect(posts).toHaveLength(0);
    expect(patches).toHaveLength(0);
  });

  test('3.10.5-unique without details (BR-26 open): the create names the typed text under «Ad»', async () => {
    server.use(
      http.post(`${v1}/materials/catalog`, () =>
        HttpResponse.json(
          { error: { code: 'VALIDATION', message: 'taken', rule: '3.10.5-unique' } },
          { status: 422 },
        ),
      ),
    );
    const form = await openCreate();
    await form.user.type(form.name, 'Yeni şey');
    await form.user.click(form.save);
    await waitFor(() =>
      expect(errorOf(form.name)).toBe(t('registry.catalog.materials.taken', { name: 'Yeni şey' })),
    );
  });
});
