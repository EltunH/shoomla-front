// Slice OB6 agronomy and farm-scope (docs/inventory/drafts/ob6-materials-agronomy.md, owner Q717 a, Q720 a, Q722 a):
// «Yeni tövsiyə», «Tövsiyə görülüb?» and «Yeni bağ» close on Escape, an outside click and the footer cancel; a changed
// form asks first; nothing closes while a request runs (the agronomy forms had no busy guard before OB6).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const BACK = 'Formaya qayıt';
const YES = 'Bəli, bağla';
const ask = () => screen.queryByRole('dialog', { name: ASK });
type User = ReturnType<typeof renderApp>['user'];

const formOf = (name: string) => screen.getByRole('dialog', { name, hidden: true });
const gone = (name: string) =>
  waitFor(() => expect(screen.queryByRole('dialog', { name, hidden: true })).toBeNull());

/** Clean Escape closes at once; reopened, a typed value asks on Escape, «Formaya qayıt» keeps it, the cancel asks, «Bəli, bağla» closes. */
async function closeRule(
  user: User,
  openIt: () => Promise<HTMLElement>,
  name: string,
  field: (dialog: HTMLElement) => HTMLElement,
  typed: string,
  cancel: string,
) {
  await openIt();
  await user.keyboard('{Escape}');
  await gone(name);
  expect(ask()).toBeNull();
  const dialog = await openIt();
  const input = field(dialog);
  await user.type(input, typed);
  await user.keyboard('{Escape}');
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: BACK }));
  await waitFor(() => expect(ask()).toBeNull());
  expect(formOf(name)).toBe(dialog);
  expect(input).toHaveValue(typed);
  await user.click(within(dialog).getByRole('button', { name: cancel }));
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: YES }));
  await gone(name);
}

/** While the held request runs, Escape and an outside click keep the dialog and ask nothing. */
async function keepsWhileBusy(user: User, dialog: HTMLElement, save: HTMLElement) {
  fireEvent.click(save);
  await waitFor(() => expect(save).toBeDisabled());
  await user.keyboard('{Escape}');
  fireEvent.pointerDown(dialog.parentElement!);
  fireEvent.click(dialog.parentElement!);
  expect(dialog).toBeInTheDocument();
  expect(ask()).toBeNull();
}

function openAgronomy() {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  return renderApp(MODULE_PATHS.agronomy);
}

describe('RecommendationForm «Yeni tövsiyə» (OB6-A1)', () => {
  const NAME = 'Yeni tövsiyə';
  const openIt = (user: User) => async () => {
    await user.click(await screen.findByRole('button', { name: '+ Tövsiyə yaz' }));
    return screen.findByRole('dialog', { name: NAME });
  };
  const note = (dialog: HTMLElement) => within(dialog).getByLabelText(/^Qeyd/);

  test('OB6-A1a: the defaults untouched close; a typed note asks; «İmtina» asks', async () => {
    const { user } = openAgronomy();
    await closeRule(user, openIt(user), NAME, note, 'yoxla', 'İmtina');
  });

  test('OB6-A1b: a clean form closes on an outside click; a running save keeps it', async () => {
    const { user } = openAgronomy();
    let dialog = await openIt(user)();
    fireEvent.pointerDown(dialog.parentElement!);
    fireEvent.click(dialog.parentElement!);
    await gone(NAME);
    const release = holdRequests('post', '/v1/agro-tasks');
    dialog = await openIt(user)();
    const target = within(dialog).getByLabelText<HTMLSelectElement>(/^Hədəf \(nəyə qarşı\)/);
    await waitFor(() => expect(target.options.length).toBeGreaterThan(2));
    fireEvent.change(target, { target: { value: target.options[1]!.value } });
    const prep = within(dialog).getAllByLabelText<HTMLSelectElement>('Preparat')[0]!;
    await waitFor(() => expect(prep.options.length).toBeGreaterThan(1));
    fireEvent.change(prep, { target: { value: prep.options[1]!.value } });
    const dose = within(dialog).getByLabelText<HTMLInputElement>('Doza');
    if (dose.value === '') await user.type(dose, '2');
    await keepsWhileBusy(
      user,
      dialog,
      within(dialog).getByRole('button', { name: 'Tövsiyəni yaz' }),
    );
    release();
  });
});

test('OB6-A1c: a repeat untouched closes on Escape once its target settles (Q722 a)', async () => {
  const { user } = openAgronomy();
  const list = await screen.findByRole('list', { name: 'Aqronom tövsiyələri' });
  const card = within(list)
    .getAllByRole('listitem')
    .find((item) => within(item).queryByText('AQ-005', { exact: true }))!;
  await user.click(within(card).getByRole('button', { name: 'Təkrar lazımdır' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni tövsiyə' });
  await waitFor(() =>
    expect(within(dialog).getByLabelText(/^Hədəf \(nəyə qarşı\)/)).toHaveValue('Unlu şeh'),
  );
  await user.keyboard('{Escape}');
  await gone('Yeni tövsiyə');
  expect(ask()).toBeNull();
});

describe('DoneDialog «Tövsiyə görülüb?» (OB6-A2)', () => {
  const NAME = 'Tövsiyə görülüb?';
  const openIt = (user: User) => async () => {
    const list = await screen.findByRole('list', { name: /tövsiyə/i });
    const card = within(list)
      .getAllByRole('listitem')
      .find((item) => within(item).queryByText('AQ-002', { exact: true }))!;
    await user.click(within(card).getByRole('button', { name: 'Görülüb' }));
    return screen.findByRole('dialog', { name: NAME });
  };
  const note = (dialog: HTMLElement) =>
    within(dialog).getByRole('textbox', { name: 'qeyd — istəyə bağlı' });

  test('OB6-A2a: the note form follows the close rule', async () => {
    const { user } = openAgronomy();
    await closeRule(user, openIt(user), NAME, note, 'Sİ-090 ilə', 'İmtina');
  });

  test('OB6-A2b: a running «Görülüb» keeps it', async () => {
    const release = holdRequests('post', '/v1/agro-tasks/:id/done');
    const { user } = openAgronomy();
    const dialog = await openIt(user)();
    await keepsWhileBusy(user, dialog, within(dialog).getByRole('button', { name: 'Görülüb' }));
    release();
  });
});

describe('FarmCreateDialog «Yeni bağ» (OB6-F1)', () => {
  const NAME = t('shell.farmCreate.title');
  const openIt = (user: User) => async () => {
    await user.click(
      await screen.findByRole('button', { name: new RegExp(`^${t('shell.farmSwitcher')}`) }),
    );
    const menu = await screen.findByRole('menu');
    await user.click(within(menu).getByRole('menuitem', { name: t('shell.farmCreate.open') }));
    return screen.findByRole('dialog', { name: NAME });
  };
  const name = (dialog: HTMLElement) =>
    within(dialog).getByLabelText(t('shell.farmCreate.name'), { exact: false });

  test('OB6-F1a: the farm form follows the close rule', async () => {
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.orchards);
    await closeRule(user, openIt(user), NAME, name, 'Lənkəran Bağı', t('shell.farmCreate.cancel'));
  });

  test('OB6-F1b: a running save keeps it', async () => {
    const release = holdRequests('post', '/v1/farms');
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(MODULE_PATHS.orchards);
    const dialog = await openIt(user)();
    await user.type(name(dialog), 'Lənkəran Bağı');
    await keepsWhileBusy(
      user,
      dialog,
      within(dialog).getByRole('button', { name: t('shell.farmCreate.save') }),
    );
    release();
  });
});
