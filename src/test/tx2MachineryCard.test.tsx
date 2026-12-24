// TX2 «Texnika»: the opened machine card: due box, KPIs, detail tab bar, buttons, «Xərclər» / «Dəyər» / «Baxım» (inventory
// docs/inventory/drafts/tx2-machinery-card.md, behaviour table B2-1 .. B2-17; map wiki/prototype/Machinery Logic.md §6).
// The mock answers the backend's `GET /v1/machines/{id}?farmId` (card + figures + lastService + deletedAt) and
// `GET /v1/machines/{id}/services?farmId` (newest day first). Every figure is the backend's; the card formats only.
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { USERS } from '@/mocks/fixtures';
import { issueSession } from '@/mocks/session';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const v1 = `${env.apiBaseUrl}/v1`;
type Detail = ApiSchemas['MachineDetailResponseDTO'];
type Figures = Detail['figures'] & { runningValue?: number };
type Service = ApiSchemas['MachineServiceResponseDTO'];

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
  runningValue: 0,
  ...over,
});

const service = (over: Partial<Service> & { id: string; serviceOn: string }): Service => ({
  createdAt: '2026-09-01T08:00:00.000Z',
  machineId: 'mc-a',
  atHoursMilli: null,
  note: 'Yağ dəyişdi',
  nextServiceMilli: null,
  correctsId: null,
  ...over,
});

const machine = (
  over: Partial<Omit<Detail, 'figures'>> & { id: string; name: string; figures?: Figures },
): Detail => ({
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
  lastService: null,
  deletedAt: null,
  figures: figures(),
  ...over,
});

const MTZ = machine({
  id: 'mc-f1-mtz82',
  name: 'Belarus MTZ-82',
  buyYear: 2026,
  buyPrice: 4_500_000,
  baseHoursMilli: 3_200_000,
  nextServiceMilli: 3_250_000,
  lastService: service({ id: 's-1', serviceOn: '2026-10-19', atHoursMilli: 3_208_500 }),
  figures: figures({
    usedMilli: 8_500,
    counterMilli: 3_208_500,
    fuelValue: 78_400,
    fuelMilli: 680_000,
    fuelPerHourMilli: 3_530,
    repairValue: 40_000,
    costPerHour: 13_929,
    runningValue: 118_400,
    depreciation: { yearly: 450_000, accumulated: 0, residual: 4_500_000 },
  }),
});
const NEW = machine({ id: 'mc-x', name: 'dwadwwq' });
const SPRAYER = machine({
  id: 'mc-f1-sprayer',
  name: 'Çiləyici',
  machineClass: 'IMPLEMENT',
  typeId: 'mt-f1-SPRAYER',
  buyYear: 2026,
  buyPrice: 1_400_000,
  figures: figures({
    counterMilli: null,
    repairValue: 9_000,
    runningValue: 9_000,
    depreciation: { yearly: 140_000, accumulated: 0, residual: 1_400_000 },
  }),
});

/** `/v1/machines` (list), `/machines/{id}` (detail) and `/machines/{id}/services` answered from these rows. */
function serve(rows: Detail[], services: Record<string, Service[]> = {}) {
  server.use(
    http.get(`${v1}/machines`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const list = rows.filter((row) => row.machineClass === params.get('machineClass'));
      const limit = Number(params.get('limit') ?? 20);
      return HttpResponse.json({
        data: list
          .slice(0, limit)
          .map(({ lastService: _last, deletedAt: _deleted, ...row }) => row),
        meta: { page: 1, limit, total: list.length, totalCapped: false },
      });
    }),
    http.get(`${v1}/machines/:id/services`, ({ params }) => {
      const list = services[String(params.id)] ?? [];
      return HttpResponse.json({
        data: list,
        meta: { page: 1, limit: 100, total: list.length, totalCapped: false },
      });
    }),
    http.get(`${v1}/machines/:id`, ({ params }) => {
      const found = rows.find((row) => row.id === params.id);
      return found
        ? HttpResponse.json({ data: found })
        : HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'gone' } }, { status: 404 });
    }),
  );
}

function open(email = 'sahib@shoomla.az', farm = 'f1', path: string = MODULE_PATHS.machinery) {
  useFarmScopeStore.setState({ selection: farm });
  signInAs(email);
  return renderApp(path);
}

const row = (name: string) => screen.findByRole('button', { name: new RegExp(`^${name}`) });
const card = (name: string) => screen.findByRole('region', { name });
/** The KPI tile with this label: its value and sub. */
const kpi = (box: HTMLElement, label: string) =>
  within(within(box).getByText(label, { selector: '[data-kpi-label]' }).parentElement!);

async function openCard(user: ReturnType<typeof open>['user'], name: string) {
  await user.click(await row(name));
  const box = await card(name);
  await within(box)
    .findByText('Motor-saat', { selector: '[data-kpi-label]' })
    .catch(() => null);
  return box;
}

test('T1 B2-1: an opened self-propelled card: four KPIs from `figures`, the tab bar on «İş tarixçəsi», the Sahib’s buttons', async () => {
  serve([MTZ, NEW, SPRAYER]);
  const { user } = open();
  const head = await row('Belarus MTZ-82');
  await user.click(head);
  const box = await card('Belarus MTZ-82');
  expect(head).toHaveAttribute('aria-controls', box.id);
  const motor = kpi(box, 'Motor-saat');
  expect(await motor.findByText(/^3\s208,5 saat$/)).toBeVisible();
  expect(motor.getByText('+8,5 saat iş qeydlərindən')).toBeVisible();
  expect(kpi(box, 'Növbəti baxım').getByText('41,5 saat qalıb')).toBeVisible();
  expect(kpi(box, 'Yanacaq sərfi').getByText('3,53 L/saat')).toBeVisible();
  expect(kpi(box, 'Xərc / saat').getByText(/^139,29\s₼$/)).toBeVisible();
  expect(within(box).getByRole('tab', { name: 'İş tarixçəsi' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  for (const name of ['Xərclər', 'Baxım', 'Dəyər'])
    expect(within(box).getByRole('tab', { name })).toHaveAttribute('aria-selected', 'false');
  for (const name of ['Baxım yaz', 'Redaktə', 'Xərc yaz', 'Texnikanı sil'])
    expect(within(box).getByRole('button', { name })).toBeVisible();
  expect(within(box).queryByText(/BAXIM VAXTIDIR/)).toBeNull();
  // A detail tab click does not toggle the row (P:11229-11231).
  await user.click(within(box).getByRole('tab', { name: 'Xərclər' }));
  expect(head).toHaveAttribute('aria-expanded', 'true');
});

test('T2 B2-2 .. B2-4: «Növbəti baxım»: due (red, bar 100, due box), no target, amber band, green', async () => {
  serve([
    machine({
      id: 'mc-due',
      name: 'QA-Traktor',
      nextServiceMilli: 105_000,
      figures: figures({ counterMilli: 106_000, usedMilli: 6_000, serviceDue: true }),
    }),
    NEW,
    machine({
      id: 'mc-amber',
      name: 'Amber',
      nextServiceMilli: 100_000,
      lastService: service({ id: 's-a', serviceOn: '2026-11-01', atHoursMilli: 10_000 }),
      figures: figures({ counterMilli: 90_000 }),
    }),
    MTZ,
  ]);
  const { user } = open();
  let box = await openCard(user, 'QA-Traktor');
  expect(await within(box).findByText('BAXIM VAXTIDIR — hədəf 105 h, cari 106 h')).toBeVisible();
  let next = kpi(box, 'Növbəti baxım');
  expect(next.getByText('Vaxtı çatıb')).toHaveClass('text-danger');
  expect(next.getByText('hədəf 105 saat')).toBeVisible();
  expect(next.getByText('· 1 saat keçib')).toHaveClass('text-warning', 'font-semibold');
  expect(next.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');

  box = await openCard(user, 'dwadwwq');
  next = kpi(box, 'Növbəti baxım');
  expect(await next.findByText('Təyin olunmayıb')).toHaveClass('text-muted');
  expect(next.getByText('«Baxım yaz»da hədəf saatı yazın')).toBeVisible();
  expect(next.queryByRole('progressbar')).toBeNull();

  box = await openCard(user, 'Amber');
  next = kpi(box, 'Növbəti baxım');
  expect(await next.findByText('10 saat qalıb')).toHaveClass('text-warning');
  expect(next.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '89');

  box = await openCard(user, 'Belarus MTZ-82');
  next = kpi(box, 'Növbəti baxım');
  expect(await next.findByText('41,5 saat qalıb')).toHaveClass('text-brand-700');
  expect(next.getByText(/^hədəf 3\s250 saat$/)).toBeVisible();
  expect(next.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
});

test('T3 B2-5, B2-6: fuel-rate and cost-per-hour sub variants', async () => {
  serve([
    machine({
      id: 'mc-over',
      name: 'Over',
      fuelNormMilli: 5_000,
      figures: figures({
        usedMilli: 25_000,
        fuelPerHourMilli: 40_000,
        fuelNormExceeded: true,
        costPerHour: 7_200,
      }),
    }),
    machine({ id: 'mc-norm', name: 'Norm', fuelNormMilli: 4_000 }),
    machine({
      id: 'mc-ok',
      name: 'Ok',
      fuelNormMilli: 8_000,
      figures: figures({ usedMilli: 8_500, fuelPerHourMilli: 3_530, costPerHour: 13_929 }),
    }),
  ]);
  const { user } = open();
  let box = await openCard(user, 'Over');
  let fuel = kpi(box, 'Yanacaq sərfi');
  expect(await fuel.findByText('40 L/saat')).toHaveClass('text-warning');
  expect(fuel.getByText('norma 5 L/saat — normadan çox')).toHaveClass('text-warning');
  let cost = kpi(box, 'Xərc / saat');
  expect(cost.getByText(/^72\s₼$/)).toHaveClass('text-brand-700');
  // LT (owner 2026-12-20): the caption moved into the «i» (ltMachineryText.test.tsx reads it).
  expect(cost.queryByText('yanacaq + təmir + digər ÷ iş saatı')).toBeNull();
  expect(cost.getByRole('button', { name: 'İzah' })).toBeVisible();

  box = await openCard(user, 'Norm');
  fuel = kpi(box, 'Yanacaq sərfi');
  expect(await fuel.findByText('—')).toBeVisible();
  expect(fuel.getByText('işə bağlı yanacaq verilməyib')).toBeVisible();
  cost = kpi(box, 'Xərc / saat');
  expect(cost.getByText('—')).toHaveClass('text-brand-700');
  expect(cost.getByText('iş saatı qeydi yoxdur')).toBeVisible();

  box = await openCard(user, 'Ok');
  fuel = kpi(box, 'Yanacaq sərfi');
  expect(await fuel.findByText('3,53 L/saat')).not.toHaveClass('text-warning');
  expect(fuel.getByText('norma 8 L/saat')).toBeVisible();
  cost = kpi(box, 'Xərc / saat');
  expect(cost.getByText(/^139,29\s₼$/)).toHaveClass('text-warning');
  expect(cost.getByText('cəmi 8,5 saat qeydə alınıb — göstərici hələ dəqiq deyil')).toHaveClass(
    'text-warning',
  );
});

test('T3 B2-5: rate without a norm: «norma yazılmayıb»', async () => {
  serve([MTZ]);
  const { user } = open();
  const box = await openCard(user, 'Belarus MTZ-82');
  expect(await kpi(box, 'Yanacaq sərfi').findByText('norma yazılmayıb')).toBeVisible();
});

test('T4 B2-7: an implement card: three KPIs, no «Redaktə» / «Baxım yaz», Xərclər without fuel and cost per hour', async () => {
  serve([MTZ, SPRAYER]);
  const { user } = open(undefined, undefined, `${MODULE_PATHS.machinery}?tab=implements`);
  await user.click(await row('Çiləyici'));
  const box = await card('Çiləyici');
  const work = kpi(box, 'İş saatı');
  expect(await work.findByText('0 saat')).toBeVisible();
  // LT (owner 2026-12-20): the caption moved into the «i» (ltMachineryText.test.tsx reads it).
  expect(work.queryByText('traktorla görülən işlərdən')).toBeNull();
  expect(work.getByRole('button', { name: 'İzah' })).toBeVisible();
  const costs = kpi(box, 'Xərclər');
  expect(costs.getByText(/^90\s₼$/)).toBeVisible();
  expect(costs.queryByText('təmir + digər')).toBeNull();
  expect(costs.getByRole('button', { name: 'İzah' })).toBeVisible();
  const residual = kpi(box, 'Qalıq dəyər');
  expect(residual.getByText(/^14\s000\s₼$/)).toBeVisible();
  expect(residual.getByText(/^alış 14\s000\s₼$/)).toBeVisible();
  expect(within(box).queryByText('Motor-saat', { selector: '[data-kpi-label]' })).toBeNull();
  expect(within(box).queryByRole('button', { name: 'Redaktə' })).toBeNull();
  expect(within(box).queryByRole('button', { name: 'Baxım yaz' })).toBeNull();
  expect(within(box).getByRole('button', { name: 'Xərc yaz' })).toBeVisible();
  await user.click(within(box).getByRole('tab', { name: 'Xərclər' }));
  const list = within(box).getByRole('tabpanel');
  expect(
    within(list)
      .getAllByRole('term')
      .map((node) => node.textContent),
  ).toEqual(['Təmir / baxım', 'Digər', 'Cəmi']);
});

test('T4 B2-7: the self-propelled «Xərclər» rows: fuel with litres, repair, other, total, cost an hour, note', async () => {
  serve([MTZ]);
  const { user } = open();
  const box = await openCard(user, 'Belarus MTZ-82');
  await user.click(within(box).getByRole('tab', { name: 'Xərclər' }));
  const list = within(within(box).getByRole('tabpanel'));
  expect(list.getAllByRole('term').map((node) => node.textContent)).toEqual([
    'Yanacaq',
    'Təmir / baxım',
    'Digər',
    'Cəmi',
    'Xərc / saat',
  ]);
  const values = list.getAllByRole('definition').map((node) => node.textContent);
  expect(values.map((text) => text.replace(/\s/g, ' '))).toEqual([
    '784 ₼ · 680 L',
    '400 ₼',
    '0 ₼',
    '1 184 ₼',
    '139,29 ₼/saat',
  ]);
  // LT (owner 2026-12-20): the caption moved into the «i» (ltMachineryText.test.tsx reads it).
  expect(list.queryByText(/^Yanacaq «Yanacaq» tabındakı verilmələrdən/)).toBeNull();
  expect(list.getByRole('button', { name: 'İzah' })).toBeVisible();
});

test('T5 B2-8: the detail tab is kept when another card opens', async () => {
  serve([MTZ, NEW]);
  const { user } = open();
  const box = await openCard(user, 'Belarus MTZ-82');
  await user.click(within(box).getByRole('tab', { name: 'Dəyər' }));
  const other = await openCard(user, 'dwadwwq');
  expect(within(other).getByRole('tab', { name: 'Dəyər' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
});

test.each(['sahib@shoomla.az', 'muhasib@shoomla.az'])(
  'T6 B2-9, B2-10: %s «Xərc yaz» opens Məsrəf with the drawer on the machine’s orchard and the machine',
  async (email) => {
    const { user, router } = open(email);
    const box = await openCard(user, 'Belarus MTZ-82');
    await user.click(within(box).getByRole('button', { name: 'Xərc yaz' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.finance));
    const drawer = await screen.findByRole('dialog', { name: 'Yeni məsrəf' });
    const select = await within(drawer).findByRole('combobox', { name: /^Texnika/ });
    await waitFor(() => expect(select).toHaveValue('mc-f1-mtz82'));
  },
);

test('T7 B2-11: the Viewer reads the card with no write button and no «Xərc yaz»', async () => {
  const { user } = open('baxis@shoomla.az');
  const box = await openCard(user, 'Belarus MTZ-82');
  expect(
    await within(box).findByText('Motor-saat', { selector: '[data-kpi-label]' }),
  ).toBeVisible();
  // LT: the «i» toggletips are read-only, every role has them.
  expect(
    within(box)
      .queryAllByRole('button')
      .filter((node) => node.getAttribute('aria-label') !== 'İzah'),
  ).toEqual([]);
});

test('T7 B2-12: the Menecer: «Baxım yaz», «Redaktə»; no «Xərc yaz» (finance read-only) and no «Texnikanı sil»', async () => {
  const { user } = open('menecer@shoomla.az');
  const box = await openCard(user, 'Belarus MTZ-82');
  expect(await within(box).findByRole('button', { name: 'Baxım yaz' })).toBeVisible();
  expect(within(box).getByRole('button', { name: 'Redaktə' })).toBeVisible();
  expect(within(box).queryByRole('button', { name: 'Xərc yaz' })).toBeNull();
  expect(within(box).queryByRole('button', { name: 'Texnikanı sil' })).toBeNull();
});

test('T7 B2-13: «Bütün bağlar»: the card reads, no write button', async () => {
  const { user } = open('teskilat@shoomla.az', 'all');
  const box = await openCard(user, 'QA-Traktor');
  expect(await within(box).findByText(/BAXIM VAXTIDIR/)).toBeVisible();
  // LT: the «i» toggletips are read-only, every role has them.
  expect(
    within(box)
      .queryAllByRole('button')
      .filter((node) => node.getAttribute('aria-label') !== 'İzah'),
  ).toEqual([]);
});

test('T8 B2-14, B2-15: «Dəyər» rows from `depreciation`; «—» without a buy year', async () => {
  serve([
    machine({
      id: 'mc-old',
      name: 'Kombayn',
      buyYear: 2015,
      buyPrice: 6_000_000,
      figures: figures({ depreciation: { yearly: 600_000, accumulated: 6_000_000, residual: 0 } }),
    }),
    NEW,
  ]);
  const { user } = open();
  let box = await openCard(user, 'Kombayn');
  await user.click(within(box).getByRole('tab', { name: 'Dəyər' }));
  let panel = within(within(box).getByRole('tabpanel'));
  const pairs = () =>
    panel
      .getAllByRole('term')
      .map(
        (term, index) =>
          `${term.textContent} = ${panel.getAllByRole('definition')[index]?.textContent.replace(/\s/g, ' ')}`,
      );
  expect(pairs()).toEqual([
    'Alış ili = 2015',
    'Alış qiyməti = 60 000 ₼',
    'Faydalı ömür = 10 il',
    'Amortizasiya / il = 6 000 ₼',
    'Yığılmış amortizasiya = 60 000 ₼',
    'Qalıq dəyər = 0 ₼',
  ]);
  // LT (owner 2026-12-20): the caption moved into the «i» (ltMachineryText.test.tsx reads it).
  expect(panel.queryByText(/^Amortizasiya düz xətt üsulu ilə/)).toBeNull();
  expect(panel.getByRole('button', { name: 'İzah' })).toBeVisible();
  box = await openCard(user, 'dwadwwq');
  panel = within(within(box).getByRole('tabpanel'));
  expect(pairs()).toEqual([
    'Alış ili = —',
    'Alış qiyməti = 0,01 ₼',
    'Faydalı ömür = 10 il',
    'Amortizasiya / il = —',
    'Yığılmış amortizasiya = —',
    'Qalıq dəyər = —',
  ]);
});

test('T9 B2-16: «Baxım» rows as served (newest first), «—» without a target; the empty text', async () => {
  serve([MTZ, NEW], {
    'mc-f1-mtz82': [
      service({
        id: 's-2',
        serviceOn: '2026-10-19',
        note: 'Test ucun',
        atHoursMilli: 3_208_500,
        nextServiceMilli: 3_276_000,
      }),
      service({
        id: 's-1',
        serviceOn: '2026-07-07',
        note: 'Filtr deyisdi',
        atHoursMilli: 3_236_000,
      }),
    ],
  });
  const { user } = open();
  const box = await openCard(user, 'Belarus MTZ-82');
  await user.click(within(box).getByRole('tab', { name: 'Baxım' }));
  const table = await within(box).findByRole('table');
  expect(
    within(table)
      .getAllByRole('columnheader')
      .map((cell) => cell.textContent),
  ).toEqual(['Tarix', 'Nə edildi', 'Baxım anında', 'Növbəti baxım']);
  const rows = within(table)
    .getAllByRole('row')
    .slice(1)
    .map((line) => line.textContent.replace(/\s/g, ' '));
  expect(rows).toEqual([
    '19.10.2026Test ucun3 208,5 saat3 276 saat',
    '07.07.2026Filtr deyisdi3 236 saat—',
  ]);
  expect(within(table).getByText(/^3\s276 saat$/)).toHaveClass('text-brand-700', 'font-bold');
  const fresh = await openCard(user, 'dwadwwq');
  expect(
    await within(fresh).findByText('Baxım qeydi yoxdur. «Baxım yaz» ilə ilk qeydi yazın.'),
  ).toBeVisible();
});

test('T10 B2-17: a failed detail read shows the error with a retry in the card; a 404 closes the card', async () => {
  serve([MTZ, NEW]);
  let fail = true;
  server.use(
    http.get(`${v1}/machines/mc-f1-mtz82`, () =>
      fail
        ? HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 })
        : HttpResponse.json({ data: MTZ }),
    ),
  );
  const { user } = open();
  await user.click(await row('Belarus MTZ-82'));
  const box = await card('Belarus MTZ-82');
  const retry = await within(box).findByRole('button', { name: 'Yenidən cəhd et' });
  fail = false;
  await user.click(retry);
  expect(await within(box).findByText(/^3\s208,5 saat$/)).toBeVisible();
  server.use(
    http.get(`${v1}/machines/mc-x`, () =>
      HttpResponse.json({ error: { code: 'NOT_FOUND', message: 'gone' } }, { status: 404 }),
    ),
  );
  const head = await row('dwadwwq');
  await user.click(head);
  await waitFor(() => expect(head).toHaveAttribute('aria-expanded', 'false'));
});

test('the money keys left out (machine.converter.ts:24, 62-85): the row and the card read «—», no contract error', async () => {
  const { buyPrice: _price, figures: all, ...rest } = SPRAYER;
  const {
    fuelValue: _fuel,
    fuelIssueValue: _issue,
    fuelExpenseValue: _expense,
    repairValue: _repair,
    otherValue: _other,
    runningValue: _running,
    costPerHour: _hour,
    depreciation: _value,
    ...open_
  } = all;
  serve([{ ...rest, figures: open_ }]);
  const { user } = open('sahib@shoomla.az', 'f1', `${MODULE_PATHS.machinery}?tab=implements`);
  const head = await row('Çiləyici');
  expect(within(head).getAllByText('—').length).toBeGreaterThan(1);
  await user.click(head);
  const box = await card('Çiləyici');
  await user.click(await within(box).findByRole('tab', { name: 'Xərclər' }));
  const costs = within(box).getByRole('tabpanel');
  expect(within(costs).getAllByText('—')).toHaveLength(3);
  await user.click(within(box).getByRole('tab', { name: 'Dəyər' }));
  expect(within(box).queryByText(/₼/)).toBeNull();
});

// The mock's own answers (docs/inventory/drafts/tx2-machinery-card.md «MSW mock the build needs»).
async function read(email: string, path: string) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    headers: { Authorization: `Bearer ${issueSession(user.id).accessToken}` },
  });
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

test('T12 mock: detail = list item + lastService + deletedAt; repair by the category class; runningValue the sum', async () => {
  const { status, body } = await read('sahib@shoomla.az', '/machines/mc-f1-mtz82?farmId=f1');
  expect(status).toBe(200);
  const detail = body.data as Detail & { figures: Figures };
  expect(detail.deletedAt).toBeNull();
  // MS-003 «Təmir» (category REPAIRS, class REPAIR in the backend seed) is a repair cost, not «other».
  expect(detail.figures.repairValue).toBe(30_000);
  const { fuelValue, repairValue, otherValue } = detail.figures;
  expect(detail.figures.runningValue).toBe(fuelValue! + repairValue! + otherValue!);
  const services = await read('sahib@shoomla.az', '/machines/mc-f1-mtz82/services?farmId=f1');
  const lines = services.body.data as Service[];
  expect(lines.length).toBeGreaterThan(1);
  expect(lines.map((line) => line.serviceOn)).toEqual(
    [...lines.map((line) => line.serviceOn)].sort().reverse(),
  );
  expect(detail.lastService?.id).toBe(lines[0]!.id);
});

test('T12 mock: rights and scope: Operator 403 FORBIDDEN_SCOPE, another farm’s machine 404, Viewer reads', async () => {
  const operator = await read('operator@shoomla.az', '/machines/mc-f1-mtz82?farmId=f1');
  expect(operator.status).toBe(403);
  expect((operator.body.error as { code: string }).code).toBe('FORBIDDEN_SCOPE');
  expect((await read('sahib@shoomla.az', '/machines/mc-f2-mtz892?farmId=f1')).status).toBe(404);
  expect((await read('baxis@shoomla.az', '/machines/mc-f1-mtz82?farmId=f1')).status).toBe(200);
  expect(
    (await read('sahib@shoomla.az', '/machines/mc-f1-sprayer/services?farmId=f1')).body.data,
  ).toEqual([]);
});
