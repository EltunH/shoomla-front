// Slice OB9a field-work (docs/inventory/drafts/ob9a-fieldwork-exports-audit.md, owner Q717 a, Q720 a, Q722 a): the
// attendance day, the plan drawer, the cancel and complete dialogs and the work detail with its inline water and PHI
// forms close on Escape and the footer close; a changed form asks first; a prefilled one closes untouched; nothing closes
// while a request runs. The staff month card (read-only) just closes.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);

// The season marks fieldWork.test.tsx sets: Golden still harvesting, so the Sİ-012 harvest completes without a gate.
beforeEach(() => {
  db.seasonMarks.done.set('sz-f1-alma|var-f1-golden', null);
  db.seasonMarks.done.set('sz-f1-alma|var-f1-fuji', '2026-10-20');
  db.seasonMarks.windows.set('f1|var-f1-golden', { from: '09-01', to: '10-31' });
  db.seasonMarks.windows.set('f1|var-f1-fuji', { from: '10-25', to: '11-30' });
});

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const BACK = 'Formaya qayıt';
const YES = 'Bəli, bağla';
const ask = () => screen.queryByRole('dialog', { name: ASK });
type User = ReturnType<typeof renderApp>['user'];
type Name = string | RegExp;

const formOf = (name: Name) => screen.getByRole('dialog', { name, hidden: true });
const gone = (name: Name) =>
  waitFor(() => expect(screen.queryByRole('dialog', { name, hidden: true })).toBeNull());
const rowOf = (docNo: string) => screen.getByText(docNo).closest('tr')!;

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

async function pick(user: User, combobox: HTMLElement, option: string | RegExp) {
  await user.click(combobox);
  await user.click(await within(combobox.parentElement!).findByRole('option', { name: option }));
}

/** The journal with its range cleared, so the October seed shows whatever today is (fieldWork.test.tsx `openJournal`). */
async function openJournal() {
  signInAs('sahib@shoomla.az');
  const app = renderApp(MODULE_PATHS.fieldWork);
  await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
  const clear = screen.queryByRole('button', { name: t('common.actions.clear') });
  if (clear) await app.user.click(clear);
  await screen.findByText('Sİ-001');
  return app;
}

describe('OB9a-A attendance', () => {
  const TITLE = t('fieldWork.attendance.dialogTitle');
  async function openTab() {
    signInAs('sahib@shoomla.az');
    const app = renderApp(MODULE_PATHS.fieldWork);
    await screen.findByRole('heading', { name: t('fieldWork.journal.title') });
    await app.user.click(screen.getByRole('button', { name: t('fieldWork.tabs.attendance') }));
    return app;
  }
  const openDialog = async (user: User) => {
    await user.click(await screen.findByRole('button', { name: t('fieldWork.attendance.write') }));
    return screen.findByRole('dialog', { name: TITLE });
  };
  const note = (dialog: HTMLElement) =>
    within(dialog).getByRole('textbox', { name: t('fieldWork.attendance.note') });

  test('OB9a-A1: «Günlük davamiyyət» follows the close rule (note typed)', async () => {
    const { user } = await openTab();
    await closeRule(
      user,
      () => openDialog(user),
      TITLE,
      typeInto(user, note, 'yağış'),
      t('common.actions.cancel'),
    );
  });

  test('OB9a-A2: a staff tick asks too; the save running keeps it', async () => {
    const { user } = await openTab();
    const dialog = await openDialog(user);
    await user.click(
      within(dialog).getByRole('button', { name: t('fieldWork.attendance.selectAll') }),
    );
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());
    const release = holdRequests('put', '/v1/attendance-days/:day');
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.attendance.save') }));
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: t('common.actions.cancel') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, TITLE);
    release();
    await gone(TITLE);
  });

  test('OB9a-A4 (OB gate G-2, OQ-32 a): Escape in the open staff search list closes only the list; the next Escape closes the clean dialog', async () => {
    const { user } = await openTab();
    const dialog = await openDialog(user);
    const search = within(dialog).getByRole('textbox', {
      name: t('fieldWork.attendance.staffSearch'),
    });
    await user.type(search, 'zzz');
    expect(within(dialog).getByText(t('fieldWork.attendance.noMatch'))).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(within(dialog).queryByText(t('fieldWork.attendance.noMatch'))).toBeNull();
    expect(ask()).toBeNull();
    expect(formOf(TITLE)).toBe(dialog);
    await user.keyboard('{Escape}');
    await gone(TITLE);
    expect(ask()).toBeNull();
  });

  test('OB9a-A3: the staff month card (read-only) closes on Escape', async () => {
    const { user } = await openTab();
    fireEvent.change(screen.getByLabelText(t('fieldWork.attendance.month')), {
      target: { value: '2026-10' },
    });
    const staffCard = (
      await screen.findByRole('heading', { name: t('fieldWork.attendance.staffTitle') })
    ).closest('section')!;
    await user.click(await within(staffCard).findByRole('button', { name: /Elşən Quliyev/ }));
    await screen.findByRole('dialog', { name: 'Elşən Quliyev' });
    await user.keyboard('{Escape}');
    await gone('Elşən Quliyev');
    expect(ask()).toBeNull();
  });
});

describe('OB9a-P plan drawer', () => {
  const TITLE = t('fieldWork.plan.title');
  const openDrawer = async (user: User) => {
    await user.click(screen.getByRole('button', { name: t('fieldWork.add') }));
    const drawer = await screen.findByRole('dialog', { name: TITLE });
    // The default brigade's preview has answered: the form is at its start values.
    await waitFor(() => expect(within(drawer).getAllByText('100 ₼')).toHaveLength(2));
    return drawer;
  };

  test('OB9a-P1: «İş planı» follows the close rule (plan text typed)', async () => {
    const { user } = await openJournal();
    await closeRule(
      user,
      () => openDrawer(user),
      TITLE,
      typeInto(
        user,
        (drawer) => within(drawer).getByLabelText(t('fieldWork.plan.planText')),
        'Tam sahə',
      ),
      t('common.actions.cancel'),
    );
  });

  test('OB9a-P3 (OB gate G-1, OQ-32 a): Escape in the open sorts list closes only the list; the next Escape closes the clean drawer', async () => {
    const { user } = await openJournal();
    const drawer = await openDrawer(user);
    const sorts = within(drawer).getByRole('button', {
      name: t('fieldWork.plan.varieties', { list: t('fieldWork.plan.allVarieties') }),
    });
    await user.click(sorts);
    expect(sorts).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(sorts).toHaveAttribute('aria-expanded', 'false');
    expect(ask()).toBeNull();
    expect(formOf(TITLE)).toBe(drawer);
    await user.keyboard('{Escape}');
    await gone(TITLE);
    expect(ask()).toBeNull();
  });

  test('OB9a-P4 (OB gate G-1, OQ-32 a): Escape in the open names list closes only the list; the next Escape asks on the changed drawer', async () => {
    const { user } = await openJournal();
    const drawer = await openDrawer(user);
    await user.click(within(drawer).getByRole('button', { name: t('fieldWork.monthlyPaid') }));
    const names = within(drawer).getByRole('button', { name: t('fieldWork.plan.pickNames') });
    await user.click(names);
    await user.click(within(drawer).getByRole('button', { name: 'Elşən Quliyev' }));
    const picked = within(drawer).getByRole('button', { name: 'Elşən Quliyev', expanded: true });
    await user.keyboard('{Escape}');
    expect(picked).toHaveAttribute('aria-expanded', 'false');
    expect(ask()).toBeNull();
    expect(formOf(TITLE)).toBe(drawer);
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: YES }));
    await gone(TITLE);
  });

  test('OB9a-P2: another orchard picked asks; the save running keeps it', async () => {
    const { user } = await openJournal();
    const drawer = await openDrawer(user);
    await user.selectOptions(within(drawer).getByLabelText(t('fieldWork.plan.farm')), 'f2');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: YES }));
    await gone(TITLE);

    const again = await openDrawer(user);
    await pick(
      user,
      within(again).getByRole('combobox', { name: t('fieldWork.plan.task') }),
      'Ot biçini',
    );
    await user.type(within(again).getByLabelText(t('fieldWork.plan.planText')), 'Tam sahə');
    const release = holdRequests('post', '/v1/work-entries');
    await user.click(within(again).getByRole('button', { name: t('common.actions.save') }));
    await waitFor(() =>
      expect(
        within(again).getByRole('button', { name: t('common.actions.cancel') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, TITLE);
    release();
    await gone(TITLE);
  });
});

describe('OB9a-C cancel and complete', () => {
  const CANCEL = t('fieldWork.cancel.title');
  const COMPLETE = t('fieldWork.complete.title');
  const openCancel = async (user: User) => {
    await user.click(
      within(rowOf('Sİ-011')).getByRole('button', {
        name: t('fieldWork.journal.cancelEntry', { docNo: 'Sİ-011' }),
      }),
    );
    return screen.findByRole('dialog', { name: CANCEL });
  };
  const reason = (dialog: HTMLElement) =>
    within(dialog).getByLabelText(t('fieldWork.cancel.reason'), { exact: false });

  test('OB9a-C1: «Səhər planını ləğv et?» follows the close rule; the cancel running keeps it', async () => {
    const { user } = await openJournal();
    await closeRule(
      user,
      () => openCancel(user),
      CANCEL,
      typeInto(user, reason, 'Yağış yağdı'),
      t('fieldWork.cancel.back'),
    );
    const dialog = await openCancel(user);
    await user.type(reason(dialog), 'Yağış yağdı');
    const release = holdRequests('post', '/v1/work-entries/:id/cancel');
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.cancel.submit') }));
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: t('fieldWork.cancel.back') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, CANCEL);
    release();
    await gone(CANCEL);
  });

  test('OB9a-C2: «İşi tamamla» with its seeded material line untouched closes at once; a typed fact asks (Q722 a)', async () => {
    const { user } = await openJournal();
    const openComplete = async () => {
      await user.click(
        within(rowOf('Sİ-014')).getByRole('button', { name: t('fieldWork.journal.complete') }),
      );
      const dialog = await screen.findByRole('dialog', { name: COMPLETE });
      // The first batch line arrives with the stock (prototype `_seedConfirmMats`).
      await waitFor(() =>
        expect(
          within(dialog).getAllByRole('combobox', { name: t('fieldWork.complete.materialPick') }),
        ).toHaveLength(1),
      );
      return dialog;
    };
    await closeRule(
      user,
      openComplete,
      COMPLETE,
      typeInto(
        user,
        (dialog) => within(dialog).getByLabelText(t('fieldWork.complete.actual')),
        '44',
      ),
      t('common.actions.close'),
    );
  });

  test('OB9a-C2b: Escape in the very commit that shows the seeded material line closes at once', async () => {
    const { user } = await openJournal();
    let pressed = false;
    const observer = new MutationObserver(() => {
      const dialog = screen.queryByRole('dialog', { name: COMPLETE });
      const line =
        dialog &&
        within(dialog).queryByRole('combobox', { name: t('fieldWork.complete.materialPick') });
      if (pressed || !line) return;
      pressed = true;
      fireEvent.keyDown(dialog, { key: 'Escape' });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    onTestFinished(() => observer.disconnect());
    await user.click(
      within(rowOf('Sİ-014')).getByRole('button', { name: t('fieldWork.journal.complete') }),
    );
    await waitFor(() => expect(pressed).toBe(true));
    await gone(COMPLETE);
    expect(ask()).toBeNull();
  });

  test('OB9a-C4: a segment button changed («Borc») asks; changed back it is clean', async () => {
    const { user } = await openJournal();
    await user.click(
      within(rowOf('Sİ-012')).getByRole('button', { name: t('fieldWork.journal.complete') }),
    );
    const dialog = await screen.findByRole('dialog', { name: COMPLETE });
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.payable') }));
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.paid') }));
    await user.keyboard('{Escape}');
    await gone(COMPLETE);
    expect(ask()).toBeNull();
  });

  test('OB9a-C3: the completion running keeps «İşi tamamla»', async () => {
    const { user } = await openJournal();
    await user.click(
      within(rowOf('Sİ-012')).getByRole('button', { name: t('fieldWork.journal.complete') }),
    );
    const dialog = await screen.findByRole('dialog', { name: COMPLETE });
    await user.type(within(dialog).getByLabelText(t('fieldWork.complete.kg')), '1500');
    const [assignedBy, paidBy] = within(dialog).getAllByRole('combobox').slice(1);
    await pick(user, assignedBy!, 'Elşən Quliyev');
    await pick(user, paidBy!, 'Elçin Şəfa (siz)');
    const release = holdRequests('post', '/v1/work-entries/:id/complete');
    await user.click(within(dialog).getByRole('button', { name: t('fieldWork.complete.submit') }));
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: t('common.actions.close') }),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, COMPLETE);
    release();
    await gone(COMPLETE);
  });
});

describe('OB9a-D work detail', () => {
  const openDetail = async (user: User, docNo: string) => {
    await user.click(
      within(rowOf(docNo)).getByRole('button', {
        name: t('fieldWork.journal.viewEntry', { docNo }),
      }),
    );
    return screen.findByRole('dialog', { name: new RegExp(docNo) });
  };

  test('OB9a-D1: the detail closes on Escape; its water form opened untouched too; hours typed ask (Q720 a «Bağla»)', async () => {
    const { user } = await openJournal();
    const NAME = /Sİ-018/;
    await openDetail(user, 'Sİ-018');
    await user.keyboard('{Escape}');
    await gone(NAME);
    const opened = await openDetail(user, 'Sİ-018');
    await user.click(within(opened).getByRole('button', { name: t('fieldWork.water.write') }));
    await waitFor(() =>
      expect(within(opened).getByRole('combobox', { name: t('fieldWork.water.lake') })).toHaveValue(
        'lake-f1-1',
      ),
    );
    await user.keyboard('{Escape}');
    await gone(NAME);
    expect(ask()).toBeNull();
    await closeRule(
      user,
      async () => {
        const detail = await openDetail(user, 'Sİ-018');
        if (!within(detail).queryByLabelText(t('fieldWork.water.hours'))) {
          await user.click(
            within(detail).getByRole('button', { name: t('fieldWork.water.write') }),
          );
        }
        return detail;
      },
      NAME,
      typeInto(user, (detail) => within(detail).getByLabelText(t('fieldWork.water.hours')), '3'),
      t('common.actions.close'),
    );
  });

  test('OB9a-D2: a water save running keeps the detail', async () => {
    const { user } = await openJournal();
    const detail = await openDetail(user, 'Sİ-018');
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.water.write') }));
    const lake = within(detail).getByRole('combobox', { name: t('fieldWork.water.lake') });
    await waitFor(() => expect(lake).toHaveValue('lake-f1-1'));
    await user.type(within(detail).getByLabelText(t('fieldWork.water.hours')), '3');
    const release = holdRequests('put', '/v1/work-entries/:id/water');
    await user.click(within(detail).getByRole('button', { name: t('common.actions.save') }));
    await waitFor(() =>
      expect(
        within(detail)
          .getAllByRole('button', { name: t('common.actions.close') })
          .at(-1),
      ).toBeDisabled(),
    );
    await keepsWhileBusy(user, /Sİ-018/);
    release();
    expect(await screen.findByText(t('fieldWork.water.saved'))).toBeInTheDocument();
  });

  test('OB9a-D3: a PHI resolve reason typed asks; «Formaya qayıt» keeps it', async () => {
    const { user } = await openJournal();
    await user.selectOptions(
      screen.getByRole('combobox', { name: t('fieldWork.journal.allStatuses') }),
      'PHI',
    );
    await waitFor(() => expect(screen.queryByText('Sİ-001')).not.toBeInTheDocument());
    const detail = await openDetail(user, 'Sİ-027');
    await user.click(within(detail).getByRole('button', { name: t('fieldWork.phi.resolve') }));
    // The resolve form opened, nothing typed: closes at once.
    await user.keyboard('{Escape}');
    await gone(/Sİ-027/);
    const again = await openDetail(user, 'Sİ-027');
    await user.click(within(again).getByRole('button', { name: t('fieldWork.phi.resolve') }));
    const field = within(again).getByLabelText(t('fieldWork.phi.resolveReason'));
    await user.type(field, 'Partiya ayrıca satıldı');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: BACK }));
    await waitFor(() => expect(ask()).toBeNull());
    expect(field).toHaveValue('Partiya ayrıca satıldı');
    await user.keyboard('{Escape}');
    await user.click(await screen.findByRole('button', { name: YES }));
    await gone(/Sİ-027/);
  });
});
