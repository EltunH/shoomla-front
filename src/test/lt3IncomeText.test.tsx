import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT3 Gəlir (owner 2026-12-20, screenshot of the «Satış xülasəsi» card): the Ziyan line leaves (the Ziyan tab has it),
// the maya notes go into the «i» of «Maya dəyəri», the season tables become one short line per sold variety, the
// card captions move into an «i».
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');

async function openIncome() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.finance);
  await screen.findByText(t('finance.income.summaryTitle'));
  return view;
}
const summaryCard = () =>
  screen.getByRole('heading', { name: t('finance.income.summaryTitle') }).closest('section')!;

test('the summary card has no Ziyan line', async () => {
  await openIncome();
  await within(summaryCard()).findByText(/₼/, { selector: '.text-danger' });
  expect(screen.queryByRole('button', { name: /Ziyan — bu il/ })).not.toBeInTheDocument();
  expect(screen.queryByText(/mənfəətə\/mayaya daxil deyil/)).not.toBeInTheDocument();
});

test('the maya rule and the uncosted warning sit in the «i» of «Maya dəyəri»', async () => {
  const view = await openIncome();
  const card = within(summaryCard());
  await card.findByText(/₼/, { selector: '.text-danger' });
  expect(screen.queryByText(/^Maya dəyəri = /)).not.toBeInTheDocument();
  expect(screen.queryByText(/mayası yoxdur/)).not.toBeInTheDocument();
  const label = card.getByText(t('finance.income.cost'));
  await view.user.click(
    within(label.parentElement!).getByRole('button', { name: t('common.explain') }),
  );
  const tip = await screen.findByRole('dialog');
  expect(within(tip).getByText(/^Maya dəyəri = /)).toBeInTheDocument();
  expect(within(tip).getByText(/mayası yoxdur/)).toBeInTheDocument();
});

test('the seasons show one line per sold variety with its margin, no table', async () => {
  await openIncome();
  const alma = await screen.findByRole('list', { name: 'Alma' });
  const rows = within(alma).getAllByRole('listitem');
  expect(rows.length).toBeGreaterThan(0);
  for (const row of rows) expect(plain(row.textContent)).not.toMatch(/^\S+\s*0 t/);
  expect(plain(rows[0]!.textContent)).toContain(t('finance.income.season.margin'));
  expect(within(summaryCard()).queryByRole('table')).not.toBeInTheDocument();
  expect(screen.queryByText(/sezonun satışı/)).not.toBeInTheDocument();
  expect(screen.queryByText(/^Yerli: .* satış$/)).not.toBeInTheDocument();
});

test('the channel hint is gone, the other-income and stock notes are in an «i»', async () => {
  await openIncome();
  await screen.findByText(t('finance.income.channelsTitle'));
  expect(screen.queryByText(/seçilmiş bağın satışlarından canlı/)).not.toBeInTheDocument();
  await screen.findByText(t('finance.income.otherTitle'));
  expect(screen.queryByText(t('finance.income.otherNote'))).not.toBeInTheDocument();
  expect(screen.queryByText(t('finance.income.stockNote'))).not.toBeInTheDocument();
  for (const title of [t('finance.income.otherTitle'), t('finance.income.stockTitle')]) {
    const head = screen.getByRole('heading', { name: title });
    expect(
      within(head.parentElement!).getByRole('button', { name: t('common.explain') }),
    ).toBeInTheDocument();
  }
});
