// Slice OB9b land (docs/inventory/drafts/ob9b-plantings-land-legacy.md, owner Q717 a, Q720 a, Q722 a): the kvartal
// wizard closes on Escape now (it did not, `closeOnEscape={false}`, OQ-18 b) and asks once changed (a typed field, the
// position pick); its save running keeps it; the impact card (no input) closes on Escape and keeps while «Razıyam»
// runs; the archive form asks once a reason is typed; the hard delete closes and keeps while it runs.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';
import { BASE_TERMS, PARSEL_TERMS } from './terms';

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
const titleOf = (dialog: HTMLElement) => dialog.querySelector('h2')!.textContent;

/** A request runs: right after Escape and after an outside press, the dialog is still there and no ask opened. */
async function keepsWhileBusy(user: User, name: string) {
  const box = formOf(name);
  await user.keyboard('{Escape}');
  expect(formOf(name)).toBe(box);
  expect(ask()).toBeNull();
  fireEvent.pointerDown(box.parentElement!);
  fireEvent.click(box.parentElement!);
  expect(formOf(name)).toBe(box);
  expect(ask()).toBeNull();
}

/** The wizard's primary waits for the backend preview and its 400 ms click lock (contractBW8e3.test.tsx). */
async function clickPrimary(user: User, drawer: HTMLElement, name: string) {
  const button = within(drawer).getByRole('button', { name });
  await waitFor(() => expect(button).toBeEnabled());
  await new Promise((resolve) => setTimeout(resolve, 450));
  await user.click(button);
}
const next = (user: User, drawer: HTMLElement) => clickPrimary(user, drawer, t('land.wizard.next'));
const rowCount = (drawer: HTMLElement) =>
  within(drawer).getByLabelText(t('land.wizard.rowCount'), { exact: false });

function openParcel(id: string, selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs('sahib@shoomla.az');
  return renderApp(ROUTES.parcel(id));
}

describe('OB9b-W kvartal wizard', () => {
  async function openList() {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const app = renderApp(MODULE_PATHS.orchards);
    await screen.findByRole('table');
    const openIt = async () => {
      await app.user.click(
        screen.getByRole('button', { name: t('land.add', { term: 'Kvartal' }) }),
      );
      return screen.findByRole('dialog');
    };
    return { ...app, openIt };
  }

  test('OB9b-W1: the create wizard closes on Escape; a typed row count asks; «Formaya qayıt» keeps it; «İmtina» asks', async () => {
    const { user, openIt } = await openList();
    const first = await openIt();
    const name = titleOf(first);
    await user.keyboard('{Escape}');
    await gone(name);
    expect(ask()).toBeNull();

    const drawer = await openIt();
    await next(user, drawer);
    await user.type(rowCount(drawer), '10');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());
    expect(formOf(name)).toBe(drawer);
    expect(rowCount(drawer)).toHaveValue('10');
    await user.click(within(drawer).getByRole('button', { name: t('common.actions.cancel') }));
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: YES }));
    await gone(name);
  });

  test('OB9b-W2: another position picked asks', async () => {
    const { user, openIt } = await openList();
    const drawer = await openIt();
    const position = await within(drawer).findByLabelText(t('land.wizard.position'), {
      exact: false,
    });
    await user.selectOptions(position, '1');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  });

  test('OB9b-W3: the edit save running keeps the wizard; the impact card closes on Escape and keeps while «Razıyam» runs', async () => {
    const { user } = openParcel('f1k3');
    await user.click(await screen.findByRole('button', { name: t('land.detail.edit') }));
    const drawer = await screen.findByRole('dialog');
    const name = titleOf(drawer);
    expect(name).toBe(t('land.wizard.editTitle', BASE_TERMS));
    await next(user, drawer);
    await user.clear(rowCount(drawer));
    await user.type(rowCount(drawer), '35');
    await next(user, drawer);
    await next(user, drawer);
    let release = holdRequests('patch', '/v1/parcels/:id');
    await clickPrimary(user, drawer, t('common.actions.save'));
    await waitFor(() =>
      expect(
        within(drawer).getByRole('button', { name: t('common.actions.cancel') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, name);
    release();

    const IMPACT = t('land.impact.title');
    const impact = await screen.findByRole('dialog', { name: IMPACT });
    await user.keyboard('{Escape}');
    await gone(IMPACT);
    expect(ask()).toBeNull();
    expect(formOf(name)).toBe(drawer);

    await clickPrimary(user, drawer, t('common.actions.save'));
    const again = await screen.findByRole('dialog', { name: IMPACT });
    expect(again).not.toBe(impact);
    release = holdRequests('patch', '/v1/parcels/:id');
    await user.click(within(again).getByRole('button', { name: t('land.impact.apply') }));
    await waitFor(() =>
      expect(within(again).getByRole('button', { name: t('land.impact.cancel') })).toBeDisabled(),
    );
    await keepsWhileBusy(user, IMPACT);
    release();
    await gone(IMPACT);
    await gone(name);
  });
});

describe('OB9b-A archive and delete', () => {
  test('OB9b-A1: the archive form asks once a reason is typed; the archive running keeps it', async () => {
    const NAME = t('land.archive.title', BASE_TERMS);
    const { user } = openParcel('f1k2');
    const openIt = async () => {
      await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
      return screen.findByRole('dialog', { name: NAME });
    };
    await openIt();
    await user.keyboard('{Escape}');
    await gone(NAME);
    expect(ask()).toBeNull();

    const dialog = await openIt();
    const reason = within(dialog).getByRole('textbox');
    await user.type(reason, 'Satılıb');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());
    expect(reason).toHaveValue('Satılıb');
    await user.click(within(dialog).getByRole('button', { name: t('land.archive.cancel') }));
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());

    const release = holdRequests('patch', '/v1/parcels/:id');
    await user.click(within(dialog).getByRole('button', { name: t('land.archive.confirm') }));
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: t('land.archive.cancel') })).toBeDisabled(),
    );
    await keepsWhileBusy(user, NAME);
    release();
  });

  test('OB9b-A2: the hard delete closes on Escape; the delete running keeps it', async () => {
    const NAME = t('land.delete.title', PARSEL_TERMS);
    const { user } = openParcel('f2k4', 'f2');
    const openIt = async () => {
      await user.click(await screen.findByRole('button', { name: t('land.detail.delete') }));
      return screen.findByRole('dialog', { name: NAME });
    };
    await openIt();
    await user.keyboard('{Escape}');
    await gone(NAME);
    expect(ask()).toBeNull();
    const dialog = await openIt();
    const release = holdRequests('delete', '/v1/parcels/:id');
    await user.click(within(dialog).getByRole('button', { name: t('land.delete.confirm') }));
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: t('land.archive.cancel') })).toBeDisabled(),
    );
    await keepsWhileBusy(user, NAME);
    release();
  });
});
