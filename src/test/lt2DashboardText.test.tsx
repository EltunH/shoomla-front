import { screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// LT2 (docs/inventory/drafts/lt2-dashboard-text.md, owner 2026-12-20): captions leave the dashboard cards and move into
// a click «i»; «… yoxdur» chips leave the signal strip.
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');

function open(email = 'sahib@shoomla.az', selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  return renderApp(MODULE_PATHS.dashboard);
}
const link = (label: string) => screen.findByRole('link', { name: new RegExp(`^${label}`) });
/** The «i» of the card around this link (it sits beside the link, above its box). */
const tipOf = (cardLink: HTMLElement) =>
  within(cardLink.parentElement!).getByRole('button', { name: t('common.explain') });
async function openTip(view: ReturnType<typeof open>, trigger: HTMLElement) {
  await view.user.click(trigger);
  return screen.findByRole('dialog');
}

test('LT2-5: the page has no subtitle', async () => {
  open();
  await link(t('dashboard.hero.cash'));
  expect(screen.queryByText('Təşkilat üzrə ümumi göstəricilər')).not.toBeInTheDocument();
});

test('LT2-3, LT2-6: each hero caption sits in the card «i», not on the card; opening it does not navigate', async () => {
  const view = open();
  const cases = [
    [t('dashboard.hero.cash'), t('dashboard.hero.cashSub')],
    [t('dashboard.hero.expected'), t('dashboard.hero.expectedSub')],
    [t('dashboard.hero.profit'), t('dashboard.hero.profitSub')],
  ] as const;
  for (const [label, sub] of cases) {
    const card = await link(label);
    expect(card).not.toHaveTextContent(sub);
    const tip = await openTip(view, tipOf(card));
    expect(tip).toHaveTextContent(sub);
    await view.user.keyboard('{Escape}');
  }
  expect(view.router.state.location.pathname).toBe(MODULE_PATHS.dashboard);
});

test('LT2-7, LT2-8, LT2-10: on signals stay cards, off ones leave no chip, one muted line says the rest are clear', async () => {
  open();
  const strip = await screen.findByRole('region', { name: t('dashboard.signals.region') });
  await within(strip).findAllByRole('link');
  expect(strip.querySelectorAll('[data-signal="chip"][data-info="false"]')).toHaveLength(0);
  expect(within(strip).queryByText(t('dashboard.signals.none'))).not.toBeInTheDocument();
  expect(within(strip).getByText(t('dashboard.signals.othersNone'))).toBeInTheDocument();
  // S1 with the count still unknown (AN-336): the sum alone, no «— nəfər/briqada».
  const s1 = within(strip).getByRole('link', {
    name: new RegExp(`^${t('dashboard.signals.employeeDebt')}`),
  });
  expect(plain(s1.querySelector('[data-value]')?.textContent)).not.toContain('nəfər');
});

test('LT2-7: the empty orchard shows no chip and «Siqnal yoxdur»', async () => {
  open('yeni@shoomla.az', 'f3');
  const strip = await screen.findByRole('region', { name: t('dashboard.signals.region') });
  expect(await within(strip).findByText(t('dashboard.signals.allNone'))).toBeInTheDocument();
  expect(strip.querySelectorAll('[data-signal]')).toHaveLength(0);
});

test('LT2-12: the debt cards keep total and bar; the kənar / bağlararası lines are in the «i»', async () => {
  const view = open();
  const b1 = await link(t('dashboard.debts.receivable'));
  expect(b1.querySelectorAll('[data-line]')).toHaveLength(0);
  const tip = await openTip(view, tipOf(b1));
  expect(tip.querySelectorAll('[data-line]')).toHaveLength(2);
  expect(tip).toHaveTextContent(t('dashboard.debts.interFarm'));
});

test('LT2-13, LT2-14: year cards have short labels, no sub line, the sub in the «i», four in a row from xl', async () => {
  const view = open();
  const region = await screen.findByRole('region', { name: t('dashboard.year.title') });
  const expense = await within(region).findByRole('link', {
    name: new RegExp(`^${t('dashboard.year.expenseShort')}`),
  });
  expect(
    within(region).getByRole('link', { name: new RegExp(`^${t('dashboard.year.capexShort')}`) }),
  ).toBeInTheDocument();
  expect(region.querySelectorAll('[data-sub]')).toHaveLength(0);
  const tip = await openTip(view, tipOf(expense));
  expect(plain(tip.textContent)).toContain(plain(t('dashboard.year.expenseSub', { year: 2026 })));
  expect(expense.closest('.grid')).toHaveClass('grid-cols-2', 'xl:grid-cols-4');
});

test('LT2-15: the chart and harvest captions are not under the titles but in an «i» beside them', async () => {
  const view = open();
  const chartTitle = await screen.findByText(t('dashboard.chart.title', { year: 2026 }));
  expect(screen.queryByText(t('dashboard.chart.sub'))).not.toBeInTheDocument();
  const chartTip = await openTip(
    view,
    within(chartTitle.parentElement!).getByRole('button', { name: t('common.explain') }),
  );
  expect(chartTip).toHaveTextContent(t('dashboard.chart.sub'));
  await view.user.keyboard('{Escape}');
  const yieldTitle = await screen.findByText(t('dashboard.yield.title'));
  expect(screen.queryByText(t('dashboard.yield.sub'))).not.toBeInTheDocument();
  const yieldTip = await openTip(
    view,
    within(yieldTitle.parentElement!).getByRole('button', { name: t('common.explain') }),
  );
  expect(yieldTip).toHaveTextContent(t('dashboard.yield.sub'));
});
