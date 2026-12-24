import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import type { ApiSchemas } from '@/shared/api/contract';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// LT «Texnika» (owner 2026-12-20, docs/inventory/drafts/lt-machinery.md MCT-1 .. MCT-8): the rule captions under the
// list, the fuel tab, the KPIs and the card tabs move into the «i» beside the title / label they explain.
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
type Detail = ApiSchemas['MachineDetailResponseDTO'];

const figures = (over: Partial<Detail['figures']> = {}) =>
  ({
    usedMilli: 500_000,
    counterMilli: 500_000,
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
    costPerHour: 1_000,
    depreciation: { yearly: 450_000, accumulated: 0, residual: 4_500_000 },
    runningValue: 0,
    ...over,
  }) as Detail['figures'];

const machine = (over: Partial<Detail> & { id: string; name: string }): Detail => ({
  createdAt: '2026-09-01T08:00:00.000Z',
  updatedAt: '2026-09-01T08:00:00.000Z',
  farmId: 'f1',
  machineClass: 'SELF_PROPELLED',
  typeId: 'mt-f1-TRACTOR',
  model: null,
  buyYear: 2026,
  buyPrice: 4_500_000,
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

const TRACTOR = machine({ id: 'mc-lt', name: 'LT Traktor' });
const SPRAYER = machine({
  id: 'mc-lt-sprayer',
  name: 'LT Çiləyici',
  machineClass: 'IMPLEMENT',
  typeId: 'mt-f1-SPRAYER',
  figures: figures({ counterMilli: null, usedMilli: 0, costPerHour: null }),
});

function serve(rows: Detail[]) {
  server.use(
    http.get(`${v1}/machines`, ({ request }) => {
      const list = rows.filter(
        (row) => row.machineClass === new URL(request.url).searchParams.get('machineClass'),
      );
      return HttpResponse.json({
        data: list.map(({ lastService: _last, deletedAt: _deleted, ...row }) => row),
        meta: { page: 1, limit: 20, total: list.length, totalCapped: false },
      });
    }),
    http.get(`${v1}/machines/:id/services`, () =>
      HttpResponse.json({ data: [], meta: { page: 1, limit: 100, total: 0, totalCapped: false } }),
    ),
    http.get(`${v1}/machines/:id`, ({ params }) =>
      HttpResponse.json({ data: rows.find((row) => row.id === params.id) }),
    ),
  );
}

function open(path: string = MODULE_PATHS.machinery) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  return renderApp(path);
}

/** Opens the «i» inside `scope` and returns the open toggletip. */
async function openTip(user: ReturnType<typeof open>['user'], scope: HTMLElement) {
  await user.click(within(scope).getByRole('button', { name: t('common.explain') }));
  return within(await screen.findByRole('dialog'));
}

async function closeTip(user: ReturnType<typeof open>['user']) {
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

/** The `<dt>` with this label (throws while it is not there, for `waitFor`). */
function term(box: HTMLElement, label: string) {
  const found = within(box)
    .getAllByRole('term')
    .find((node) => node.textContent === label);
  if (!found) throw new Error(`no term ${label}`);
  return found;
}

const kpiTile = (box: HTMLElement, label: string) =>
  within(box).getByText(label, { selector: '[data-kpi-label]' }).parentElement!;

test('MCT-1: the list footer rules sit in the «i» beside the machine tabs', async () => {
  serve([TRACTOR]);
  const { user } = open();
  await screen.findByRole('button', { name: /^LT Traktor/ });
  expect(screen.queryByText(t('machinery.footer'))).toBeNull();
  const tablist = screen.getByRole('tablist', { name: t('shell.nav.machinery') });
  const tip = await openTip(user, tablist.parentElement!);
  expect(tip.getByText(t('machinery.footer'))).toBeInTheDocument();
});

test('MCT-2, MCT-3: the fuel footer and the litre-debt rule sit in the «i» of their titles', async () => {
  const { user } = open(`${MODULE_PATHS.machinery}?tab=fuel`);
  const journal = await screen.findByRole('heading', { name: /^YN jurnalı/ });
  const debts = await screen.findByText(t('machinery.fuel.debts.title'));
  expect(screen.queryByText(/^Alışda pul kassadan çıxır/)).toBeNull();
  expect(screen.queryByText(t('machinery.fuel.debts.foot'))).toBeNull();
  const footer = await openTip(user, journal);
  expect(footer.getByText(t('machinery.fuel.footer', { term: 'kvartal' }))).toBeInTheDocument();
  await closeTip(user);
  const foot = await openTip(user, debts);
  expect(foot.getByText(t('machinery.fuel.debts.foot'))).toBeInTheDocument();
});

test('MCT-4, MCT-7, MCT-8: the cost formula, the costs rule and the depreciation rule are in «i»', async () => {
  serve([TRACTOR]);
  const { user } = open();
  await user.click(await screen.findByRole('button', { name: /^LT Traktor/ }));
  const box = await screen.findByRole('region', { name: 'LT Traktor' });
  const cost = await waitFor(() => kpiTile(box, t('machinery.kpi.costPerHour')));
  expect(within(box).queryByText(t('machinery.kpi.costFormula'))).toBeNull();
  expect((await openTip(user, cost)).getByText(t('machinery.kpi.costFormula'))).toBeInTheDocument();
  await closeTip(user);

  await user.click(within(box).getByRole('tab', { name: t('machinery.detailTabs.costs') }));
  const totalTerm = await waitFor(() => term(box, t('machinery.costs.total')));
  expect(within(box).queryByText(t('machinery.costs.note'))).toBeNull();
  expect((await openTip(user, totalTerm)).getByText(t('machinery.costs.note'))).toBeInTheDocument();
  await closeTip(user);

  await user.click(within(box).getByRole('tab', { name: t('machinery.detailTabs.value') }));
  const yearly = await waitFor(() => term(box, t('machinery.value.yearly')));
  expect(within(box).queryByText(t('machinery.value.note'))).toBeNull();
  expect((await openTip(user, yearly)).getByText(t('machinery.value.note'))).toBeInTheDocument();
});

test('MCT-5, MCT-6: the implement KPI captions are in the «i» of their labels; the buy price stays', async () => {
  serve([SPRAYER]);
  const { user } = open(`${MODULE_PATHS.machinery}?tab=implements`);
  await user.click(await screen.findByRole('button', { name: /^LT Çiləyici/ }));
  const box = await screen.findByRole('region', { name: 'LT Çiləyici' });
  const work = await waitFor(() => kpiTile(box, t('machinery.kpi.workHours')));
  expect(within(box).queryByText(t('machinery.kpi.fromTractor'))).toBeNull();
  expect(within(box).queryByText(t('machinery.kpi.repairOther'))).toBeNull();
  expect(within(box).getByText(/^alış 45\s000\s₼$/)).toBeVisible();
  expect((await openTip(user, work)).getByText(t('machinery.kpi.fromTractor'))).toBeInTheDocument();
  await closeTip(user);
  const costs = kpiTile(box, t('machinery.kpi.costs'));
  expect(
    (await openTip(user, costs)).getByText(t('machinery.kpi.repairOther')),
  ).toBeInTheDocument();
});
