import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { BASE_TERMS } from './terms';

// LT5 stock dialogs (owner 2026-12-20, docs/inventory/drafts/lt5-stock-dialogs.md LT5S-1 .. LT5S-5): lines that
// repeat the title or say «the system derives it» go, audit notes go, the transfer rule moves into the «i».
vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
type User = ReturnType<typeof renderApp>['user'];

/** Opens the «i» inside `box` (the label's parent) and returns the toggletip (the last dialog). */
async function openTip(user: User, box: HTMLElement) {
  await user.click(within(box).getByRole('button', { name: t('common.explain') }));
  await waitFor(() => expect(screen.getAllByRole('dialog').length).toBeGreaterThan(1));
  return within(screen.getAllByRole('dialog').at(-1)!);
}

/** Opens the materials page and clicks `action` on the Topaz row of the «Anbarda» group. */
async function openStockDialog(action: string, title: string) {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  const section = screen
    .getByRole('heading', { name: t('materials.stock.states.IN_STOCK.label') })
    .closest('section')!;
  const row = within(section).getByRole('button', { name: /^Topaz 100 EC/ }).parentElement!;
  await user.click(within(row).getByRole('button', { name: action }));
  return { user, dialog: within(await screen.findByRole('dialog', { name: title })) };
}

async function openMachineDialog(button: string, title: string) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.machinery);
  if (!screen.queryByRole('region', { name: 'Belarus MTZ-82' }))
    await user.click(await screen.findByRole('button', { name: /^Belarus MTZ-82/ }));
  const card = await screen.findByRole('region', { name: 'Belarus MTZ-82' });
  await user.click(await within(card).findByRole('button', { name: button }));
  return within(await screen.findByRole('dialog', { name: title }));
}

test('LT5S-1: the stocktake dialog has no «fiziki qalığı sistemlə tutuşdurun» line', async () => {
  const { dialog } = await openStockDialog(
    t('materials.stock.count'),
    t('materials.stocktake.title', { name: 'Topaz 100 EC' }),
  );
  await dialog.findByLabelText(new RegExp(`^${t('materials.stocktake.counted')}`));
  expect(dialog.queryByText(/fiziki qalığı sistemlə tutuşdurun/)).toBeNull();
});

test('LT5S-2: the tara receipt has no «balansı sistem törədir» line', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  await user.click(screen.getByRole('button', { name: 'Tara' }));
  await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
  const form = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
  await form.findByTestId('tara-balance');
  expect(form.queryByText(/balansı sistem törədir/)).toBeNull();
});

test('LT5S-3: the transfer rule is in the «i» beside «Haradan»', async () => {
  const { user, dialog } = await openStockDialog(
    t('materials.stock.transfer'),
    t('materials.transfer.title', { name: 'Topaz 100 EC' }),
  );
  const rule = /^Yalnız «anbarda» qalıq daşınır/;
  expect(dialog.queryByText(rule)).toBeNull();
  const tip = await openTip(user, dialog.getByText(t('materials.transfer.from')));
  expect(tip.getByText(rule)).toBeInTheDocument();
});

test('LT5S-4: the service note keeps the money warning without the audit sentence', async () => {
  const dialog = await openMachineDialog('Baxım yaz', 'Belarus MTZ-82 — baxım qeydi');
  expect(dialog.getByText(/^Baxımın PULU buradan yazılmır/)).toBeInTheDocument();
  expect(dialog.queryByText(/Audit jurnalına düşür/)).toBeNull();
});

test('LT5S-5: the machine edit note keeps what is locked without the audit sentence', async () => {
  const dialog = await openMachineDialog('Redaktə', 'Belarus MTZ-82 — redaktə');
  expect(dialog.getByText(/^Ad, sinif, alış qiyməti/)).toBeInTheDocument();
  expect(dialog.queryByText(/auditə yazılır/)).toBeNull();
});
