// FINAL-2026-12 FF-b-4 (docs/inventory/drafts/ff-frontend-fixes.md FF-b4): a system sort's written name is its stored
// English name; the app labels it by `varietySystemKey` / `liveVarietySystemKeys` (BR-22) in the app language.
import { screen, within } from '@testing-library/react';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

/** Every Golden planting of Quba becomes the system sort CONFERENCE, written with its stored English name. */
function writeConference() {
  for (const record of db.plantings.filter((item) => item.varietyId === 'var-f1-golden')) {
    record.varietyId = 'var-f1-konfrans';
    record.varietyName = 'Conference';
  }
}

test('FF-b-4: the land list names a system sort by its key («Konfrans», not «Conference»)', async () => {
  writeConference();
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const table = await screen.findByRole('table');
  expect((await within(table).findAllByText(/Konfrans/)).length).toBeGreaterThan(0);
  expect(within(table).queryByText(/Conference/)).toBeNull();
});

test('FF-b-4: the plantings list names a system sort by its key', async () => {
  writeConference();
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.plantings);
  expect((await screen.findAllByText(/Konfrans/)).length).toBeGreaterThan(0);
  expect(screen.queryByText(/Conference/)).toBeNull();
});

// FF gate G-6: «Bütün bağlar» searches the label it shows, so «Konfrans» finds the kvartal written «Conference».
test('FF-b-4 G-6: the «Bütün bağlar» search finds a system sort by its shown label', async () => {
  writeConference();
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user } = renderApp(MODULE_PATHS.plantings);
  await screen.findByRole('heading', { name: 'Quba Bağı · Alma' });
  await user.type(screen.getByRole('textbox', { name: /axtar/i }), 'Konfrans');
  expect(await screen.findByRole('heading', { name: 'Quba Bağı · Alma' })).toBeVisible();
  expect((await screen.findAllByText(/Konfrans/)).length).toBeGreaterThan(0);
});
