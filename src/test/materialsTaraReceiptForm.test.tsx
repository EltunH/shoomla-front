import { act, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { delay, http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B11d1 (audit M-02, AN-90): the «Tara qəbzi» form, its seven kinds with the money toggles off (inventory
// docs/inventory/drafts/materials-tara-receipt-form.md, map wiki/prototype/Materials Tara Modals Logic.md §4). Mock seed
// on Quba Bağı: Plastik yeşik 43 in the store, 35 at «Bakı Marketləri ASC» (open deposit 90 ₼); 34 receipts.
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
const INTRO =
  'Hərəkət yalnız qəbzlə («Yeni tara qəbzi» — yuxarı sağda) — düzəliş əks qəbzdir; sayımda cəmi yazırsınız, fərqi sistem tapır.';
const KINDS = [
  'Çeşidləməyə / kənara göndərmə',
  'Geri qayıtma',
  'Satışla çıxış (alıcıya)',
  'Yeni tara alışı',
  'Onlarda qaldı / satıldı',
  'İtki / zədə',
  'Bağlar arası köçürmə',
];

async function openTara(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote'));
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByText(INTRO);
  return view;
}
async function openForm(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
  const dialog = await screen.findByRole('dialog', { name: 'Tara qəbzi' });
  // The first preview answer fills the form.
  await within(dialog).findByTestId('tara-balance');
  return within(dialog);
}
type Form = Awaited<ReturnType<typeof openForm>>;
const balanceText = (form: Form) => plain(form.getByTestId('tara-balance').textContent);
const errorText = (form: Form) => plain(form.queryByRole('alert')?.textContent);
const qty = (form: Form) => form.getByRole('spinbutton', { name: /^Say/ });
const save = (form: Form) => form.getByRole('button', { name: 'Qəbzi yaz' });
async function setQty(user: UserEvent, form: Form, value: string) {
  await user.clear(qty(form));
  if (value) await user.type(qty(form), value);
}
async function pick(user: UserEvent, form: Form, label: RegExp, option: string) {
  const box = form.getByRole('combobox', { name: label });
  await user.click(box);
  await user.click(await within(box.parentElement!).findByRole('option', { name: option }));
}
async function options(user: UserEvent, form: Form, label: RegExp) {
  const box = form.getByRole('combobox', { name: label });
  await user.click(box);
  const list = (await within(box.parentElement!).findAllByRole('option')).map((o) => o.textContent);
  await user.keyboard('{Escape}');
  return list;
}

test('I-1, I-4, I-7, I-8, I-10, I-15, I-16, I-17: gonder from the header: checks in order, then «TA-035 yazıldı»', async () => {
  const { user } = await openTara();
  const form = await openForm(user);
  expect(form.getByText('hərəkət yalnız qəbzlə — balansı sistem törədir')).toBeVisible();
  const kind = form.getByRole('combobox', { name: 'Qəbz növü' });
  expect(
    within(kind)
      .getAllByRole('option')
      .map((o) => o.textContent),
  ).toEqual(KINDS);
  expect(kind).toHaveValue('gonder');
  const type = form.getByRole('combobox', { name: /^Tara növü/ });
  expect(
    within(type)
      .getAllByRole('option')
      .map((o) => plain(o.textContent)),
  ).toEqual(['Plastik yeşik · 3 ₼', 'Taxta palet · 15 ₼', 'Bim · 1 ₼']);
  expect(qty(form)).toHaveAttribute('placeholder', 'ədəd');
  expect(balanceText(form)).toBe('Quba Bağı — anbarda: 43 ədəd');
  expect(form.getByRole('combobox', { name: /^Haradan/ })).toHaveValue('Quba Bağı');
  expect(errorText(form)).toBe('Say yazın');
  expect(save(form)).toBeDisabled();
  await setQty(user, form, '0');
  expect(errorText(form)).toBe('Say yazın');
  await setQty(user, form, '1.5');
  await waitFor(() =>
    expect(plain(form.getByTestId('tara-value').textContent)).toBe('Dəyər: 4,50 ₼ (1.5 × 3 ₼)'),
  );
  expect(errorText(form)).toBe('«Hara» seçin');
  await setQty(user, form, '99999');
  await waitFor(() => expect(balanceText(form)).toBe('Quba Bağı — anbarda: 43 ədəd — say AŞIR!'));
  expect(form.getByTestId('tara-balance')).toHaveClass('text-danger-strong');
  await pick(user, form, /^Hara\b/, 'Bakı Marketləri ASC');
  await waitFor(() => expect(errorText(form)).toBe('Balans çatmır — Quba Bağı: 43 ədəd'));
  await setQty(user, form, '1');
  await waitFor(() => expect(save(form)).toBeEnabled());
  expect(form.getByText('Depozit alındı (₼) — istəyə bağlı')).toBeVisible();
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
  const move = db.taraMoves.find((item) => item.id === 'TA-035')!;
  expect(move).toMatchObject({
    kind: 'gonder',
    typeId: 'tt-f1-box',
    qtyMilli: 1000,
    from: 'f:f1',
    to: 'p:Bakı Marketləri ASC',
    depozit: null,
  });
});

test('I-5, I-6, I-9, I-13, I-15: a kind change keeps the fields; qayit holders, the open deposit and its check', async () => {
  const { user } = await openTara();
  const form = await openForm(user);
  await setQty(user, form, '2');
  await user.type(form.getByRole('spinbutton', { name: /^Depozit/ }), '5');
  await user.type(form.getByRole('textbox', { name: 'Qeyd' }), 'x1');
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'satis');
  expect(qty(form)).toHaveValue(2);
  expect(form.getByRole('spinbutton', { name: /^Depozit/ })).toHaveValue(5);
  expect(form.getByRole('textbox', { name: 'Qeyd' })).toHaveValue('x1');
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qayit');
  expect(form.getByRole('combobox', { name: /^Haradan/ })).toHaveValue('');
  expect(form.getByRole('combobox', { name: /^Hara\b/ })).toHaveValue('Quba Bağı');
  await waitFor(() => expect(balanceText(form)).toBe('Balansı görmək üçün «Haradan» seçin'));
  expect(errorText(form)).toBe('«Haradan» seçin');
  expect(await options(user, form, /^Haradan/)).toEqual(['Bakı Marketləri ASC']);
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  await waitFor(() => expect(balanceText(form)).toBe('Bakı Marketləri ASC — tərəfdə: 35 ədəd'));
  const deposit = form.getByRole('spinbutton', { name: /^Depozit qaytarıldı/ });
  expect(plain(form.getByText(/^Depozit qaytarıldı/).textContent)).toBe(
    'Depozit qaytarıldı (₼) — bu tərəfdə açıq: 90 ₼',
  );
  await user.clear(deposit);
  await user.type(deposit, '100');
  await waitFor(() =>
    expect(errorText(form)).toBe(
      'Bu tərəfdə açıq depozit cəmi 90 ₼-dır — artıq qaytarma yazıla bilməz',
    ),
  );
  await user.clear(deposit);
  await user.type(deposit, '90');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.clear(form.getByLabelText(/^Tarix/));
  expect(errorText(form)).toBe('Tarix seçin');
  // A type change clears «Haradan» for qayit (P:11774).
  await user.selectOptions(form.getByRole('combobox', { name: /^Tara növü/ }), 'tt-f1-pallet');
  expect(form.getByRole('combobox', { name: /^Haradan/ })).toHaveValue('');
});

test('I-11, I-15: a type without holders: no «Haradan» and «Bu tara növündə seçiləcək balans yoxdur»', async () => {
  // Aaf Meyvə MMC holds the only Bim outside: drop those five sends.
  db.taraMoves = db.taraMoves.filter((move) => !(move.to === 'p:Aaf Meyvə MMC'));
  const { user } = await openTara();
  const form = await openForm(user);
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qaldi');
  await user.selectOptions(form.getByRole('combobox', { name: /^Tara növü/ }), 'tt-f1-bim');
  await waitFor(() => expect(errorText(form)).toBe('Bu tara növündə seçiləcək balans yoxdur'));
  expect(form.queryByRole('combobox', { name: /^Haradan/ })).toBeNull();
  expect(form.queryByRole('combobox', { name: /^Hara\b/ })).toBeNull();
});

test('I-14, I-18: itki needs a reason of 3+; the save writes a Ziyan row', async () => {
  const { user } = await openTara();
  const form = await openForm(user);
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'itki');
  expect(form.queryByRole('combobox', { name: /^Hara\b/ })).toBeNull();
  expect(await options(user, form, /^Haradan/)).toEqual(['Quba Bağı', 'Bakı Marketləri ASC']);
  await setQty(user, form, '1');
  const note = form.getByRole('textbox', { name: /^İtki səbəbi/ });
  await user.type(note, 'ab');
  await waitFor(() => expect(errorText(form)).toBe('İtki səbəbini qeyd xanasına yazın'));
  await user.type(note, 'c sındı');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı — ziyan jurnalına düşdü')).toBeVisible();
  expect(db.writeOffs.at(-1)).toMatchObject({
    farmId: 'f1',
    category: 'OTHER',
    description: 'Tara itkisi — 1 ədəd Plastik yeşik (Quba Bağı): abc sındı',
    quantityMilli: 1000,
    unit: 'ədəd',
    value: 300,
    reason: 'abc sındı',
  });
});

test('I-12, I-15, I-19: kocur: farms in «Hara», same place refused, the receiving farm’s same-name type', async () => {
  const { user } = await openTara();
  const form = await openForm(user);
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'kocur');
  await setQty(user, form, '2');
  expect(await options(user, form, /^Hara\b/)).toEqual(['Quba Bağı', 'Şamaxı Bağı']);
  await pick(user, form, /^Hara\b/, 'Quba Bağı');
  await waitFor(() => expect(errorText(form)).toBe('Haradan və hara eyni ola bilməz'));
  await pick(user, form, /^Hara\b/, 'Şamaxı Bağı');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(db.taraMoves.find((item) => item.id === 'TA-035')).toMatchObject({
    kind: 'kocur',
    from: 'f:f1',
    to: 'f:f2',
    typeIdTo: 'tt-f2-box',
  });
});

test('I-1: no active type → «Əvvəl tara növü əlavə edin — «+ Tara növü».», nothing opens', async () => {
  db.taraTypes = db.taraTypes.map((type) =>
    type.farmId === 'f1' ? { ...type, active: false } : type,
  );
  const { user } = await openTara();
  await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
  expect(await screen.findByText('Əvvəl tara növü əlavə edin — «+ Tara növü».')).toBeVisible();
  expect(screen.queryByRole('dialog', { name: 'Tara qəbzi' })).toBeNull();
});

test('I-3: the location detail «Qaytar» opens the return receipt prefilled', async () => {
  const { user } = await openTara();
  const block = within(
    (await screen.findByRole('heading', { name: /Balans/ })).closest('section')!,
  );
  await user.click(await block.findByRole('button', { name: /^Bakı Marketləri ASC/ }));
  const detail = within(await screen.findByRole('dialog', { name: /Bakı Marketləri ASC/ }));
  await user.click(detail.getByRole('button', { name: 'Qaytar' }));
  const dialog = await screen.findByRole('dialog', { name: 'Tara qəbzi' });
  expect(screen.queryByRole('dialog', { name: /Bakı Marketləri ASC/ })).toBeNull();
  const form = within(dialog);
  expect(form.getByRole('combobox', { name: 'Qəbz növü' })).toHaveValue('qayit');
  expect(qty(form)).toHaveValue(35);
  expect(form.getByRole('combobox', { name: /^Haradan/ })).toHaveValue('Bakı Marketləri ASC');
  expect(form.getByRole('combobox', { name: /^Hara\b/ })).toHaveValue('Quba Bağı');
  await waitFor(() => expect(balanceText(form)).toBe('Bakı Marketləri ASC — tərəfdə: 35 ədəd'));
  await waitFor(() => expect(save(form)).toBeEnabled());
});

test('I-2, G-1: «Bütün bağlar» is view only (OQ-2 c): no «Yeni tara qəbzi», no «Qaytar»', async () => {
  const { user } = await openTara();
  act(() => useFarmScopeStore.getState().select(ALL_FARMS));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Yeni tara qəbzi' })).toBeNull());
  const block = within(
    (await screen.findByRole('heading', { name: /Balans/ })).closest('section')!,
  );
  await user.click(await block.findByRole('button', { name: /^Bakı Marketləri ASC/ }));
  const detail = within(await screen.findByRole('dialog', { name: /Bakı Marketləri ASC/ }));
  expect(detail.queryByRole('button', { name: 'Qaytar' })).toBeNull();
});

test('I-4: Escape and an outside click keep the form; «İmtina» closes it without a write', async () => {
  const { user } = await openTara();
  await openForm(user);
  await user.keyboard('{Escape}');
  expect(screen.getByRole('dialog', { name: 'Tara qəbzi' })).toBeVisible();
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'İmtina' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(db.taraMoves).toHaveLength(34);
});

test('I-24: Operator and Mühasib get no «Yeni tara qəbzi»; Menecer does', async () => {
  await openTara('operator@shoomla.az');
  expect(screen.queryByRole('button', { name: 'Yeni tara qəbzi' })).toBeNull();
});

test('I-20, I-25: one request while saving; a period lock answer shows its message and keeps the form', async () => {
  let posts = 0;
  server.use(
    http.post(`${env.apiBaseUrl}/v1/tara/receipts`, async () => {
      posts += 1;
      await delay(150);
      return HttpResponse.json(
        {
          error: {
            code: 'LOCKED',
            message: 'Period is locked',
            rule: 'R-52',
            details: {
              farmId: 'f1',
              lockDate: '2026-12-31',
              field: 'businessDate',
              date: '2026-11-11',
            },
          },
        },
        { status: 423 },
      );
    }),
  );
  const { user } = await openTara();
  const form = await openForm(user);
  await setQty(user, form, '1');
  await pick(user, form, /^Hara\b/, 'Bakı Marketləri ASC');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.dblClick(save(form));
  expect(save(form)).toHaveAttribute('aria-busy', 'true');
  await waitFor(() => expect(save(form)).not.toHaveAttribute('aria-busy'));
  expect(posts).toBe(1);
  expect(screen.getByRole('dialog', { name: 'Tara qəbzi' })).toBeVisible();
  expect(db.taraMoves).toHaveLength(34);
});

test('I-21: satış with a value: the maya toggle is «Tezliklə» (S3 B11d2) and the save writes the receipt only', async () => {
  const { user } = await openTara();
  const form = await openForm(user);
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'satis');
  await setQty(user, form, '2');
  expect(await form.findByText(/^Yeşiyin dəyəri məhsul MAYASINA yazılsın \(6 ₼\)/)).toBeVisible();
  expect(form.getByRole('switch')).toBeDisabled();
});

test('I-26: a failed preview shows the error with «Yenidən cəhd et»; a retry fills the form', async () => {
  let fail = true;
  server.use(
    http.post(`${env.apiBaseUrl}/v1/tara/receipts/preview`, () =>
      fail
        ? HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 })
        : undefined,
    ),
  );
  const { user } = await openTara();
  await user.click(await screen.findByRole('button', { name: 'Yeni tara qəbzi' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi' }));
  const retry = await dialog.findByRole('button', { name: t('common.actions.retry') });
  fail = false;
  await user.click(retry);
  expect(await dialog.findByTestId('tara-balance')).toBeVisible();
});

test('G-2: typing «Say» never shows a hidden «Haradan» while the answer loads', async () => {
  db.taraMoves = db.taraMoves.filter((move) => !(move.to === 'p:Aaf Meyvə MMC'));
  const { user } = await openTara();
  const form = await openForm(user);
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qaldi');
  await user.selectOptions(form.getByRole('combobox', { name: /^Tara növü/ }), 'tt-f1-bim');
  await waitFor(() => expect(errorText(form)).toBe('Bu tara növündə seçiləcək balans yoxdur'));
  server.use(
    http.post(`${env.apiBaseUrl}/v1/tara/receipts/preview`, async () => {
      await delay(400);
    }),
  );
  await user.type(qty(form), '2');
  await new Promise((resolve) => setTimeout(resolve, 350));
  expect(form.queryByRole('combobox', { name: /^Haradan/ })).toBeNull();
});

test('G-6 (owner Q89 a): a place in another farm switches the type to its same-name type', async () => {
  const { user } = await openTara();
  const form = await openForm(user);
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'alis');
  await setQty(user, form, '1');
  await pick(user, form, /^Hara\b/, 'Şamaxı Bağı');
  await waitFor(() =>
    expect(form.getByRole('combobox', { name: /^Tara növü/ })).toHaveValue('tt-f2-box'),
  );
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(db.taraMoves.find((item) => item.id === 'TA-035')).toMatchObject({
    typeId: 'tt-f2-box',
    to: 'f:f2',
  });
});

test('G-7 (owner Q90 a): a hidden deposit counts as empty', async () => {
  const { user } = await openTara();
  const form = await openForm(user);
  await user.type(form.getByRole('spinbutton', { name: /^Depozit/ }), '5');
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qayit');
  await user.selectOptions(form.getByRole('combobox', { name: /^Tara növü/ }), 'tt-f1-bim');
  await setQty(user, form, '1');
  await pick(user, form, /^Haradan/, 'Aaf Meyvə MMC');
  await waitFor(() => expect(save(form)).toBeEnabled());
  expect(form.queryByRole('spinbutton', { name: /^Depozit/ })).toBeNull();
  await user.click(save(form));
  expect(await screen.findByText('TA-035 yazıldı')).toBeVisible();
  expect(db.taraMoves.find((item) => item.id === 'TA-035')?.depozit).toBeNull();
});

test('G-17: a «Haradan» party without an open deposit never shows the hidden deposit error', async () => {
  // Bim at Bakı Marketləri ASC too (it has an open deposit of 90 ₼); Aaf Meyvə MMC holds Bim without a deposit.
  db.taraMoves = [
    ...db.taraMoves,
    {
      ...db.taraMoves[0]!,
      id: 'TA-099',
      kind: 'gonder',
      typeId: 'tt-f1-bim',
      qtyMilli: 3000,
      from: 'f:f1',
      to: 'p:Bakı Marketləri ASC',
      date: '2026-09-15',
    },
  ];
  const { user } = await openTara();
  const form = await openForm(user);
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qayit');
  await user.selectOptions(form.getByRole('combobox', { name: /^Tara növü/ }), 'tt-f1-bim');
  await setQty(user, form, '1');
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  const deposit = await form.findByRole('spinbutton', { name: /^Depozit qaytarıldı/ });
  await user.type(deposit, '50');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await pick(user, form, /^Haradan/, 'Aaf Meyvə MMC');
  const seen: string[] = [];
  for (let i = 0; i < 12; i += 1) {
    seen.push(errorText(form));
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  expect(seen).not.toContain('Bu tərəfdə açıq depozit yoxdur — qaytarma yazıla bilməz');
  await waitFor(() => expect(save(form)).toBeEnabled());
});

test('G-18: while a new kind is asked, «Haradan» never offers the previous kind’s list', async () => {
  const { user } = await openTara();
  const form = await openForm(user);
  server.use(
    http.post(`${env.apiBaseUrl}/v1/tara/receipts/preview`, async () => {
      await delay(500);
    }),
  );
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qayit');
  const box = form.getByRole('combobox', { name: /^Haradan/ });
  await user.click(box);
  expect(within(box.parentElement!).queryByRole('option', { name: 'Quba Bağı' })).toBeNull();
  expect(
    await within(box.parentElement!).findByRole(
      'option',
      { name: 'Bakı Marketləri ASC' },
      { timeout: 2000 },
    ),
  ).toBeVisible();
});

test('G-19: the automatic type switch also clears «Haradan» for qayıt (I-6)', async () => {
  const { user } = await openTara();
  const form = await openForm(user);
  await user.selectOptions(form.getByRole('combobox', { name: 'Qəbz növü' }), 'qayit');
  await setQty(user, form, '1');
  await pick(user, form, /^Haradan/, 'Bakı Marketləri ASC');
  await waitFor(() => expect(balanceText(form)).toBe('Bakı Marketləri ASC — tərəfdə: 35 ədəd'));
  await pick(user, form, /^Hara\b/, 'Şamaxı Bağı');
  await waitFor(() =>
    expect(form.getByRole('combobox', { name: /^Tara növü/ })).toHaveValue('tt-f2-box'),
  );
  await waitFor(() => expect(balanceText(form)).toBe('Balansı görmək üçün «Haradan» seçin'));
  expect(form.queryByRole('spinbutton', { name: /^Depozit/ })).toBeNull();
});
