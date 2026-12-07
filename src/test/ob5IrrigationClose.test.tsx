// Slice OB5 irrigation (docs/inventory/drafts/ob5-machinery-irrigation.md, owner Q717 a, Q720 a, Q722 a): the irrigation
// dialogs close on Escape, an outside click, × and the footer cancel; a changed form asks first; a prefilled form closes
// untouched; nothing closes while a request runs.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';

vi.setConfig({ testTimeout: 40_000 });

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const BACK = 'Formaya qayıt';
const YES = 'Bəli, bağla';
const ask = () => screen.queryByRole('dialog', { name: ASK });

/** The module opens on its schedules; `tab` picks another one. */
async function openTab(tab?: 'Jurnal' | 'Göllər') {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const app = renderApp(MODULE_PATHS.irrigation);
  if (tab) await app.user.click(await screen.findByRole('tab', { name: tab }));
  return app.user;
}
type User = Awaited<ReturnType<typeof openTab>>;

const formOf = (name: string) => screen.getByRole('dialog', { name, hidden: true });
const gone = (name: string) =>
  waitFor(() => expect(screen.queryByRole('dialog', { name, hidden: true })).toBeNull());
const field = (dialog: HTMLElement, label: RegExp) =>
  within(dialog).getByRole('textbox', { name: label });

/** Clean Escape closes at once; reopened, a typed value asks on Escape, «Formaya qayıt» keeps it, the footer cancel asks, «Bəli, bağla» closes. */
async function closeRule(
  user: User,
  openIt: () => Promise<HTMLElement>,
  name: string,
  label: RegExp,
  typed: string,
  cancel: string,
) {
  await openIt();
  await user.keyboard('{Escape}');
  await gone(name);
  expect(ask()).toBeNull();
  const dialog = await openIt();
  const input = field(dialog, label);
  await user.clear(input);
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
  await waitFor(() => expect(save).toHaveAttribute('aria-busy', 'true'));
  await user.keyboard('{Escape}');
  fireEvent.pointerDown(dialog.parentElement!);
  fireEvent.click(dialog.parentElement!);
  expect(dialog).toBeInTheDocument();
  expect(ask()).toBeNull();
}

describe('LogDialog «Suvarma yaz» (OB5-I1)', () => {
  const NAME = 'Suvarma yaz';
  const openIt = (user: User) => async () => {
    await user.click(await screen.findByRole('button', { name: NAME }));
    return screen.findByRole('dialog', { name: NAME });
  };

  test('OB5-I1a: clean Escape closes; typed hours ask; «Formaya qayıt» keeps; «Bağla» asks; «Bəli, bağla» closes', async () => {
    const user = await openTab('Jurnal');
    await closeRule(user, openIt(user), NAME, /Neçə saat/, '2', 'Bağla');
  });

  test('OB5-I1b: a clean form closes on an outside click', async () => {
    const user = await openTab('Jurnal');
    const dialog = await openIt(user)();
    fireEvent.pointerDown(dialog.parentElement!);
    fireEvent.click(dialog.parentElement!);
    await gone(NAME);
  });

  test('OB5-I1c: a running save keeps it', async () => {
    const release = holdRequests('post', '/v1/irrigation/logs');
    const user = await openTab('Jurnal');
    const dialog = await openIt(user)();
    await user.selectOptions(within(dialog).getByRole('combobox', { name: /Kvartal/ }), 'f1k4');
    await user.type(field(dialog, /Neçə saat/), '1');
    await keepsWhileBusy(user, dialog, within(dialog).getByRole('button', { name: 'Yadda saxla' }));
    release();
  });
});

describe('LakeDialog (OB5-I2)', () => {
  const NEW = 'Yeni göl';
  const EDIT = 'Gölü redaktə et';
  const openNew = (user: User) => async () => {
    await user.click(await screen.findByRole('button', { name: NEW }));
    return screen.findByRole('dialog', { name: NEW });
  };
  const openEdit = (user: User) => async () => {
    const list = await screen.findByRole('list', { name: 'Göllər' });
    const card = (await within(list).findByText('Göl №2')).closest('li')!;
    await user.click(within(card).getByRole('button', { name: 'Redaktə' }));
    return screen.findByRole('dialog', { name: EDIT });
  };

  test('OB5-I2a: the new lake form follows the close rule', async () => {
    const user = await openTab('Göllər');
    await closeRule(user, openNew(user), NEW, /^Ad/, 'Göl №3', 'İmtina');
  });

  test('OB5-I2b (Q722 a): the prefilled edit closes untouched; a change asks', async () => {
    const user = await openTab('Göllər');
    await closeRule(user, openEdit(user), EDIT, /^Ad/, 'Göl №9', 'İmtina');
  });

  test('OB5-I2c: a running save keeps it', async () => {
    const release = holdRequests('post', '/v1/lakes');
    const user = await openTab('Göllər');
    const dialog = await openNew(user)();
    await user.type(field(dialog, /^Ad/), 'Göl №3');
    await keepsWhileBusy(user, dialog, within(dialog).getByRole('button', { name: 'Yadda saxla' }));
    release();
  });
});

describe('LakeRemoveDialog archive (OB5-I3)', () => {
  const ARCHIVE = 'Gölü arxivə göndər: Göl №2';
  const EDIT = 'Gölü redaktə et';
  const openArchive = (user: User) => async () => {
    const edit = formOf(EDIT);
    await user.click(within(edit).getByRole('button', { name: 'Sil / Arxiv' }));
    const confirm = await screen.findByRole('dialog', { name: 'Gölü sil: Göl №2' });
    await user.click(within(confirm).getByRole('button', { name: 'Sil' }));
    return screen.findByRole('dialog', { name: ARCHIVE });
  };

  test('OB5-I3: the archive reason follows the close rule; the lake dialog stays', async () => {
    const user = await openTab('Göllər');
    const list = await screen.findByRole('list', { name: 'Göllər' });
    const card = (await within(list).findByText('Göl №2')).closest('li')!;
    await user.click(within(card).getByRole('button', { name: 'Redaktə' }));
    await screen.findByRole('dialog', { name: EDIT });
    await closeRule(user, openArchive(user), ARCHIVE, /Səbəb/, 'test gölü', 'İmtina');
    expect(screen.getByRole('dialog', { name: EDIT })).toBeInTheDocument();
  });
});

describe('CancelLogDialog (OB5-I4)', () => {
  const NAME = 'Suvarma qeydini ləğv et';
  const openIt = (user: User) => async () => {
    const row = (
      await screen.findByText('20.11.2026 · Suvarma · qeyd yoxdur · məsul: Elçin Şəfa')
    ).closest('li')!;
    await user.click(within(row).getByRole('button', { name: 'Ləğv' }));
    return screen.findByRole('dialog', { name: NAME });
  };

  test('OB5-I4a: the reason follows the close rule', async () => {
    const user = await openTab('Jurnal');
    await closeRule(user, openIt(user), NAME, /Səbəb/, 'səhv kvartal', 'Bağla');
  });

  test('OB5-I4b: a running cancel keeps it', async () => {
    const release = holdRequests('post', '/v1/irrigation/logs/il-f1-1/cancel');
    const user = await openTab('Jurnal');
    const dialog = await openIt(user)();
    await user.type(field(dialog, /Səbəb/), 'səhv kvartal');
    await keepsWhileBusy(user, dialog, within(dialog).getByRole('button', { name: 'Ləğv et' }));
    release();
  });
});

describe('EndPlanDialog (OB5-I5)', () => {
  const NAME = 'Qrafiki sonlandır';
  const openIt = (user: User) => async () => {
    const list = await screen.findByRole('list', { name: 'Suvarma qrafikləri' });
    const row = (await within(list).findByText('hər gün · 2,5 saat')).closest('li')!;
    await user.click(within(row).getByRole('button', { name: 'Sonlandır' }));
    return screen.findByRole('dialog', { name: NAME });
  };

  test('OB5-I5: the reason follows the close rule', async () => {
    const user = await openTab();
    await closeRule(user, openIt(user), NAME, /Səbəb/, 'yağış başladı', 'Bağla');
  });
});
