// Backend sync, slice C1 (docs/backend/sync-2026-12/c1.md, «Planned fixes»): the stock screens on the finished backend's
// answers. A «blind» writer is a Menecer with Finance «Görmür» and the money switch off: the backend leaves the money keys out.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n, { type ParseKeys } from 'i18next';
import { http, HttpResponse } from 'msw';
import type { CurrentUser } from '@/features/auth';
import { transferTargets } from '@/features/materials/permissions';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { addDaysIso, todayIso } from '@/features/field-work/format';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { ok, page } from '@/mocks/respond';
import { roleMatrixOf } from '@/mocks/roles';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';
import { BASE_TERMS } from './terms';

vi.setConfig({ testTimeout: 40_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const SAHIB = 'sahib@shoomla.az';
const MENECER = 'menecer@shoomla.az';
const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');
const starts = (key: ParseKeys) => new RegExp(`^${t(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

/** The Menecer of f1 without money: Finance «Görmür», the money switch off. */
function blindManager() {
  const row = roleMatrixOf('f1').find((item) => item.role === 'MANAGER')!;
  row.modules.finance = 'NONE';
  row.toggles = row.toggles.map((item) =>
    item.key === 'SEE_MONEY' ? { ...item, on: false } : item,
  );
}
const refuse = (method: 'get' | 'post', path: string, status: number, error: object) =>
  server.use(
    http[method](`${v1}${path}`, () =>
      HttpResponse.json({ error: { message: 'refused', requestId: 'r', ...error } }, { status }),
    ),
  );

async function openStock(email = SAHIB) {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  return view;
}
async function openPurchase(email = SAHIB) {
  const { user } = await openStock(email);
  await user.click(screen.getByRole('button', { name: t('materials.purchase') }));
  const drawer = within(
    await screen.findByRole('dialog', { name: t('materials.purchaseForm.title') }),
  );
  const field = (key: ParseKeys) => drawer.getByLabelText(starts(key));
  const pick = async (key: ParseKeys, label: string) => {
    await user.click(field(key));
    await user.click(await drawer.findByRole('option', { name: label }));
  };
  const save = async () => {
    const button = drawer.getByRole('button', { name: t('common.actions.save') });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
  };
  /** Karbamid 50 × 1,20 ₼ in cash. */
  const fillCash = async () => {
    await pick('materials.purchaseForm.material', 'Karbamid');
    await user.type(field('materials.purchaseForm.quantity'), '50');
    await user.type(field('materials.purchaseForm.price'), '1,2');
    await pick('materials.purchaseForm.assignedBy', 'Elşən Quliyev');
    await pick('materials.purchaseForm.paidBy', 'Rauf Hüseynov');
  };
  return { user, drawer, field, pick, save, fillCash };
}
const groupOf = (state: 'IN_FIELD' | 'IN_STOCK') =>
  within(
    screen
      .getByRole('heading', { name: t(`materials.stock.states.${state}.label`) })
      .closest('section')!,
  );
async function openRow(kind: 'transfer' | 'count', email = SAHIB) {
  const { user } = await openStock(email);
  await user.click(
    groupOf('IN_STOCK').getAllByRole('button', { name: t(`materials.stock.${kind}`) })[0]!,
  );
  return { user, dialog: within(await screen.findByRole('dialog')) };
}

describe('1: hidden money and keys the backend leaves out', () => {
  test('a summary without `machines` hides the machine cards, the other cards keep their figures', async () => {
    server.use(
      http.get(`${v1}/materials/stock-summary`, () => {
        const states = { IN_FIELD: 1, IN_STOCK: 7, UNUSABLE: 0 };
        return ok({
          farmId: 'f1',
          states,
          categories: [{ category: 'INVENTORY', count: 8, states }],
        });
      }),
    );
    await openStock();
    expect(
      screen.queryByText(new RegExp(t('materials.stock.categories.SELF_PROPELLED.description'))),
    ).toBeNull();
    expect(
      screen.getByRole('button', {
        name: new RegExp(`^${t('materials.stock.states.IN_STOCK.label')}.*7$`),
      }),
    ).toBeVisible();
  });

  test('a blind writer buys on credit; the kassa line says the balance is hidden', async () => {
    blindManager();
    const { drawer, field } = await openPurchase(MENECER);
    const pays = within(field('materials.purchaseForm.pay'))
      .getAllByRole('option')
      .map((item) => item.textContent);
    expect(pays).toEqual([
      t('materials.purchaseForm.pays.CREDIT'),
      t('materials.purchaseForm.pays.RETRO'),
    ]);
    fireEvent.change(field('materials.purchaseForm.quantity'), { target: { value: '2' } });
    fireEvent.change(field('materials.purchaseForm.price'), { target: { value: '3' } });
    expect(drawer.queryByLabelText(starts('materials.purchaseForm.advance'))).toBeNull();
    // The answer without `cashBalance` parses: the cost shows, the balance is named hidden.
    expect(await drawer.findByText((_, node) => plain(node?.textContent) === '6 ₼')).toBeVisible();
    expect(drawer.getByText(/qalıq gizlidir/)).toBeVisible();
  });

  test('a blind transfer names hidden amounts, never «qiymətsiz», 0 or «borc yazılmayacaq»', async () => {
    blindManager();
    const { user, dialog } = await openRow('transfer', MENECER);
    await user.type(dialog.getByLabelText(/^Miqdar/), '1');
    expect(await dialog.findByText(t('materials.transfer.debtHidden'))).toBeVisible();
    expect(dialog.queryByText(/qiymətsiz/)).toBeNull();
    expect(dialog.queryByText(t('materials.transfer.noDebt'))).toBeNull();
    expect(dialog.queryByText((_, node) => plain(node?.textContent) === '0 ₼')).toBeNull();
    expect(dialog.getAllByText(t('materials.moneyHidden')).length).toBeGreaterThan(0);
  });

  test('a blind orphan loss says the value is hidden, not that there is no price', async () => {
    blindManager();
    const { user } = await openStock(MENECER);
    const group = groupOf('IN_FIELD');
    await user.click(group.getByRole('button', { name: /^Anker/ }));
    await user.click(group.getByRole('button', { name: t('materials.stock.orphan.lossPill') }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText(new RegExp(t('materials.stock.orphan.valueHidden')))).toBeVisible();
  });

  test('a blind writer gets no import button', async () => {
    blindManager();
    await openStock(MENECER);
    expect(screen.getByRole('button', { name: t('materials.purchase') })).toBeVisible();
    expect(screen.queryByRole('button', { name: t('materials.import.label') })).toBeNull();
  });
});

describe('3, 5: the purchase refusals and the payer list', () => {
  test.each([
    ['3.0.9-3 names no field', { rule: '3.0.9-3', details: { today: '2026-01-01' } }, 'futureDate'],
    ['3.7.5-payment on the beh', { rule: '3.7.5-payment', details: { field: 'advance' } }, null],
    ['3.0.9-2 below one qəpik', { rule: '3.0.9-2', details: { field: 'unitPrice' } }, 'amountZero'],
    [
      '3.0.9-2 over the cap',
      { rule: '3.0.9-2', details: { field: 'unitPrice', max: 100_000_000_000 } },
      'amountTooBig',
    ],
  ] as const)('%s shows its own text', async (_name, error, key) => {
    refuse('post', '/purchases', 422, { code: 'VALIDATION', ...error });
    const form = await openPurchase();
    await form.fillCash();
    await form.save();
    // The beh field is not on a cash form: its text goes to the toast.
    const text = t(`materials.purchaseForm.errors.${key ?? 'advanceInvalid'}`);
    expect((await screen.findAllByText(text)).length).toBeGreaterThan(0);
  });

  test('R-28 without a field lands on the due date', async () => {
    refuse('post', '/purchases', 422, {
      code: 'VALIDATION',
      rule: 'R-28',
      details: { today: '2026-01-01' },
    });
    const form = await openPurchase();
    await form.user.selectOptions(form.field('materials.purchaseForm.pay'), 'CREDIT');
    await form.pick('materials.purchaseForm.material', 'Karbamid');
    await form.user.type(form.field('materials.purchaseForm.quantity'), '50');
    await form.user.type(form.field('materials.purchaseForm.price'), '1,2');
    await form.pick('materials.purchaseForm.assignedBy', 'Elşən Quliyev');
    await form.pick('materials.purchaseForm.supplier', 'AgroKimya MMC');
    fireEvent.change(form.field('materials.purchaseForm.dueDate'), {
      target: { value: addDaysIso(todayIso(), 3) },
    });
    await form.save();
    expect(await form.drawer.findByText(t('materials.purchaseForm.errors.duePast'))).toBeVisible();
  });

  test('a preview refused for the amount shows the text on the price before the save', async () => {
    refuse('post', '/purchases/preview', 422, {
      code: 'VALIDATION',
      rule: '3.0.9-2',
      details: { field: 'unitPrice' },
    });
    const form = await openPurchase();
    await form.user.type(form.field('materials.purchaseForm.quantity'), '0,001');
    await form.user.type(form.field('materials.purchaseForm.price'), '0,01');
    expect(
      await form.drawer.findByText(t('materials.purchaseForm.errors.amountZero')),
    ).toBeVisible();
  });

  test('PAST_DATE names a closing day, not the lowest balance', async () => {
    server.use(
      http.post(`${v1}/purchases/preview`, () =>
        ok({
          amount: 6_000,
          cashBalance: 90_000,
          overdraft: { kind: 'PAST_DATE', balance: 100 },
          advanceIssue: null,
        }),
      ),
    );
    const form = await openPurchase();
    await form.fillCash();
    const box = await form.drawer.findByText(/\(R-01\)/);
    expect(box.textContent).not.toMatch(/ən aşağı/);
    expect(plain(box.textContent)).toContain('1 ₼');
  });

  test('the payer list has the cash users of the farm beside the granted employees', async () => {
    server.use(
      http.get(`${v1}/users/cash-persons`, () =>
        page([{ id: 'u-owner', name: 'Kassa Sahibi' }], { page: 1, limit: 100, total: 1 }),
      ),
    );
    const posts = recordRequests('POST', /\/purchases$/);
    const form = await openPurchase();
    await form.pick('materials.purchaseForm.material', 'Karbamid');
    await form.user.type(form.field('materials.purchaseForm.quantity'), '50');
    await form.user.type(form.field('materials.purchaseForm.price'), '1,2');
    await form.pick('materials.purchaseForm.assignedBy', 'Elşən Quliyev');
    await form.pick('materials.purchaseForm.paidBy', 'Kassa Sahibi (siz)');
    await form.save();
    await waitFor(() => expect(posts).toHaveLength(1));
  });
});

describe('6: transfer', () => {
  test('a refused preview shows its error; a 404 save shows no «not on the backend» text', async () => {
    refuse('post', '/stock-transfers/preview', 404, { code: 'NOT_FOUND' });
    const { user, dialog } = await openRow('transfer');
    await user.type(dialog.getByLabelText(/^Miqdar/), '1');
    expect(await dialog.findByRole('alert')).toHaveTextContent(t('common.errors.notFound'));
  });

  test('no «Transfer» when the caller may write stock on no other farm', async () => {
    const user = USERS.find((item) => item.email === MENECER)!;
    for (const farm of user.farms.filter((item) => item.id !== 'f1')) {
      roleMatrixOf(farm.id).find((item) => item.role === 'MANAGER')!.modules.materials = 'VIEW';
    }
    await openStock(MENECER);
    const stock = groupOf('IN_STOCK');
    expect(stock.getAllByRole('button', { name: t('materials.stock.count') })[0]).toBeVisible();
    expect(stock.queryByRole('button', { name: t('materials.stock.transfer') })).toBeNull();
  });

  test('«Haraya» leaves out an archived farm and one without the write right', () => {
    const farm = (id: string, status: 'ACTIVE' | 'ARCHIVED') => ({ id, name: id, status });
    const owner = {
      role: 'OWNER',
      farms: [farm('a', 'ACTIVE'), farm('b', 'ARCHIVED'), farm('c', 'ACTIVE')],
    } as unknown as CurrentUser;
    expect(transferTargets(owner, 'a').map((item) => item.id)).toEqual(['c']);
  });

  test('the note takes at most 200 characters', async () => {
    const { dialog } = await openRow('transfer');
    expect(dialog.getByLabelText(starts('materials.transfer.note'))).toHaveAttribute(
      'maxlength',
      '200',
    );
  });
});

describe('7: failures are errors', () => {
  test.each(['/materials/stock-summary', '/materials/field'])(
    'a failed %s shows the error state',
    async (path) => {
      refuse('get', path, 500, { code: 'INTERNAL' });
      useFarmScopeStore.setState({ selection: 'f1' });
      signInAs(SAHIB);
      renderApp(MODULE_PATHS.materials);
      expect(await screen.findByRole('button', { name: t('common.actions.retry') })).toBeVisible();
    },
  );

  test('a 404 stocktake preview is an error, not «—»; the reason takes 200 characters', async () => {
    refuse('post', '/stocktakes/preview', 404, { code: 'NOT_FOUND' });
    const { user, dialog } = await openRow('count');
    await user.type(dialog.getByLabelText(starts('materials.stocktake.counted')), '99999');
    expect(await dialog.findByText(t('common.errors.notFound'))).toBeVisible();
    expect(dialog.getByLabelText(starts('materials.stocktake.reason'))).toHaveAttribute(
      'maxlength',
      '200',
    );
  });
});

describe('8: late price', () => {
  async function priceOne(error: object, status = 422) {
    refuse('post', '/price-overrides', status, error);
    const { user } = await openStock();
    await user.click(screen.getByRole('button', { name: t('materials.stock.bulkPriceButton') }));
    const dialog = within(
      await screen.findByRole('dialog', { name: t('materials.bulkPrice.title') }),
    );
    const reads = recordRequests('GET', '/materials/batches');
    // The last unpriced batch is not a locked one in the seed.
    const inputs = await dialog.findAllByRole('textbox');
    await user.type(inputs.at(-1)!, '2');
    await user.click(dialog.getByRole('button', { name: t('materials.bulkPrice.save') }));
    return reads;
  }
  test('3.0.9-2 without `max` is a value below one qəpik', async () => {
    await priceOne({ code: 'VALIDATION', rule: '3.0.9-2', details: { field: 'items' } });
    expect(await screen.findByText(t('materials.bulkPrice.priceTooSmall'))).toBeVisible();
  });
  test('3.7.5-price: priced meanwhile; the list is read again', async () => {
    const reads = await priceOne({ code: 'VALIDATION', rule: '3.7.5-price', details: {} });
    expect(await screen.findByText(t('materials.bulkPrice.pricedMeanwhile'))).toBeVisible();
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
  });
  test('423 says received or spent', async () => {
    await priceOne({ code: 'LOCKED', rule: 'R-52' }, 423);
    expect(await screen.findByText(/alınıb və ya sərf olunub/)).toBeVisible();
  });
});

describe('9: field moves', () => {
  async function returnAnker(status: number, error: object) {
    const calls: string[] = [];
    server.use(
      http.post(`${v1}/materials/field/:id/return`, () => {
        calls.push('return');
        return HttpResponse.json({ error: { message: 'x', requestId: 'r', ...error } }, { status });
      }),
    );
    const { user } = await openStock();
    const group = groupOf('IN_FIELD');
    await user.click(group.getByRole('button', { name: /^Anker/ }));
    await user.click(group.getByRole('button', { name: t('materials.stock.orphan.returnPill') }));
    const dialog = within(await screen.findByRole('dialog'));
    // The dialog's qty is prefilled with the whole record.
    const reads = recordRequests('GET', '/materials/field');
    await user.click(
      dialog.getByRole('button', { name: t('materials.stock.orphan.returnConfirm') }),
    );
    return { calls, reads };
  }
  test('a lost answer closes the dialog, reads the list again, sends nothing twice', async () => {
    const { calls, reads } = await returnAnker(502, { code: 'INTERNAL' });
    expect(await screen.findByText(t('materials.stock.orphan.errors.unknown'))).toBeVisible();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(reads.length).toBeGreaterThan(0));
    expect(calls).toHaveLength(1);
  });
  test('422 materialId names the catalogue', async () => {
    await returnAnker(422, { code: 'VALIDATION', details: { field: 'materialId' } });
    expect(await screen.findByText(t('materials.stock.orphan.errors.noMaterial'))).toBeVisible();
  });
  test('409: the record changed; the dialog closes', async () => {
    await returnAnker(409, { code: 'STALE_UPDATE' });
    expect(await screen.findByText(t('materials.stock.orphan.errors.changed'))).toBeVisible();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
  test('the kvartal buttons need the materials write right', async () => {
    const row = roleMatrixOf('f1').find((item) => item.role === 'MANAGER')!;
    row.modules.materials = 'VIEW';
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(MENECER);
    const { user } = renderApp(ROUTES.parcel('f1k1'));
    await user.click(await screen.findByRole('button', { name: /^Sahədəki materiallar/ }));
    expect(screen.getAllByTestId('field-record').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: t('materials.parcelField.return') })).toBeNull();
  });
});

describe('2, 10: the stock side of the finance dialogs', () => {
  async function openLoss() {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(SAHIB);
    const { user } = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
    await screen.findByText(t('finance.writeOffs.note'));
    await user.click(screen.getByRole('button', { name: t('finance.tabs.write-offs.action') }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Ziyan qeydi' }));
    fireEvent.change(dialog.getByRole('combobox', { name: 'Kateqoriya' }), {
      target: { value: 'MATERIAL' },
    });
    const choose = async (name: RegExp, option: RegExp) => {
      const box = dialog.getByRole('combobox', { name });
      await user.click(box);
      await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
    };
    return { user, dialog, choose };
  }
  test('one name in two units is two lines; the body sends the picked unit code', async () => {
    const wire = db.fieldMaterials.find((item) => item.id === 'fm-2')!;
    db.fieldMaterials = [
      ...db.fieldMaterials,
      { ...wire, id: 'fm-2-kg', unit: 'KG', quantityMilli: 9_000 },
    ];
    const bodies: Record<string, unknown>[] = [];
    server.use(
      http.post(`${v1}/finance/write-offs`, async ({ request }) => {
        bodies.push((await request.json()) as Record<string, unknown>);
        return ok({ id: 'wo-x', quantityMilli: 1_000 }, 201);
      }),
    );
    const { user, dialog, choose } = await openLoss();
    await choose(/^Kvartal/, /^Alma bağı · 1-ci/);
    await choose(/^Material/, /^Tros — sahədə 9 kq/);
    await user.type(dialog.getByRole('textbox', { name: /^Miqdar/ }), '1');
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'qırıldı');
    const save = dialog.getByRole('button', { name: 'Qeyd et' });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ fieldMaterial: 'Tros', unit: 'KG', quantityMilli: 1_000 });
  });
  test('a disposal refused for a future day without a field shows on the date; an edited form gets a new key', async () => {
    const keys: unknown[] = [];
    server.use(
      http.post(`${v1}/stock-disposals`, async ({ request }) => {
        keys.push(((await request.json()) as { clientUuid: string }).clientUuid);
        return HttpResponse.json(
          {
            error: {
              code: 'VALIDATION',
              message: 'x',
              requestId: 'r',
              rule: '3.0.9-3',
              details: { today: '2026-01-01' },
            },
          },
          { status: 422 },
        );
      }),
    );
    const { user, dialog, choose } = await openLoss();
    await choose(/^Material/, /^Karbamid/);
    await user.type(dialog.getByRole('textbox', { name: /^Miqdar/ }), '1');
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), 'qırıldı');
    const save = dialog.getByRole('button', { name: 'Qeyd et' });
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    expect(await dialog.findByText(t('finance.payment.errors.futureDate'))).toBeVisible();
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() => expect(keys).toHaveLength(2));
    await user.type(dialog.getByRole('textbox', { name: /^Səbəb/ }), ' yenə');
    await waitFor(() => expect(save).toBeEnabled());
    await user.click(save);
    await waitFor(() => expect(keys).toHaveLength(3));
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });
});
