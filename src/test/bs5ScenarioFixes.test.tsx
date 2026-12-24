// Faults the real-backend scenarios found (e2e-backend/season.spec.ts): the backend stores its system rows in English
// (BR-24) and answers a season that closed meanwhile with 409 on its close checks.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { FINANCE_CATEGORIES } from '@/mocks/finance';
import { PRODUCTS } from '@/mocks/fixtures';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const SAHIB = 'sahib@shoomla.az';
afterEach(() => server.events.removeAllListeners('request:start'));

describe('field work names a system row in the reader’s language', () => {
  const openCompletion = async () => {
    db.workEntries = db.workEntries.map((entry) =>
      entry.docNo === 'Sİ-015' ? { ...entry, taskName: 'Pruning' } : entry,
    );
    db.seasons = db.seasons.map((season) =>
      season.id === 'sz-f1-alma' ? { ...season, status: 'CLOSED', endOn: '2026-12-31' } : season,
    );
    // The season's product as the backend stores it; the products list answers it with its key.
    const apple = PRODUCTS.find((item) => item.id === 'prd-f1-alma')!;
    const { name } = apple;
    apple.name = 'Apple';
    onTestFinished(() => {
      apple.name = name;
    });
    signInAs(SAHIB);
    const { user } = renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
    if (clear) await user.click(clear);
    const row = (await screen.findByText('Sİ-015')).closest('tr')!;
    return { user, row };
  };

  test('the journal and the completion: «Budama», not the stored «Pruning»', async () => {
    const { user, row } = await openCompletion();
    expect(row).toHaveTextContent('Budama');
    expect(row).not.toHaveTextContent('Pruning');
    await user.click(within(row).getByRole('button', { name: t('fieldWork.journal.complete') }));
    expect(await screen.findByRole('dialog')).toHaveTextContent('Budama');
    expect(screen.getByRole('dialog')).not.toHaveTextContent('Pruning');
  });

  test('the closed season’s warning: «Alma», not the stored «Apple»', async () => {
    const { user, row } = await openCompletion();
    await user.click(within(row).getByRole('button', { name: t('fieldWork.journal.complete') }));
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(dialog).toHaveTextContent(/BAĞLI \S+ sezonuna düşür/));
    expect(dialog).toHaveTextContent('BAĞLI Alma sezonuna düşür');
  });
});

test('a season that has just closed is not asked for its close checks again', async () => {
  const asked: string[] = [];
  signInAs(SAHIB);
  const { user } = renderApp(MODULE_PATHS.plantings);
  await user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
  const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
  const buttons = await within(panel).findAllByRole('button', {
    name: t('plantings.season.close'),
  });
  await user.click(buttons[0]!);
  const dialog = await screen.findByRole('dialog');
  await user.type(await within(dialog).findByLabelText(t('plantings.closeDialog.reason')), 'abc');
  const submit = within(dialog).getByRole('button', { name: t('plantings.closeDialog.submit') });
  await waitFor(() => expect(submit).toBeEnabled());
  server.events.on('request:start', ({ request }) => {
    const path = new URL(request.url).pathname;
    if (path.endsWith('/close') || path.endsWith('/close-checks')) asked.push(path);
  });
  await user.click(submit);
  expect(await screen.findByText(t('plantings.closeDialog.done'))).toBeInTheDocument();
  expect(asked).toEqual(['/v1/seasons/sz-f1-alma/close']);
});

test('the cost price names the system rows of a kvartal and of a record by our label', async () => {
  const apple = PRODUCTS.find((item) => item.id === 'prd-f1-alma')!;
  const labour = FINANCE_CATEGORIES.find((item) => item.systemKey === 'LABOUR')!;
  const names = [apple.name, labour.name] as const;
  const label = t('registry.system.fincat.LABOUR');
  [apple.name, labour.name] = ['Apple', 'Labour'];
  onTestFinished(() => {
    [apple.name, labour.name] = names;
  });
  // The texts as the backend writes them: maya.repo.ts:267 (product and position), maya.converter.ts:106 (its words after
  // the category's stored name).
  const share = {
    ...{ source: 'EVENT', eventId: 'e1', workEntryId: null, materialId: null, docNo: 'MS-901' },
    ...{ businessDate: '2026-12-24', categoryId: labour.id, basis: 'PARCEL', overNorm: false },
    ...{ unpriced: false, amount: 5_000, itemAmount: 5_000, recordKey: 'e1', recordAmount: 5_000 },
    ...{ sharePercent: 100, description: 'Labour (avto — iş haqqı)' },
    ...{ descriptionEn: 'Labour (auto — wage)', assignedByName: null, paidByName: null },
    ...{ farmId: 'f1', parcelId: 'f1k1', parcelName: 'Apple · 1', varietyId: null },
    ...{ crew: [], crewEn: [], materialText: null, carrySeasonId: null },
  };
  const v1 = `${env.apiBaseUrl}/v1`;
  server.use(
    http.get(`${v1}/finance/maya/explain`, () =>
      HttpResponse.json({
        data: [share],
        meta: {
          ...{ requestId: 'r', page: 1, limit: 100, total: 1, totalCapped: false },
          sum: { recordCount: 1, noHarvestCost: 0 },
        },
      }),
    ),
    http.get(`${v1}/finance/maya/overview`, () =>
      HttpResponse.json({
        data: {
          ...{ fruits: [], fruitsMore: false, parcelsMore: false, unallocated: [] },
          parcels: [
            {
              ...{ parcelId: 'f1k1', name: 'Apple · 1', harvestGram: 1_000, cost: 5_000 },
              ...{ costMinE4: 500, costMaxE4: 500, unassignedHarvestGram: 0 },
            },
          ],
          attention: { denominator: null, young: null, noHarvest: null },
          unpriced: null,
        },
        meta: { requestId: 'r' },
      }),
    ),
  );
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(SAHIB);
  renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  expect(await screen.findByRole('button', { name: 'Alma · 1' })).toBeInTheDocument();
  expect(await screen.findByText(`${label} (avto — iş haqqı)`)).toBeInTheDocument();
  expect(document.querySelector('main')).not.toHaveTextContent(/Apple|Labour/);
});
