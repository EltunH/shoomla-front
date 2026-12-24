import { act, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { createSessionBridge } from '@/features/auth';
import { taraApi } from '@/features/materials/api/taraApi';
import { configureApiAuth } from '@/shared/api';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

// S3 B11c (audit M-02, AN-90): «Qəbz jurnalı» and «Tara qəbzi — {id}» (inventory
// docs/inventory/drafts/materials-tara-journal.md, maps wiki/prototype/Materials Tara Logic.md §10, Materials Tara Modals
// Logic.md §3). Mock seed: 34 receipts; Quba Bağı is on a side of 20 (TA-001..007, 009, 011..020, 033, 034); Şamaxı Bağı
// has TA-008, 010, 012, 013, 033, 034 and twelve «Bim» receipts that cancel out (TA-021..032); TA-034 is a transfer back.
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/[  ]/g, ' ');
// LT (owner 2026-12-20): the tara intro moved into the journal «i»; its title marks the view.
const TARA_JOURNAL = 'Qəbz jurnalı';

async function openTara(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(/^Yararsız kimi işarələnməyən material sistemdə mövcud görünür/);
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('heading', { name: TARA_JOURNAL });
  return view;
}
const journal = async () =>
  within((await screen.findByRole('heading', { name: 'Qəbz jurnalı' })).closest('section')!);
const ids = async () => {
  const card = await journal();
  return card
    .queryAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]!.textContent);
};
const counter = async () => plain((await (await journal()).findByText(/ qəbz$/)).textContent);

test("I-1, I-2, I-9 .. I-12: the farm's receipts newest first with the counter and the cells", async () => {
  await openTara();
  expect(await counter()).toBe('20 / 34 qəbz');
  const list = await ids();
  expect(list.slice(0, 2)).toEqual(['TA-015', 'TA-020']);
  expect(list.slice(-3)).toEqual(['TA-003', 'TA-002', 'TA-001']);
  const card = await journal();
  const first = within(card.getAllByRole('row')[1]!)
    .getAllByRole('cell')
    .map((cell) => plain(cell.textContent));
  expect(first.slice(2)).toEqual([
    'Göndərmə',
    'Plastik yeşik',
    '5 əd',
    'Quba Bağı → Bakı Marketləri ASC',
    '—',
    '',
  ]);
  const count = card.getAllByRole('row').find((row) => row.textContent.startsWith('TA-011'))!;
  expect(plain(within(count).getAllByRole('cell')[4]!.textContent)).toBe('580 (−20)');
  const deposit = card.getAllByRole('row').find((row) => row.textContent.startsWith('TA-004'))!;
  expect(plain(within(deposit).getAllByRole('cell')[6]!.textContent)).toBe('150 ₼');
  expect(card.getByRole('table')).toHaveClass('min-w-[880px]');
});

test('I-3 .. I-8: search, kind, type and date filters; «Filtri təmizlə»; the empty texts', async () => {
  const { user } = await openTara();
  const card = await journal();
  await card.findAllByRole('row');
  const search = card.getByRole('textbox', { name: 'axtar: №, növ, tərəf, qeyd…' });
  await user.type(search, 'TA-01');
  expect(await counter()).toBe('9 / 34 qəbz');
  await user.clear(search);
  await user.type(search, 'BAKI');
  expect(await ids()).toEqual(['TA-015', 'TA-007', 'TA-004']);
  await user.click(card.getByRole('button', { name: 'Filtri təmizlə' }));
  expect(search).toHaveValue('');
  await user.selectOptions(card.getByRole('combobox', { name: 'Növ — hamısı' }), 'sayim');
  expect(await ids()).toEqual(['TA-011']);
  await user.selectOptions(card.getByRole('combobox', { name: 'Növ — hamısı' }), '');
  await user.selectOptions(card.getByRole('combobox', { name: 'Tara — hamısı' }), 'tt-f1-pallet');
  expect(await ids()).toEqual(['TA-014', 'TA-005', 'TA-002']);
  await user.click(card.getByRole('button', { name: 'Filtri təmizlə' }));
  expect(card.queryByRole('button', { name: 'Filtri təmizlə' })).toBeNull();
  await user.type(card.getByLabelText('Tarixdən'), '2026-09-01');
  await user.type(card.getByLabelText('Tarixədək'), '2026-09-30');
  expect(await ids()).toEqual(['TA-034', 'TA-033', 'TA-013', 'TA-012', 'TA-011', 'TA-009']);
  await user.clear(card.getByLabelText('Tarixədək'));
  await user.type(card.getByLabelText('Tarixədək'), '2026-08-01');
  expect(await card.findByText('Filtrə uyğun qəbz tapılmadı.')).toBeVisible();
  expect(await counter()).toBe('0 / 34 qəbz');
});

test('I-8: no receipt at all → «Qəbz yoxdur.»', async () => {
  db.taraMoves = [];
  await openTara();
  expect(await (await journal()).findByText('Qəbz yoxdur.')).toBeVisible();
});

test('I-13: «Bütün bağlar» shows 30 of 34 and «Daha çox göstər (4 qalır)» adds the rest', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user } = await openTara();
  expect(await counter()).toBe('30 / 34 qəbz');
  const card = await journal();
  await user.click(card.getByRole('button', { name: 'Daha çox göstər (4 qalır)' }));
  expect(await counter()).toBe('34 / 34 qəbz');
  expect(card.queryByRole('button', { name: /Daha çox göstər/ })).toBeNull();
});

test('I-10: a transfer back shows the «Qaytarma» chip', async () => {
  db.taraMoves = db.taraMoves.map((move) => (move.id === 'TA-013' ? { ...move, ret: true } : move));
  await openTara();
  const card = await journal();
  const row = (await card.findAllByRole('row')).find((item) =>
    item.textContent.startsWith('TA-013'),
  )!;
  expect(within(row).getByText('Qaytarma')).toBeVisible();
});

test('I-14 .. I-17: a row opens «Tara qəbzi — {id}» with the backend value; Escape closes it (OB6)', async () => {
  const { user } = await openTara();
  const card = await journal();
  const rowOf = async (id: string) =>
    (await card.findAllByRole('row')).find((item) => item.textContent.startsWith(id))!;
  await user.click(await rowOf('TA-011'));
  let dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-011' }));
  const pairs = () => dialog.getAllByRole('listitem').map((item) => plain(item.textContent));
  expect(pairs()).toEqual(
    expect.arrayContaining([
      'Qəbz növüSayım',
      'Tara növüBim (əd)',
      'Sayım — fakt580 əd',
      'Sayım — fərq−20 əd',
      'HaradanQuba Bağı',
      'Hara—',
      'Dəyər (kataloq qiyməti ilə)20 ₼',
      'YazanElçin Şəfa',
    ]),
  );
  // OB6 (owner Q717 a): the read-only detail closes on Escape.
  await user.keyboard('{Escape}');
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: 'Tara qəbzi — TA-011' })).toBeNull(),
  );
  await user.click(await rowOf('TA-004'));
  dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-004' }));
  expect(pairs()).toEqual(
    expect.arrayContaining(['Depozit150 ₼', 'Dəyər (kataloq qiyməti ilə)150 ₼', 'Say50 əd']),
  );
  await user.click(dialog.getByRole('button', { name: 'Bağla' }));
  await user.click(await rowOf('TA-006'));
  dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-006' }));
  // satış writes no money record (owner Q453 b, BW3a T-13): the value stays, no «Pul qeydi» row.
  expect(pairs()).toContain('Dəyər (kataloq qiyməti ilə)30 ₼');
  expect(pairs().some((pair) => pair.startsWith('Pul qeydi'))).toBe(false);
  await user.click(dialog.getByRole('button', { name: 'Bağla' }));
  await user.click(await rowOf('TA-014'));
  dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-014' }));
  expect(pairs()).toContain(
    'Pul qeydiYAZILMAYIB — yuxarıdakı dəyər yalnız məlumatdır (açılan formda imtina edilib; istəsəniz Gəlir → Xidmət/Digər ilə yazın)',
  );
  expect(pairs()).toContain('Qeyd / səbəbOnlarda qaldı — sındırılıb');
});

test('I-18, I-12: a role without money: no deposit and no value', async () => {
  const { user } = await openTara('operator@shoomla.az');
  const card = await journal();
  const row = (await card.findAllByRole('row')).find((item) =>
    item.textContent.startsWith('TA-004'),
  )!;
  expect(plain(within(row).getAllByRole('cell')[6]!.textContent)).toBe('—');
  await user.click(row);
  const dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-004' }));
  expect(dialog.queryByText('Depozit')).toBeNull();
  expect(dialog.queryByText('Dəyər (kataloq qiyməti ilə)')).toBeNull();
});

test('I-19: the journal filters survive a farm switch', async () => {
  const { user } = await openTara();
  const card = await journal();
  await card.findAllByRole('row');
  await user.selectOptions(card.getByRole('combobox', { name: 'Növ — hamısı' }), 'sayim');
  act(() => useFarmScopeStore.getState().select('f2'));
  act(() => useFarmScopeStore.getState().select('f1'));
  expect((await journal()).getByRole('combobox', { name: 'Növ — hamısı' })).toHaveValue('sayim');
});

test('I-20: a failed journal read shows an error with retry', async () => {
  server.use(
    http.get(`${env.apiBaseUrl}/v1/tara-moves`, () =>
      HttpResponse.json({ error: { code: 'INTERNAL', message: 'boom' } }, { status: 500 }),
    ),
  );
  await openTara();
  expect(
    await (await journal()).findByRole('button', { name: t('common.actions.retry') }),
  ).toBeVisible();
});

// ---- gate round 1 ----

test('G-1, G-7: the journal cells have the 10px 8px padding; «Daha çox göstər» is 9px 18px, 12.5px / 700', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  await openTara();
  const card = await journal();
  const cell = within((await card.findAllByRole('row'))[1]!).getAllByRole('cell')[1]!;
  expect(cell).toHaveClass('py-[10px]');
  expect(card.getByRole('button', { name: /Daha çox göstər/ })).toHaveClass(
    'px-[18px]',
    'py-[9px]',
    'font-bold',
  );
});

test('G-2: the search folds I / İ / ı / i to one letter («BIM» finds «Bim», P:11582)', async () => {
  const { user } = await openTara();
  const card = await journal();
  await card.findAllByRole('row');
  await user.type(card.getByRole('textbox', { name: 'axtar: №, növ, tərəf, qeyd…' }), 'BIM');
  // TA-003, 011, 013, 016..020: the Quba receipts of a «Bim» type.
  expect(await counter()).toBe('8 / 34 qəbz');
});

test('G-3: a search of spaces only is no filter: no «Filtri təmizlə» (P:11576, P:11765)', async () => {
  const { user } = await openTara();
  const card = await journal();
  await card.findAllByRole('row');
  await user.type(card.getByRole('textbox', { name: 'axtar: №, növ, tərəf, qeyd…' }), '   ');
  expect(card.queryByRole('button', { name: 'Filtri təmizlə' })).toBeNull();
});

test('G-4: a filter change keeps the page size; «Filtri təmizlə» resets it (P:11758-11765)', async () => {
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const { user } = await openTara();
  const card = await journal();
  await user.click(await card.findByRole('button', { name: 'Daha çox göstər (4 qalır)' }));
  expect(await counter()).toBe('34 / 34 qəbz');
  await user.type(card.getByRole('textbox', { name: 'axtar: №, növ, tərəf, qeyd…' }), 'TA');
  expect(await counter()).toBe('34 / 34 qəbz');
  await user.click(card.getByRole('button', { name: 'Filtri təmizlə' }));
  expect(await counter()).toBe('30 / 34 qəbz');
});

test('G-5, G-6: the receipt detail uses the sectioned card; the key never shrinks', async () => {
  const { user } = await openTara();
  const card = await journal();
  const row = (await card.findAllByRole('row')).find((item) =>
    item.textContent.startsWith('TA-006'),
  )!;
  await user.click(row);
  const box = await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-006' });
  // The header strip has its own 22px sides (P:6430); the card frame is checked by the round 2 test.
  expect(box.firstElementChild).toHaveClass('px-[22px]');
  // The longest key since satış lost its «Pul qeydi» row (owner Q453 b, BW3a).
  expect(within(box).getByText('Dəyər (kataloq qiyməti ilə)')).toHaveClass('flex-none');
});

test('G-8: the seed has a transfer back: the «Qaytarma» chip and «Qaytarma (bağlararası)»', async () => {
  const { user } = await openTara();
  const card = await journal();
  const row = (await card.findAllByRole('row')).find((item) =>
    item.textContent.startsWith('TA-034'),
  )!;
  expect(within(row).getByText('Qaytarma')).toBeVisible();
  await user.click(row);
  const dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-034' }));
  expect(dialog.getByText('Qaytarma (bağlararası)')).toBeVisible();
});

test('G-9: an income record whose note names a «qaldı» receipt is linked: «Gəlir yazılıb — {GS}»', async () => {
  const template = db.financeEvents.find((event) => event.kind === 'INCOME')!;
  db.financeEvents = [
    ...db.financeEvents,
    {
      ...template,
      id: 'fe-tara',
      docNo: 'GS-777',
      farmId: 'f1',
      note: 'Tara onlarda qaldı — 1 Taxta palet (TA-014)',
    },
  ];
  const { user } = await openTara();
  const card = await journal();
  await user.click(
    (await card.findAllByRole('row')).find((item) => item.textContent.startsWith('TA-014'))!,
  );
  const dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-014' }));
  expect(dialog.getByText('Gəlir yazılıb — GS-777')).toBeVisible();
});

test('G-10: a user sees only the receipts of the farms in their scope', async () => {
  await openTara('yeni@shoomla.az');
  expect(await (await journal()).findByText('Qəbz yoxdur.')).toBeVisible();
  expect(await counter()).toBe('0 / 0 qəbz');
});

test('G-10: the receipt detail refuses a receipt outside the scope', async () => {
  signInAs('yeni@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  await expect(taraApi.receipt('TA-014', 'f1')).rejects.toMatchObject({ status: 403 });
});

test('G-13: a count without its total reads «— (−20)» (P:11587)', async () => {
  db.taraMoves = db.taraMoves.map((move) =>
    move.id === 'TA-011' ? { ...move, totalMilli: undefined } : move,
  );
  await openTara();
  const card = await journal();
  const row = (await card.findAllByRole('row')).find((item) =>
    item.textContent.startsWith('TA-011'),
  )!;
  expect(plain(within(row).getAllByRole('cell')[4]!.textContent)).toBe(
    `— (${String.fromCharCode(0x2212)}20)`,
  );
});

// ---- gate round 2 (closeout) ----

test('G-5, G-21: the sectioned card keeps the card rules: 26px 34px from 960 px, header bottom and footer top 10px (P:37-39, P:56)', async () => {
  const { user } = await openTara();
  const card = await journal();
  await user.click(
    (await card.findAllByRole('row')).find((item) => item.textContent.startsWith('TA-006'))!,
  );
  const box = await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-006' });
  expect(box).toHaveClass('lg:px-[34px]', 'lg:py-[26px]');
  expect(box.firstElementChild).toHaveClass('pb-[10px]');
});

test('G-9 (owner Q453 b, BW3a T-13): the satış receipt TA-006 has its value and no «Pul qeydi» row', async () => {
  const { user } = await openTara();
  const card = await journal();
  await user.click(
    (await card.findAllByRole('row')).find((item) => item.textContent.startsWith('TA-006'))!,
  );
  const dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-006' }));
  expect(await dialog.findByText('Dəyər (kataloq qiyməti ilə)')).toBeVisible();
  expect(dialog.queryByText('Pul qeydi')).toBeNull();
});

test('G-17: a voided money record is no link (P:8209 `finAct`)', async () => {
  // The qaldı receipt TA-014 with its income, the income voided (the satış expense of the seed is gone, owner Q453 b).
  const template = db.financeEvents.find((event) => event.kind === 'INCOME')!;
  db.financeEvents = [
    ...db.financeEvents,
    {
      ...template,
      id: 'fe-tara',
      docNo: 'GS-777',
      farmId: 'f1',
      note: 'Tara onlarda qaldı — 1 Taxta palet (TA-014)',
      status: 'VOID' as const,
    },
  ];
  const { user } = await openTara();
  const card = await journal();
  await user.click(
    (await card.findAllByRole('row')).find((item) => item.textContent.startsWith('TA-014'))!,
  );
  const dialog = within(await screen.findByRole('dialog', { name: 'Tara qəbzi — TA-014' }));
  expect(
    await dialog.findByText(
      'YAZILMAYIB — yuxarıdakı dəyər yalnız məlumatdır (açılan formda imtina edilib; istəsəniz Gəlir → Xidmət/Digər ilə yazın)',
    ),
  ).toBeVisible();
});

test('G-19: a receipt without an orchard side shows in every farm the user may read (P:11578-11579)', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  await openTara();
  const card = await journal();
  const rows = await card.findAllByRole('row');
  expect(rows.some((item) => item.textContent.startsWith('TA-014'))).toBe(true);
});

test('G-20: the journal refuses a farm outside the user scope', async () => {
  signInAs('operator@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  await expect(
    taraApi.moves('f2', { q: '', kind: '', typeId: '', from: '', to: '' }, 1, 30),
  ).rejects.toMatchObject({ status: 403 });
});
