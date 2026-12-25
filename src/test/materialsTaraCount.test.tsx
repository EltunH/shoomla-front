import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import i18n from 'i18next';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { taraCalc } from '@/mocks/tara';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';
import { BASE_TERMS } from './terms';

// S3 B11e1 (audit M-02, AN-90): «Tara sayımı», the type delete and «Say balansı köhnə qaldı» (inventory
// docs/inventory/materials-tara-count.md, map wiki/prototype/Materials Tara Modals Logic.md §5, §7, §8). Mock seed
// on Quba Bağı: Plastik yeşik first active type; the void tests tie SR-001 to the alış receipt TA-001.
const t = i18n.t.bind(i18n);
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
// LT (owner 2026-12-20): the tara intro moved into the journal «i»; its title marks the view.
const TARA_JOURNAL = 'Qəbz jurnalı';
const COUNT = 'Tara sayımı';
const have = (loc: string, typeId: string) =>
  taraCalc(db.taraMoves, db.taraTypes).balanceOf(loc as never, typeId) / 1000;

async function openTara(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  await view.user.click(screen.getByRole('button', { name: 'Tara' }));
  await screen.findByRole('heading', { name: TARA_JOURNAL });
  return view;
}
async function openCount(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: 'Sayım' }));
  const dialog = within(await screen.findByRole('dialog', { name: COUNT }));
  await dialog.findByTestId('tara-count-system');
  return dialog;
}
type Form = Awaited<ReturnType<typeof openCount>>;
const total = (form: Form) => form.getByRole('spinbutton', { name: /^İndi neçə var/ });
const diff = (form: Form) => plain(form.getByTestId('tara-count-diff').textContent);
const system = (form: Form) => plain(form.getByTestId('tara-count-system').textContent);
const save = (form: Form) => form.getByRole('button', { name: 'Yadda saxla' });
async function setTotal(user: UserEvent, form: Form, value: string) {
  await user.clear(total(form));
  if (value) await user.type(total(form), value);
}

test('I-1, I-2, I-3, I-5 .. I-10: the count opens on the active farm; figures, difference states, reason, save gate', async () => {
  const { user } = await openTara();
  const form = await openCount(user);
  expect(form.getByText('Cari cəmi yazın — fərqi sistem tapır («cəm yaz» prinsipi)')).toBeVisible();
  const place = form.getByRole('combobox', { name: 'Yer' });
  const options = within(place).getAllByRole('option');
  expect(options.slice(0, 2).map((o) => o.textContent)).toEqual(['Quba Bağı', 'Şamaxı Bağı']);
  // The farms, then the parties: no separator (P:11465-11467, gate G-2).
  expect(options.filter((o) => (o as HTMLOptionElement).disabled)).toHaveLength(0);
  expect(options.slice(2).map((o) => o.textContent)).toContain('Bakı Marketləri ASC');
  expect(place).toHaveValue('f:f1');
  expect(form.getByRole('combobox', { name: 'Tara növü' })).toHaveValue('tt-f1-box');
  const box = have('f:f1', 'tt-f1-box');
  expect(system(form)).toBe(`${String(box)} əd`);
  expect(total(form)).toHaveAttribute('placeholder', 'cari cəm');
  expect(diff(form)).toBe('Faktı yazın — fərqi sistem tapacaq');
  expect(save(form)).toBeDisabled();
  await setTotal(user, form, String(box));
  await waitFor(() => expect(diff(form)).toBe('Fərq yoxdur ✓'));
  expect(form.queryByRole('textbox', { name: /^Fərqin səbəbi/ })).toBeNull();
  expect(save(form)).toBeEnabled();
  await setTotal(user, form, String(box - 3));
  await waitFor(() => expect(diff(form)).toBe('Fərq: -3 əd — ƏSKİK ziyan jurnalına düşəcək'));
  const reason = form.getByRole('textbox', { name: /^Fərqin səbəbi/ });
  expect(reason).toHaveAttribute('placeholder', 'məs. sınıb, Qubada qalıb sayılmamışdı…');
  expect(save(form)).toBeDisabled();
  await user.type(reason, 'ab');
  expect(save(form)).toBeDisabled();
  await user.type(reason, 'c');
  expect(save(form)).toBeEnabled();
  await setTotal(user, form, String(box + 2));
  await waitFor(() => expect(diff(form)).toBe('Fərq: +2 əd — ARTIQ balansa əlavə olunacaq'));
  await setTotal(user, form, '-1');
  await waitFor(() =>
    expect(diff(form)).toBe(`Fərq: -${String(box)} əd — ƏSKİK ziyan jurnalına düşəcək`),
  );
  await setTotal(user, form, '1.5');
  await waitFor(() =>
    expect(diff(form)).toBe(`Fərq: -${String(box - 1.5)} əd — ƏSKİK ziyan jurnalına düşəcək`),
  );
  expect(
    form.getByText(
      'Sayım pula toxunmur — yalnız balansı düzəldir (sayım qəbzi yaranır). ƏSKİK avtomatik Ziyan jurnalına düşür (dəyəri kataloq qiymətindən).',
    ),
  ).toBeVisible();
});

test('I-3, I-4: a party counts the active farm types; another farm takes its same-name type (owner Q89 a)', async () => {
  const { user } = await openTara();
  const form = await openCount(user);
  const place = form.getByRole('combobox', { name: 'Yer' });
  // A party place by its id (BW8h6).
  await user.selectOptions(place, 'p:pty-c-01');
  await waitFor(() =>
    expect(system(form)).toBe(`${String(have('p:Bakı Marketləri ASC', 'tt-f1-box'))} əd`),
  );
  expect(form.getByRole('combobox', { name: 'Tara növü' })).toHaveValue('tt-f1-box');
  await user.selectOptions(form.getByRole('combobox', { name: 'Tara növü' }), 'tt-f1-bim');
  await user.selectOptions(place, 'f:f2');
  await waitFor(() =>
    expect(form.getByRole('combobox', { name: 'Tara növü' })).toHaveValue('tt-f2-bim'),
  );
  await waitFor(() => expect(system(form)).toBe(`${String(have('f:f2', 'tt-f2-bim'))} əd`));
});

test('Q762 a: another farm without that type name leaves «Tara növü» empty; the count stays, no figure until a pick', async () => {
  db.taraTypes = db.taraTypes.map((type) =>
    type.id === 'tt-f2-box' ? { ...type, name: 'Şamaxı yeşiyi' } : type,
  );
  const { user } = await openTara();
  const form = await openCount(user);
  await setTotal(user, form, '47');
  await user.selectOptions(form.getByRole('combobox', { name: 'Yer' }), 'f:f2');
  const type = form.getByRole('combobox', { name: 'Tara növü' });
  expect(await form.findByText('Tara növü seçin')).toBeVisible();
  expect(type).toHaveValue('');
  expect(total(form)).toHaveValue(47);
  expect(system(form)).toBe('—');
  expect(diff(form)).toBe('—');
  expect(form.queryByRole('textbox', { name: /^Fərqin səbəbi/ })).toBeNull();
  expect(save(form)).toBeDisabled();
  await user.selectOptions(type, 'tt-f2-box');
  await waitFor(() => expect(system(form)).toBe(`${String(have('f:f2', 'tt-f2-box'))} əd`));
  expect(form.queryByText('Tara növü seçin')).toBeNull();
  await user.type(await form.findByRole('textbox', { name: /^Fərqin səbəbi/ }), 'sayıldı');
  await waitFor(() => expect(save(form)).toBeEnabled());
});

test('I-7, I-8: a new figure keeps the last difference and the reason while its preview loads (gate G-3)', async () => {
  const { user } = await openTara();
  const form = await openCount(user);
  const box = have('f:f1', 'tt-f1-box');
  await setTotal(user, form, String(box - 3));
  await waitFor(() => expect(diff(form)).toBe('Fərq: -3 əd — ƏSKİK ziyan jurnalına düşəcək'));
  await user.type(form.getByRole('textbox', { name: /^Fərqin səbəbi/ }), 'sınıb');
  fireEvent.change(total(form), { target: { value: String(box - 2) } });
  expect(diff(form)).toBe('Fərq: -3 əd — ƏSKİK ziyan jurnalına düşəcək');
  expect(form.getByRole('textbox', { name: /^Fərqin səbəbi/ })).toHaveValue('sınıb');
  expect(save(form)).toBeDisabled();
  await waitFor(() => expect(diff(form)).toBe('Fərq: -2 əd — ƏSKİK ziyan jurnalına düşəcək'));
  expect(save(form)).toBeEnabled();
});

test('I-11: no difference: error toast «Fərq yoxdur — qəbz yazılmadı.», closed, nothing written', async () => {
  const { user } = await openTara();
  const form = await openCount(user);
  await setTotal(user, form, String(have('f:f1', 'tt-f1-box')));
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  // The prototype's «!» toast is its error kind (P:7538 `_toastKind`, gate G-1).
  expect(await screen.findByRole('alert')).toHaveTextContent('Fərq yoxdur — qəbz yazılmadı.');
  expect(screen.queryByRole('dialog', { name: COUNT })).toBeNull();
  expect(db.taraMoves).toHaveLength(34);
});

test('I-12, I-13: a shortfall writes the count receipt and a Ziyan row in one request; a surplus no Ziyan row', async () => {
  const { user } = await openTara();
  let posts = 0;
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname.endsWith('/tara-moves/counts'))
      posts += 1;
  });
  let form = await openCount(user);
  const box = have('f:f1', 'tt-f1-box');
  await setTotal(user, form, String(box - 2));
  await user.type(await form.findByRole('textbox', { name: /^Fərqin səbəbi/ }), 'sınıb');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.dblClick(save(form));
  expect(await screen.findByText('Sayım yazıldı — fərq -2 · ziyana düşdü')).toBeVisible();
  expect(posts).toBe(1);
  expect(db.taraMoves.find((move) => move.id === 'TA-035')).toMatchObject({
    kind: 'sayim',
    typeId: 'tt-f1-box',
    qtyMilli: -2000,
    from: 'f:f1',
    note: 'sınıb',
  });
  expect(db.writeOffs.some((row) => row.id === 'zy-TA-035')).toBe(true);
  expect(await screen.findByText('TA-035')).toBeVisible();
  form = await openCount(user);
  await setTotal(user, form, String(box + 1));
  await user.type(await form.findByRole('textbox', { name: /^Fərqin səbəbi/ }), 'tapıldı');
  await waitFor(() => expect(save(form)).toBeEnabled());
  await user.click(save(form));
  expect(await screen.findByText('Sayım yazıldı — fərq +3')).toBeVisible();
  expect(db.writeOffs.some((row) => row.id === 'zy-TA-036')).toBe(false);
});

test('I-1: «Sayım» for Menecer, not for Mühasib (no tara write)', async () => {
  await openTara('menecer@shoomla.az');
  expect(await screen.findByRole('button', { name: 'Sayım' })).toBeVisible();
});

test('I-1: no «Sayım» for Mühasib', async () => {
  await openTara('muhasib@shoomla.az');
  expect(screen.queryByRole('button', { name: 'Sayım' })).toBeNull();
});

test('I-1: no «Sayım» in «Bütün bağlar» (OQ-2 c)', async () => {
  await openTara();
  expect(await screen.findByRole('button', { name: 'Sayım' })).toBeVisible();
  act(() => useFarmScopeStore.getState().select(ALL_FARMS));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Sayım' })).toBeNull());
});

test('I-14, I-15, I-16: delete — a type with receipts is refused, one without asks, «Sil» removes it', async () => {
  const { user } = await openTara();
  await user.click(
    await screen.findByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Plastik yeşik' }),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Bu növdə qəbzlər var — silinmir; deaktiv edin.',
  );
  expect(screen.queryByRole('dialog')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Köhnə səbət' }));
  const card = within(await screen.findByRole('dialog', { name: '«Köhnə səbət» silinsin?' }));
  expect(
    card.getByText(
      'Bu növdə heç bir qəbz yoxdur — silinə bilər. Qəbzli növlər silinmir, deaktiv edilir.',
    ),
  ).toBeVisible();
  // The backend's reason (3+, owner Q547 a, BW8h4); typed, Escape asks first (OB6, owner Q717 a).
  await user.type(card.getByRole('textbox', { name: /^Silmə səbəbi/ }), 'səhv yaradılıb');
  await user.keyboard('{Escape}');
  await user.click(await screen.findByRole('button', { name: 'Formaya qayıt' }));
  expect(screen.getByRole('dialog', { name: '«Köhnə səbət» silinsin?' })).toBeVisible();
  await user.dblClick(card.getByRole('button', { name: 'Sil' }));
  expect(await screen.findByText('Köhnə səbət silindi')).toBeVisible();
  expect(db.taraTypes.some((type) => type.id === 'tt-f1-basket')).toBe(false);
  await waitFor(() =>
    expect(
      screen.queryByRole('button', { name: 'Sil (yalnız qəbzsiz növ) · Köhnə səbət' }),
    ).toBeNull(),
  );
});

async function voidRecord(user: UserEvent, docNo: string) {
  await user.click(
    await screen.findByRole('button', { name: t('finance.expenses.voidOf', { docNo }) }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: t('finance.voidPayment.title') }),
  );
  await user.type(
    dialog.getByRole('textbox', { name: t('finance.voidPayment.reasonLabel') }),
    'səhv',
  );
  await user.click(dialog.getByRole('button', { name: t('finance.voidPayment.confirm') }));
}
/**
 * A record tied to a tara receipt: the alış Sərmayə names its receipt (`handlers/tara.ts`, «Tara alışı — … (TA-NNN)»).
 * Since BW3a no Məsrəf is tied to one (owner Q453 b): SR-001 becomes the record of the alış TA-001 here, under the
 * receipt's number as the backend writes it (tara-purchase.service.ts:139-143, one `docNo` for both).
 */
function tieSr001() {
  db.financeEvents = db.financeEvents.map((event) =>
    event.docNo === 'SR-001'
      ? { ...event, docNo: 'TA-001', note: 'Tara alışı — 100 ədəd (TA-001)' }
      : event,
  );
}
const STALE =
  'TA-001 pul qeydi TA-001 tara qəbzinə bağlı idi. Ləğv yalnız PULU geri götürdü — say balansı dəyişmədi (iki ayrı sənəd). Alış özü səhv idisə, sayımla balansı da düzəldin.';

test('I-17, I-18: voiding the money record of TA-001 shows «Say balansı köhnə qaldı»; «Sayıma keç» opens the count', async () => {
  tieSr001();
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=capex`);
  await voidRecord(user, 'TA-001');
  const stale = within(await screen.findByRole('dialog', { name: 'Say balansı köhnə qaldı' }));
  expect(stale.getByText(STALE)).toBeVisible();
  await user.click(stale.getByRole('button', { name: 'Sayıma keç' }));
  expect(await screen.findByRole('dialog', { name: COUNT })).toBeVisible();
  // The count dialog is modal: the tara view behind it is aria-hidden.
  expect(await screen.findByRole('heading', { name: TARA_JOURNAL, hidden: true })).toBeVisible();
});

test('I-17: «Aydındır» closes it; a void of a record without a receipt shows nothing', async () => {
  tieSr001();
  signInAs('sahib@shoomla.az');
  const { user, router } = renderApp(`${MODULE_PATHS.finance}?tab=opex`);
  await voidRecord(user, 'MS-001');
  expect(await screen.findByText(t('finance.voidExpense.done', { docNo: 'MS-001' }))).toBeVisible();
  expect(screen.queryByRole('dialog', { name: 'Say balansı köhnə qaldı' })).toBeNull();
  await act(() => router.navigate(`${MODULE_PATHS.finance}?tab=capex`));
  await voidRecord(user, 'TA-001');
  expect(await screen.findByText(t('finance.voidExpense.done', { docNo: 'TA-001' }))).toBeVisible();
  const stale = within(await screen.findByRole('dialog', { name: 'Say balansı köhnə qaldı' }));
  await user.click(stale.getByRole('button', { name: 'Aydındır' }));
  expect(screen.queryByRole('dialog', { name: 'Say balansı köhnə qaldı' })).toBeNull();
});

test('I-14: in «Bütün bağlar» the trash asks for one farm first', async () => {
  const { user } = await openTara();
  act(() => useFarmScopeStore.getState().select(ALL_FARMS));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Sayım' })).toBeNull());
  const trash = await screen.findAllByRole('button', { name: /^Sil \(yalnız qəbzsiz növ\)/ });
  await user.click(trash[0]!);
  expect(await screen.findByText(t('materials.tara.needFarm'))).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
});

// The finance void that writes the «Sayıma keç» entry is a one-orchard write since BW7 (OQ-2 c); the entry still reaches
// Materiallar under «Bütün bağlar» through the history (Back / Forward after a farm switch).
test('I-18: the «Sayıma keç» entry in «Bütün bağlar» asks for a farm outside the render (gate G-4)', async () => {
  const errors: string[] = [];
  const spy = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    errors.push(args.map(String).join(' '));
  });
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.getState().select(ALL_FARMS);
  const { router } = renderApp(`${MODULE_PATHS.finance}?tab=capex`);
  await screen.findByRole('button', { name: t('finance.export') });
  await act(() => router.navigate(MODULE_PATHS.materials, { state: { taraCount: true } }));
  expect(await screen.findByRole('alert')).toHaveTextContent(t('materials.tara.needFarm'));
  expect(screen.queryByRole('dialog', { name: COUNT })).toBeNull();
  spy.mockRestore();
  expect(errors.filter((line) => line.includes('while rendering a different component'))).toEqual(
    [],
  );
});

test('I-1: the «no type» toast shows once; a language switch does not repeat it (gate R2-1)', async () => {
  const { user } = await openTara('yeni@shoomla.az');
  await user.click(await screen.findByRole('button', { name: 'Sayım' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(t('materials.tara.move.noType'));
  const english = i18n.t('materials.tara.move.noType', { lng: 'en' });
  try {
    await act(async () => {
      await i18n.changeLanguage('en');
    });
    expect(screen.queryByText(english)).toBeNull();
  } finally {
    await act(async () => {
      await i18n.changeLanguage('az');
    });
  }
});

test('I-3, I-5, I-7: a «Yer» change with a figure typed shows no stale system figure and keeps the reason (gate R2-2)', async () => {
  const { user } = await openTara();
  const form = await openCount(user);
  const box = have('f:f1', 'tt-f1-box');
  await setTotal(user, form, String(box - 3));
  await waitFor(() => expect(diff(form)).toBe('Fərq: -3 əd — ƏSKİK ziyan jurnalına düşəcək'));
  await user.type(form.getByRole('textbox', { name: /^Fərqin səbəbi/ }), 'sınıb');
  fireEvent.change(form.getByRole('combobox', { name: 'Yer' }), {
    // A party place by its id (BW8h6).
    target: { value: 'p:pty-c-01' },
  });
  expect(system(form)).toBe('…');
  expect(diff(form)).toBe('…');
  expect(form.getByRole('textbox', { name: /^Fərqin səbəbi/ })).toHaveValue('sınıb');
  expect(save(form)).toBeDisabled();
  const party = have('p:Bakı Marketləri ASC', 'tt-f1-box');
  await waitFor(() => expect(system(form)).toBe(`${String(party)} əd`));
  expect(diff(form)).not.toBe('…');
});
