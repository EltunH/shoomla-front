// Phase CR (docs/inventory/drafts/clickable-rows.md): a click on a part of a clickable row / card that is not its name
// opens the same thing as the name (owner bug 2026-12-20). Lists whose row is a stretched link are checked in e2e.
import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);

async function unitCards() {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(ROUTES.registryTab('units'));
  const list = await screen.findByRole('list', { name: t('registry.catalog.cardsLabel') });
  const card = (name: string) =>
    within(list)
      .getAllByRole('listitem')
      .find((li) => li.textContent.startsWith(name)) as HTMLElement;
  return { ...rendered, card };
}

test('REG-6: a click on the status pill of a catalogue card opens its detail (P:2833 `rc.open`)', async () => {
  const { user, card } = await unitCards();
  await user.click(within(card('Ton')).getByText(t('common.status.active')));
  expect(await screen.findByRole('dialog', { name: 'Ton' })).toBeInTheDocument();
});

test('REG-6: «Redaktə» on a card opens the edit form only, not the detail (P:10068)', async () => {
  const { user, card } = await unitCards();
  await user.click(within(card('test')).getByRole('button', { name: t('registry.cardEdit') }));
  expect(await screen.findByRole('dialog', { name: 'Redaktə — vahid' })).toBeInTheDocument();
  expect(screen.queryByRole('dialog', { name: 'test' })).toBeNull();
});

async function receivables() {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await rendered.user.click(
    await screen.findByRole('button', {
      name: new RegExp(`^${t('finance.balances.receivableExternal')}`),
    }),
  );
  const details = await screen.findByRole('button', {
    name: t('finance.balances.details', { party: 'Aaf Meyvə MMC' }),
  });
  return { ...rendered, row: details.parentElement as HTMLElement };
}

test('FIN-3: a click on the amount of a receivable row opens the party detail (P:2120 `b.openAr`)', async () => {
  const { user, row } = await receivables();
  await user.click(within(row).getByText(/₼/));
  expect(await screen.findByRole('dialog', { name: 'Aaf Meyvə MMC' })).toBeInTheDocument();
});

test('FIN-3: «Ödəniş al» and a click inside its dialog do not open the party detail (P:9224)', async () => {
  const { user, row } = await receivables();
  await user.click(
    within(row).getByRole('button', {
      name: t('finance.payment.titleIn', { party: 'Aaf Meyvə MMC' }),
    }),
  );
  const payment = await screen.findByRole('dialog');
  await user.click(within(payment).getAllByText(/./)[0]!);
  expect(screen.queryByRole('dialog', { name: 'Aaf Meyvə MMC' })).toBeNull();
});
