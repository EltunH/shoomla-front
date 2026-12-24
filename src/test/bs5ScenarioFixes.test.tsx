// Faults the real-backend scenarios found (e2e-backend/season.spec.ts): the backend stores its system rows in English
// (BR-24) and answers a season that closed meanwhile with 409 on its close checks.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { PRODUCTS } from '@/mocks/fixtures';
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
