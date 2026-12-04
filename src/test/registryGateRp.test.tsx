// Gate registry-parties-rp round 1 fixes (docs/inventory/gates/registry-parties-rp.md): each finding's behaviour, seen
// red before its fix.
import { act, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);
const allFarms = () =>
  act(() => {
    useFarmScopeStore.setState({ selection: 'all' });
  });
const oneFarm = (id: string) =>
  act(() => {
    useFarmScopeStore.setState({ selection: id });
  });
const rowNames = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent);

// G-7 changed by CF1b (owner Q710 a, docs/questions/cf.md): a plain confirm closes on Escape and an outside click
// (OQ-18 / OQ-24). The confirm replaces the detail, so focus goes back to the row that opened the detail (CF1-B7).
test('G-7 / Q710 a: Escape and an outside click close «Silinsin?»; focus returns to the row', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(ROUTES.registryTab('customers'));
  const row = within(await screen.findByRole('table')).getByRole('button', {
    name: 'Araz Market ASC',
  });
  const openConfirm = async () => {
    await user.click(row);
    const detail = await screen.findByRole('dialog', { name: 'Araz Market ASC' });
    await user.click(within(detail).getByRole('button', { name: t('common.actions.delete') }));
    return screen.findByRole('dialog', { name: t('registry.delete.title') });
  };
  await openConfirm();
  await user.keyboard('{Escape}');
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: t('registry.delete.title') })).toBeNull(),
  );
  await waitFor(() => expect(row).toHaveFocus());
  const confirm = await openConfirm();
  // A press on its own overlay around the card.
  await user.click(confirm.parentElement as HTMLElement);
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: t('registry.delete.title') })).toBeNull(),
  );
});

test('G-11: a delete in one orchard reaches the cached «Bütün bağlar» list', async () => {
  signInAs('sahib@shoomla.az');
  allFarms();
  const { user } = renderApp(ROUTES.registryTab('customers'));
  await screen.findByRole('button', { name: 'Araz Market ASC · Quba Bağı' });
  oneFarm('f1');
  await user.click(
    await within(await screen.findByRole('table')).findByRole('button', {
      name: 'Araz Market ASC',
    }),
  );
  const detail = await screen.findByRole('dialog', { name: 'Araz Market ASC' });
  await user.click(within(detail).getByRole('button', { name: t('common.actions.delete') }));
  const confirm = within(
    await screen.findByRole('dialog', { name: t('registry.delete.title') }),
  ).getByRole('button', { name: t('common.actions.delete') });
  await waitFor(() => expect(confirm).toBeEnabled());
  await user.click(confirm);
  await screen.findByText(t('registry.toast.deleted', { name: 'Araz Market ASC' }));
  allFarms();
  await waitFor(() => expect(rowNames()).not.toContain('Araz Market ASC · Quba Bağı'));
});

test('G-12: an inactive party card is not dimmed in «Bütün bağlar» (P:10067-10068)', async () => {
  db.parties = db.parties.map((party) =>
    party.id === 'pty-c-06' ? { ...party, active: false } : party,
  );
  signInAs('sahib@shoomla.az');
  allFarms();
  renderApp(ROUTES.registryTab('customers'));
  const card = (await screen.findAllByText('Araz Market ASC · Quba Bağı'))
    .map((node) => node.closest('li'))
    .find(Boolean);
  expect(card).toBeTruthy();
  expect(card).not.toHaveClass('opacity-60');
});

test('G-13: the banner keeps the 18px line, a muted bold lead and a #94a3b8 icon (P:2683-2686)', async () => {
  signInAs('sahib@shoomla.az');
  allFarms();
  renderApp(ROUTES.registryTab('customers'));
  const lead = await screen.findByText('Bütün bağlar — yalnız baxış.', { selector: 'strong' });
  expect(lead).not.toHaveClass('text-ink-2');
  const box = lead.closest('div')?.parentElement as HTMLElement;
  expect(box).toHaveClass('leading-[18px]');
  expect(box.querySelector('svg')).toHaveClass('text-subtle');
});

test('G-14, superseded by Q507 a (BW8c1, Tövsiyəm; the creation order is AN-7): «Bütün bağlar» lists by name across orchards like the backend', async () => {
  db.parties = [
    ...db.parties,
    { ...db.parties.find((party) => party.id === 'pty-c-06')!, id: 'pty-c-99', name: 'Sonra MMC' },
  ];
  signInAs('sahib@shoomla.az');
  allFarms();
  renderApp(ROUTES.registryTab('customers'));
  await screen.findByRole('button', { name: 'Sonra MMC · Quba Bağı' });
  // A new party sits by its name, not last: before «Şərab Zavodu №2» of the other orchard.
  expect(rowNames().slice(-2)).toEqual(['Sonra MMC · Quba Bağı', 'Şərab Zavodu №2 · Şamaxı Bağı']);
});

test('G-15, superseded by owner Q162 a (IM1a): no «İmport» in «Bütün bağlar»; «İxrac» stays (P:2675-2681)', async () => {
  signInAs('sahib@shoomla.az');
  allFarms();
  renderApp(ROUTES.registryTab('customers'));
  await screen.findByRole('table');
  expect(screen.queryByRole('button', { name: t('registry.import') })).toBeNull();
  // «İxrac» is a read, built by IM2: enabled for every reader and in «Bütün bağlar» (owner Q131 b).
  expect(screen.getByRole('button', { name: t('registry.export') })).toBeEnabled();
});

test('G-20, superseded by owner Q161 b (IM1a): no «İmport» for a Viewer; «İxrac» stays (owner Q17 a)', async () => {
  signInAs('baxis@shoomla.az');
  renderApp(ROUTES.registryTab('customers'));
  await screen.findByRole('table');
  expect(screen.queryByRole('button', { name: t('registry.import') })).toBeNull();
  // «İxrac» is a read, built by IM2: enabled for every reader and in «Bütün bağlar» (owner Q131 b).
  expect(screen.getByRole('button', { name: t('registry.export') })).toBeEnabled();
});
