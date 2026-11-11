import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { db } from '@/mocks/db';
import { configureApiAuth, isApiError } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';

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
  await screen.findByText(t('materials.stock.footNote'));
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
  expect(group.getByText(o('placeChip'))).toHaveAttribute('title', o('placeTip'));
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
  expect(db.stockBatches.find((batch) => batch.source === 'FIELD_RETURN')).toMatchObject({
    materialId: 'mat-f1-anchor',
    inStockMilli: 50_000,
  });
});

test('I-7, I-8: «ziyan yaz» names the missing price; an empty qty writes all to «Yararsız» with a Ziyan row', async () => {
  const { user, group, row } = await openAnker();
  await user.click(row);
  await user.click(group.getByRole('button', { name: o('lossPill') }));
  const dialog = within(await screen.findByRole('dialog', { name: o('lossTitle') }));
  expect(dialog.getByText(new RegExp(o('valueNone').slice(0, 30)))).toBeVisible();
  expect(dialog.getByText(o('lossNote'))).toBeVisible();
  await user.clear(dialog.getByRole('textbox', { name: /Ziyan yazılan miqdar/ }));
  await user.click(dialog.getByRole('button', { name: o('lossConfirm') }));
  expect(await screen.findByText(plain(o('lossSaved', { qty: '120 ədəd' })))).toBeVisible();
  await waitFor(() =>
    expect(db.fieldMaterials.find((item) => item.id === 'fm-4')!.quantityMilli).toBe(0),
  );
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
