// S3 RC6 (audit AR-02 part 1, inventory docs/inventory/drafts/registry-catalog-materials-rc6.md): the «Materiallar» tab
// on the RC1 catalogue frame: nav and route, the per-orchard material list (unit, «Səviyyə»), the detail (prep values,
// minimum, batches and the state split), the delete (stock block, used block, free), roles, «Bütün bağlar» and the
// phone section order. Built on the «Tövsiyəm» line of the open owner questions Q252 .. Q260 (Q254 a: PHI 0 shown;
// Q256 a: app number format and state labels; Q258 a: this orchard's stock blocks; Q259 a: «Bütün bağlar» view only),
// the frame answers Q199 a, Q200 a, Q201 a and the Q276 a pattern (a used row is not deleted).
import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { ROUTES } from '@/shared/config/routes';
import { formatQuantity } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';

const t = i18n.t.bind(i18n);
const materialsPath = ROUTES.registryTab('materials');

const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole('row')
    .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name) as HTMLElement;
const cellKinds = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .map((cell, index) => {
      if (cell.querySelector('[role="switch"]')) return 'switch';
      const button = cell.querySelector('button');
      if (button && index > 0) return button.textContent ? `btn[${button.textContent}]` : 'pencil';
      return cell.textContent;
    });
const detailRows = (dialog: HTMLElement) =>
  [...dialog.querySelectorAll('dl > div')].map((row) =>
    [...row.children].map((part) => part.textContent).join(' | '),
  );
/** Stock left of a material (in stock + in the field), as the backend's figure the detail formats. */
const inStockMilli = (materialId: string) =>
  db.stockBatches
    .filter((batch) => batch.materialId === materialId)
    .reduce((sum, batch) => sum + batch.inStockMilli, 0);

async function openMaterials(email = 'sahib@shoomla.az') {
  signInAs(email);
  const rendered = renderApp(materialsPath);
  const table = await screen.findByRole('table');
  await waitFor(() => expect(rowOf(table, 'Anker')).toBeTruthy());
  return { ...rendered, table };
}

async function openDetail(name: string, email?: string) {
  const rendered = await openMaterials(email);
  await rendered.user.click(within(rowOf(rendered.table, name)).getByRole('button', { name }));
  const dialog = await screen.findByRole('dialog', { name });
  return { ...rendered, dialog };
}

async function openDelete(name: string) {
  const rendered = await openMaterials();
  await rendered.user.click(
    within(rowOf(rendered.table, name)).getByRole('button', { name: `Redaktə et: ${name}` }),
  );
  const edit = await screen.findByRole('dialog', { name: 'Redaktə — material' });
  await rendered.user.click(within(edit).getByRole('button', { name: 'Sil' }));
  const dialog = await screen.findByRole('dialog', { name: 'Silinsin?' });
  return { ...rendered, dialog };
}

test('I-1 .. I-6 (L-1): «Materiallar» under «Kataloq» lists the base rows with «Səviyyə», then the user rows', async () => {
  const { table } = await openMaterials();
  const nav = screen.getByRole('navigation', { name: t('shell.mainNav') });
  const links = within(nav)
    .getAllByRole('link')
    .map((link) => link.textContent);
  expect(links.slice(links.indexOf('Əməliyyatlar'), links.indexOf('Əməliyyatlar') + 3)).toEqual([
    'Əməliyyatlar',
    'Materiallar',
    'Vahidlər',
  ]);
  expect(screen.getByRole('heading', { name: 'Materiallar' })).toBeInTheDocument();
  expect(screen.getByText('Reyestr · 13 qeyd')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Yeni material' })).toBeInTheDocument();
  expect(
    within(table)
      .getAllByRole('row')
      .slice(1)
      .map((row) => cellKinds(row).join(' ¦ ')),
    // BW8b5: «Vahid» is the unit row's short label (PIECE «əd», owner Q346 b).
  ).toEqual([
    'Parsinka (stolba) ¦ əd ¦ Cərgə · 10 m-ə bir ¦ switch ¦ ',
    'Anker ¦ əd ¦ Cərgə · 2 × seksiya ¦ switch ¦ ',
    'Məftil ¦ metr ¦ Cərgə · 2→7 sıra ¦ switch ¦ ',
    'Tros ¦ metr ¦ Cərgə ¦ switch ¦ ',
    'Suvarma şlanqı ¦ metr ¦ Cərgə ¦ switch ¦ ',
    'Gripler ¦ əd ¦ Cərgə · məftil sırası × seksiya ¦ switch ¦ ',
    'Ana xətt turba (160-lıq) ¦ metr ¦ Kvartal ¦ switch ¦ ',
    'Topaz 100 EC ¦ L ¦ istifadəçi əlavəsi ¦ switch ¦ pencil',
    'Bordo qarışığı ¦ kq ¦ istifadəçi əlavəsi ¦ switch ¦ pencil',
    'Karbamid ¦ kq ¦ istifadəçi əlavəsi ¦ switch ¦ pencil',
    'Alma tingi (M9) ¦ əd ¦ istifadəçi əlavəsi ¦ switch ¦ pencil',
    'Əlcək ¦ əd ¦ istifadəçi əlavəsi ¦ switch ¦ pencil',
    'Mis kuporosu ¦ kq ¦ istifadəçi əlavəsi ¦ switch ¦ pencil',
  ]);
  expect(within(rowOf(table, 'Mis kuporosu')).getByRole('switch')).not.toBeChecked();
});

test('I-3 (Q128): the «Kvartal» level carries the orchard’s own term', async () => {
  useFarmScopeStore.setState({ selection: 'f2' });
  const { table } = await openMaterials();
  expect(cellKinds(rowOf(table, 'Ana xətt turba (160-lıq)'))[2]).toBe('Parsel');
});

test('I-28 .. I-30 (Q256 a): Topaz detail: prep values, batches with the app number format and the state labels', async () => {
  const { dialog } = await openDetail('Topaz 100 EC');
  expect(detailRows(dialog)).toEqual([
    'Vahid | L',
    'Dərman / gübrə | bəli · PHI 14 gün · əl işi 7 gün · maşın işi 3 gün · suvarma 6 saat · doza 40 ml/100L',
    'Minimum qalıq | —',
    'Mənbə | istifadəçi əlavəsi',
    expect.stringMatching(/^Partiyalar \| \d+ sətir · cəm .+ L$/),
    expect.stringMatching(/^Vəziyyət bölgüsü \| Anbarda ×\d+$/),
  ]);
  expect(detailRows(dialog)[4]).toContain(formatQuantity(inStockMilli('mat-f1-topaz'), 'L'));
  expect(within(dialog).getByRole('button', { name: 'Redaktə et' })).toBeInTheDocument();
});

test('I-28 (Q254 a): a PHI of 0 is shown; no records = «anbarda yoxdur» and «—»', async () => {
  const { dialog } = await openDetail('Mis kuporosu');
  expect(detailRows(dialog)).toEqual([
    'Vahid | kq',
    'Dərman / gübrə | bəli · PHI 0 gün',
    'Minimum qalıq | —',
    'Mənbə | istifadəçi əlavəsi',
    'Partiyalar | anbarda yoxdur',
    'Vəziyyət bölgüsü | —',
  ]);
});

test('I-28, I-13: an inventory row: «—» for prep, its minimum', async () => {
  const { dialog } = await openDetail('Əlcək');
  expect(detailRows(dialog).slice(0, 3)).toEqual([
    // BW8b5: the unit row's short label.
    'Vahid | əd',
    'Dərman / gübrə | —',
    'Minimum qalıq | 10',
  ]);
});

test('I-31: a base row: the hint, no buttons', async () => {
  const { dialog } = await openDetail('Anker');
  expect(within(dialog).getByText(t('registry.catalog.baseHint.materials'))).toBeInTheDocument();
  expect(within(dialog).queryByRole('button', { name: 'Redaktə et' })).toBeNull();
  expect(within(dialog).queryByRole('button', { name: 'Sil' })).toBeNull();
});

test('I-32 (Q258 a): this orchard’s stock blocks the delete with the quantity', async () => {
  const { dialog } = await openDelete('Topaz 100 EC');
  expect(
    await within(dialog).findByText(
      `Material silinmir — ${formatQuantity(inStockMilli('mat-f1-topaz'), 'L')} qalıq (anbarda/sahədə). Əvvəl qalığı sıfırlayın (sərf, ziyan və ya sayım ilə). Hələlik status açarı ilə deaktiv edə bilərsiniz — seçimlərdə görünməz, qalıq və tarixçə qalır.`,
    ),
  ).toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'Sil' })).toBeDisabled();
});

test('RCV-1 (3.07-materials.md:34): a seedling in a live planting blocks the delete without a quantity', async () => {
  for (const batch of db.stockBatches.filter((item) => item.materialId === 'mat-f1-seedling')) {
    batch.inStockMilli = 0;
  }
  const seed = db.plantings.find((planting) => planting.varietyId === 'var-f1-gala')!;
  db.plantings.push({ ...seed, id: 'planting-new', mode: 'NEW' });
  const { dialog } = await openDelete('Alma tingi (M9)');
  expect(
    await within(dialog).findByText(t('registry.catalog.blocked.materialSeedling')),
  ).toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'Sil' })).toBeDisabled();
});

test('I-33 (Q278 b, B3): records without stock warn with the count; «Sil» works', async () => {
  for (const batch of db.stockBatches.filter((item) => item.materialId === 'mat-f1-topaz')) {
    batch.inStockMilli = 0;
  }
  const { dialog } = await openDelete('Topaz 100 EC');
  expect(
    await within(dialog).findByText(
      /^Bu qeydlə bağlı \d+ anbar sətri var — silinsə tarixçə köhnə adla qalır/,
    ),
  ).toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'Sil' })).toBeEnabled();
});

test('I-34: a material without records is deleted', async () => {
  const { dialog, user, table } = await openDelete('Əlcək');
  expect(
    await within(dialog).findByText('Heç bir qeyddə istifadə olunmayıb — sərbəst silinir.'),
  ).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: 'Sil' }));
  expect(await screen.findByText('Əlcək silindi')).toBeInTheDocument();
  await waitFor(() => expect(rowOf(table, 'Əlcək')).toBeUndefined());
});

test('I-2, I-37 (Q201 a): Mühasib reads three columns, no «Yeni material», a detail without buttons', async () => {
  const { table, user } = await openMaterials('muhasib@shoomla.az');
  expect(screen.queryByRole('button', { name: 'Yeni material' })).toBeNull();
  expect(within(table).queryAllByRole('switch')).toHaveLength(0);
  expect(within(table).getAllByRole('columnheader')).toHaveLength(3);
  await user.click(within(rowOf(table, 'Əlcək')).getByRole('button', { name: 'Əlcək' }));
  const dialog = await screen.findByRole('dialog', { name: 'Əlcək' });
  expect(within(dialog).queryByRole('button', { name: 'Redaktə et' })).toBeNull();
  expect(within(dialog).queryByRole('button', { name: 'Sil' })).toBeNull();
});

test('I-38 (Q259 a): «Bütün bağlar»: rows merged by name, view only', async () => {
  useFarmScopeStore.setState({ selection: 'all' });
  const { table } = await openMaterials();
  expect(screen.queryByRole('button', { name: 'Yeni material' })).toBeNull();
  expect(within(table).queryAllByRole('switch')).toHaveLength(0);
  const names = within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent);
  expect(names.filter((name) => name === 'Topaz 100 EC')).toHaveLength(1);
  expect(cellKinds(rowOf(table, 'Mis kuporosu'))[3]).toBe('deaktiv');
});

test('I-7 (B-31): the switch turns a material off after the confirm', async () => {
  const { table, user } = await openMaterials();
  await user.click(within(rowOf(table, 'Əlcək')).getByRole('switch'));
  const confirm = await screen.findByRole('dialog', {
    name: t('registry.deactivate.title', { name: 'Əlcək' }),
  });
  await user.click(within(confirm).getByRole('button', { name: t('registry.deactivate.confirm') }));
  expect(await screen.findByText('Əlcək — deaktiv edildi')).toBeInTheDocument();
  await waitFor(() => expect(within(rowOf(table, 'Əlcək')).getByRole('switch')).not.toBeChecked());
});

test('Q199 a: the phone section picker lists «Materiallar» after «İtki səbəbləri»', async () => {
  await openMaterials();
  const select = screen.getByLabelText<HTMLSelectElement>(t('registry.sectionSelect'));
  // RS2a «Günəmuzd kateqoriyaları», RC7 «Maliyyə kateqoriyaları» and the Sahib's RS3a «Sistem girişi & Rollar» and RS4a «Tənzimləmələr» follow.
  expect([...select.options].map((option) => option.text).slice(-7, -4)).toEqual([
    'Vahidlər',
    'İtki səbəbləri',
    'Materiallar',
  ]);
  expect(select.value).toBe('materials');
});
