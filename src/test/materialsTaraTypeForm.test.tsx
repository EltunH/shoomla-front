import { act, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { onTestFinished } from 'vitest';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

// S3 B11e2a (audit M-02, AN-90): the tara type form «Yeni tara növü · {farm}» / «Tara növü — redaktə · {farm}»
// (inventory docs/inventory/materials-tara-type-form.md, map wiki/prototype/Materials Tara Modals Logic.md §6,
// P:6332-6382, P:11709-11738). Mock seed on Quba Bağı: Plastik yeşik (3 ₼, receipts), Taxta palet, Bim, the off
// «Köhnə səbət» (no price, no receipt); the farm catalogue holds «Anker»; the registry unit «cüt».
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
// LT (owner 2026-12-20): the tara intro moved into the journal «i»; its title marks the view.
const TARA_JOURNAL = 'Qəbz jurnalı';
const NEW = 'Yeni tara növü · Quba Bağı';
const EDIT = 'Tara növü — redaktə · Quba Bağı';
const DUP = 'Bu adda növ artıq var.';
const NEED_PRICE = 'İlkin qalıq üçün qiymət yazın — amortizasiya bu qiymətdən hesablanır.';

async function openTara(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('heading', { name: TARA_JOURNAL });
  return view;
}
async function openNew(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: 'Tara növü' }));
  const form = within(await screen.findByRole('dialog', { name: NEW }));
  await form.findByRole('combobox', { name: 'Vahid' });
  return form;
}
async function openEdit(user: UserEvent, name: string) {
  await user.click(await screen.findByRole('button', { name: `Redaktə · ${name}` }));
  const form = within(await screen.findByRole('dialog', { name: EDIT }));
  await form.findByRole('combobox', { name: 'Vahid' });
  return form;
}
type Form = Awaited<ReturnType<typeof openNew>>;
const nameBox = (form: Form) => form.getByRole('textbox', { name: /^Ad/ });
const price = (form: Form) => form.getByRole('spinbutton', { name: 'Qiymət (₼/vahid)' });
const life = (form: Form) => form.getByRole('spinbutton', { name: 'Ömür (il)' });
const init = (form: Form) => form.queryByRole('spinbutton', { name: 'İlkin qalıq (say)' });
const save = (form: Form) => form.getByRole('button', { name: 'Yadda saxla' });
async function retype(user: UserEvent, box: HTMLElement, value: string) {
  await user.clear(box);
  if (value) await user.type(box, value);
}
/** The save waits for the backend check of the typed name. */
const settles = (form: Form, enabled: boolean) =>
  waitFor(() => (enabled ? expect(save(form)).toBeEnabled() : expect(save(form)).toBeDisabled()));

test('I-1, I-3, I-7, I-12: «Tara növü» opens the empty new form; typed, Escape and «İmtina» ask (OB6), a reopen is empty', async () => {
  const { user } = await openTara();
  const header = await screen.findByRole('button', { name: 'Tara növü' });
  expect(header).toBeEnabled();
  const form = await openNew(user);
  expect(nameBox(form)).toHaveValue('');
  expect(nameBox(form)).toHaveAttribute('placeholder', 'məs. Bim (böyük yeşik)');
  const unit = form.getByRole('combobox', { name: 'Vahid' });
  expect(unit).toHaveValue('unit-piece');
  expect(
    within(unit)
      .getAllByRole('option')
      .map((o) => o.textContent),
  ).toEqual([
    // One unit catalogue (Q204 a, 3.10-registry.md:18, :73) by id (BW8h4): the five tara units in the prototype's
    // order, then the active user units (P:11714, gate BG5 G-18); a system unit by its short (owner Q346 b).
    'əd',
    'dəst',
    'kq',
    'L',
    'metr',
    'test',
    'QA-Qutu',
    'QA-S Ağac',
    'QA-S Yeşik',
    'cüt',
    '+ Yeni vahid əlavə et…',
  ]);
  expect(price(form)).toHaveValue(null);
  expect(price(form)).toHaveAttribute('placeholder', 'istəyə bağlı');
  expect(life(form)).toHaveValue(5);
  expect(init(form)).toHaveAttribute('placeholder', 'bu bağda indi neçə var');
  expect(form.getByRole('textbox', { name: 'Qeyd' })).toHaveAttribute(
    'placeholder',
    'istəyə bağlı',
  );
  expect(
    form.getByText(
      'Qiymət × say ÷ ömür hər ay bu bağın mayasına düşür (tara amortizasiyası); itki/sayım əskiyi ziyana gedir. İlkin qalıq pul hərəkəti yaratmır. Birdəfəlik sərf (bant, klips, künclük, karton) bura YOX — Materiallar kataloquna yazılır. Dövriyyədə olan (alıcıya gedib-qayıdan) yeşik → Tara; satılan və ya istehlak olunan → İnventar.',
    ),
  ).toBeVisible();
  expect(save(form)).toBeDisabled();
  await user.type(nameBox(form), 'Səbət');
  // OB6 (owner Q717 a): a typed form asks first on Escape and «İmtina».
  await user.keyboard('{Escape}');
  await user.click(await screen.findByRole('button', { name: 'Formaya qayıt' }));
  expect(screen.getByRole('dialog', { name: NEW })).toBeVisible();
  await user.click(form.getByRole('button', { name: 'İmtina' }));
  await user.click(await screen.findByRole('button', { name: 'Bəli, bağla' }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: NEW })).toBeNull());
  const again = await openNew(user);
  expect(nameBox(again)).toHaveValue('');
});

test('I-4, I-5: name ≥ 2; a folded duplicate of the farm list (also an off type) blocks; another farm does not', async () => {
  const { user } = await openTara();
  const form = await openNew(user);
  await user.type(nameBox(form), 'a');
  await settles(form, false);
  expect(form.queryByText(DUP)).toBeNull();
  await retype(user, nameBox(form), ' a ');
  await settles(form, false);
  await retype(user, nameBox(form), 'ab');
  await settles(form, true);
  for (const name of ['BİM', 'Bım', 'B-i-m', 'plastik yesik', 'köhnə SƏBƏT']) {
    await retype(user, nameBox(form), name);
    expect(await form.findByText(DUP)).toBeVisible();
    await settles(form, false);
  }
  await retype(user, nameBox(form), 'Bim 2');
  await waitFor(() => expect(form.queryByText(DUP)).toBeNull());
  await settles(form, true);
});

test('I-6 (owner Q252 a): a catalogue material with a shared root is a warning only; the duplicate hides it', async () => {
  const { user } = await openTara();
  const form = await openNew(user);
  await user.type(nameBox(form), 'Anker qutusu');
  expect(
    await form.findByText(
      '«Anker» İnventar materialı kimi artıq var. Eyni əşyadırsa, iki yerdə dəyərləndiriləcək (Anbar + Tara).',
    ),
  ).toBeVisible();
  // No reason field: the backend takes no `similarReason` (Q252 a, recheck M8).
  expect(form.queryByRole('textbox', { name: /^«Anker» İnventar materialı/ })).toBeNull();
  await settles(form, true);
  // «Plastik» and «yeni» are stop words; the store chemicals and seedlings are not compared.
  for (const name of ['Plastik qutu', 'Taxta yeşik', 'Topaz qabı', 'Alma səbəti']) {
    await retype(user, nameBox(form), name);
    await settles(form, true);
    expect(form.queryByText(/İnventar materialı kimi artıq var/)).toBeNull();
  }
});

test('I-7: «+ Yeni vahid…» shows the name input and its hint; empty blocks; the typed name survives a switch', async () => {
  const { user } = await openTara();
  const form = await openNew(user);
  await user.type(nameBox(form), 'Qutu');
  await settles(form, true);
  const unit = form.getByRole('combobox', { name: 'Vahid' });
  await user.selectOptions(unit, '+ Yeni vahid əlavə et…');
  const fresh = form.getByRole('textbox', { name: 'Yeni vahid' });
  expect(fresh).toHaveAttribute('placeholder', 'yeni vahid adı');
  expect(form.getByText('Reyestr → Vahidlər kataloquna yazılacaq')).toBeVisible();
  expect(save(form)).toBeDisabled();
  await user.type(fresh, ' ');
  expect(save(form)).toBeDisabled();
  await user.type(fresh, 'qutu');
  expect(save(form)).toBeEnabled();
  await user.selectOptions(unit, 'dəst');
  expect(form.queryByRole('textbox', { name: 'Yeni vahid' })).toBeNull();
  await user.selectOptions(unit, '+ Yeni vahid əlavə et…');
  expect(form.getByRole('textbox', { name: 'Yeni vahid' })).toHaveValue(' qutu');
});

test('I-8, I-10, I-11: an opening stock needs a price; a negative one blocks without a message', async () => {
  const { user } = await openTara();
  const form = await openNew(user);
  await user.type(nameBox(form), 'Səbət');
  await settles(form, true);
  await user.type(init(form)!, '5');
  expect(form.getByText(NEED_PRICE)).toBeVisible();
  expect(save(form)).toBeDisabled();
  for (const value of ['0', '-2']) {
    await retype(user, price(form), value);
    expect(form.getByText(NEED_PRICE)).toBeVisible();
    expect(save(form)).toBeDisabled();
  }
  await retype(user, price(form), '2');
  expect(form.queryByText(NEED_PRICE)).toBeNull();
  expect(save(form)).toBeEnabled();
  await retype(user, init(form)!, '1.5');
  await retype(user, price(form), '');
  expect(form.getByText(NEED_PRICE)).toBeVisible();
  await retype(user, init(form)!, '-3');
  expect(form.queryByText(NEED_PRICE)).toBeNull();
  expect(save(form)).toBeDisabled();
  await retype(user, init(form)!, '0');
  expect(save(form)).toBeEnabled();
});

test('I-9, I-13: save new — trimmed fields, life 0 → 5, new unit to the registry, the opening count receipt; a double click writes one', async () => {
  const { user } = await openTara();
  const form = await openNew(user);
  await user.type(nameBox(form), ' Yeni yeşik ');
  await user.selectOptions(form.getByRole('combobox', { name: 'Vahid' }), '+ Yeni vahid əlavə et…');
  await user.type(form.getByRole('textbox', { name: 'Yeni vahid' }), ' qutu ');
  await user.type(price(form), '2');
  await retype(user, life(form), '0');
  await user.type(init(form)!, '5');
  await user.type(form.getByRole('textbox', { name: 'Qeyd' }), ' test qeyd ');
  await settles(form, true);
  const before = db.taraTypes.length;
  await user.dblClick(save(form));
  expect(await screen.findByText('Yeni yeşik əlavə olundu')).toBeVisible();
  expect(screen.queryByRole('dialog', { name: NEW })).toBeNull();
  expect(db.taraTypes).toHaveLength(before + 1);
  const created = db.taraTypes.at(-1)!;
  expect(created).toMatchObject({
    farmId: 'f1',
    name: 'Yeni yeşik',
    unit: 'qutu',
    price: 200,
    note: 'test qeyd',
    lifeYears: 5,
    active: true,
  });
  // The new unit is a «Vahidlər» row (Q204 a: one catalogue; the tara form names it only, the short = the name).
  expect(db.units.find((item) => item.name === 'qutu')).toMatchObject({
    shortName: 'qutu',
    active: true,
  });
  const opening = db.taraMoves.filter((move) => move.typeId === created.id);
  expect(opening).toHaveLength(1);
  expect(opening[0]).toMatchObject({
    kind: 'sayim',
    qtyMilli: 5000,
    totalMilli: 5000,
    from: 'f:f1',
    to: null,
    note: 'İlkin qalıq',
  });
  expect(await screen.findByRole('button', { name: 'Redaktə · Yeni yeşik' })).toBeVisible();
});

test('I-7 (owner Q95 a): a new unit equal to a listed one except for case takes the listed unit', async () => {
  const { user } = await openTara();
  const form = await openNew(user);
  await user.type(nameBox(form), 'Cüt səbət');
  await user.selectOptions(form.getByRole('combobox', { name: 'Vahid' }), '+ Yeni vahid əlavə et…');
  await user.type(form.getByRole('textbox', { name: 'Yeni vahid' }), 'CÜT');
  await settles(form, true);
  const units = db.units.length;
  await user.click(save(form));
  expect(await screen.findByText('Cüt səbət əlavə olundu')).toBeVisible();
  expect(db.taraTypes.at(-1)).toMatchObject({ name: 'Cüt səbət', unit: 'cüt', price: null });
  expect(db.units).toHaveLength(units);
  // No opening stock, no receipt.
  expect(db.taraMoves.some((move) => move.typeId === db.taraTypes.at(-1)!.id)).toBe(false);
});

// Gate BG5 G-18 (bw8h-materials-tara.md §15 F-18): «Vahid» lists the five tara units in the prototype's order, then the
// user's own registry units (P:11714 `['ədəd','dəst','kq','litr','metr', ...regUnitNames]`), never ha / t / ₼ / cərgə.
test('F-18: «Vahid» lists ədəd, dəst, kq, litr, metr, then the user units and «+ Yeni vahid»', async () => {
  const { user } = await openTara();
  const form = await openNew(user);
  const options = within(form.getByRole('combobox', { name: 'Vahid' }))
    .getAllByRole('option')
    .map((option) => option.textContent);
  const short = (key: 'PIECE' | 'SET' | 'KILOGRAM' | 'LITRE' | 'METRE') =>
    t(`registry.system.units.${key}.short`);
  expect(options).toEqual([
    short('PIECE'),
    short('SET'),
    short('KILOGRAM'),
    short('LITRE'),
    short('METRE'),
    'test',
    'QA-Qutu',
    'QA-S Ağac',
    'QA-S Yeşik',
    'cüt',
    t('materials.tara.typeForm.unitNew'),
  ]);
});

test('F-18: an edited type measured in a unit outside the list keeps its own unit', async () => {
  const ton = db.units.find((unit) => unit.systemKey === 'TON')!;
  db.taraTypes = db.taraTypes.map((type) =>
    type.name === 'Taxta palet' && type.farmId === 'f1' ? { ...type, unit: 't' } : type,
  );
  const { user } = await openTara();
  const form = await openEdit(user, 'Taxta palet');
  const unit = form.getByRole('combobox', { name: 'Vahid' });
  expect(unit).toHaveValue(ton.id);
});

test('I-2, I-5, I-6, I-10, I-14: edit Plastik yeşik — current values, no opening stock, own name allowed, no similar check', async () => {
  const { user } = await openTara();
  const form = await openEdit(user, 'Plastik yeşik');
  expect(nameBox(form)).toHaveValue('Plastik yeşik');
  expect(form.getByRole('combobox', { name: 'Vahid' })).toHaveValue('unit-piece');
  expect(price(form)).toHaveValue(3);
  expect(life(form)).toHaveValue(5);
  expect(init(form)).toBeNull();
  await settles(form, true);
  await retype(user, nameBox(form), 'plastik yeşik');
  await settles(form, true);
  expect(form.queryByText(DUP)).toBeNull();
  await retype(user, nameBox(form), 'Bim');
  expect(await form.findByText(DUP)).toBeVisible();
  await retype(user, nameBox(form), 'Anker qutusu');
  await settles(form, true);
  expect(form.queryByText(/İnventar materialı kimi artıq var/)).toBeNull();
  await retype(user, nameBox(form), 'Plastik yeşik');
  await retype(user, price(form), '4');
  await settles(form, true);
  await user.click(save(form));
  expect(await screen.findByText('Plastik yeşik yeniləndi')).toBeVisible();
  expect(db.taraTypes.find((type) => type.id === 'tt-f1-box')).toMatchObject({
    name: 'Plastik yeşik',
    price: 400,
    active: true,
    farmId: 'f1',
  });
});

test('I-10, I-14: edit of a type without receipts takes an opening stock; a save with no change still saves', async () => {
  // An opening stock needs an active type on the backend (BE tara-type.service.ts update(), 3.7.5-tara-inactive).
  db.taraTypes = db.taraTypes.map((type) =>
    type.id === 'tt-f1-basket' ? { ...type, active: true } : type,
  );
  const { user } = await openTara();
  const form = await openEdit(user, 'Köhnə səbət');
  expect(price(form)).toHaveValue(null);
  await user.type(init(form)!, '4');
  expect(form.getByText(NEED_PRICE)).toBeVisible();
  await user.type(price(form), '3');
  await settles(form, true);
  await user.click(save(form));
  expect(await screen.findByText('Köhnə səbət yeniləndi')).toBeVisible();
  expect(db.taraTypes.find((type) => type.id === 'tt-f1-basket')).toMatchObject({
    price: 300,
    active: true,
  });
  expect(db.taraMoves.filter((move) => move.typeId === 'tt-f1-basket')).toMatchObject([
    { kind: 'sayim', qtyMilli: 4000, totalMilli: 4000, note: 'İlkin qalıq' },
  ]);
  // Its receipt now hides the opening stock.
  const again = await openEdit(user, 'Köhnə səbət');
  expect(init(again)).toBeNull();
  await settles(again, true);
  await user.click(save(again));
  expect(await screen.findByText('Köhnə səbət yeniləndi')).toBeVisible();
});

test('I-13: a failed save keeps the form open and gives the button back', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/tara-types`, () =>
      HttpResponse.json({ code: 'INTERNAL', message: 'x' }, { status: 500 }),
    ),
  );
  const { user } = await openTara();
  const form = await openNew(user);
  await user.type(nameBox(form), 'Səbət');
  await settles(form, true);
  await user.click(save(form));
  expect(await screen.findByRole('alert')).toBeVisible();
  expect(screen.getByRole('dialog', { name: NEW })).toBeVisible();
  await settles(form, true);
});

test('I-1: «Bütün bağlar» asks for one farm on the header button', async () => {
  const { user } = await openTara();
  act(() => useFarmScopeStore.getState().select(ALL_FARMS));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Sayım' })).toBeNull());
  await user.click(screen.getByRole('button', { name: 'Tara növü' }));
  expect(await screen.findByText(t('materials.tara.needFarm'))).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('I-2: «Bütün bağlar» asks for one farm on the row pencil', async () => {
  const { user } = await openTara();
  act(() => useFarmScopeStore.getState().select(ALL_FARMS));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Sayım' })).toBeNull());
  const pencils = await screen.findAllByRole('button', { name: /^Redaktə · / });
  await user.click(pencils[0]!);
  expect(await screen.findByText(t('materials.tara.needFarm'))).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('I-1, I-2: Menecer writes types', async () => {
  await openTara('menecer@shoomla.az');
  expect(await screen.findByRole('button', { name: 'Tara növü' })).toBeVisible();
  expect(await screen.findByRole('button', { name: 'Redaktə · Plastik yeşik' })).toBeVisible();
});

test('I-1, I-2: Mühasib sees neither the button nor the pencil', async () => {
  await openTara('muhasib@shoomla.az');
  await screen.findByRole('button', { name: 'Plastik yeşik' });
  expect(screen.queryByRole('button', { name: 'Tara növü' })).toBeNull();
  expect(screen.queryByRole('button', { name: /^Redaktə · / })).toBeNull();
});

test('I-3: the farm name in the title follows the active farm', async () => {
  const { user } = await openTara();
  act(() => useFarmScopeStore.getState().select('f2'));
  await waitFor(() => expect(screen.getByText(/· Şamaxı Bağı/)).toBeVisible());
  await user.click(screen.getByRole('button', { name: 'Tara növü' }));
  const form = within(await screen.findByRole('dialog', { name: 'Yeni tara növü · Şamaxı Bağı' }));
  // Şamaxı's own list: «Bim» exists there too, «Köhnə səbət» does not.
  await user.type(nameBox(form), 'Köhnə səbət');
  await settles(form, true);
  expect(plain(form.queryByText(DUP)?.textContent)).toBe('');
});

/** The pointer the page sees (owner Q96 b): `(pointer: fine)` is a mouse or trackpad, anything else touch. */
function withPointer(fine: boolean) {
  const media = window.matchMedia;
  window.matchMedia = (query: string) =>
    ({ matches: fine && query === '(pointer: fine)', media: query }) as MediaQueryList;
  onTestFinished(() => {
    window.matchMedia = media;
  });
}

test('I-3 (gate G-3), Q96 b B-1, B-4: with a mouse the form opens with the focus in «Ad», new and edit', async () => {
  withPointer(true);
  const { user } = await openTara();
  const form = await openNew(user);
  await waitFor(() => expect(nameBox(form)).toHaveFocus());
  await user.click(form.getByRole('button', { name: 'İmtina' }));
  const edit = await openEdit(user, 'Bim');
  await waitFor(() => expect(nameBox(edit)).toHaveFocus());
});

test('Q96 b B-2, B-3: on a touch screen no field takes the focus, new and edit', async () => {
  withPointer(false);
  const { user } = await openTara();
  const form = await openNew(user);
  // The field mounts once the checks answer; a mouse would focus it at that moment.
  await waitFor(() => expect(nameBox(form)).toBeInTheDocument());
  expect(nameBox(form)).not.toHaveFocus();
  expect(document.activeElement?.tagName).not.toBe('INPUT');
  await user.click(form.getByRole('button', { name: 'İmtina' }));
  const edit = await openEdit(user, 'Bim');
  await waitFor(() => expect(nameBox(edit)).toHaveValue('Bim'));
  expect(nameBox(edit)).not.toHaveFocus();
  expect(document.activeElement?.tagName).not.toBe('INPUT');
});

test('Q96 b B-5 (gate fw19 G-1): on a touch screen a second open (checks cached) focuses no field either', async () => {
  withPointer(false);
  const { user } = await openTara();
  await user.click((await openNew(user)).getByRole('button', { name: 'İmtina' }));
  const again = await openNew(user);
  expect(nameBox(again)).not.toHaveFocus();
  expect(document.activeElement).toBe(screen.getByRole('dialog', { name: NEW }));
  await user.click(again.getByRole('button', { name: 'İmtina' }));
  await user.click((await openEdit(user, 'Bim')).getByRole('button', { name: 'İmtina' }));
  const edit = await openEdit(user, 'Bim');
  expect(nameBox(edit)).not.toHaveFocus();
  expect(document.activeElement).toBe(screen.getByRole('dialog', { name: EDIT }));
});
