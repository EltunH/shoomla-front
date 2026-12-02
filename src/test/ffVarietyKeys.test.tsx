// FINAL-2026-12 FF-b-4 (docs/inventory/drafts/ff-frontend-fixes.md FF-b4): a system sort's written name is its stored
// English name; the app labels it by `varietySystemKey` / `liveVarietySystemKeys` (BR-22) in the app language.
import { screen, within } from '@testing-library/react';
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
