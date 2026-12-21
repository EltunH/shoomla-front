import { screen, within } from '@testing-library/react';
import { http } from 'msw';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { page } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// F-B12-1 (docs/inventory/drafts/land-empty-card.md): the empty orchard card body and the desktop ledger header.
const t = i18n.t.bind(i18n);
// Owner Q128 / Q140 a (F1a2 I-3, I-4): the prototype text with the orchard's terms, no case ending.
const emptyText = (term = 'kvartal', term3 = 'seksiya') =>
  `Başlamaq üçün ilk ${term} qeydini yaradın: yer və meyvə → cərgələr → ${term3} → materiallar. Sonra əkmələri qeyd edib sahə işlərinə keçə bilərsiniz.`;
const emptyCard = async (term = 'kvartal') => {
  const title = await screen.findByText(t('land.empty.title', { term }));
  const card = title.parentElement;
  if (!card) throw new Error('no empty card');
  return card;
};
/** Every list read answers no parcel, so a seeded orchard (f5 «Parsel», sezonbaxis@ view role) is empty. */
const emptyList = () =>
  server.use(
    http.get(`${env.apiBaseUrl}/v1/parcels`, () => page([], { page: 1, limit: 25, total: 0 })),
  );

test('B-1, B-2: the card reads the prototype description at line height 1.55', async () => {
  signInAs('yeni@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const card = await emptyCard();
  const text = within(card).getByText(emptyText());
  expect(text).toHaveClass('leading-[1.55]', 'max-w-[420px]');
});

test('B-3, B-4: «Kvartal yarat» has the prototype size and opens the wizard on this orchard', async () => {
  signInAs('yeni@shoomla.az');
  const view = renderApp(MODULE_PATHS.orchards);
  const card = await emptyCard();
  const button = within(card).getByRole('button', { name: 'Kvartal yarat' });
  expect(button).toHaveClass(
    'mt-1',
    'rounded-input',
    'px-5',
    'py-[11px]',
    'text-control',
    'font-bold',
  );
  await view.user.click(button);
  const drawer = await screen.findByRole('dialog');
  expect(within(drawer).getAllByText(/Test Bağı/).length).toBeGreaterThan(0);
});

test('B-5: with the «Parsel» term the title, the description and the button follow it (Q128, F1a2 I-3, I-4)', async () => {
  emptyList();
  useFarmScopeStore.setState({ selection: 'f5' });
  signInAs('sezon@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const card = await emptyCard('parsel');
  expect(within(card).getByText(emptyText('parsel', 'blok'))).toBeInTheDocument();
  expect(within(card).getByRole('button', { name: 'Parsel yarat' })).toBeInTheDocument();
});

test('B-6 (owner Q102 open, default a): a view role sees the card without the button', async () => {
  emptyList();
  useFarmScopeStore.setState({ selection: 'f4' });
  signInAs('sezonbaxis@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const card = await emptyCard();
  expect(within(card).getByText(emptyText())).toBeInTheDocument();
  expect(within(card).queryByRole('button')).not.toBeInTheDocument();
});

test('B-7, B-8, B-9: desktop shows the ledger header only after the KPI row; phone shows nothing', async () => {
  signInAs('yeni@shoomla.az');
  renderApp(MODULE_PATHS.orchards);
  const card = await emptyCard();
  // No area: the tenure split reads «—», not «Mülkiyyət 0% · İcarə 100%» (LT, BR-186); the lone 5th card spans both
  // phone columns.
  const tenureCard = (await screen.findByText(t('land.kpi.tenure'))).parentElement!;
  const split = await within(tenureCard).findByText('—');
  expect(screen.queryByText('Mülkiyyət 0% · İcarə 100%')).not.toBeInTheDocument();
  expect(screen.queryByTestId('tenure-own')).not.toBeInTheDocument();
  expect(tenureCard.className).toContain('col-span-2');
  const table = await screen.findByRole('table');
  expect(
    within(table)
      .getAllByRole('columnheader')
      .map((th) => th.textContent),
  ).toEqual([
    'Kvartal',
    t('land.columns.product'),
    t('land.columns.tenure'),
    t('land.columns.rows'),
    t('land.columns.area'),
    t('land.columns.trees'),
    t('land.columns.irrigation'),
    t('common.actions.open'),
  ]);
  expect(within(table).getAllByRole('row')).toHaveLength(1);
  expect(within(table).queryByText('Test Bağı')).not.toBeInTheDocument();
  expect(table.closest('.hidden.md\\:block')).not.toBeNull();
  expect(card.compareDocumentPosition(split) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(split.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
