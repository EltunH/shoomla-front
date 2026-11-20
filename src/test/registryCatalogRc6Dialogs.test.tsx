// S3 RC6 (inventory docs/inventory/drafts/registry-catalog-materials-rc6.md): «Yeni material» / «Redaktə — material»:
// the fields per category, the number checks, the tara-like name warning, duplicates, «+ Yeni vahid», the rename clash,
// the category change that clears values, the busy save and a failed request. Built on the «Tövsiyəm» line of the open
// owner questions: Q252 a (the backend answers the tara match), Q253 a (one decimal mark, no minus, the backend refuses
// the rest per field), Q255 a (a duplicate toasts in both spellings), Q257 a (a confirm names the values a category
// change clears), Q204 (the form's units + the active user units, as RC5), Q247 a (a refused material writes no unit),
// Q208 a (the rename clash), Q279 (crop options: the orchard's products).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http, HttpResponse } from 'msw';
import { db } from '@/mocks/db';
import { MATERIALS } from '@/mocks/materials';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests, slowDoubleClick } from './requests';
import { server } from './server';

const t = i18n.t.bind(i18n);
const materialsPath = ROUTES.registryTab('materials');
const POST_PATH = /\/v1\/materials\/catalog$/;
const NUMBER_ERROR = (label: string, raw: string) =>
  `«${label}» sahəsində rəqəm anlaşılmadı və ya mənfidir: «${raw}». Düzəldin və ya boş buraxın.`;
const TARA_TEXT =
  '«Plastik yeşik» tara növü kimi artıq var. Eyni əşyadırsa, iki yerdə dəyərləndiriləcək (Tara + Anbar). Dövriyyədə olan yeşik → Tara; satılan və ya istehlak olunan → İnventar. Davam etmək üçün səbəb yazın.';

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;
const material = (farmId: string, name: string) =>
  MATERIALS.find((item) => item.farmId === farmId && item.name === name);
const optionsOf = (select: HTMLSelectElement) => [...select.options].map((option) => option.text);

async function openMaterials() {
  signInAs('sahib@shoomla.az');
  const rendered = renderApp(materialsPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Anker')).toBeTruthy());
  return { ...rendered, table };
}

function formOf(dialog: HTMLElement) {
  const field = (label: RegExp) => () => within(dialog).queryByLabelText<HTMLInputElement>(label);
  return {
    name: within(dialog).getByLabelText<HTMLInputElement>(/^Ad/),
    unit: within(dialog).getByLabelText<HTMLSelectElement>(/^Vahid/),
    category: within(dialog).getByLabelText<HTMLSelectElement>(/^Kateqoriya/),
    minStock: within(dialog).getByLabelText<HTMLInputElement>(/^Minimum anbar qalığı/),
    crop: field(/^Hansı bitkinin tingi/) as () => HTMLSelectElement | null,
    phi: field(/^PHI — yığıma gözləmə \(gün\)/),
    hand: field(/^Sahəyə çıxış — əl işləri \(gün\)/),
    machine: field(/^Sahəyə çıxış — maşınla işlər \(gün\)/),
    wash: field(/^Suvarma — yağış tipli suvarmaya gözləmə \(saat\)/),
    dose: field(/^Doza norması \(etiket\)/),
    doseUnit: field(/^Doza vahidi/) as () => HTMLSelectElement | null,
    reason: () => within(dialog).queryByPlaceholderText('səbəb (məs. satış üçün yeni partiya)'),
    save: within(dialog).getByRole('button', {
      name: new RegExp(`^(${t('common.actions.add')}|${t('common.actions.save')})$`),
    }),
  };
}

async function openCreate() {
  const rendered = await openMaterials();
  await rendered.user.click(screen.getByRole('button', { name: 'Yeni material' }));
  const dialog = await screen.findByRole('dialog', { name: 'Yeni material' });
  return { ...rendered, dialog, ...formOf(dialog) };
}

async function openEdit(name: string) {
  const rendered = await openMaterials();
  await rendered.user.click(
    within(rowOf(rendered.table, name)).getByRole('button', { name: `Redaktə et: ${name}` }),
  );
  const dialog = await screen.findByRole('dialog', { name: 'Redaktə — material' });
  return { ...rendered, dialog, ...formOf(dialog) };
}

test('I-8 .. I-10, I-13 (L-3; Q204): the create form, its units and categories, the name gate', async () => {
  const { user, name, unit, category, minStock, save, phi, crop } = await openCreate();
  expect(name).toHaveAttribute('placeholder', 'məs. Damcı borusu');
  // One unit catalogue (Q204 a, 3.10-registry.md:18, :73): the active rows, system then user.
  // BW8b1: a system unit by its short (owner Q346 b); «dəst» is a user unit (Q496 b).
  expect(optionsOf(unit)).toEqual([
    'əd',
    'metr',
    'kq',
    'L',
    'cərgə',
    'ha',
    't',
    '₼',
    'dəst',
    'test',
    'QA-Qutu',
    'QA-S Ağac',
    'QA-S Yeşik',
    'cüt',
    '+ Yeni vahid əlavə et',
  ]);
  // AU-fix: «əd» is shown, the stored text «ədəd» is the value.
  expect(unit.value).toBe('ədəd');
  expect(optionsOf(category)).toEqual(['İnventar', 'Gübrə-dərman', 'Ting']);
  expect(category.value).toBe('INVENTORY');
  expect(minStock).toHaveAttribute(
    'placeholder',
    'bu həddən aşağı düşəndə Xəbərdarlıqlara siqnal — boş = izlənmir',
  );
  expect(minStock).toHaveAttribute('inputmode', 'decimal');
  expect(phi()).toBeNull();
  expect(crop()).toBeNull();
  for (const [typed, enabled] of [
    ['A', false],
    [' D ', false],
    ['Dm', true],
  ] as const) {
    await user.clear(name);
    await user.type(name, typed);
    if (enabled) expect(save).toBeEnabled();
    else expect(save).toBeDisabled();
  }
});

test('I-11, I-12 (L-4; Q279): Ting asks the crop, Gübrə-dərman the six prep fields', async () => {
  const { user, category, crop, phi, hand, machine, wash, dose, doseUnit } = await openCreate();
  await user.selectOptions(category, 'Ting');
  await waitFor(() => expect(crop()).not.toBeNull());
  // BW8b2: the products list orders system rows by the label map (AN-202).
  expect(optionsOf(crop()!)).toEqual(['Alma', 'Armud', 'Şaftalı', 'Nar', 'Fındıq']);
  await user.selectOptions(category, 'Gübrə-dərman');
  expect(crop()).toBeNull();
  expect(phi()).toHaveAttribute('placeholder', 'məs. 14; bilinmirsə boş');
  expect(hand()).toHaveAttribute('placeholder', 'məs. 7; budama, seyreltmə, bağlama — etiketdən');
  expect(machine()).toHaveAttribute('placeholder', 'məs. 3; texnika seçilmiş işlər — etiketdən');
  expect(wash()).toHaveAttribute('placeholder', 'məs. 6; damcı suvarmada nəzərə alınmır');
  expect(dose()).toHaveAttribute('placeholder', 'məs. 30; bilinmirsə boş');
  expect(optionsOf(doseUnit()!)).toEqual(['ml/100L', 'q/100L', 'l/ha', 'kq/ha']);
  await user.selectOptions(category, 'İnventar');
  expect(phi()).toBeNull();
});

test('I-14, I-15 (Q253 a): number inputs keep digits and one mark; a PHI minus is a field error and the save stays grey', async () => {
  const { user, name, category, phi, hand, save, dialog } = await openCreate();
  await user.type(name, 'Topaz test');
  await user.selectOptions(category, 'Gübrə-dərman');
  await user.type(hand()!, '-2abc');
  expect(hand()).toHaveValue('2');
  await user.type(phi()!, '14 gün');
  expect(phi()).toHaveValue('14');
  await user.clear(phi()!);
  await user.type(phi()!, '-3');
  expect(phi()).toHaveValue('-3');
  expect(
    within(dialog).getByText('PHI mənfi ola bilməz — 0 və ya müsbət gün yazın (QS-031).'),
  ).toBeInTheDocument();
  expect(save).toBeDisabled();
});

test('I-16 (Q253 a): the backend refuses an unreadable number on its field, the first one only; nothing saved', async () => {
  const count = MATERIALS.length;
  const { user, name, category, phi, wash, minStock, save, dialog } = await openCreate();
  await user.type(name, 'Topaz test');
  await user.selectOptions(category, 'Gübrə-dərman');
  await user.type(phi()!, '1.2.3');
  await user.click(save);
  expect(await within(dialog).findByText(NUMBER_ERROR('PHI', '1.2.3'))).toBeInTheDocument();
  await user.clear(phi()!);
  await user.type(wash()!, '.');
  await user.type(minStock, '.');
  await user.click(save);
  expect(
    await within(dialog).findByText(NUMBER_ERROR('Suvarma gözləməsi', '.')),
  ).toBeInTheDocument();
  expect(within(dialog).queryByText(NUMBER_ERROR('Minimum qalıq', '.'))).toBeNull();
  expect(screen.getByRole('dialog', { name: 'Yeni material' })).toBeInTheDocument();
  expect(MATERIALS).toHaveLength(count);
});

test('I-17, I-21 (Q254 a): a prep material is written with PHI 0, its waits, dose and minimum', async () => {
  const {
    user,
    table,
    name,
    unit,
    category,
    phi,
    hand,
    machine,
    wash,
    dose,
    doseUnit,
    minStock,
    save,
  } = await openCreate();
  await user.type(name, 'Topaz test');
  await user.selectOptions(unit, 'L');
  await user.selectOptions(category, 'Gübrə-dərman');
  await user.type(phi()!, '0');
  await user.type(hand()!, '7');
  await user.type(machine()!, '3');
  await user.type(wash()!, '6');
  await user.type(dose()!, '30');
  await user.selectOptions(doseUnit()!, 'l/ha');
  await user.type(minStock, '2,5');
  await user.click(save);
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await waitFor(() => expect(rowOf(table, 'Topaz test')).toBeTruthy());
  expect(material('f1', 'Topaz test')).toMatchObject({
    // AU-fix: «L» is shown, the stored text is «litr».
    unit: 'litr',
    category: 'AGROCHEMICAL',
    phiDays: 0,
    reEntryHandDays: 7,
    reEntryMachineDays: 3,
    washHours: 6,
    dose: { unit: 'L_PER_HA', normMilli: 30_000 },
    minStockMilli: 2_500,
  });
});

test('I-11, I-17: a seedling is written with its crop; a dose of 0 is not stored', async () => {
  const { user, name, category, crop, save } = await openCreate();
  await user.type(name, 'Ting Armud');
  await user.selectOptions(category, 'Ting');
  await user.selectOptions(crop()!, 'Armud');
  await user.click(save);
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  expect(material('f1', 'Ting Armud')).toMatchObject({
    category: 'SEEDLING',
    productId: 'prd-f1-armud',
  });
  const second = await openCreateAgain(user);
  await user.type(second.name, 'Karbamid test');
  await user.selectOptions(second.category, 'Gübrə-dərman');
  await user.type(second.dose()!, '0');
  await user.click(second.save);
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  expect(material('f1', 'Karbamid test')?.dose).toBeNull();
});

async function openCreateAgain(user: Awaited<ReturnType<typeof openMaterials>>['user']) {
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await user.click(screen.getByRole('button', { name: 'Yeni material' }));
  return formOf(await screen.findByRole('dialog', { name: 'Yeni material' }));
}

test('I-18 (Q252 a): a tara-like inventory name asks a reason of 3+; the prep category does not; then it saves', async () => {
  const { user, name, category, reason, save, dialog, table } = await openCreate();
  await user.type(name, 'Plastik qab');
  await waitFor(() => expect(save).toBeEnabled());
  expect(within(dialog).queryByText(TARA_TEXT)).toBeNull();
  await user.clear(name);
  await user.type(name, 'Plastik yeşik qutusu');
  expect(await within(dialog).findByText(TARA_TEXT)).toBeInTheDocument();
  expect(save).toBeDisabled();
  await user.type(reason()!, 'ab');
  expect(save).toBeDisabled();
  await user.selectOptions(category, 'Gübrə-dərman');
  await waitFor(() => expect(within(dialog).queryByText(TARA_TEXT)).toBeNull());
  expect(save).toBeEnabled();
  await user.selectOptions(category, 'İnventar');
  expect(await within(dialog).findByText(TARA_TEXT)).toBeInTheDocument();
  expect(reason()).toHaveValue('ab');
  await user.type(reason()!, 'c');
  expect(save).toBeEnabled();
  await user.click(save);
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  await waitFor(() => expect(rowOf(table, 'Plastik yeşik qutusu')).toBeTruthy());
});

test.each(['anker', 'Anker'])(
  'I-19 (Q255 a): a duplicate «%s» toasts the existing material and closes, nothing written',
  async (typed) => {
    const count = MATERIALS.length;
    const { user, name, save } = await openCreate();
    await user.type(name, typed);
    await user.click(save);
    expect(
      await screen.findByText('«Anker» artıq var — mövcud material seçildi.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(MATERIALS).toHaveLength(count);
  },
);

test('I-19: a switched-off duplicate stays on the field', async () => {
  const { user, name, save, dialog } = await openCreate();
  await user.type(name, 'mis kuporosu');
  await user.click(save);
  expect(
    await within(dialog).findByText(
      '«Mis kuporosu» adlı material artıq var — söndürülüb, status açarı ilə yandırın.',
    ),
  ).toBeInTheDocument();
});

test('I-20 (Q247 a): a refused material writes no «+ Yeni vahid»; a written one does', async () => {
  const units = db.units.length;
  const { user, name, unit, save, dialog } = await openCreate();
  await user.type(name, 'anker');
  await user.selectOptions(unit, '+ Yeni vahid əlavə et');
  await user.type(within(dialog).getByLabelText('Yeni vahid adı'), 'kisə');
  await user.type(within(dialog).getByLabelText('Qısaltma'), 'ks');
  await user.click(save);
  expect(
    await screen.findByText('«Anker» artıq var — mövcud material seçildi.'),
  ).toBeInTheDocument();
  expect(db.units).toHaveLength(units);
  const again = await openCreateAgain(user);
  const next = screen.getByRole('dialog', { name: 'Yeni material' });
  await user.type(again.name, 'Damcı borusu 20');
  await user.selectOptions(again.unit, '+ Yeni vahid əlavə et');
  await user.type(within(next).getByLabelText('Yeni vahid adı'), 'rulon');
  await user.type(within(next).getByLabelText('Qısaltma'), 'rl');
  await user.click(again.save);
  expect(await screen.findByText('Vahid əlavə olundu: rulon (rl)')).toBeInTheDocument();
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  expect(db.units.map((item) => item.name)).toContain('rulon');
  expect(material('f1', 'Damcı borusu 20')?.unit).toBe('rulon');
});

test('I-23: the edit prefills the category, the prep values, the dose and the crop', async () => {
  const topaz = await openEdit('Topaz 100 EC');
  expect(topaz.category.value).toBe('AGROCHEMICAL');
  expect(topaz.phi()).toHaveValue('14');
  expect(topaz.hand()).toHaveValue('7');
  expect(topaz.dose()).toHaveValue('40');
  expect(topaz.doseUnit()!.value).toBe('ML_PER_100L');
  expect(topaz.unit.value).toBe('L');
  await topaz.user.click(within(topaz.dialog).getByRole('button', { name: 'Ləğv et' }));
  await topaz.user.click(
    within(rowOf(topaz.table, 'Alma tingi (M9)')).getByRole('button', {
      name: 'Redaktə et: Alma tingi (M9)',
    }),
  );
  const seedling = formOf(await screen.findByRole('dialog', { name: 'Redaktə — material' }));
  expect(seedling.category.value).toBe('SEEDLING');
  expect(seedling.crop()!.selectedOptions[0]?.text).toBe('Alma');
});

test('I-24 (Q208 a): a rename onto another material stays on the field', async () => {
  const { user, name, save, dialog } = await openEdit('Əlcək');
  await user.clear(name);
  await user.type(name, 'anker');
  await user.click(save);
  expect(
    await within(dialog).findByText(
      '«Anker» adlı qeyd artıq var — ad dəyişdirilmədi (hərf ölçüsü və i/ı fərqi eyni ad sayılır).',
    ),
  ).toBeInTheDocument();
});

test('I-25: a rename with a new minimum saves', async () => {
  const { user, name, minStock, save, table } = await openEdit('Əlcək');
  expect(minStock).toHaveValue('10');
  await user.clear(name);
  await user.type(name, 'Əlcək 2');
  await user.clear(minStock);
  await user.type(minStock, '12');
  await user.click(save);
  expect(await screen.findByText('Əlcək 2 yeniləndi')).toBeInTheDocument();
  await waitFor(() => expect(rowOf(table, 'Əlcək 2')).toBeTruthy());
  expect(material('f1', 'Əlcək 2')?.minStockMilli).toBe(12_000);
});

test('I-26 (Q257 a): leaving Gübrə-dərman asks before its values are cleared', async () => {
  const { user, category, save } = await openEdit('Topaz 100 EC');
  await user.selectOptions(category, 'İnventar');
  await user.click(save);
  const confirm = await screen.findByRole('dialog', { name: 'Dəyərlər silinsin?' });
  expect(
    within(confirm).getByText(
      'Kateqoriya «İnventar» olanda bu dəyərlər silinəcək: PHI 14 gün · əl işi 7 gün · maşın işi 3 gün · suvarma 6 saat · doza 40 ml/100L.',
    ),
  ).toBeInTheDocument();
  await user.click(within(confirm).getByRole('button', { name: 'Ləğv et' }));
  expect(screen.getByRole('dialog', { name: 'Redaktə — material' })).toBeInTheDocument();
  expect(material('f1', 'Topaz 100 EC')?.phiDays).toBe(14);
  await user.click(save);
  const again = await screen.findByRole('dialog', { name: 'Dəyərlər silinsin?' });
  await user.click(within(again).getByRole('button', { name: 'Sil və saxla' }));
  expect(await screen.findByText('Topaz 100 EC yeniləndi')).toBeInTheDocument();
  expect(material('f1', 'Topaz 100 EC')).toMatchObject({ category: 'INVENTORY', dose: null });
  expect(material('f1', 'Topaz 100 EC')?.phiDays).toBeUndefined();
});

test('I-36: a double click on «Əlavə et» sends one create', async () => {
  const posts = recordRequests('POST', POST_PATH);
  const { user, name, save } = await openCreate();
  await user.type(name, 'Damcı borusu');
  await slowDoubleClick(save);
  expect(await screen.findByText('Yadda saxlanıldı')).toBeInTheDocument();
  expect(posts).toHaveLength(1);
});

test('B-37: a failed create keeps the form filled and the save usable', async () => {
  server.use(
    http.post(`${env.apiBaseUrl}/v1/materials/catalog`, () =>
      HttpResponse.json({ code: 'INTERNAL', message: 'boom' }, { status: 500 }),
    ),
  );
  const { user, name, save, dialog } = await openCreate();
  await user.type(name, 'Damcı borusu');
  await user.click(save);
  expect(await screen.findByText(t('common.errors.generic'))).toBeInTheDocument();
  expect(within(dialog).getByLabelText(/^Ad/)).toHaveValue('Damcı borusu');
  await waitFor(() => expect(save).toBeEnabled());
});

test('RCV-4 (Q204 a): a system unit switched off leaves the picker', async () => {
  db.units = db.units.map((item) =>
    item.systemKey === 'METRE' ? { ...item, active: false } : item,
  );
  const created = await openCreate();
  await waitFor(() => expect(optionsOf(created.unit)).toContain('dəst'));
  expect(optionsOf(created.unit)).not.toContain('metr');
});

test('RCV-4 (Q204 a): an edited material keeps its stored unit', async () => {
  db.units = db.units.map((item) =>
    item.systemKey === 'LITRE' ? { ...item, active: false } : item,
  );
  const edited = await openEdit('Topaz 100 EC');
  await waitFor(() => expect(optionsOf(edited.unit)).toContain('dəst'));
  // BW8b1: the switched-off LITRE leaves the catalogue options; the row's stored «L» stays its value, listed once.
  expect(optionsOf(edited.unit).filter((text) => text === 'L')).toHaveLength(1);
  expect(edited.unit.value).toBe('L');
});
