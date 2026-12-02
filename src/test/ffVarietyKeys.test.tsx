// FINAL-2026-12 FF-b-4 (docs/inventory/drafts/ff-frontend-fixes.md FF-b4): a system sort's written name is its stored
// English name; the app labels it by `varietySystemKey` / `liveVarietySystemKeys` (BR-22) in the app language.
import { screen, waitFor, within } from '@testing-library/react';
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

// FF gate round 1 leftover: the kvartal panel (sorts, row map, history) and its dialogs label the sort by its key too.
test('FF-b-4: the kvartal panel and the loss dialog name a system sort by its key', async () => {
  writeConference();
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f1' });
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k2&tab=varieties`);
  const panel = await screen.findByRole('region', { name: 'Alma · 2-ci kvartal' });
  expect((await within(panel).findAllByText(/Konfrans/)).length).toBeGreaterThan(0);
  expect(within(panel).queryByText(/Conference/)).toBeNull();
  await user.click(within(panel).getAllByRole('button', { expanded: false })[0]!);
  await user.click(await within(panel).findByRole('button', { name: 'İtki / köçür' }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getAllByText(/Konfrans/).length).toBeGreaterThan(0);
  expect(within(dialog).queryByText(/Conference/)).toBeNull();
  await user.click(within(dialog).getByRole('button', { name: 'İmtina' }));
  await user.click(within(panel).getByRole('button', { name: 'Cərgə xəritəsi' }));
  await waitFor(() => expect(panel.textContent).toMatch(/Konfrans/));
  expect(panel.textContent).not.toMatch(/Conference/);
});

test('FF-b-4: the history tab and its replant / void dialogs name a system sort by its key', async () => {
  // Alma «1-ci kvartal» holds the open losses: its plantings become CONFERENCE, written «Conference».
  for (const record of db.plantings.filter((item) => item.parcelId === 'f1k1')) {
    record.varietyId = 'var-f1-konfrans';
    record.varietyName = 'Conference';
  }
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f1' });
  const { user } = renderApp(`${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`);
  const panel = await screen.findByRole('region', { name: 'Alma · 1-ci kvartal' });
  await waitFor(() => expect(panel.textContent).toMatch(/Konfrans/));
  expect(panel.textContent).not.toMatch(/Conference/);
  for (const name of ['Yenidən əkin', /Yanlış yazılmış itki qeydini sil/]) {
    await user.click((await within(panel).findAllByRole('button', { name }))[0]!);
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toMatch(/Konfrans/);
    expect(dialog.textContent).not.toMatch(/Conference/);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  }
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
