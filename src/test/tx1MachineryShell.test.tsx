// TX1 «Texnika»: the route, the role gates and the banner, the tab chips, the machine list, the empty states (inventory
// docs/inventory/drafts/tx1-machinery-shell.md, behaviour table B1-1 .. B1-21; map wiki/prototype/Machinery Logic.md
// §1 .. §5, §11). The mock answers the backend's `GET /v1/machines?farmId&machineClass&page&limit` (card + figures).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { alertTarget } from '@/features/alerts/alertRoutes';
import type { Alert } from '@/features/alerts/schemas';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
type Item = ApiSchemas['MachineListItemResponseDTO'];
type Figures = Item['figures'];

const figures = (over: Partial<Figures> = {}): Figures => ({
  usedMilli: 0,
  counterMilli: 0,
  serviceDue: false,
  inspectionDays: null,
  fuelValue: 0,
  fuelIssueValue: 0,
  fuelExpenseValue: 0,
  fuelMilli: 0,
  fuelRateLitresMilli: 0,
  fuelRateHoursMilli: 0,
  fuelPerHourMilli: null,
  fuelNormExceeded: false,
  repairValue: 0,
  otherValue: 0,
  costPerHour: null,
  depreciation: null,
  ...over,
});

const item = (over: Partial<Item> & { id: string; name: string }): Item => ({
  createdAt: '2026-09-01T08:00:00.000Z',
  updatedAt: '2026-09-01T08:00:00.000Z',
  farmId: 'f1',
  machineClass: 'SELF_PROPELLED',
  typeId: 'mt-f1-TRACTOR',
  model: null,
  buyYear: null,
  buyPrice: 1,
  lifeYears: 10,
  baseHoursMilli: 0,
  nextServiceMilli: null,
  driverId: null,
  fuelNormMilli: null,
  sprayerTankMilli: null,
  inspectionDueOn: null,
  typeSystemKey: 'TRACTOR',
  typeName: 'Tractor',
  driverName: null,
  figures: figures(),
  ...over,
});

const MTZ = item({
  id: 'mc-f1-mtz82',
  name: 'Belarus MTZ-82',
  model: 'Trl-45',
  driverId: 'emp-f1-3',
  nextServiceMilli: 3_250_000,
  figures: figures({ counterMilli: 3_208_500, costPerHour: 13_929 }),
});
const NEW = item({ id: 'mc-x', name: 'dwadwwq' });
const SPRAYER = item({
  id: 'mc-f1-sprayer',
  name: 'Çiləyici',
  machineClass: 'IMPLEMENT',
  typeId: 'mt-f1-TRAILER',
  model: 't-722',
  figures: figures({
    counterMilli: null,
    depreciation: { yearly: 1, accumulated: 0, residual: 1_400_000 },
  }),
});

/** `GET /v1/machines` answered from these rows per class, paged as the backend pages. */
function serve(rows: { SELF_PROPELLED: Item[]; IMPLEMENT: Item[] }) {
  server.use(
    http.get(`${v1}/machines`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const list =
        rows[params.get('machineClass') === 'IMPLEMENT' ? 'IMPLEMENT' : 'SELF_PROPELLED'];
      const page = Number(params.get('page') ?? 1);
      const limit = Number(params.get('limit') ?? 20);
      return HttpResponse.json({
        data: list.slice((page - 1) * limit, page * limit),
        meta: { page, limit, total: list.length, totalCapped: false },
      });
    }),
    // TX2: an opened row reads its card; a row of these lists is found (a 404 would close the card).
    http.get(`${v1}/machines/:id`, ({ params }) => {
      const found = [...rows.SELF_PROPELLED, ...rows.IMPLEMENT].find((row) => row.id === params.id);
      return HttpResponse.json({ data: { ...found, lastService: null, deletedAt: null } });
    }),
  );
}

function open(email = 'sahib@shoomla.az', farm = 'f1', path: string = MODULE_PATHS.machinery) {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  return renderApp(path);
}

const chip = (name: RegExp) => screen.findByRole('tab', { name });
const row = (name: string) => screen.findByRole('button', { name: new RegExp(`^${name}`) });

test('T1 B1-1: the Sahib opens /machinery: chips with counts, the add button, rows with figures, footer, no banner', async () => {
  serve({ SELF_PROPELLED: [MTZ, NEW], IMPLEMENT: [SPRAYER] });
  const reads = recordRequests('GET', /\/v1\/machines$/);
  open();
  expect(await chip(/^Özügedən · 2$/)).toHaveAttribute('aria-selected', 'true');
  expect(await chip(/^Aqreqat · 1$/)).toHaveAttribute('aria-selected', 'false');
  expect(screen.getByRole('tab', { name: 'Yanacaq' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Özügedən əlavə et' })).toBeVisible();
  const mtz = await row('Belarus MTZ-82');
  expect(mtz).toHaveAttribute('aria-expanded', 'false');
  const box = within(mtz);
  expect(await box.findByText('Traktor Trl-45 · Quba Bağı · Elnur Məmmədov')).toBeVisible();
  expect(box.getByText('Motor-saat')).toBeVisible();
  expect(box.getByText(/^3\s208,5 saat$/)).toBeVisible();
  expect(box.getByText(/^3\s250 saat$/)).toBeVisible();
  expect(box.getByText(/^139,29\s₼\/saat$/)).toBeVisible();
  const fresh = within(await row('dwadwwq'));
  expect(fresh.getByText('0 saat')).toBeVisible();
  expect(fresh.getByText('təyin olunmayıb')).toBeVisible();
  expect(fresh.getByText('—')).toBeVisible();
  // LT (owner 2026-12-20): the caption moved into the «i» (ltMachineryText.test.tsx reads it).
  expect(screen.queryByText(/^Motor-saat iş qeydlərindən yığılır/)).toBeNull();
  expect(
    within(screen.getByRole('tablist', { name: 'Texnika' }).parentElement!).getByRole('button', {
      name: t('common.explain'),
    }),
  ).toBeVisible();
  expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull();
  expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  const urls = reads.map((url) => Object.fromEntries(new URL(url).searchParams));
  expect(urls).toContainEqual({
    farmId: 'f1',
    machineClass: 'SELF_PROPELLED',
    page: '1',
    limit: '100',
  });
  expect(urls).toContainEqual({ farmId: 'f1', machineClass: 'IMPLEMENT', page: '1', limit: '1' });
});

test('T2 B1-2: the Aqreqat tab reads IMPLEMENT and shows «Təmir / baxım» and «Qalıq dəyər»', async () => {
  serve({ SELF_PROPELLED: [MTZ], IMPLEMENT: [SPRAYER] });
  const { user, router } = open();
  await user.click(await chip(/^Aqreqat · 1$/));
  const box = within(await row('Çiləyici'));
  expect(box.getByText('Təmir / baxım')).toBeVisible();
  expect(box.getByText(/^0\s₼$/)).toBeVisible();
  expect(box.getByText('Qalıq dəyər')).toBeVisible();
  expect(box.getByText(/^14\s000\s₼$/)).toBeVisible();
  expect(box.getByText('təyin olunmayıb')).toBeVisible();
  expect(box.getByText('Qoşqu t-722 · Quba Bağı')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Aqreqat əlavə et' })).toBeVisible();
  expect(router.state.location.search).toBe('?tab=implements');
});

test('T3 B1-3 .. B1-5, B1-19: one card open at a time; a tab change closes it; Escape does nothing', async () => {
  serve({ SELF_PROPELLED: [MTZ, NEW], IMPLEMENT: [SPRAYER] });
  const { user } = open();
  const first = await row('Belarus MTZ-82');
  const second = await row('dwadwwq');
  await user.click(first);
  expect(first).toHaveAttribute('aria-expanded', 'true');
  await user.click(second);
  expect(second).toHaveAttribute('aria-expanded', 'true');
  expect(first).toHaveAttribute('aria-expanded', 'false');
  await user.keyboard('{Escape}');
  await user.click(document.body);
  expect(second).toHaveAttribute('aria-expanded', 'true');
  await user.click(second);
  expect(second).toHaveAttribute('aria-expanded', 'false');
  await user.dblClick(second);
  expect(second).toHaveAttribute('aria-expanded', 'false');
  await user.click(second);
  await user.click(await chip(/^Aqreqat/));
  await user.click(await chip(/^Özügedən/));
  expect(await row('dwadwwq')).toHaveAttribute('aria-expanded', 'false');
});

test('T4 B1-6: «Bütün bağlar» reads each orchard, sums the counts, hides the add button and shows the notice', async () => {
  const reads = recordRequests('GET', /\/v1\/machines$/);
  open('teskilat@shoomla.az', 'all');
  expect(await chip(/^Özügedən · 3$/)).toBeVisible();
  expect(await chip(/^Aqreqat · 2$/)).toBeVisible();
  expect(await screen.findByText(t('machinery.allFarmsNotice'))).toBeVisible();
  expect((await screen.findAllByText(/· Sezon Bağı/)).length).toBe(2);
  expect(await screen.findAllByText(/· Böyük Bağ/)).toHaveLength(1);
  expect(screen.queryByRole('button', { name: /əlavə et/ })).toBeNull();
  const farms = new Set(reads.map((url) => new URL(url).searchParams.get('farmId')));
  expect(farms).toEqual(new Set(['f4', 'f5']));
});

test('T5 B1-7: `serviceDue` gives the «baxım vaxtı» chip and the amber «— vaxtıdır» figure', async () => {
  serve({
    SELF_PROPELLED: [
      item({
        id: 'mc-due',
        name: 'QA-Traktor',
        nextServiceMilli: 105_000,
        figures: figures({ counterMilli: 106_000, serviceDue: true, costPerHour: 1_500 }),
      }),
    ],
    IMPLEMENT: [],
  });
  open();
  const box = within(await row('QA-Traktor'));
  expect(box.getByText('baxım vaxtı')).toBeVisible();
  expect(box.getByText('105 saat — vaxtıdır')).toHaveClass('text-warning');
  expect(box.getByText(/^15\s₼\/saat$/)).toBeVisible();
});

test('T6 B1-8 .. B1-10: empty orchard box with the tab’s button; empty tab box; top button only with machines', async () => {
  const { user } = open('yeni@shoomla.az', 'f3');
  expect(await chip(/^Özügedən · 0$/)).toBeVisible();
  expect(await chip(/^Aqreqat · 0$/)).toBeVisible();
  expect(await screen.findByText('Bu bağda texnika qeydi yoxdur')).toBeVisible();
  expect(screen.getByText(/^Traktor, çiləyici və s\./)).toBeVisible();
  expect(screen.getByRole('button', { name: '+ Özügedən əlavə et' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Özügedən əlavə et' })).toBeNull();
  // LT (owner 2026-12-20): the caption moved into the «i» (ltMachineryText.test.tsx reads it).
  expect(screen.queryByText(/^Motor-saat iş qeydlərindən yığılır/)).toBeNull();
  expect(
    within(screen.getByRole('tablist', { name: 'Texnika' }).parentElement!).getByRole('button', {
      name: t('common.explain'),
    }),
  ).toBeVisible();
  await user.click(await chip(/^Aqreqat/));
  expect(await screen.findByRole('button', { name: '+ Aqreqat əlavə et' })).toBeVisible();
});

test('T6 B1-10: an orchard with machines but none of the open class: the empty tab box, the top button stays', async () => {
  serve({ SELF_PROPELLED: [MTZ], IMPLEMENT: [] });
  const { user } = open();
  await user.click(await chip(/^Aqreqat · 0$/));
  expect(await screen.findByText('Bu bağda aqreqat yoxdur.')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Aqreqat əlavə et' })).toBeVisible();
  expect(screen.queryByText('Bu bağda texnika qeydi yoxdur')).toBeNull();
});

test.each(['baxis@shoomla.az', 'muhasib@shoomla.az'])(
  'T7 B1-11: %s gets the banner and no write button',
  async (email) => {
    open(email);
    expect(await screen.findByText(t('common.readOnlyRole'))).toBeVisible();
    expect(await row('Belarus MTZ-82')).toBeVisible();
    expect(screen.queryByRole('button', { name: /əlavə et/ })).toBeNull();
  },
);

test('T7 B1-12: the Mühasib on an empty orchard: the box without the button', async () => {
  serve({ SELF_PROPELLED: [], IMPLEMENT: [] });
  open('muhasib@shoomla.az');
  expect(await screen.findByText('Bu bağda texnika qeydi yoxdur')).toBeVisible();
  expect(screen.queryByRole('button', { name: /əlavə et/ })).toBeNull();
});

test('T7 B1-13: the Menecer writes without the banner', async () => {
  open('menecer@shoomla.az');
  expect(await screen.findByRole('button', { name: 'Özügedən əlavə et' })).toBeVisible();
  expect(screen.queryByText(t('common.readOnlyRole'))).toBeNull();
});

test.each(['aqronom@shoomla.az', 'operator@shoomla.az'])(
  'T8 B1-14: %s has no item and no machinery read',
  async (email) => {
    const reads = recordRequests('GET', /\/v1\/machines$/);
    const { router } = open(email);
    await waitFor(() => expect(router.state.location.pathname).not.toBe(MODULE_PATHS.machinery));
    expect(screen.queryByRole('link', { name: 'Texnika' })).toBeNull();
    expect(reads).toEqual([]);
  },
);

test('T9 B1-15: a 500 shows the error with a retry; the retry reads again', async () => {
  server.use(
    http.get(`${v1}/machines`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
    ),
  );
  const reads = recordRequests('GET', /\/v1\/machines$/);
  const { user } = open();
  const retry = await screen.findByRole('button', { name: t('common.actions.retry') });
  expect(await chip(/^Özügedən · —$/)).toBeVisible();
  const before = reads.length;
  await user.click(retry);
  await waitFor(() => expect(reads.length).toBeGreaterThan(before));
});

test('T10 B1-16: 150 machines are read in two pages', async () => {
  const many = Array.from({ length: 150 }, (_, index) =>
    item({ id: `mc-${String(index)}`, name: `M-${String(index).padStart(3, '0')}` }),
  );
  serve({ SELF_PROPELLED: many, IMPLEMENT: [] });
  const reads = recordRequests('GET', /\/v1\/machines$/);
  open();
  expect(await chip(/^Özügedən · 150$/)).toBeVisible();
  await waitFor(() =>
    expect(screen.getAllByRole('button', { name: /^M-\d{3}/ })).toHaveLength(150),
  );
  const pages = reads
    .map((url) => new URL(url).searchParams)
    .filter((params) => params.get('limit') === '100')
    .map((params) => params.get('page'));
  expect(pages).toEqual(['1', '2']);
});

test('T11 B1-17, B1-18: a row head is a button: Enter and Space toggle its card', async () => {
  serve({ SELF_PROPELLED: [MTZ], IMPLEMENT: [] });
  const { user } = open();
  const head = await row('Belarus MTZ-82');
  head.focus();
  await user.keyboard('{Enter}');
  expect(head).toHaveAttribute('aria-expanded', 'true');
  await user.keyboard(' ');
  expect(head).toHaveAttribute('aria-expanded', 'false');
});

test('T12 B1-21: `?tab=fuel` opens the Yanacaq tab; the alerts link the tabs', async () => {
  open('sahib@shoomla.az', 'f1', `${MODULE_PATHS.machinery}?tab=fuel`);
  expect(await screen.findByRole('tab', { name: 'Yanacaq' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  expect(screen.queryByText(/^Motor-saat iş qeydlərindən yığılır/)).toBeNull();
  const target = (code: string) => alertTarget({ code } as Alert);
  expect(target('fuel_tank_low')).toEqual({
    kind: 'path',
    to: `${MODULE_PATHS.machinery}?tab=fuel`,
  });
  expect(target('machine_service_due')).toEqual({
    kind: 'path',
    to: `${MODULE_PATHS.machinery}?tab=machines`,
  });
});
