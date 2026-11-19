import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

// Group LF, slice LF4 (audit FW-22, docs/inventory/drafts/fieldwork-plan-orchard-lf4.md): the plan drawer «Bağ» lists
// the user's orchards (P:5216, P:13961); a change puts the drawer on that orchard and resets the kvartal, task, plan,
// machine, implement, driver and worker lines to its defaults (owner Q396 a, «Tövsiyəm»; the prototype keeps the
// implement, the driver and the workers, P:14122). «Bütün bağlar» offers no «Yeni iş qeydi» (owner Q397 b, OQ-2 c).
// The info line and the multi-kvartal note carry the prototype's bold parts (P:5354, P:5358).

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
type User = ReturnType<typeof renderApp>['user'];

async function openDrawer(email = 'sahib@shoomla.az', selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  const rendered = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  await rendered.user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
  const drawer = await screen.findByRole('dialog', { name: t('fieldWork.plan.title') });
  const farm = within(drawer).getByLabelText(t('fieldWork.plan.farm'));
  return { ...rendered, drawer, farm };
}

async function pick(user: User, combobox: HTMLElement, option: string | RegExp) {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
}

const kvartalInput = (drawer: HTMLElement) =>
  [...drawer.querySelectorAll<HTMLInputElement>('input[role="combobox"]')].find((input) =>
    input.id.includes('-kv-'),
  )!;

test('P-1 P-2: «Bağ» is enabled with the Sahib orchards; the Operator sees his one (P:5216, P:13961)', async () => {
  const { farm } = await openDrawer();
  expect(farm).toBeEnabled();
  expect(farm).toHaveValue('f1');
  expect(
    within(farm)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['Quba Bağı', 'Şamaxı Bağı']);
});

test('P-2 B-6: Operator «Bağ» has only his orchard', async () => {
  const { farm } = await openDrawer('operator@shoomla.az');
  expect(
    within(farm)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['Quba Bağı']);
});

test('P-4 P-5 P-6 P-7 P-8 (Q396 a): another orchard resets the lines, the machine block and the workers to its defaults', async () => {
  const { user, drawer, farm } = await openDrawer();
  const date = within(drawer).getByLabelText(t('fieldWork.plan.date'), { exact: false });
  await user.clear(date);
  await user.type(date, '2026-11-18');
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
  );
  await user.type(within(drawer).getByLabelText(t('fieldWork.plan.planText')), 'Tam sahə');
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.category') }),
    'Göylərdən',
  );
  await user.clear(within(drawer).getByLabelText(t('fieldWork.plan.headcount')));
  await user.type(within(drawer).getByLabelText(t('fieldWork.plan.headcount')), '7');
  await user.selectOptions(
    within(drawer).getByLabelText(t('fieldWork.machine.machine'), { exact: false }),
    'mc-f1-mtz82',
  );
  await user.selectOptions(
    within(drawer).getByLabelText(t('fieldWork.machine.implement'), { exact: false }),
    'mc-f1-sprayer',
  );
  expect(
    within(drawer).getByLabelText(t('fieldWork.machine.driver'), { exact: false }),
  ).toHaveValue('emp-f1-3');

  await user.selectOptions(farm, 'f2');

  expect(farm).toHaveValue('f2');
  // P-4: one kvartal line on Şamaxı's first kvartal, in Şamaxı's term «Parsel» (P-7), task and plan empty.
  await waitFor(() => expect(kvartalInput(drawer)).toHaveValue('Üzüm bağı · 1-ci parsel'));
  expect(within(drawer).getByRole('button', { name: 'Parsel əlavə et' })).toBeInTheDocument();
  expect(within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') })).toHaveValue('');
  expect(within(drawer).getByLabelText(t('fieldWork.plan.planText'))).toHaveValue('');
  // P-5 P-8: Şamaxı's machine list, nothing picked; no implement and no driver left from Quba.
  const machine = within(drawer).getByLabelText(t('fieldWork.machine.machine'), { exact: false });
  expect(machine).toHaveValue('');
  expect(within(machine).queryByRole('option', { name: /MTZ-82\b/ })).not.toBeInTheDocument();
  expect(
    within(drawer).queryByLabelText(t('fieldWork.machine.driver'), { exact: false }),
  ).not.toBeInTheDocument();
  // P-6: one worker line, Şamaxı's first category, 4 people (P:13788).
  expect(within(drawer).getByRole('combobox', { name: t('fieldWork.plan.category') })).toHaveValue(
    'Həmyəlidən gələnlər',
  );
  expect(within(drawer).getByLabelText(t('fieldWork.plan.headcount'))).toHaveValue('4');
  // The date is the plan's, not the orchard's: it stays.
  expect(date).toHaveValue('2026-11-18');
});

test('P-9: the same orchard again resets nothing', async () => {
  const { user, drawer, farm } = await openDrawer();
  await user.type(within(drawer).getByLabelText(t('fieldWork.plan.planText')), 'Tam sahə');
  await user.selectOptions(farm, 'f1');
  expect(within(drawer).getByLabelText(t('fieldWork.plan.planText'))).toHaveValue('Tam sahə');
});

test('P-10: a plan saved for Şamaxı from Quba goes to the Şamaxı journal, not to Quba', async () => {
  const { user, drawer, farm } = await openDrawer();
  await user.selectOptions(farm, 'f2');
  await waitFor(() => expect(kvartalInput(drawer)).toHaveValue('Üzüm bağı · 1-ci parsel'));
  await pick(
    user,
    within(drawer).getByRole('combobox', { name: t('fieldWork.plan.task') }),
    'Ot biçini',
  );
  await user.type(within(drawer).getByLabelText(t('fieldWork.plan.planText')), 'Tam sahə');
  await user.click(within(drawer).getByRole('button', { name: t('common.actions.save') }));
  await waitFor(() => expect(drawer).not.toBeInTheDocument());
  const created = db.workEntries.at(-1)!;
  expect(created.farmId).toBe('f2');
  expect(created.parcelId).toBe('f2k1');
  expect(screen.queryByText(created.docNo)).not.toBeInTheDocument();
  useFarmScopeStore.setState({ selection: 'f2' });
  expect(await screen.findByText(created.docNo)).toBeInTheDocument();
});

test('P-13 (Q397 b): «Bütün bağlar» has no «Yeni iş qeydi»', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  expect(screen.getByRole('button', { name: t('fieldWork.export') })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: t('fieldWork.add') })).not.toBeInTheDocument();
  // An orchard picked in the header plans again (OQ-2 c: write from a concrete orchard).
  useFarmScopeStore.setState({ selection: 'f2' });
  expect(await screen.findByRole('button', { name: t('fieldWork.add') })).toBeInTheDocument();
});

test('P-14 P-15: the info line with its three bold parts and “Tamamla” (P:5358)', async () => {
  const { drawer } = await openDrawer();
  const info = within(drawer).getByText(/^Axşam faktı/);
  expect(info.textContent).toBe(
    'Axşam faktı — nə qədər iş görüldü və hansı materialdan nə qədər işləndi — iş bitəndə jurnaldakı “Tamamla” düyməsi ilə daxil edilir; sərf birbaşa anbardan çıxır.',
  );
  expect([...info.querySelectorAll('strong')].map((item) => item.textContent)).toEqual([
    'nə qədər iş görüldü',
    'hansı materialdan nə qədər işləndi',
    '“Tamamla”',
  ]);
});

test('P-16: the multi-kvartal note bolds the count and the share (P:5354)', async () => {
  const { user, drawer } = await openDrawer();
  await user.click(within(drawer).getByRole('button', { name: 'Kvartal əlavə et' }));
  const note = await within(drawer).findByText(/^Eyni briqada/);
  await waitFor(() => expect(note.querySelectorAll('strong')).toHaveLength(2));
  const [count, share] = [...note.querySelectorAll('strong')].map((item) => item.textContent);
  expect(count).toBe('2 kvartal üzrə');
  expect(share).toMatch(/^[\d\s,.]+₼$/);
});
