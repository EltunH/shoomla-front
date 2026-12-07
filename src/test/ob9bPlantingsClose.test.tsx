// Slice OB9b plantings (docs/inventory/drafts/ob9b-plantings-land-legacy.md, owner Q717 a, Q720 a, Q721 a, Q722 a): the
// loss, replant, loss void, season close / reopen dialogs close on Escape and the footer close; a changed form asks
// first; a prefilled one closes untouched; nothing closes while a request runs. The planting delete and the sort card
// (no typed input) just close; the create drawer keeps its draft and closes at once, its edit asks once changed.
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
type Name = string | RegExp;

const formOf = (name: Name) => screen.getByRole('dialog', { name, hidden: true });
const gone = (name: Name) =>
  waitFor(() => expect(screen.queryByRole('dialog', { name, hidden: true })).toBeNull());

/**
 * Clean Escape closes at once; reopened, a change asks on Escape, «Formaya qayıt» keeps it, the footer close asks,
 * «Bəli, bağla» closes. `change` makes the change and returns a check that it is still there.
 */
async function closeRule(
  user: User,
  openIt: () => Promise<HTMLElement>,
  name: Name,
  change: (dialog: HTMLElement) => Promise<() => void>,
  footer: string,
) {
  await openIt();
  await user.keyboard('{Escape}');
  await gone(name);
  expect(ask()).toBeNull();
  const dialog = await openIt();
  const kept = await change(dialog);
  await user.keyboard('{Escape}');
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: BACK }));
  await waitFor(() => expect(ask()).toBeNull());
  expect(formOf(name)).toBe(dialog);
  kept();
  await user.click(within(dialog).getAllByRole('button', { name: footer }).at(-1)!);
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: YES }));
  await gone(name);
}
const typeInto =
  (user: User, field: (dialog: HTMLElement) => HTMLElement, text: string) =>
  async (dialog: HTMLElement) => {
    const input = field(dialog);
    await user.type(input, text);
    return () => expect(input).toHaveValue(text);
  };

/** A request runs: right after Escape and after an outside press, the dialog is still there and no ask opened. */
async function keepsWhileBusy(user: User, name: Name) {
  const box = formOf(name);
  await user.keyboard('{Escape}');
  expect(formOf(name)).toBe(box);
  expect(ask()).toBeNull();
  fireEvent.pointerDown(box.parentElement!);
  fireEvent.click(box.parentElement!);
  expect(formOf(name)).toBe(box);
  expect(ask()).toBeNull();
}

const openPanel = async (path: string, name: string) => {
  const app = renderApp(path);
  const panel = await screen.findByRole('region', { name });
  return { ...app, panel };
};

describe('OB9b-L loss', () => {
  const TITLE = t('plantings.lossDialog.title');
  const qty = (dialog: HTMLElement) =>
    within(dialog).getByLabelText(t('plantings.lossDialog.qty'), { exact: false });
  async function openFuji() {
    signInAs('sahib@shoomla.az');
    const app = await openPanel(`${MODULE_PATHS.plantings}?parcel=f1k1`, 'Alma · 1-ci kvartal');
    await app.user.click(within(app.panel).getByRole('button', { name: /Fuji/ }));
    const openIt = async () => {
      await app.user.click(
        within(app.panel).getByRole('button', { name: t('plantings.card.loss') }),
      );
      return screen.findByRole('dialog', { name: TITLE });
    };
    return { ...app, openIt };
  }

  test('OB9b-L1: «Ağac itkisi» follows the close rule (a count typed)', async () => {
    const { user, openIt } = await openFuji();
    await closeRule(
      user,
      openIt,
      TITLE,
      typeInto(user, qty, '10'),
      t('plantings.lossDialog.cancel'),
    );
  });

  test('OB9b-L2: the «Köçürmə» segment asks; switched back it is clean', async () => {
    const { user, openIt } = await openFuji();
    const dialog = await openIt();
    await user.click(
      within(dialog).getByRole('button', { name: t('plantings.lossDialog.modeMove') }),
    );
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());
    await user.click(
      within(dialog).getByRole('button', { name: t('plantings.lossDialog.modeLoss') }),
    );
    await user.keyboard('{Escape}');
    await gone(TITLE);
    expect(ask()).toBeNull();
  });

  test('OB9b-L3: the loss save running keeps it', async () => {
    const { user, openIt } = await openFuji();
    const dialog = await openIt();
    await user.type(qty(dialog), '10');
    const release = holdRequests('post', '/v1/plantings/:id/losses');
    await user.click(
      within(dialog).getByRole('button', { name: t('plantings.lossDialog.submit') }),
    );
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: t('plantings.lossDialog.cancel') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, TITLE);
    release();
    await gone(TITLE);
  });
});

describe('OB9b-S seasons', () => {
  const CLOSE = t('plantings.closeDialog.title', { name: 'Quba Bağı · Alma' });
  const REOPEN = t('plantings.reopenDialog.title', { name: 'Quba Bağı · Alma' });
  async function openSeasons() {
    signInAs('sahib@shoomla.az');
    const app = renderApp(MODULE_PATHS.plantings);
    await app.user.click(await screen.findByRole('button', { name: t('plantings.season.manage') }));
    const panel = await screen.findByRole('region', { name: t('plantings.season.panelTitle') });
    return { ...app, panel };
  }
  const openClose = async (user: User, panel: HTMLElement) => {
    await user.click(
      (await within(panel).findAllByRole('button', { name: t('plantings.season.close') }))[0]!,
    );
    const dialog = await screen.findByRole('dialog', { name: CLOSE });
    // The checks have answered: the reason box is there (Fuji, Gala, Rozblov not done).
    await within(dialog).findByRole('textbox');
    return dialog;
  };

  test('OB9b-S1: «Sezonu bağla» with its date prefilled closes untouched; a reason typed asks (Q722 a)', async () => {
    const { user, panel } = await openSeasons();
    await closeRule(
      user,
      () => openClose(user, panel),
      CLOSE,
      typeInto(user, (dialog) => within(dialog).getByRole('textbox'), 'Yığım bitdi'),
      t('plantings.closeDialog.cancel'),
    );
  });

  test('OB9b-S2: the season close running keeps it', async () => {
    const { user, panel } = await openSeasons();
    const dialog = await openClose(user, panel);
    await user.type(within(dialog).getByRole('textbox'), 'Yığım bitdi');
    const submit = within(dialog).getByRole('button', { name: t('plantings.closeDialog.submit') });
    await waitFor(() => expect(submit).toBeEnabled());
    const release = holdRequests('post', '/v1/seasons/:id/close');
    await user.click(submit);
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: t('plantings.closeDialog.cancel') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, CLOSE);
    release();
    await gone(CLOSE);
  });

  test('OB9b-S3: «Sezonu yenidən aç» follows the close rule; the reopen running keeps it', async () => {
    const { user, panel } = await openSeasons();
    await user.click(
      within(panel).getByRole('button', {
        name: `▸ ${t('plantings.season.archive', { count: 1 })}`,
      }),
    );
    const openIt = async () => {
      await user.click(within(panel).getByRole('button', { name: t('plantings.season.reopen') }));
      return screen.findByRole('dialog', { name: REOPEN });
    };
    await closeRule(
      user,
      openIt,
      REOPEN,
      typeInto(user, (dialog) => within(dialog).getByRole('textbox'), 'Səhv bağlanıb'),
      t('plantings.reopenDialog.cancel'),
    );
    const dialog = await openIt();
    await user.type(within(dialog).getByRole('textbox'), 'Səhv bağlanıb');
    const release = holdRequests('post', '/v1/seasons/:id/reopen');
    await user.click(
      within(dialog).getByRole('button', { name: t('plantings.reopenDialog.submit') }),
    );
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: t('plantings.reopenDialog.cancel') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, REOPEN);
    release();
    await gone(REOPEN);
  });

  test('OB9b-S4: the sort card closes on Escape; «Yığım bitdi» running keeps it', async () => {
    const { user, panel } = await openSeasons();
    const NAME = 'Alma · Fuji';
    const openIt = async () => {
      const rows = await within(panel).findAllByRole('button', {
        hidden: true,
        name: /^Fuji(?![A-Za-zəƏ])/,
      });
      await user.click(rows[0]!);
      return screen.findByRole('dialog', { name: NAME });
    };
    await openIt();
    await user.keyboard('{Escape}');
    await gone(NAME);
    expect(ask()).toBeNull();
    const dialog = await openIt();
    const release = holdRequests('post', '/v1/seasons/:id/varieties/:varietyId/harvest-done');
    await user.click(within(dialog).getByRole('button', { name: t('plantings.sortDialog.done') }));
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: t('plantings.sortDialog.close') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, NAME);
    release();
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: t('plantings.sortDialog.close') }),
      ).toBeEnabled(),
    );
    await user.click(within(dialog).getByRole('button', { name: t('plantings.sortDialog.close') }));
    await gone(NAME);
  });
});

describe('OB9b-R replant and loss void', () => {
  const REPLANT = t('plantings.replantDialog.title', { variety: 'Fuji' });
  const VOID = t('plantings.lossVoid.title');

  test('OB9b-R1: «Yenidən əkin» with its count prefilled closes untouched; a count typed asks (Q722 a)', async () => {
    signInAs('sahib@shoomla.az');
    const { user, panel } = await openPanel(
      `${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`,
      'Alma · 1-ci kvartal',
    );
    const openIt = async () => {
      const buttons = await within(panel).findAllByRole('button', {
        name: t('plantings.history.replant'),
      });
      await user.click(buttons[0]!);
      const dialog = await screen.findByRole('dialog', { name: REPLANT });
      // The free places are read: the count field holds the maximum.
      await waitFor(() =>
        expect(
          within(dialog).getByLabelText(t('plantings.replantDialog.qty'), { exact: false }),
        ).not.toHaveValue(null),
      );
      return dialog;
    };
    await closeRule(
      user,
      openIt,
      REPLANT,
      async (dialog) => {
        const input = within(dialog).getByLabelText(t('plantings.replantDialog.qty'), {
          exact: false,
        });
        await user.clear(input);
        await user.type(input, '5');
        return () => expect(input).toHaveValue(5);
      },
      t('plantings.replantDialog.cancel'),
    );
  });

  test('OB9b-R2: the replant running keeps it', async () => {
    signInAs('sahib@shoomla.az');
    const { user, panel } = await openPanel(
      `${MODULE_PATHS.plantings}?parcel=f1k1&tab=history`,
      'Alma · 1-ci kvartal',
    );
    const buttons = await within(panel).findAllByRole('button', {
      name: t('plantings.history.replant'),
    });
    await user.click(buttons[0]!);
    const dialog = await screen.findByRole('dialog', { name: REPLANT });
    const submit = within(dialog).getByRole('button', {
      name: t('plantings.replantDialog.submit'),
    });
    await waitFor(() => expect(submit).toBeEnabled());
    const release = holdRequests('post', '/v1/plantings/:id/losses/:lossId/replant');
    await user.click(submit);
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: t('plantings.replantDialog.cancel') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, REPLANT);
    release();
    await gone(REPLANT);
  });

  test('OB9b-R3: «İtki qeydi ləğv edilsin?» follows the close rule; the void running keeps it', async () => {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs('sahib@shoomla.az');
    const { user } = renderApp(`${ROUTES.parcel('f1k1')}?row=61`);
    const scope = await screen.findByTestId('row-card');
    const openIt = async () => {
      await user.click(
        await within(scope).findByRole('button', { name: t('plantings.lossVoid.trash') }),
      );
      return screen.findByRole('dialog', { name: VOID });
    };
    await closeRule(
      user,
      openIt,
      VOID,
      typeInto(user, (dialog) => within(dialog).getByRole('textbox'), 'say səhv yazılıb'),
      t('plantings.lossVoid.cancel'),
    );
    const dialog = await openIt();
    await user.type(within(dialog).getByRole('textbox'), 'say səhv yazılıb');
    const release = holdRequests('delete', '/v1/plantings/:id/losses/:lossId');
    await user.click(within(dialog).getByRole('button', { name: t('plantings.lossVoid.submit') }));
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: t('plantings.lossVoid.cancel') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, VOID);
    release();
    await gone(VOID);
  });
});

describe('OB9b-D planting delete', () => {
  test('OB9b-D1: the delete confirm closes on Escape; the delete running keeps it', async () => {
    const TITLE = t('plantings.deleteDialog.title');
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f2' });
    const { user, panel } = await openPanel(
      `${MODULE_PATHS.plantings}?parcel=f2k3`,
      'Alma · 1-ci parsel',
    );
    await user.click(within(panel).getAllByRole('button', { name: /Golden/ })[1]!);
    expect(
      within(panel).getByText(
        t('plantings.card.onlySection', { ordinal: '2-ci', n: 2, ...PARSEL_TERMS }),
      ),
    ).toBeInTheDocument();
    const openIt = async () => {
      await user.click(within(panel).getByRole('button', { name: t('plantings.card.delete') }));
      return screen.findByRole('dialog', { name: TITLE });
    };
    await openIt();
    await user.keyboard('{Escape}');
    await gone(TITLE);
    expect(ask()).toBeNull();
    const dialog = await openIt();
    const confirm = within(dialog).getByRole('button', {
      name: t('plantings.deleteDialog.confirm'),
    });
    await waitFor(() => expect(confirm).toBeEnabled());
    const release = holdRequests('delete', '/v1/plantings/:id');
    await user.click(confirm);
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: t('plantings.deleteDialog.cancel') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, TITLE);
    release();
    await gone(TITLE);
  });
});

describe('OB9b-P planting drawer', () => {
  const NEW = t('plantings.drawer.newTitle');
  const EDIT = t('plantings.drawer.editTitle');
  const pickVariety = async (user: User, drawer: HTMLElement, name: string) => {
    await user.click(
      within(drawer).getByLabelText(t('plantings.drawer.variety'), { exact: false }),
    );
    await user.click(await within(drawer).findByRole('option', { name }));
  };

  test('OB9b-P1: the create drawer keeps its draft: a change closes on Escape at once (Q721 a)', async () => {
    signInAs('sahib@shoomla.az');
    const { user, panel } = await openPanel(
      `${MODULE_PATHS.plantings}?parcel=f1k2`,
      'Alma · 2-ci kvartal',
    );
    await user.click(
      within(panel).getByRole('button', {
        name: t('plantings.panel.addHere', BASE_TERMS),
      }),
    );
    const drawer = await screen.findByRole('dialog', { name: NEW });
    await pickVariety(user, drawer, 'Fuji');
    await user.keyboard('{Escape}');
    await gone(NEW);
    expect(ask()).toBeNull();
  });

  test('OB9b-P2: the edit drawer closes untouched; a change asks; the save running keeps it', async () => {
    signInAs('sahib@shoomla.az');
    useFarmScopeStore.setState({ selection: 'f2' });
    const { user, panel } = await openPanel(
      `${MODULE_PATHS.plantings}?parcel=f2k2`,
      'Üzüm · 2-ci parsel',
    );
    await user.click(within(panel).getAllByRole('button', { name: /Bayanşirə/ })[0]!);
    const openIt = async () => {
      await user.click(within(panel).getByRole('button', { name: t('plantings.card.edit') }));
      const drawer = await screen.findByRole('dialog', { name: EDIT });
      await waitFor(() =>
        expect(
          within(drawer).getByLabelText(t('plantings.drawer.variety'), { exact: false }),
        ).toHaveDisplayValue('Bayanşirə'),
      );
      return drawer;
    };
    const lifespan = (drawer: HTMLElement) =>
      within(drawer).getByLabelText(t('plantings.drawer.lifespan'), { exact: false });
    await closeRule(
      user,
      openIt,
      EDIT,
      async (drawer) => {
        const input = lifespan(drawer);
        const before = (input as HTMLInputElement).value;
        await user.type(input, '1');
        return () => expect((input as HTMLInputElement).value).toBe(`${before}1`);
      },
      t('common.actions.cancel'),
    );
    const drawer = await openIt();
    const release = holdRequests('patch', '/v1/plantings/:id');
    await user.click(within(drawer).getByRole('button', { name: t('plantings.drawer.save') }));
    await waitFor(() =>
      expect(
        within(drawer).getByRole('button', { name: t('common.actions.cancel') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, EDIT);
    release();
    await gone(EDIT);
  });
});
