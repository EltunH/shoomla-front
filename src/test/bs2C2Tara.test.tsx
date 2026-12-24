// Backend sync, slice C2 (docs/backend/sync-2026-12/c2.md, «Planned fixes»): the tara screens on the finished backend's
// answers. A «blind» writer is a Menecer whose money switch is off: the backend leaves the money keys out.
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { db } from '@/mocks/db';
import { ok } from '@/mocks/respond';
import { roleMatrixOf } from '@/mocks/roles';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MENECER = 'menecer@shoomla.az';
const MARKET = 'Bakı Marketləri ASC';

/** The Menecer of f1 without money; `finance` keeps or drops the module. */
function blindManager(finance: 'FULL' | 'NONE') {
  const row = roleMatrixOf('f1').find((item) => item.role === 'MANAGER')!;
  row.modules.finance = finance;
  row.toggles = row.toggles.map((item) =>
    item.key === 'SEE_MONEY' ? { ...item, on: false } : item,
  );
}
/** The bodies sent to a path (`method path`). */
function sent(method: string, path: RegExp) {
  const bodies: Record<string, unknown>[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.method === method && path.test(new URL(request.url).pathname))
      void request
        .clone()
        .json()
        .then((body) => bodies.push(body as Record<string, unknown>));
  });
  return bodies;
}
const refuse = (path: string, status: number, error: object) =>
  server.use(
    http.post(`${v1}${path}`, () =>
      HttpResponse.json({ error: { message: 'refused', requestId: 'r', ...error } }, { status }),
    ),
  );
afterEach(() => server.events.removeAllListeners());

async function openTara(email = SAHIB) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('heading', { name: t('materials.tara.blocks.journal.title') });
  return view;
}
async function openReceipt(email = SAHIB) {
  const { user } = await openTara(email);
  await user.click(await screen.findByRole('button', { name: t('materials.tara.newReceipt') }));
  const form = within(await screen.findByRole('dialog', { name: t('materials.tara.move.title') }));
  await form.findByTestId('tara-balance');
  const pick = async (label: RegExp, option: string) => {
    const box = form.getByRole('combobox', { name: label });
    await user.click(box);
    await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
  };
  const options = async (label: RegExp) => {
    const box = form.getByRole('combobox', { name: label });
    await user.click(box);
    const list = await within(box.parentElement!).findAllByRole('option');
    const names = list.map((item) => item.textContent);
    await user.keyboard('{Escape}');
    return names;
  };
  const kind = (value: string) =>
    user.selectOptions(form.getByRole('combobox', { name: t('materials.tara.move.kind') }), value);
  const qty = (value: string) => user.type(form.getByRole('spinbutton', { name: /^Say/ }), value);
  const save = async () => {
    const button = form.getByRole('button', { name: t('materials.tara.move.submit') });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
  };
  const type = () => form.getByRole('combobox', { name: /^Tara növü/ });
  return { user, form, pick, options, kind, qty, save, type };
}
async function openCount() {
  const { user } = await openTara();
  await user.click(await screen.findByRole('button', { name: t('materials.tara.count.button') }));
  const form = within(await screen.findByRole('dialog', { name: t('materials.tara.count.title') }));
  await form.findByTestId('tara-count-system');
  return { user, form };
}
async function openType(email: string, name: string | null) {
  const { user } = await openTara(email);
  await user.click(
    await screen.findByRole('button', {
      name: name ? `${t('materials.tara.types.edit')} · ${name}` : t('materials.tara.newType'),
    }),
  );
  const form = within(await screen.findByRole('dialog'));
  await form.findByRole('combobox', { name: t('materials.tara.typeForm.unit') });
  const save = async () => {
    const button = form.getByRole('button', { name: t('materials.tara.typeForm.save') });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
  };
  return { user, form, save };
}

describe('1: a place in another farm (the backend refuses a type of the first farm)', () => {
  test('the count takes that farm’s same-name type and counts there', async () => {
    const counts = sent('POST', /\/tara-moves\/counts$/);
    const { user, form } = await openCount();
    await user.selectOptions(
      form.getByRole('combobox', { name: t('materials.tara.count.place') }),
      'f:f2',
    );
    await waitFor(() =>
      expect(form.getByRole('combobox', { name: t('materials.tara.count.type') })).toHaveValue(
        'tt-f2-box',
      ),
    );
    await user.type(form.getByRole('spinbutton'), '1');
    await user.type(
      await form.findByRole('textbox', { name: /^Fərqin səbəbi/ }),
      'başqa bağda sayıldı',
    );
    const save = form.getByRole('button', { name: t('materials.tara.count.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() => expect(counts).toHaveLength(1));
    expect(counts[0]).toMatchObject({ farmId: 'f2', typeId: 'tt-f2-box' });
  });

  test('a transfer out of another farm takes that farm’s type; the leaving farm is no «Hara»', async () => {
    const form = await openReceipt();
    await form.kind('kocur');
    await form.pick(/^Haradan/, 'Şamaxı Bağı');
    await waitFor(() => expect(form.type()).toHaveValue('tt-f2-box'));
    expect(await form.options(/^Hara\b/)).not.toContain('Şamaxı Bağı');
    expect(form.form.queryByRole('button', { name: t('common.actions.retry') })).toBeNull();
  });

  test('a type switched off meanwhile: the form stays and says it under the type', async () => {
    const form = await openReceipt();
    db.taraTypes = db.taraTypes.map((type) =>
      type.id === 'tt-f1-box' ? { ...type, active: false } : type,
    );
    await form.qty('1');
    expect(await form.form.findByText(t('materials.tara.move.errors.inactive'))).toBeVisible();
    expect(form.type()).toBeVisible();
    expect(form.form.getByRole('button', { name: t('materials.tara.move.submit') })).toBeDisabled();
  });

  test('«Qaytar» of a switched-off type still opens and saves (owner Q97 a)', async () => {
    db.taraTypes = db.taraTypes.map((type) =>
      type.id === 'tt-f1-bim' ? { ...type, active: false } : type,
    );
    const { user } = await openTara();
    const block = within(
      (
        await screen.findByRole('heading', { name: t('materials.tara.blocks.transfer.title') })
      ).closest('section')!,
    );
    await user.click(block.getByRole('button', { name: t('materials.tara.transfer.return') }));
    const form = within(
      await screen.findByRole('dialog', { name: t('materials.tara.move.title') }),
    );
    const save = await form.findByRole('button', { name: t('materials.tara.move.submit') });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(await screen.findByText(t('materials.tara.move.saved', { id: 'TA-035' }))).toBeVisible();
  });
});

describe('2: hidden money', () => {
  test('a hidden price is named, and an edit sends no `price` (null would erase it)', async () => {
    blindManager('NONE');
    const patches = sent('PATCH', /\/tara-types\//);
    const { user, form, save } = await openType(MENECER, 'Plastik yeşik');
    expect(
      form.getByRole('spinbutton', { name: t('materials.tara.typeForm.price') }),
    ).toHaveAttribute('placeholder', t('materials.moneyHidden'));
    await user.type(form.getByRole('textbox', { name: t('materials.tara.typeForm.note') }), 'q');
    await save();
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0]).not.toHaveProperty('price');
    expect(db.taraTypes.find((type) => type.id === 'tt-f1-box')!.price).toBe(300);
  });

  test('a price the reader sees and clears is still sent as null', async () => {
    const patches = sent('PATCH', /\/tara-types\//);
    const { user, form, save } = await openType(SAHIB, 'Plastik yeşik');
    await user.clear(form.getByRole('spinbutton', { name: t('materials.tara.typeForm.price') }));
    await save();
    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0]).toMatchObject({ price: null });
  });

  test('a blind writer’s receipt form opens (no price, value or open deposit in the answer)', async () => {
    blindManager('NONE');
    const form = await openReceipt(MENECER);
    await form.qty('1');
    await form.pick(/^Hara\b/, MARKET);
    expect(form.form.queryByRole('textbox', { name: /^Depozit/ })).toBeNull();
    await form.save();
    expect(await screen.findByText(t('materials.tara.move.saved', { id: 'TA-035' }))).toBeVisible();
  });
});

describe('3: the deposit (owner Q757 a)', () => {
  test('the Menecer takes a deposit in; the purchase money stays hidden', async () => {
    const ships = sent('POST', /\/tara-moves\/ships$/);
    const form = await openReceipt(MENECER);
    await form.kind('alis');
    expect(form.form.queryByRole('switch')).toBeNull();
    await form.kind('gonder');
    await form.qty('1');
    await form.pick(/^Hara\b/, MARKET);
    await form.user.type(form.form.getByRole('textbox', { name: /^Depozit/ }), '20');
    await form.pick(/^Qəbul edən/, 'Elşən Quliyev');
    await form.save();
    await waitFor(() => expect(ships).toHaveLength(1));
    expect(ships[0]).toMatchObject({ depositQepik: 2000 });
    expect(await screen.findByText(t('materials.tara.move.saved', { id: 'TA-035' }))).toBeVisible();
  });

  test('without the money the deposit is taken in, a payback is not offered', async () => {
    blindManager('FULL');
    const form = await openReceipt(MENECER);
    expect(await form.form.findByRole('textbox', { name: /^Depozit/ })).toBeVisible();
    await form.kind('qayit');
    await form.qty('1');
    await form.pick(/^Haradan/, MARKET);
    await form.pick(/^Hara\b/, 'Quba Bağı');
    await waitFor(() =>
      expect(
        form.form.getByRole('button', { name: t('materials.tara.move.submit') }),
      ).toBeEnabled(),
    );
    expect(form.form.queryByRole('textbox', { name: /^Depozit/ })).toBeNull();
  });

  test('a kind change drops the typed deposit at once: the preview never asks a kind without one', async () => {
    const drafts = sent('POST', /\/tara\/receipts\/preview$/);
    const form = await openReceipt();
    await form.user.type(await form.form.findByRole('textbox', { name: /^Depozit/ }), '20');
    await waitFor(() => expect(drafts.some((body) => body.depositQepik === 2000)).toBe(true));
    await form.kind('kocur');
    await waitFor(() => expect(drafts.some((body) => body.kind === 'kocur')).toBe(true));
    expect(drafts.filter((body) => body.kind === 'kocur' && body.depositQepik !== null)).toEqual(
      [],
    );
  });
});

describe('4: the purchase money block', () => {
  test('lists suppliers only and pays by the kassa’s cash list (R-53)', async () => {
    const form = await openReceipt();
    await form.kind('alis');
    const suppliers = db.parties
      .filter((party) => party.farmId === 'f1' && party.active && party.type === 'SUPPLIER')
      .map((party) => party.name)
      .toSorted((a, b) => a.localeCompare(b, 'az'));
    const listed = await form.options(/^Təchizatçı/);
    expect(listed.filter((name) => !name.startsWith('+'))).toEqual(suppliers);
    expect(await form.options(/^Ödəyən/)).toEqual(
      expect.arrayContaining(['Elşən Quliyev', 'Rauf Hüseynov']),
    );
  });

  test.each([
    ['3.0.9-3', {}, 'materials.tara.move.errors.futureDate'],
    ['R-28', {}, 'materials.purchaseForm.errors.duePast'],
  ] as const)('a refusal %s without a field has its own text', async (rule, details, key) => {
    refuse('/tara-moves/purchases', 422, { code: 'VALIDATION', rule, details });
    const form = await openReceipt();
    await form.kind('alis');
    await form.qty('2');
    await form.pick(/^Hara\b/, 'Quba Bağı');
    await form.pick(/^Tapşırıq verən/, 'Elşən Quliyev');
    await form.pick(/^Ödəyən/, 'Rauf Hüseynov');
    await form.save();
    expect(await screen.findByText(t(key))).toBeVisible();
  });
});

describe('5: refusals of the count and the type', () => {
  test('a count before a later receipt says why', async () => {
    refuse('/tara-moves/counts', 422, { code: 'VALIDATION', rule: '3.7.5-tara-backdate' });
    const { user, form } = await openCount();
    await user.type(form.getByRole('spinbutton'), '1');
    await user.type(await form.findByRole('textbox', { name: /^Fərqin səbəbi/ }), 'səhv say');
    const save = form.getByRole('button', { name: t('materials.tara.count.save') });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(await screen.findByText(t('materials.tara.count.backdate'))).toBeVisible();
  });

  const typeNew = async (unit: string) => {
    const view = await openType(SAHIB, null);
    const { user, form } = view;
    await user.type(form.getByRole('textbox', { name: /^Ad/ }), 'C2 növ');
    const box = form.getByRole('combobox', { name: t('materials.tara.typeForm.unit') });
    await user.selectOptions(box, t('materials.tara.typeForm.unitNew'));
    await user.type(
      form.getByPlaceholderText(t('materials.tara.typeForm.unitNewPlaceholder')),
      unit,
    );
    return view;
  };
  test('a new unit goes with the type in one request', async () => {
    const types = sent('POST', /\/tara-types$/);
    const units = sent('POST', /\/units$/);
    const { save } = await typeNew('kisəcik');
    await save();
    await waitFor(() => expect(types).toHaveLength(1));
    expect(types[0]).toMatchObject({ newUnit: { name: 'kisəcik', shortName: 'kisəcik' } });
    expect(types[0]).not.toHaveProperty('unitId');
    expect(units).toEqual([]);
    expect(
      await screen.findByText(t('materials.tara.typeForm.created', { name: 'C2 növ' })),
    ).toBeVisible();
  });

  test('a taken unit name is told under the unit', async () => {
    refuse('/tara-types', 422, {
      code: 'VALIDATION',
      rule: '3.10.5-unique',
      details: { field: 'newUnit.name' },
    });
    const { form, save } = await typeNew('kisəcik');
    await save();
    expect(await form.findByText(t('materials.tara.typeForm.unitTaken'))).toBeVisible();
  });
});

test('6: a farm out of the scope has no name: «—» and no «Qaytar»', async () => {
  server.use(
    http.get(`${v1}/tara/transfers`, () =>
      ok({
        inRows: [
          {
            key: 'k1',
            typeId: 'tt-f1-bim',
            typeIdTo: 'tt-f2-bim',
            name: 'Bim',
            qtyMilli: 5000,
            ownerFarmId: 'f9',
            ownerLabel: null,
            holderFarmId: 'f1',
            returnMilli: 5000,
          },
        ],
        outRows: [],
      }),
    ),
  );
  await openTara();
  const text = t('materials.tara.transfer.from', { farm: '—' });
  const row = within((await screen.findByText(text)).closest('li')!);
  expect(row.queryByRole('button', { name: t('materials.tara.transfer.return') })).toBeNull();
});

describe('7: the void of a tara purchase from its Sərmayə row', () => {
  // As the purchase writes it: the record names its receipt.
  const tie = () => {
    db.financeEvents = db.financeEvents.map((event) =>
      event.docNo === 'SR-001' ? { ...event, note: 'Tara alışı — 100 ədəd (TA-001)' } : event,
    );
  };
  test('goes to the money record, not to `/purchases`; the receipt stays', async () => {
    tie();
    const voids: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST') voids.push(new URL(request.url).pathname);
    });
    const moves = db.taraMoves.length;
    const event = db.financeEvents.find((item) => item.docNo === 'SR-001')!;
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=capex`);
    await user.click(
      await screen.findByRole('button', {
        name: t('finance.expenses.voidOf', { docNo: 'SR-001' }),
      }),
    );
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
    );
    await user.type(dialog.getByRole('textbox'), 'səhv alış');
    await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
    expect(
      await screen.findByRole('dialog', { name: t('finance.voidExpense.taraStale.title') }),
    ).toBeVisible();
    expect(voids.filter((path) => /\/(cancel|void)$/.test(path))).toEqual([
      expect.stringContaining(`/finance/events/${event.id}/cancel`),
    ]);
    expect(db.financeEvents.find((item) => item.id === event.id)!.status).toBe('VOID');
    expect(db.taraMoves).toHaveLength(moves);
  });

  test('the Menecer (materials, no finance write) has no x on it', async () => {
    tie();
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(MENECER);
    renderApp(`${MODULE_PATHS.finance}?tab=capex`);
    await screen.findByText('SR-001');
    expect(
      screen.queryByRole('button', { name: t('finance.expenses.voidOf', { docNo: 'SR-001' }) }),
    ).toBeNull();
  });
});

test('8: a day after today is refused under the date, the form stays', async () => {
  refuse('/tara-moves/ships', 422, { code: 'VALIDATION', rule: '3.0.9-3' });
  const form = await openReceipt();
  await form.qty('1');
  await form.pick(/^Hara\b/, MARKET);
  const date = form.form.getByLabelText(/^Tarix/);
  await form.user.clear(date);
  await form.user.type(date, addDaysIso(todayIso(), 0));
  await form.save();
  expect(await form.form.findByText(t('materials.tara.move.errors.futureDate'))).toBeVisible();
});
