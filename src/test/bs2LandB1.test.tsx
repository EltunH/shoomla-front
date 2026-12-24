// Slice B1 (docs/backend/sync-2026-12/b1.md): the orchards and land screens against the finished backend contract, one
// block per fix F-1 .. F-10 of that table.
import { screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { productsQueryOptions } from '@/features/land/api/useLandQueries';
import {
  NEW_TRELLIS,
  toFormValues,
  toPreviewRequest,
  toTenureFields,
  toTrellisRequest,
  withoutGroup,
} from '@/features/land/parcelFields';
import { parcelFormSchema } from '@/features/land/schemas';
import type { ParcelFormValues } from '@/features/land/types';
import { wizardErrorOf } from '@/features/land/wizardErrors';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import { ApiError } from '@/shared/api';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { PARSEL_TERMS } from './terms';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;

function bodies(method: string, suffix: RegExp) {
  const seen: Promise<Record<string, unknown>>[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === method && suffix.test(new URL(request.url).pathname))
      seen.push(request.clone().json() as Promise<Record<string, unknown>>);
  };
  server.events.on('request:start', on);
  onTestFinished(() => server.events.removeListener('request:start', on));
  return seen;
}
function gets(suffix: string) {
  const seen: string[] = [];
  const on = ({ request }: { request: Request }) => {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname.endsWith(suffix)) seen.push(url.search);
  };
  server.events.on('request:start', on);
  onTestFinished(() => server.events.removeListener('request:start', on));
  return seen;
}
const refuse = (status: number, error: object) =>
  HttpResponse.json({ error: { message: 'refused', ...error } }, { status });

async function sahib(method: string, path: string, body?: object) {
  const user = USERS.find((item) => item.email === 'sahib@shoomla.az')!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { status: response.status, json: (await response.json()) as { data: unknown } };
}
/** The Aqronom writes land on Quba, still without «Pul məbləğlərini görür» (its default). */
async function giveLandToAgronomist() {
  const { json } = await sahib('GET', '/roles?farmId=f1');
  const row = (json.data as { role: string; updatedAt: string }[]).find(
    (item) => item.role === 'AGRONOMIST',
  )!;
  const result = await sahib('PUT', '/roles/AGRONOMIST/modules/orchards', {
    farmId: 'f1',
    level: 'FULL',
    updatedAt: row.updatedAt,
  });
  expect(result.status).toBe(200);
}

type User = ReturnType<typeof renderApp>['user'];
const field = (drawer: HTMLElement, key: ParseKeys) =>
  within(drawer).getByLabelText(t(key), { exact: false });
async function clickPrimary(user: User, drawer: HTMLElement, name: string) {
  const button = within(drawer).getByRole('button', { name });
  await waitFor(() => expect(button).toBeEnabled());
  await new Promise((resolve) => setTimeout(resolve, 450));
  await user.click(button);
}
const next = (user: User, drawer: HTMLElement) => clickPrimary(user, drawer, t('land.wizard.next'));

function openParcel(id: string, selection = 'f1', email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(ROUTES.parcel(id));
}
function openLand(selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs('sahib@shoomla.az');
  return renderApp(MODULE_PATHS.orchards);
}
async function openEdit(id: string, email?: string) {
  const view = openParcel(id, 'f1', email);
  const edit = await screen.findByRole('button', { name: t('land.detail.edit') });
  await waitFor(() => expect(edit).toBeEnabled());
  await view.user.click(edit);
  return { ...view, drawer: await screen.findByRole('dialog') };
}
async function openCreate() {
  const view = openLand();
  await screen.findByRole('table');
  await view.user.click(
    screen.getByRole('button', { name: t('land.add', { term: t('farm.terms.level2') }) }),
  );
  const drawer = await screen.findByRole('dialog');
  await view.user.click(field(drawer, 'land.wizard.product'));
  await view.user.click(await within(drawer).findByRole('option', { name: /^(Alma|Apple)$/ }));
  return { ...view, drawer };
}

const VALUES: ParcelFormValues = {
  ...toFormValues(null, null, { farmId: 'f1', rowSpacingCm: 400, startPoint: 'Kənd tərəfi' }),
  productId: 'prd-f1-alma',
  rowGroups: [{ rowCount: '5', treesPerRow: '', length: '50' }],
};
const fails = (change: Partial<ParcelFormValues>) =>
  (parcelFormSchema.safeParse({ ...VALUES, ...change }).error?.issues ?? []).map((issue) =>
    issue.path.join('.'),
  );
const group = (change: Partial<ParcelFormValues['rowGroups'][number]>) => ({
  rowGroups: [{ rowCount: '5', treesPerRow: '', length: '50', ...change }],
});

describe('F-1 a lease without «Pul məbləğlərini görür»', () => {
  test('the segment leaves both money keys out, whatever the form holds', () => {
    const lease = { ...VALUES, tenure: 'LEASE' as const, leaseFee: '50' };
    expect(toTenureFields(lease, true)).toMatchObject({ leaseFee: 5_000, leasePay: 'ANNUAL' });
    const hidden = toTenureFields(lease, false);
    expect(hidden).not.toHaveProperty('leaseFee');
    expect(hidden).not.toHaveProperty('leasePay');
  });

  test('such a writer sees no money inputs and the edit is saved without the keys; the stored fee stays', async () => {
    const before = await sahib('GET', '/parcels/f1k2/tenure?farmId=f1');
    await giveLandToAgronomist();
    const patches = bodies('PATCH', /\/parcels\/f1k2\/tenure$/);
    const { user, drawer } = await openEdit('f1k2', 'aqronom@shoomla.az');
    const contract = await within(drawer).findByLabelText(t('land.wizard.contractNo'));
    expect(within(drawer).queryByLabelText(t('land.wizard.leaseFee'))).toBeNull();
    expect(within(drawer).queryByLabelText(t('land.wizard.leasePay'))).toBeNull();
    await user.clear(contract);
    await user.type(contract, 'M-77');
    await next(user, drawer);
    await next(user, drawer);
    await next(user, drawer);
    await clickPrimary(user, drawer, t('common.actions.save'));
    await waitFor(() => expect(patches).toHaveLength(1));
    const body = await patches[0]!;
    expect(body).toMatchObject({ contractNo: 'M-77' });
    expect(body).not.toHaveProperty('leaseFee');
    expect(body).not.toHaveProperty('leasePay');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const after = await sahib('GET', '/parcels/f1k2/tenure?farmId=f1');
    const money = ({ json }: typeof after) => {
      const { leaseFee, leasePay } = json.data as Record<string, unknown>;
      return { leaseFee, leasePay };
    };
    expect(money(after)).toEqual(money(before));
  });
});

describe('F-11, F-12 found on the live run', () => {
  test('F-11 the stored landowner is shown when the parties list does not have it (403, switched off)', async () => {
    server.use(http.get(`${v1}/parties`, () => refuse(403, { code: 'FORBIDDEN_SCOPE' })));
    const { json } = await sahib('GET', '/parcels/f1k2/tenure?farmId=f1');
    const { ownerName } = json.data as { ownerName: string };
    const { drawer } = await openEdit('f1k2');
    expect(await within(drawer).findByRole('option', { name: ownerName })).toBeInTheDocument();
    expect(field(drawer, 'land.wizard.owner')).toHaveDisplayValue(ownerName);
  });

  test('F-12 the row groups line of the English detail has no raw term', async () => {
    await i18n.changeLanguage('en');
    onTestFinished(() => void i18n.changeLanguage('az'));
    db.parcels.find((item) => item.id === 'f1k1')!.rowGroups = [
      { rowCount: 2, lengthCm: 11_800 },
      { rowCount: 50, lengthCm: 30_500 },
    ];
    openParcel('f1k1');
    expect(await screen.findByText(/^Row groups —/)).not.toHaveTextContent('{{');
  });
});

describe('F-2 trellis lines of a removed row group', () => {
  test('only the lines of the kept groups go out, in the preview and in the write', () => {
    const trellis = {
      ...NEW_TRELLIS,
      lines: { '0.anchor': { quantity: '5' }, '1.anchor': { quantity: '7' } },
    };
    expect(toTrellisRequest(trellis, [0]).lines.map((line) => line.group)).toEqual([0]);
    const empty = { rowCount: '', treesPerRow: '', length: '' };
    const body = toPreviewRequest(
      { ...VALUES, rowGroups: [...VALUES.rowGroups, empty] },
      null,
      trellis,
    );
    expect(body.trellis?.lines.map((line) => line.group)).toEqual([0]);
  });
});

describe('F-13 the material lines stay with their own row group', () => {
  test('group 1 of three is removed: the line typed on group 2 is saved on it, not on the old group 3', async () => {
    const writes = bodies('POST', /\/parcels\/[^/]+\/trellis$/);
    const { user, drawer } = await openCreate();
    await next(user, drawer);
    const add = within(drawer).getByRole('button', { name: t('land.wizard.addGroup') });
    await user.click(add);
    await user.click(add);
    const inputs = (key: ParseKeys) => within(drawer).getAllByLabelText(t(key), { exact: false });
    for (const [index, [rows, length]] of [
      ['10', '100'],
      ['5', '80'],
      ['4', '60'],
    ].entries()) {
      await user.type(inputs('land.wizard.rowCount')[index]!, rows!);
      await user.type(inputs('land.wizard.length')[index]!, length!);
    }
    await next(user, drawer);
    await next(user, drawer);
    const quantity = async (group: number) =>
      (
        await within(
          await within(drawer).findByRole('region', {
            name: t('land.wizard.groupTitle', { n: group }),
          }),
        ).findAllByLabelText(/— (miqdar|quantity)$/)
      ).at(-1)!;
    await user.clear(await quantity(2));
    await user.type(await quantity(2), '7');
    await user.click(within(drawer).getByRole('button', { name: t('land.wizard.back') }));
    await user.click(within(drawer).getByRole('button', { name: t('land.wizard.back') }));
    await user.click(
      within(drawer).getByRole('button', { name: t('land.wizard.removeGroup', { n: 1 }) }),
    );
    await next(user, drawer);
    await next(user, drawer);
    expect(await quantity(1)).toHaveValue('7');
    await clickPrimary(user, drawer, t('land.wizard.create', { Term: t('farm.terms.level2') }));
    await waitFor(() => expect(writes).toHaveLength(1));
    expect((await writes[0]!).lines).toEqual([
      expect.objectContaining({ group: 0, quantityMilli: 7_000 }),
    ]);
  });

  test('an emptied group before it does not move a line; its own group removed takes it away', () => {
    const lines = { '0.anchor': { quantity: '5' }, '2.anchor': { quantity: '7' } };
    const trellis = { ...NEW_TRELLIS, lines };
    const full = { rowCount: '5', treesPerRow: '', length: '50' };
    const empty = { rowCount: '', treesPerRow: '', length: '' };
    const sent = (input: typeof trellis, rowGroups: ParcelFormValues['rowGroups']) =>
      toPreviewRequest({ ...VALUES, rowGroups }, null, input).trellis?.lines.map((line) => [
        line.group,
        line.quantityMilli,
      ]);
    expect(sent(trellis, [full, empty, full])).toEqual([
      [0, 5_000],
      [1, 7_000],
    ]);
    expect(withoutGroup(trellis, 0).lines).toEqual({ '1.anchor': { quantity: '7' } });
    expect(withoutGroup(trellis, 2).lines).toEqual({ '0.anchor': { quantity: '5' } });
  });
});

describe('F-14 a deleted kvartal is not asked for again', () => {
  test('no request names it after the DELETE', async () => {
    const seen: string[] = [];
    const on = ({ request }: { request: Request }) => {
      if (request.url.includes('f2k4')) seen.push(`${request.method} ${request.url}`);
    };
    server.events.on('request:start', on);
    onTestFinished(() => server.events.removeListener('request:start', on));
    const { user, router } = openParcel('f2k4', 'f2');
    await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: t('land.delete.confirm') }));
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.orchards));
    await screen.findByRole('table');
    const at = seen.findIndex((call) => call.startsWith('DELETE'));
    expect(at).toBeGreaterThan(-1);
    expect(seen.slice(at + 1)).toEqual([]);
  });
});

describe('F-3 the backend limits and a failed preview', () => {
  test('a typed 0 goes to the preview as null (its minimum is 1), a section as 0', () => {
    const body = toPreviewRequest(
      {
        ...VALUES,
        rowSpacing: '0',
        treeSpacing: '0,001',
        rowGroups: [{ rowCount: '0', treesPerRow: '0', length: '0' }],
        hasSections: true,
        sections: [{ length: '' }],
      },
      null,
      null,
    );
    expect(body).toMatchObject({
      rowSpacingCm: null,
      treeSpacingCm: null,
      rowGroups: [{ rowCount: null, lengthCm: null, treesPerRow: null }],
      sectionLengthsCm: [0],
    });
  });

  test('each figure stops at the backend limit', () => {
    expect(fails({})).toEqual([]);
    expect(fails({ rowSpacing: '100', treeSpacing: '100' })).toEqual([]);
    expect(fails({ rowSpacing: '100,01' })).toEqual(['rowSpacing']);
    expect(fails({ treeSpacing: '101' })).toEqual(['treeSpacing']);
    expect(fails({ rowSpacing: '0,001' })).toEqual(['rowSpacing']);
    expect(fails(group({ length: '10000' }))).toEqual([]);
    expect(fails(group({ length: '10000,1' }))).toEqual(['rowGroups.0.length']);
    expect(fails(group({ rowCount: '10000' }))).toEqual([]);
    expect(fails(group({ rowCount: '10001' }))).toContain('rowGroups.0.rowCount');
    expect(fails(group({ treesPerRow: '100001' }))).toEqual(['rowGroups.0.treesPerRow']);
    const divided = { hasSections: true, sections: [{ length: '50' }] };
    expect(fails({ ...divided, sectionGap: '101' })).toEqual(['sectionGap']);
    expect(fails({ ...divided, sections: [{ length: '10001' }] })).toEqual(['sections.0.length']);
    const lease = { tenure: 'LEASE' as const, ownerPartyId: 'x' };
    expect(fails({ ...lease, leaseFee: '450000' })).toEqual([]);
    expect(fails({ ...lease, leaseFee: '450000,01' })).toEqual(['leaseFee']);
  });

  test('10 000 rows together pass, one more is refused on the last group', () => {
    const of = (...counts: string[]) => ({
      rowGroups: counts.map((rowCount) => ({ rowCount, treesPerRow: '', length: '50' })),
    });
    expect(fails(of('6000', '4000'))).toEqual([]);
    expect(fails(of('6000', '4001'))).toEqual(['rowGroups.1.rowCount']);
  });

  test('a failed preview shows its error with a retry and keeps «Növbəti» grey; the retry frees it', async () => {
    let isDown = true;
    server.use(
      http.post(`${v1}/parcels/preview`, () =>
        isDown ? refuse(422, { code: 'VALIDATION' }) : undefined,
      ),
    );
    const { user, drawer } = await openCreate();
    await next(user, drawer);
    await user.type(field(drawer, 'land.wizard.rowCount'), '10');
    await user.type(field(drawer, 'land.wizard.length'), '100');
    const retry = await within(drawer).findByRole(
      'button',
      { name: t('common.actions.retry') },
      { timeout: 10_000 },
    );
    expect(within(drawer).getByRole('button', { name: t('land.wizard.next') })).toBeDisabled();
    isDown = false;
    await user.click(retry);
    await waitFor(() =>
      expect(within(drawer).getByRole('button', { name: t('land.wizard.next') })).toBeEnabled(),
    );
  });
});

describe('F-4, F-6 the refusals of a save', () => {
  const error = (init: Partial<ConstructorParameters<typeof ApiError>[0]>) =>
    wizardErrorOf(new ApiError({ status: 422, code: 'VALIDATION', message: 'x', ...init }));

  test('a length that cannot be derived is said on step 2', () => {
    const target = { kind: 'step', step: 1, messageKey: 'land.errors.rowGroups' };
    expect(error({ details: { field: 'rowGroups.1.lengthCm' } })).toEqual(target);
    expect(error({ details: [{ field: 'rowGroups', constraints: [] }] })).toEqual(target);
  });

  test('a closed period is not «touches planted rows»', () => {
    const locked = { status: 423, code: 'LOCKED' as const };
    expect(error({ ...locked, rule: 'R-52' })).toEqual({ kind: 'other' });
    expect(error({ ...locked, rule: 'R-19' })).toMatchObject({ messageKey: 'land.errors.locked' });
  });

  test('no text says that the server does not take something yet', () => {
    for (const lang of ['az', 'en']) {
      const errors = i18n.getResource(lang, 'translation', 'land.errors') as Record<string, string>;
      expect(Object.values(errors).join(' ')).not.toMatch(/Server hələ|The server does not/);
    }
  });

  test.each([
    [
      'a closed period with its date',
      423,
      {
        code: 'LOCKED',
        rule: 'R-52',
        details: { farmId: 'f2', lockDate: '2026-11-30', date: '2026-12-24' },
      },
      () => t('common.errors.periodLocked', { farm: 'Şamaxı Bağı', date: '30.11.2026' }),
    ],
    [
      'issued fuel without its document numbers',
      422,
      { code: 'VALIDATION', rule: '3.3.5-fuel', details: { workEntryCount: 1, fuelIssueCount: 1 } },
      () => t('land.delete.fuelNoDocs', PARSEL_TERMS),
    ],
  ])('the delete says %s', async (_, status, body, text) => {
    server.use(http.delete(`${v1}/parcels/f2k4`, () => refuse(status, body)));
    const { user } = openParcel('f2k4', 'f2');
    await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: t('land.delete.confirm') }));
    expect(await screen.findByText(text())).toBeInTheDocument();
  });
});

describe('F-5 the KPI row', () => {
  const farm = {
    id: 'f1',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    name: 'Quba Bağı',
    location: null,
    status: 'ACTIVE',
    parcelCount: 4,
    areaM2: 90_000,
    treeCount: 10,
    liveTreeCount: 10,
    ownedAreaM2: 30_000,
    leasedAreaM2: 60_000,
  };
  test('the split comes from the two areas of `FarmResponseDTO`', async () => {
    server.use(http.get(`${v1}/farms/f1`, () => HttpResponse.json({ data: farm })));
    openLand();
    expect(
      await screen.findByText(t('land.kpi.tenureSplit', { owned: 33, leased: 67 })),
    ).toBeInTheDocument();
  });

  test('«Bütün bağlar» asks no missing route and reads «—»', async () => {
    const rollup = gets('/farms/rollup');
    openLand('all');
    await screen.findByRole('table');
    const label = await screen.findByText(t('land.kpi.tenure'));
    expect(within(label.parentElement!).getByText('—')).toBeInTheDocument();
    expect(rollup).toHaveLength(0);
  });
});

describe('F-7 the English UI', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    return async () => {
      await i18n.changeLanguage('az');
    };
  });

  test('the timeline shows `noteEn` and `crewTextEn`', async () => {
    const base = { date: '2026-12-01', who: null };
    server.use(
      http.get(`${v1}/parcels/f1k1/timeline`, () =>
        HttpResponse.json({
          data: {
            counts: { all: 2, fieldWork: 1, planting: 0, structure: 1 },
            items: [
              {
                ...base,
                id: 'a',
                kind: 'STRUCTURE_UPDATED',
                note: 'kiçik düzəliş',
                noteEn: 'small edit',
              },
              {
                ...base,
                id: 'b',
                kind: 'FIELD_WORK',
                docNo: 'Sİ-1',
                workType: 'Budama',
                status: 'PENDING',
                isHarvest: false,
                actualMilli: null,
                unit: null,
                planText: null,
                harvest: [],
                note: null,
                noMaterialReason: null,
                crewText: 'İşçi 3 nəfər',
                crewTextEn: 'Worker 3 people',
                materials: [],
              },
            ],
            meta: { page: 1, limit: 15, total: 2, totalCapped: false },
          },
        }),
      ),
    );
    const { user } = openParcel('f1k1');
    const head = await screen.findByRole('button', {
      name: new RegExp(`^${t('land.history.title')}`),
    });
    if (head.getAttribute('aria-expanded') === 'false') await user.click(head);
    expect(await screen.findByText('small edit')).toBeInTheDocument();
    expect(screen.getByText(/Worker 3 people/)).toBeInTheDocument();
    expect(screen.queryByText(/nəfər/)).not.toBeInTheDocument();
  });

  test('step 4 names the norm lines in English', async () => {
    const { user, drawer } = await openCreate();
    await next(user, drawer);
    await user.type(field(drawer, 'land.wizard.rowCount'), '10');
    await user.type(field(drawer, 'land.wizard.length'), '100');
    await next(user, drawer);
    await next(user, drawer);
    expect(await within(drawer).findByRole('checkbox', { name: 'Wire' })).toBeInTheDocument();
    expect(within(drawer).queryByText('Məftil')).not.toBeInTheDocument();
  });
});

describe('F-8 a real failure is said', () => {
  test('the links read fails: a toast, no dialog', async () => {
    server.use(http.get(`${v1}/parcels/:id/links`, () => refuse(500, { code: 'INTERNAL' })));
    const { user } = openParcel('f2k4', 'f2');
    await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
    expect(await screen.findByText(t('common.errors.generic'))).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('the group totals fail: the error with a retry above the list, the list stays', async () => {
    server.use(http.get(`${v1}/parcels/groups`, () => refuse(500, { code: 'INTERNAL' })));
    openLand();
    expect(
      await screen.findByRole('button', { name: t('common.actions.retry') }),
    ).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });
});

describe('F-9 «Yeni bağ»', () => {
  async function openForm() {
    const view = openLand();
    await view.user.click(
      await screen.findByRole('button', { name: new RegExp(`^${t('shell.farmSwitcher')}`) }),
    );
    await view.user.click(
      await screen.findByRole('menuitem', { name: t('shell.farmCreate.open') }),
    );
    const dialog = await screen.findByRole('dialog', { name: t('shell.farmCreate.title') });
    return { ...view, dialog, name: field(dialog, 'shell.farmCreate.name') };
  }
  const answerName = (rule?: string) =>
    server.use(
      http.post(`${v1}/farms`, () =>
        refuse(422, { code: 'VALIDATION', ...(rule && { rule }), details: { field: 'name' } }),
      ),
    );

  test('name and region stop at 200 characters', async () => {
    const { dialog, name } = await openForm();
    expect(name).toHaveAttribute('maxlength', '200');
    expect(field(dialog, 'shell.farmCreate.region')).toHaveAttribute('maxlength', '200');
  });

  test('«used name» only for the uniqueness rule, any other refusal of the name is general', async () => {
    answerName();
    const { user, dialog, name } = await openForm();
    await user.type(name, 'QA Bağ');
    const save = within(dialog).getByRole('button', { name: t('shell.farmCreate.save') });
    await user.click(save);
    expect(await screen.findByText(t('common.errors.generic'))).toBeInTheDocument();
    expect(within(dialog).queryByText(t('shell.farmCreate.duplicate'))).toBeNull();
    answerName('3.10.5-unique');
    await user.click(save);
    expect(await within(dialog).findByText(t('shell.farmCreate.duplicate'))).toBeInTheDocument();
  });
});

test('F-10 products: every page is read, the answer keeps its `items`', async () => {
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const product = (n: number) => ({
    id: `p${String(n)}`,
    farmId: 'f1',
    systemKey: null,
    name: `Meyvə ${String(n)}`,
    lifespanYears: null,
    active: true,
  });
  server.use(
    http.get(`${v1}/products`, ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get('page') ?? 1);
      const all = Array.from({ length: 101 }, (_, index) => product(index + 1));
      return HttpResponse.json({
        data: all.slice((page - 1) * 100, page * 100),
        meta: { page, limit: 100, total: 101, totalCapped: false },
      });
    }),
  );
  const { items } = await productsQueryOptions('f1').queryFn({
    signal: new AbortController().signal,
  });
  expect(items).toHaveLength(101);
  expect(items.at(-1)?.name).toBe('Meyvə 101');
});
