// Slice OB5 machinery (docs/inventory/drafts/ob5-machinery-irrigation.md, owner Q717 a, Q720 a, Q722 a): the machinery
// and fuel dialogs close on Escape, an outside click, × and «İmtina»; a changed form asks first; a prefilled form closes
// untouched; nothing closes while a request runs.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests } from './requests';

vi.setConfig({ testTimeout: 40_000 });

const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const BACK = 'Formaya qayıt';
const YES = 'Bəli, bağla';
const ask = () => screen.queryByRole('dialog', { name: ASK });
const FUEL = '/machinery?tab=fuel';

function open(path: string = MODULE_PATHS.machinery) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  return renderApp(path);
}
type User = ReturnType<typeof open>['user'];

/** The form under the ask is aria-hidden: found with `hidden`. */
const formOf = (name: string | RegExp) => screen.getByRole('dialog', { name, hidden: true });
const gone = (name: string | RegExp) =>
  waitFor(() => expect(screen.queryByRole('dialog', { name, hidden: true })).toBeNull());
const field = (dialog: HTMLElement, label: RegExp) => within(dialog).getByLabelText(label);
const cancelOf = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: 'İmtina' });

/** Clean Escape closes at once; reopened, a typed value asks on Escape, «Formaya qayıt» keeps it, «İmtina» asks, «Bəli, bağla» closes. */
async function closeRule(
  user: User,
  openIt: () => Promise<HTMLElement>,
  name: string | RegExp,
  label: RegExp,
  typed: string,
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
  await user.click(cancelOf(dialog));
  expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: YES }));
  await gone(name);
}

/** While the held request runs, Escape and an outside click keep the dialog and ask nothing. */
async function keepsWhileBusy(user: User, dialog: HTMLElement, save: HTMLElement) {
  fireEvent.click(save);
  await waitFor(() => expect(cancelOf(dialog)).toBeDisabled());
  await user.keyboard('{Escape}');
  fireEvent.pointerDown(dialog.parentElement!);
  fireEvent.click(dialog.parentElement!);
  expect(dialog).toBeInTheDocument();
  expect(ask()).toBeNull();
}

describe('FuelTankDialog «Yeni çən / depo» (OB5-M1)', () => {
  const NAME = 'Yeni çən / depo';
  const openIt = (user: User) => async () => {
    await user.click(await screen.findByRole('button', { name: 'Çən' }));
    return screen.findByRole('dialog', { name: NAME });
  };

  test('OB5-M1a: clean Escape closes; typed asks; «Formaya qayıt» keeps; «İmtina» asks; «Bəli, bağla» closes', async () => {
    const { user } = open(FUEL);
    await closeRule(user, openIt(user), NAME, /^Ad/, 'Üçüncü çən');
  });

  test('OB5-M1b: a clean form closes on an outside click', async () => {
    const { user } = open(FUEL);
    const dialog = await openIt(user)();
    fireEvent.pointerDown(dialog.parentElement!);
    fireEvent.click(dialog.parentElement!);
    await gone(NAME);
  });

  test('OB5-M1c: a running save keeps it', async () => {
    const release = holdRequests('post', '/v1/fuel-tanks');
    const { user } = open(FUEL);
    const dialog = await openIt(user)();
    await user.type(field(dialog, /^Ad/), 'Üçüncü çən');
    await keepsWhileBusy(user, dialog, within(dialog).getByRole('button', { name: 'Yarat' }));
    release();
  });
});

describe('FuelTankDeleteDialog (OB5-M2)', () => {
  const NAME = '«Boş çən» silinsin?';
  const addTank = () =>
    db.fuelTanks.push({
      id: 'tk-f1-empty',
      farmId: 'f1',
      name: 'Boş çən',
      capacityMilli: null,
      minMilli: null,
      createdAt: '2026-11-01T08:00:00.000Z',
      updatedAt: '2026-11-01T08:00:00.000Z',
      deletedAt: null,
    });
  const openIt = (user: User) => async () => {
    const card = (await screen.findByRole('heading', { name: 'Boş çən' })).closest('article')!;
    await user.click(within(card).getByRole('button', { name: 'Sil' }));
    return screen.findByRole('dialog', { name: NAME });
  };

  test('OB5-M2a: the reason form follows the close rule', async () => {
    addTank();
    const { user } = open(FUEL);
    await closeRule(user, openIt(user), NAME, /^Silmə səbəbi/, 'səhv yaradılıb');
  });

  test('OB5-M2b: a running delete keeps it', async () => {
    addTank();
    const release = holdRequests('delete', '/v1/fuel-tanks/tk-f1-empty');
    const { user } = open(FUEL);
    const dialog = await openIt(user)();
    await user.type(field(dialog, /^Silmə səbəbi/), 'səhv yaradılıb');
    await keepsWhileBusy(user, dialog, within(dialog).getByRole('button', { name: 'Sil' }));
    release();
  });
});

describe('FuelPurchaseDialog (OB5-M3)', () => {
  const NAME = 'Yanacaq alışı — çənə mədaxil';
  const openIt = (user: User) => async () => {
    await user.click(await screen.findByRole('button', { name: 'Alış (mədaxil)' }));
    const dialog = await screen.findByRole('dialog', { name: NAME });
    // «Ödəyən» starts on the caller once the cash list is read (an effect, Q722 a: not a change).
    await waitFor(() => expect(field(dialog, /^Ödəyən/)).not.toHaveValue(''));
    return dialog;
  };

  test('OB5-M3a: the prefilled payer is clean; a typed litre asks', async () => {
    const { user } = open(FUEL);
    await closeRule(user, openIt(user), NAME, /^Litr/, '10');
  });

  test('OB5-M3b: a running purchase keeps it', async () => {
    const release = holdRequests('post', '/v1/fuel-moves/purchases');
    const { user } = open(FUEL);
    const dialog = await openIt(user)();
    const pick = async (label: RegExp, option: string) => {
      await user.click(field(dialog, label));
      await user.click(await within(dialog).findByRole('option', { name: option }));
    };
    await pick(/^Təchizatçı/, 'Yara Azerbaijan');
    await pick(/^Tapşırıq verən/, 'Elşən Quliyev');
    await user.type(field(dialog, /^Litr/), '10');
    await user.type(field(dialog, /^Qiymət/), '1.2');
    await keepsWhileBusy(user, dialog, within(dialog).getByRole('button', { name: 'Mədaxil et' }));
    release();
  });
});

describe('FuelIssueDialog (OB5-M4)', () => {
  const NAME = 'Yanacaq verilməsi';
  const openIt = (user: User) => async () => {
    await user.click(await screen.findByRole('button', { name: 'Verilmə' }));
    const dialog = await screen.findByRole('dialog', { name: NAME });
    // The first machine is put in once the list is read (an effect, Q722 a: not a change).
    await waitFor(() => expect(field(dialog, /^Texnika/)).toHaveDisplayValue('Belarus MTZ-82'));
    return dialog;
  };

  test('OB5-M4a: the prefilled machine is clean; a typed litre asks', async () => {
    const { user } = open(FUEL);
    await closeRule(user, openIt(user), NAME, /^Litr/, '5');
  });

  test('OB5-M4b: another target picked asks on Escape', async () => {
    const { user } = open(FUEL);
    const dialog = await openIt(user)();
    await user.click(within(dialog).getAllByRole('radio')[1]!);
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('dialog', { name: ASK })).toBeInTheDocument();
  });

  test('OB5-M4c: a running issue keeps it', async () => {
    const release = holdRequests('post', '/v1/fuel-moves/issues');
    const { user } = open(FUEL);
    const dialog = await openIt(user)();
    await user.type(field(dialog, /^Litr/), '5');
    await keepsWhileBusy(
      user,
      dialog,
      within(dialog).getByRole('button', { name: 'Verilməni yaz' }),
    );
    release();
  });
});

describe('FuelCountDialog «Çən sayımı» (OB5-M5)', () => {
  const NAME = 'Çən sayımı';
  const openIt = (user: User) => async () => {
    await user.click(await screen.findByRole('button', { name: 'Sayım' }));
    return screen.findByRole('dialog', { name: NAME });
  };

  test('OB5-M5a: the close rule', async () => {
    const { user } = open(FUEL);
    await closeRule(user, openIt(user), NAME, /^Faktiki qalıq/, '10');
  });

  test('OB5-M5b: a running count keeps it', async () => {
    const release = holdRequests('post', '/v1/fuel-moves/counts');
    const { user } = open(FUEL);
    const dialog = await openIt(user)();
    await user.type(field(dialog, /^Faktiki qalıq/), '10');
    await user.type(field(dialog, /^Səbəb/), 'sınaq sayımı');
    await keepsWhileBusy(user, dialog, within(dialog).getByRole('button', { name: 'Sayımı yaz' }));
    release();
  });
});

describe('FuelReturnDialog (OB5-M6)', () => {
  const NAME = /^Kənardan qayıdış — /;
  const openIt = (user: User) => async () => {
    await user.click(await screen.findByRole('button', { name: 'Qayıdış yaz' }));
    return screen.findByRole('dialog', { name: NAME });
  };

  test('OB5-M6a (Q722 a): the prefilled litres close untouched; a change asks', async () => {
    const { user } = open(FUEL);
    await closeRule(user, openIt(user), NAME, /^Litr/, '20');
  });

  test('OB5-M6b: a running return keeps it', async () => {
    const release = holdRequests('post', '/v1/fuel-moves/returns');
    const { user } = open(FUEL);
    const dialog = await openIt(user)();
    await keepsWhileBusy(
      user,
      dialog,
      within(dialog).getByRole('button', { name: 'Qayıdışı yaz' }),
    );
    release();
  });
});

test('OB5-M7: the read-only move detail closes on Escape and on an outside click', async () => {
  const { user } = open(FUEL);
  await user.click(await screen.findByRole('button', { name: /^YN-013\D/ }));
  await screen.findByRole('dialog', { name: 'YN-013 — yanacaq qeydi' });
  await user.keyboard('{Escape}');
  await gone('YN-013 — yanacaq qeydi');
  await user.click(await screen.findByRole('button', { name: /^YN-013\D/ }));
  const dialog = await screen.findByRole('dialog', { name: 'YN-013 — yanacaq qeydi' });
  fireEvent.pointerDown(dialog.parentElement!);
  fireEvent.click(dialog.parentElement!);
  await gone('YN-013 — yanacaq qeydi');
});

describe('MachineFormDialog (OB5-M8)', () => {
  const NAME = 'Yeni özügedən texnika';
  const openAdd = (user: User) => async () => {
    await screen.findByRole('button', { name: /^Belarus MTZ-82/ });
    await user.click(await screen.findByRole('button', { name: 'Özügedən əlavə et' }));
    const dialog = await screen.findByRole('dialog', { name: NAME });
    await waitFor(() =>
      expect(within(dialog).getByRole('combobox', { name: /^Növ/ })).not.toHaveValue(''),
    );
    return dialog;
  };

  test('OB5-M8a: the add form follows the close rule', async () => {
    const { user } = open();
    await closeRule(user, openAdd(user), NAME, /^Ad/, 'MTZ yeni');
  });

  test('OB5-M8b (Q722 a): the prefilled edit closes untouched; a change asks', async () => {
    const { user } = open();
    const EDIT = 'Belarus MTZ-82 — redaktə';
    await closeRule(
      user,
      async () => {
        if (!screen.queryByRole('region', { name: 'Belarus MTZ-82' }))
          await user.click(await screen.findByRole('button', { name: /^Belarus MTZ-82/ }));
        const card = await screen.findByRole('region', { name: 'Belarus MTZ-82' });
        await user.click(await within(card).findByRole('button', { name: 'Redaktə' }));
        return screen.findByRole('dialog', { name: EDIT });
      },
      EDIT,
      /^Yanacaq norması/,
      '9',
    );
  });

  test('OB5-M8c: a running add keeps it', async () => {
    const release = holdRequests('post', '/v1/machines');
    const { user } = open();
    const dialog = await openAdd(user)();
    await user.type(field(dialog, /^Ad/), 'MTZ yeni');
    await user.type(field(dialog, /^Alış qiyməti/), '1000');
    await keepsWhileBusy(user, dialog, within(dialog).getByRole('button', { name: 'Əlavə et' }));
    release();
  });
});

describe('MachineServiceDialog and MachineDeleteDialog (OB5-M9, OB5-M10)', () => {
  const MTZ = 'mc-f1-mtz82';
  const SERVICE = 'Belarus MTZ-82 — baxım qeydi';
  const DELETE = 'Texnikanı sil?';
  const cardOf = async (user: User) => {
    if (!screen.queryByRole('region', { name: 'Belarus MTZ-82' }))
      await user.click(await screen.findByRole('button', { name: /^Belarus MTZ-82/ }));
    return screen.findByRole('region', { name: 'Belarus MTZ-82' });
  };
  const openService = (user: User) => async () => {
    await user.click(await within(await cardOf(user)).findByRole('button', { name: 'Baxım yaz' }));
    const dialog = await screen.findByRole('dialog', { name: SERVICE });
    await waitFor(() => expect(field(dialog, /^Sayğac/)).not.toHaveValue(''));
    return dialog;
  };
  const openDelete = (user: User) => async () => {
    await user.click(
      await within(await cardOf(user)).findByRole('button', { name: 'Texnikanı sil' }),
    );
    return screen.findByRole('dialog', { name: DELETE });
  };

  test('OB5-M9a (Q722 a): the prefilled counter is clean; a typed note asks', async () => {
    const { user } = open();
    await closeRule(user, openService(user), SERVICE, /^Nə edildi/, 'yağ dəyişdi');
  });

  test('OB5-M9b: a running service save keeps it', async () => {
    const release = holdRequests('post', `/v1/machines/${MTZ}/services`);
    const { user } = open();
    const dialog = await openService(user)();
    await user.type(field(dialog, /^Nə edildi/), 'yağ dəyişdi');
    await keepsWhileBusy(user, dialog, within(dialog).getByRole('button', { name: 'Baxımı yaz' }));
    release();
  });

  test('OB5-M10a: the delete reason follows the close rule', async () => {
    const { user } = open();
    await closeRule(user, openDelete(user), DELETE, /^Silmə səbəbi/, 'satılıb');
  });

  test('OB5-M10b: a running delete keeps it', async () => {
    const release = holdRequests('delete', `/v1/machines/${MTZ}`);
    const { user } = open();
    const dialog = await openDelete(user)();
    await user.type(field(dialog, /^Silmə səbəbi/), 'satılıb');
    await keepsWhileBusy(user, dialog, within(dialog).getByRole('button', { name: 'Sil' }));
    release();
  });
});
