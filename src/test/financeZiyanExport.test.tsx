import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { holdRequests, recordRequests, slowDoubleClick } from './requests';

// S3 B3 part 2 (audit F2-10): Ziyan «CSV» and the shared export drawer (inventory
// docs/inventory/drafts/finance-ziyan-export.md, P:2017, P:5732-5737, P:14226-14284).
const t = i18n.t.bind(i18n);

async function openJournal() {
  signInAs('sahib@shoomla.az');
  const view = renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
  await screen.findByText(t('finance.writeOffs.note'));
  await screen.findAllByText('Quruma');
  return view;
}
const csvButton = () => screen.getByTitle('Ziyan jurnalını CSV kimi yüklə — filtrə tabedir');
const saved: { name: string; text: string }[] = [];
beforeEach(() => {
  saved.length = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    // Blob.text() drops a BOM: read the bytes and keep it.
    void blob
      .arrayBuffer()
      .then((bytes) =>
        saved.push({ name: '', text: new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes) }),
      );
    return 'blob:mock';
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ name: this.download, text: '' });
  });
});

test('I-1 .. I-7: «CSV» opens the drawer on the Ziyan journal; «İxrac et» downloads the backend file', async () => {
  const { user } = await openJournal();
  await user.click(csvButton());
  const drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  expect(drawer.getByText('Sistem mövcud datadan hesabatı özü çıxarır')).toBeVisible();
  const type = drawer.getByRole('combobox', { name: 'Hesabat tipi' });
  expect(type).toHaveValue('ziyan');
  expect(
    within(type)
      .getAllByRole('option')
      .map((item) => item.textContent),
  ).toEqual([
    'Ziyan jurnalı (filtrə tabe)',
    'Maliyyə qeydləri (Gəlir/Məsrəf/Sərmayə/Kassa)',
    'Sahə işləri jurnalı',
    'Maya dəyəri cədvəli',
    'Maya izahatı (qeyd-qeyd)',
    'Audit jurnalı',
    'Anbar balansı (materiallar + istinad bayrağı)',
    'Çiləmə jurnalı (dərman/gübrə işləri — sertifikasiya)',
    // B20c (owner Q132 b, Q128): the orchard's term, no case ending on it.
    'Kvartal siyahısı (sahə, ağac, sort, torpaq sahibi, icarə)',
    'Davamiyyət tabeli (seçilmiş ay)',
  ]);
  expect(
    await drawer.findByText(
      /^Ziyan jurnalı \(filtrə tabe\) — Quba Bağı \(yuxarıda seçilmiş bağ\) · \d+ sətir\. «İxrac et» faylı yükləyir\.$/,
    ),
  ).toBeVisible();
  expect(
    drawer.getByText(
      'Fayl CSV UTF-8 (BOM) formatındadır — Excel birbaşa açır. Native .xlsx generasiyası backend mərhələsindədir.',
    ),
  ).toBeVisible();
  // Untouched, Escape closes it (owner Q717 a, OB9a; it kept the drawer before).
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Hesabat ixracı' })).toBeNull());
  await user.click(csvButton());
  const again = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  await again.findByText(/ · \d+ sətir\./);
  await user.click(again.getByRole('button', { name: 'İxrac et' }));
  expect(await screen.findByText('CSV yükləndi — Excel-də açılır')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Hesabat ixracı' })).toBeNull());
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  expect(saved.find((item) => item.name)?.name).toBe(`agri-ziyan-${todayIso()}.csv`);
  const file = saved.find((item) => item.text)!.text;
  expect(file.startsWith('﻿')).toBe(true);
  expect(file.slice(1).split('\r\n')[0]).toBe(
    '"Tarix";"Kateqoriya";"Nə itib";"Təsvir";"Miqdar";"Dəyər (₼)";"Səbəb";"Yazan";"Mənbə"',
  );
});

test('I-4: the row count follows the journal chip', async () => {
  const previews = recordRequests('GET', /\/exports\/preview$/);
  const { user } = await openJournal();
  await user.click(screen.getByRole('button', { name: /^Material · / }));
  await user.click(csvButton());
  const drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  expect(await drawer.findByText(/ · \d+ sətir\./)).toBeVisible();
  await waitFor(() => expect(previews.at(-1)).toContain('category=MATERIAL'));
});

test('I-9: another type is not built yet: its note and a disabled «İxrac et»', async () => {
  const { user } = await openJournal();
  await user.click(csvButton());
  const drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  // `fin` is built since S3 FC3, `audit` since LG4: the spraying journal still waits (AN-175).
  await user.selectOptions(drawer.getByRole('combobox', { name: 'Hesabat tipi' }), 'cilame');
  expect(drawer.getByRole('button', { name: 'İxrac et' })).toBeDisabled();
  expect(
    drawer.getByText('Bu hesabat tipi hələ qurulmayıb — backend ixracı gözlənilir (AN-175).'),
  ).toBeVisible();
});

test('I-10: «İxrac et» sends one request on a slow double click and keeps the drawer while it runs', async () => {
  const files = recordRequests('GET', /\/exports$/);
  const { user } = await openJournal();
  await user.click(csvButton());
  const drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  await drawer.findByText(/ · \d+ sətir\./);
  const release = holdRequests('get', '/v1/exports');
  await slowDoubleClick(drawer.getByRole('button', { name: 'İxrac et' }));
  expect(drawer.getByRole('button', { name: 'İxrac et' })).toBeDisabled();
  expect(drawer.getByRole('button', { name: 'Ləğv et' })).toBeDisabled();
  release();
  expect(await screen.findByText('CSV yükləndi — Excel-də açılır')).toBeVisible();
  expect(files).toHaveLength(1);
});

// Gate round 1 (docs/inventory/gates/finance-ziyan-export.md).
test('G-1: the header «İxrac» on the Ziyan tab opens the drawer on the journal with its filters', async () => {
  const previews = recordRequests('GET', /\/exports\/preview$/);
  const { user } = await openJournal();
  await user.click(screen.getByRole('button', { name: /^Material · / }));
  await user.click(screen.getByRole('button', { name: t('finance.export') }));
  const drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  expect(drawer.getByRole('combobox', { name: 'Hesabat tipi' })).toHaveValue('ziyan');
  await waitFor(() => expect(previews.at(-1)).toContain('category=MATERIAL'));
});

// Group gate B19 + B20 round 1 (docs/inventory/gates/fieldwork-b19-b20.md G-9): only «Ziyan jurnalı (filtrə tabe)»
// follows the screen filters (P:14232); fw reads every line (P:14249), tabel the month (P:14259), kvartal every
// kvartal (P:14255).
test('G-9: from the Ziyan search only `ziyan` carries `q`; fw, tabel and kvartal do not', async () => {
  const previews = recordRequests('GET', /\/exports\/preview$/);
  const { user } = await openJournal();
  await user.type(screen.getByLabelText(t('finance.writeOffs.search')), 'Golden');
  await user.click(screen.getByRole('button', { name: t('finance.export') }));
  const drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  const type = drawer.getByRole('combobox', { name: 'Hesabat tipi' });
  const lastOf = (name: string) =>
    new URL(previews.findLast((url) => new URL(url).searchParams.get('type') === name)!);
  await waitFor(() => expect(lastOf('ziyan').searchParams.get('q')).toBe('Golden'));
  for (const name of ['fw', 'tabel', 'kvartal']) {
    await user.selectOptions(type, name);
    await waitFor(() => expect(previews.some((url) => url.includes(`type=${name}`))).toBe(true));
    const params = lastOf(name).searchParams;
    expect(params.get('q')).toBeNull();
    expect(params.get('farmId')).toBe('f1');
  }
  await user.selectOptions(type, 'ziyan');
  await waitFor(() => expect(previews.at(-1)).toContain('type=ziyan'));
  expect(lastOf('ziyan').searchParams.get('q')).toBe('Golden');
});

test('G-2, G-7: the count is read again on every open, «sayılır…» meanwhile; G-3, G-4: file quantities as the prototype', async () => {
  db.writeOffs.push(
    {
      id: 'wo-x1',
      farmId: 'f1',
      businessDate: '2026-10-01',
      category: 'OTHER',
      parcelId: null,
      description: 'Yağ',
      quantityMilli: 500,
      unit: 'litr',
      value: null,
      reason: null,
      materialId: null,
      machineId: null,
      createdByName: 'Elçin Şəfa',
      createdAt: '2026-10-01T10:00:00Z',
    },
    {
      id: 'wo-x2',
      farmId: 'f1',
      businessDate: '2026-10-02',
      category: 'OTHER',
      parcelId: null,
      description: 'Yeşik',
      quantityMilli: 1_500_000,
      unit: 'ədəd',
      value: null,
      reason: null,
      materialId: null,
      machineId: null,
      createdByName: 'Elçin Şəfa',
      createdAt: '2026-10-02T10:00:00Z',
    },
  );
  const { user } = await openJournal();
  await user.click(csvButton());
  let drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  const first = await drawer.findByText(/ · (\d+) sətir\./);
  const count = Number(/ · (\d+) sətir/.exec(first.textContent)?.[1]);
  await user.click(drawer.getByRole('button', { name: 'Ləğv et' }));
  db.writeOffs.push({ ...db.writeOffs.at(-1)!, id: 'wo-x3', createdAt: '2026-10-03T10:00:00Z' });
  const release = holdRequests('get', '/v1/exports/preview');
  await user.click(csvButton());
  drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  expect(await drawer.findByText(t('exports.counting'))).toBeVisible();
  release();
  expect(await drawer.findByText(new RegExp(` · ${count + 1} sətir\\.`))).toBeVisible();
  await user.click(drawer.getByRole('button', { name: 'İxrac et' }));
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  const file = saved.find((item) => item.text)!.text;
  expect(file).toContain('"Yağ";"";"0.5 litr"');
  expect(file).toContain('"Yeşik";"";"1500 ədəd"');
});

// Gate round 2 closeout.
test('R2-1, R2-3: the header «İxrac» opens «Maya dəyəri cədvəli» on the Maya tab and carries its title (P:17128-17129)', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(`${MODULE_PATHS.finance}?tab=cost-price`);
  const header = await screen.findByRole('button', { name: t('finance.export') });
  expect(header).toHaveAttribute('title', 'Bu tabın hesabatını CSV kimi çıxar');
  await user.click(header);
  const drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  expect(drawer.getByRole('combobox', { name: 'Hesabat tipi' })).toHaveValue('maya');
});

test('R2-2: the header «İxrac» does not stretch on a phone when it is the last action', async () => {
  signInAs('baxis@shoomla.az');
  renderApp(`${MODULE_PATHS.finance}?tab=write-offs`);
  expect(await screen.findByRole('button', { name: t('finance.export') })).toHaveClass(
    'max-md:grow-0!',
  );
});
