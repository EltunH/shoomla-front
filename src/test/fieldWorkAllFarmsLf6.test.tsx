import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// Group LF, slice LF6 (owner Q407 b, «Tövsiyəm»; OQ-2 c «Bütün bağlar» is view only): under «Bütün bağlar» Sahə işləri
// writes nothing. No «Tamamla» and no cancel on a journal row (FW-01a I-5, P:1397-1415), no «Tamamla», water fact or
// PHI resolve in the entry detail, no «Davamiyyət yaz» (FW-01b I-3, P:1175, P:1228-1232). A writer reads why; an
// orchard picked in the header writes again (as Q397 b, LF4 P-13). The prototype writes everywhere there.

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

async function openAllFarmsJournal(email = 'sahib@shoomla.az') {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  signInAs(email);
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  // The default range is a filter: «Təmizlə» shows every line (Sİ-011 is older than a month).
  await app.user.click(await screen.findByRole('button', { name: t('common.actions.clear') }));
  await screen.findByText('Sİ-011', {}, { timeout: 5000 });
  return app;
}

const openEntry = async (user: ReturnType<typeof renderApp>['user'], docNo: string) => {
  await user.click(
    within(rowOf(docNo)).getByRole('button', { name: t('fieldWork.journal.viewEntry', { docNo }) }),
  );
  return screen.findByRole('dialog', { name: new RegExp(docNo) });
};

test('L-1 L-2: «Bütün bağlar» journal rows have the eye only, no «Tamamla» and no cancel', async () => {
  await openAllFarmsJournal();
  expect(
    within(rowOf('Sİ-011')).getByRole('button', {
      name: t('fieldWork.journal.viewEntry', { docNo: 'Sİ-011' }),
    }),
  ).toBeInTheDocument();
  expect(screen.queryAllByRole('button', { name: t('fieldWork.journal.complete') })).toHaveLength(
    0,
  );
  expect(
    within(rowOf('Sİ-011')).queryByRole('button', {
      name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-011' }),
    }),
  ).not.toBeInTheDocument();
});

test('L-3 L-4 L-5: the detail under «Bütün bağlar» has no «Tamamla», no water write, no PHI resolve', async () => {
  const { user } = await openAllFarmsJournal();
  const pending = await openEntry(user, 'Sİ-011');
  expect(
    within(pending).queryByRole('button', { name: t('fieldWork.journal.complete') }),
  ).not.toBeInTheDocument();
  await user.click(within(pending).getByRole('button', { name: t('common.actions.close') }));
  const water = await openEntry(user, 'Sİ-018');
  expect(
    within(water).queryByRole('button', { name: t('fieldWork.water.write') }),
  ).not.toBeInTheDocument();
  await user.click(within(water).getByRole('button', { name: t('common.actions.close') }));
  const phi = await openEntry(user, 'Sİ-027');
  expect(
    within(phi).queryByRole('button', { name: t('fieldWork.phi.resolve') }),
  ).not.toBeInTheDocument();
});

test('L-6 L-7: the attendance tab under «Bütün bağlar» reads only: no «Davamiyyət yaz», the sheet stays', async () => {
  const { user } = await openAllFarmsJournal();
  await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  expect(await screen.findByText(t('fieldWork.attendance.todayTitle'))).toBeInTheDocument();
  expect(
    await screen.findByRole('heading', { name: t('fieldWork.attendance.staffTitle') }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: t('fieldWork.attendance.write') }),
  ).not.toBeInTheDocument();
});

test('L-8: a writer reads why under «Bütün bağlar»; the view-only role keeps its own banner only', async () => {
  await openAllFarmsJournal();
  expect(screen.getByText(t('fieldWork.allFarmsNotice'))).toBeInTheDocument();
  expect(screen.queryByText(t('common.readOnlyRole'))).not.toBeInTheDocument();
  useFarmScopeStore.setState({ selection: 'f1' });
  await waitFor(() =>
    expect(screen.queryByText(t('fieldWork.allFarmsNotice'))).not.toBeInTheDocument(),
  );
});

test('L-8 Aqronom: no notice next to the read-only banner', async () => {
  await openAllFarmsJournal('aqronom@shoomla.az');
  expect(screen.getByText(t('common.readOnlyRole'))).toBeInTheDocument();
  expect(screen.queryByText(t('fieldWork.allFarmsNotice'))).not.toBeInTheDocument();
});

test('L-9: an orchard picked in the header writes again (row «Tamamla», cancel, «Davamiyyət yaz»)', async () => {
  const { user } = await openAllFarmsJournal();
  useFarmScopeStore.setState({ selection: 'f1' });
  // The orchard's own journal and catalogues load first (the key change remounts the list).
  await waitFor(
    () => {
      const row = within(rowOf('Sİ-011'));
      expect(
        row.getByRole('button', { name: t('fieldWork.journal.complete') }),
      ).toBeInTheDocument();
      expect(
        row.getByRole('button', { name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-011' }) }),
      ).toBeInTheDocument();
    },
    { timeout: 5000 },
  );
  await user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
  expect(
    await screen.findByRole('button', { name: t('fieldWork.attendance.write') }),
  ).toBeInTheDocument();
});
