import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { financeApi } from '@/features/finance/api/financeApi';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { db } from '@/mocks/db';
import { configureApiAuth, isApiError } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { BASE_TERMS } from './terms';

// S3 B9b (audit M-06, AN-87): orphan field rows and their «anbara qaytar» / «ziyan yaz» (inventory
// docs/inventory/drafts/materials-field-orphans.md, maps wiki/prototype/Materials Stock Logic.md §10, Materials Stock
// Dialogs Logic.md §4). Mock seed: «Anker» 120 ədəd on «Alma · 1-ci kvartal» rows 1–90 of 84, unpriced: an orphan.
const t = i18n.t.bind(i18n);
const o = (key: string, options: Record<string, unknown> = {}) =>
  t(`materials.stock.orphan.${key}` as never, options as never) as unknown as string;
const plain = (text: string | null | undefined) => (text ?? '').replace(/[\u00a0\u202f]/g, ' ');

async function openAnker(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  const group = within(
    screen
      .getByRole('heading', { name: t('materials.stock.states.IN_FIELD.label') })
      .closest('section')!,
  );
  const row = group.getByRole('button', { name: /^Anker/ });
  return { ...view, group, row };
}

test('I-1, I-10: a record with its own rows past the kvartal is an orphan (P:7972)', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const anker = (await materialsApi.field('f1')).find((row) => row.name === 'Anker')!;
  expect(anker.isOrphan).toBe(true);
  expect(anker.places[0]).toMatchObject({
    recordId: 'fm-4',
    isOrphan: true,
    location: 'Alma · 1-ci kvartal · cərgə 1–90',
  });
  const tros = (await materialsApi.field('f1')).find((row) => row.name === 'Tros')!;
  expect(tros.isOrphan).toBe(false);
});

test('I-2, I-3: the row chip «diqqət», the place chip and the two pills with their titles', async () => {
  const { user, group, row } = await openAnker();
  const chip = within(row.parentElement!).getByText(o('chip'));
  expect(chip).toHaveAttribute('title', o('chipTitle'));
  await user.click(row);
  expect(group.getByText(o('placeChip'))).toHaveAttribute('title', o('placeTip', BASE_TERMS));
  expect(group.getByRole('button', { name: o('returnPill') })).toHaveAttribute(
    'title',
    o('returnPillTitle'),
  );
  expect(group.getByRole('button', { name: o('lossPill') })).toHaveAttribute(
    'title',
    o('lossPillTitle'),
  );
});

test('I-4, I-5, I-6: «anbara qaytar» prefills the qty, refuses more, moves part back to stock', async () => {
  const { user, group, row } = await openAnker();
  await user.click(row);
  await user.click(group.getByRole('button', { name: o('returnPill') }));
  const dialog = within(await screen.findByRole('dialog', { name: o('returnTitle') }));
  expect(plain(dialog.getByText(/yerindən Quba Bağı anbarına köçürüləcək/).textContent)).toContain(
    '120 ədəd «Anker» — «Alma · 1-ci kvartal · cərgə 1–90»',
  );
  const qty = dialog.getByRole('textbox', { name: /Qaytarılan miqdar/ });
  expect(qty).toHaveValue('120');
  await user.clear(qty);
  await user.type(qty, '500');
  expect(dialog.getByText(plain(o('returnOver', { max: '120 ədəd' })))).toBeVisible();
  await user.clear(qty);
  await user.type(qty, '50');
  await user.click(dialog.getByRole('button', { name: o('returnConfirm') }));
  expect(await screen.findByText(plain(o('returnSaved', { qty: '50 ədəd' })))).toBeVisible();
  await waitFor(() =>
    expect(db.fieldMaterials.find((item) => item.id === 'fm-4')!.quantityMilli).toBe(70_000),
  );
  expect(
    db.stockBatches.find((batch) => batch.source === 'FIELD' && batch.inStockMilli > 0),
  ).toMatchObject({
    materialId: 'mat-f1-anchor',
    inStockMilli: 50_000,
  });
});

test('I-7, I-8: «ziyan yaz» names the missing price; an empty qty writes all to «Yararsız» with a Ziyan row', async () => {
  const { user, group, row } = await openAnker();
  await user.click(row);
  await user.click(group.getByRole('button', { name: o('lossPill') }));
  const dialog = within(await screen.findByRole('dialog', { name: o('lossTitle') }));
  // 120 ədəd × 3 ₼ (the seed orphan is priced, gate G-12).
  expect(dialog.getByText(/Tam miqdarın dəyəri \(FIFO\): 360/)).toBeVisible();
  expect(dialog.getByText(o('lossNote'))).toBeVisible();
  await user.clear(dialog.getByRole('textbox', { name: /Ziyan yazılan miqdar/ }));
  await user.click(dialog.getByRole('button', { name: o('lossConfirm') }));
  expect(await screen.findByText(plain(o('lossSaved', { qty: '120 ədəd' })))).toBeVisible();
  // All of it moved: the record leaves the field (gate G-1).
  await waitFor(() => expect(db.fieldMaterials.some((item) => item.id === 'fm-4')).toBe(false));
  expect(db.writeOffs.at(-1)).toMatchObject({
    description: 'Silinmiş cərgəyə istinad — Anker («Alma · 1-ci kvartal · cərgə 1–90»)',
    reason: 'cərgə azaldılması',
    quantityMilli: 120_000,
  });
  expect(db.disposals.at(-1)).toMatchObject({
    materialId: 'mat-f1-anchor',
    quantityMilli: 120_000,
  });
});

test('I-9: Baxış sees the chips but no pills', async () => {
  const { user, group, row } = await openAnker('baxis@shoomla.az');
  await user.click(row);
  expect(group.getByText(o('placeChip'))).toBeVisible();
  expect(group.queryByRole('button', { name: o('returnPill') })).toBeNull();
});

test('I-6: a record that is not an orphan is refused', async () => {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  const error = await materialsApi.fieldReturn('fm-1', null).catch((caught: unknown) => caught);
  expect(isApiError(error) && error.status).toBe(409);
});

// ---- gate round 1 ----

function asSahib() {
  signInAs('sahib@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
}

test('G-1: a full move takes the record out of the field (P:10255-10259)', async () => {
  asSahib();
  const before = (await materialsApi.summary('f1')).states.IN_FIELD ?? 0;
  await materialsApi.fieldReturn('fm-4', null);
  expect(db.fieldMaterials.some((item) => item.id === 'fm-4')).toBe(false);
  expect((await materialsApi.summary('f1')).states.IN_FIELD).toBe(before - 1);
});

test('G-2, G-3, G-4: a loss shows in «Yararsız» at its place and writes one Ziyan row as a manual record', async () => {
  asSahib();
  await materialsApi.fieldWriteOff('fm-4', 50_000);
  const anchor = (await materialsApi.stock('f1')).find(
    (row) => row.materialId === 'mat-f1-anchor',
  )!;
  expect(anchor.unusableMilli).toBe(50_000);
  const disposals = (await materialsApi.disposals('f1')).filter(
    (item) => item.materialId === 'mat-f1-anchor',
  );
  expect(disposals.map((item) => item.reason)).toContain('Alma · 1-ci kvartal · cərgə 1–90');
  const journal = await financeApi.writeOffs('f1', { category: null, q: '', from: '', to: '' });
  // BW8j8: the journal rows carry ids and the typed description (`DamageJournalRowResponseDTO`).
  const rows = journal.filter(
    (row) => row.materialId === 'mat-f1-anchor' || (row.description ?? '').includes('Anker'),
  );
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    source: 'MANUAL',
    description: 'Silinmiş cərgəyə istinad — Anker («Alma · 1-ci kvartal · cərgə 1–90»)',
    reason: 'cərgə azaldılması',
  });
});

test('G-12: the seed orphan has a price: the loss names the full value (P:10295-10296)', async () => {
  const { user, group, row } = await openAnker();
  await user.click(row);
  await user.click(group.getByRole('button', { name: o('lossPill') }));
  const dialog = within(await screen.findByRole('dialog', { name: o('lossTitle') }));
  expect(dialog.getByText(/Tam miqdarın dəyəri \(FIFO\)/)).toBeVisible();
});

test('G-6, G-7, G-8: text or a qty below a unit sends nothing; 0.004 over is allowed; Escape asks first (OB6)', async () => {
  const sent = recordRequests('POST', '/materials/field/');
  const { user, group, row } = await openAnker();
  await user.click(row);
  await user.click(group.getByRole('button', { name: o('returnPill') }));
  const box = await screen.findByRole('dialog', { name: o('returnTitle') });
  const dialog = within(box);
  const qty = dialog.getByRole('textbox', { name: /Qaytarılan miqdar/ });
  const confirm = dialog.getByRole('button', { name: o('returnConfirm') });
  for (const value of ['abc', '0.0001']) {
    await user.clear(qty);
    await user.type(qty, value);
    await user.click(confirm);
  }
  expect(sent).toHaveLength(0);
  await user.clear(qty);
  await user.type(qty, '120.004');
  expect(dialog.queryByText(plain(o('returnOver', { max: '120 ədəd' })))).toBeNull();
  // OB6 (owner Q717 a, Q722 a): the changed qty asks first; «Formaya qayıt» keeps the dialog.
  await user.keyboard('{Escape}');
  await user.click(await screen.findByRole('button', { name: 'Formaya qayıt' }));
  expect(box).toBeInTheDocument();
});

// ---- gate round 2 ----

test('R2 G-1: a move within 0.004 of the whole takes the whole record (P:10255, P:10273)', async () => {
  asSahib();
  await materialsApi.fieldReturn('fm-4', 119_997);
  expect(db.fieldMaterials.some((item) => item.id === 'fm-4')).toBe(false);
  expect(
    db.stockBatches.find((batch) => batch.source === 'FIELD' && batch.inStockMilli > 0)
      ?.inStockMilli,
  ).toBe(120_000);
});

test('R2 G-18: an unpriced orphan stays reachable: Gripler names no value', async () => {
  signInAs('sahib@shoomla.az');
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  const group = within(
    screen
      .getByRole('heading', { name: t('materials.stock.states.IN_FIELD.label') })
      .closest('section')!,
  );
  await view.user.click(group.getByRole('button', { name: /^Gripler/ }));
  await view.user.click(group.getByRole('button', { name: o('lossPill') }));
  const dialog = within(await screen.findByRole('dialog', { name: o('lossTitle') }));
  expect(dialog.getByText(new RegExp(o('valueNone').slice(0, 30)))).toBeVisible();
});

test('R2 G-17: «.5» and «5.» read as numbers; 0.004 or less moves nothing; «120.0041» is over', async () => {
  const sent = recordRequests('POST', '/materials/field/');
  const { user, group, row } = await openAnker();
  await user.click(row);
  await user.click(group.getByRole('button', { name: o('returnPill') }));
  const dialog = within(await screen.findByRole('dialog', { name: o('returnTitle') }));
  const qty = dialog.getByRole('textbox', { name: /Qaytarılan miqdar/ });
  const confirm = dialog.getByRole('button', { name: o('returnConfirm') });
  await user.clear(qty);
  await user.type(qty, '0.004');
  await user.click(confirm);
  expect(sent).toHaveLength(0);
  await user.clear(qty);
  await user.type(qty, '120.0041');
  expect(dialog.getByText(plain(o('returnOver', { max: '120 ədəd' })))).toBeVisible();
  await user.clear(qty);
  await user.type(qty, '.5');
  await user.click(confirm);
  await waitFor(() => expect(sent).toHaveLength(1));
});

test('BS7 item 8: unpriced material written off straight from the field asks for no price', async () => {
  asSahib();
  db.fieldMaterials = db.fieldMaterials.map((item) =>
    item.id === 'fm-4' ? { ...item, unitPrice: null } : item,
  );
  await materialsApi.fieldWriteOff('fm-4', null);
  const batch = db.stockBatches.find((item) => item.source === 'FIELD' && item.unusableMilli > 0)!;
  expect([batch.effectivePrice, batch.unpriced]).toEqual([null, false]);
});
