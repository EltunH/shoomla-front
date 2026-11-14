import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 FW-19 (owner answer docs/OWNER_QUESTIONS_2026-11-03.md:443; group question file
// docs/questions/fw19-owner-answers.md). FW-19a: the Aqronom reads «Sahə işləri», view only
// (docs/inventory/drafts/fieldwork-aqronom-view.md B-1 .. B-12).
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const AQRONOM = 'aqronom@shoomla.az';
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;
const findJournal = () => screen.findByRole('heading', { name: t('fieldWork.journal.title') });

async function openJournal(email: string) {
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await findJournal();
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  await screen.findByText('Sİ-001');
  return app;
}

const openEntry = async (user: ReturnType<typeof renderApp>['user'], docNo: string) => {
  await user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.viewEntry', { docNo }) }),
  );
  return screen.findByRole('dialog', { name: new RegExp(docNo) });
};

test('FW-19a B-1: the Aqronom lands on «Bağlar & Torpaq» and the nav lists «Sahə işləri»', async () => {
  signInAs(AQRONOM);
  const { router } = renderApp('/');
  const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
  expect(
    await within(nav).findByRole('link', { name: t('shell.nav.fieldWork') }),
  ).toBeInTheDocument();
  await waitFor(() => expect(router.state.location.pathname).toBe(MODULE_PATHS.orchards));
});

test('FW-19a B-2, B-3: the journal with the banner, no «Yeni iş qeydi», a pending row with the eye only', async () => {
  await openJournal(AQRONOM);
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: t('fieldWork.add') })).not.toBeInTheDocument();
  const row = rowOf('Sİ-011');
  expect(
    within(row).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-011' }),
    }),
  ).toBeInTheDocument();
  expect(
    within(row).queryByRole('button', { name: t('fieldWork.journal.complete') }),
  ).not.toBeInTheDocument();
  expect(
    within(row).queryByRole('button', {
      name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-011' }),
    }),
  ).not.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('FW-19a I-8 (Q120 a): the Aqronom sees the wages masked, as the Operator', async () => {
  await openJournal(AQRONOM);
  expect(screen.queryByText('67,50 ₼')).not.toBeInTheDocument();
});

test('FW-19a B-4: the detail of a pending line has no «Tamamla»', async () => {
  const { user } = await openJournal(AQRONOM);
  const detail = await openEntry(user, 'Sİ-011');
  expect(
    within(detail).queryByRole('button', { name: t('fieldWork.journal.complete') }),
  ).not.toBeInTheDocument();
});

test('FW-19a B-5, B-6: no water write and no PHI resolve in the detail', async () => {
  const { user } = await openJournal(AQRONOM);
  const water = await openEntry(user, 'Sİ-018');
  expect(within(water).getByText(t('fieldWork.water.missingDetail'))).toBeInTheDocument();
  expect(
    within(water).queryByRole('button', { name: t('fieldWork.water.write') }),
  ).not.toBeInTheDocument();
  await user.click(within(water).getByRole('button', { name: t('common.actions.close') }));
  const phi = await openEntry(user, 'Sİ-027');
  expect(
    within(phi).queryByRole('button', { name: t('fieldWork.phi.resolve') }),
  ).not.toBeInTheDocument();
});

test('FW-19a B-9: «Bütün bağlar» gives the Aqronom the merged journal, eye only', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  await openJournal(AQRONOM);
  expect(screen.queryByRole('button', { name: t('fieldWork.add') })).not.toBeInTheDocument();
  expect(screen.queryAllByRole('button', { name: t('fieldWork.journal.complete') })).toHaveLength(
    0,
  );
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('FW-19a B-10: a failed list read shows the error state with retry', async () => {
  server.use(
    http.get(`${v1}/work-entries`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'down' } }, { status: 500 }),
    ),
  );
  signInAs(AQRONOM);
  renderApp(MODULE_PATHS.fieldWork);
  expect(
    await screen.findByRole('button', { name: t('common.actions.retry') }),
  ).toBeInTheDocument();
});

test('FW-19a B-11: the Mühasib still has no «Sahə işləri»', async () => {
  signInAs('muhasib@shoomla.az');
  const { router } = renderApp(MODULE_PATHS.fieldWork);
  const nav = (await screen.findAllByRole('navigation', { name: t('shell.mainNav') }))[0]!;
  await waitFor(() => expect(router.state.location.pathname).not.toBe(MODULE_PATHS.fieldWork));
  expect(
    within(nav).queryByRole('link', { name: t('shell.nav.fieldWork') }),
  ).not.toBeInTheDocument();
});
