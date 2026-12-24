import { screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { createSessionBridge } from '@/features/auth';
import { exportsApi } from '@/features/exports/api/exportsApi';
import { ALL_FARMS } from '@/features/farm-scope';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { materialsApi } from '@/features/materials/api/materialsApi';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { configureApiAuth } from '@/shared/api';
import { MODULE_PATHS } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { BASE_TERMS } from './terms';

// S3 B10a (audit M-03, AN-89): Materiallar «İxrac» and the stock CSV «Anbar balansı» (inventory
// docs/inventory/drafts/materials-export.md, map wiki/prototype/Materials Stock Logic.md §3, §12, P:14265-14268).
const t = i18n.t.bind(i18n);
const HEAD =
  '"Material";"Vəziyyət";"Bağ";"Yer";"Miqdar";"Vahid";"Qiymət (₼/vahid)";"Silinmiş cərgəyə istinad"';

const saved: { name: string; text: string }[] = [];
beforeEach(() => {
  saved.length = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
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

async function openExport(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  const button = screen.getByRole('button', { name: 'İxrac' });
  expect(button).toHaveAttribute('title', 'Bu tabın hesabatını CSV kimi çıxar');
  await view.user.click(button);
  const drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  return { ...view, drawer };
}

type ExportView = Awaited<ReturnType<typeof openExport>>;
async function download(drawer: ExportView['drawer'], user: ExportView['user']) {
  await drawer.findByText(/ · \d+ sətir\./);
  await user.click(drawer.getByRole('button', { name: 'İxrac et' }));
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  return saved
    .find((item) => item.text)!
    .text.slice(1)
    .split('\r\n');
}

async function recordCount(farmId: string | null) {
  configureApiAuth(createSessionBridge(() => undefined));
  const { states } = await materialsApi.summary(farmId);
  return (states.IN_FIELD ?? 0) + states.IN_STOCK + states.UNUSABLE;
}

test('I-1 .. I-5, I-13: «İxrac» opens the drawer on «Anbar balansı»; the file has the stock header', async () => {
  const { user, drawer } = await openExport();
  expect(drawer.getByRole('combobox', { name: 'Hesabat tipi' })).toHaveValue('anbar');
  const count = await recordCount('f1');
  expect(
    await drawer.findByText(
      `Anbar balansı (materiallar + istinad bayrağı) — Quba Bağı (yuxarıda seçilmiş bağ) · ${String(count)} sətir.`,
    ),
  ).toBeVisible();
  const lines = await download(drawer, user);
  expect(await screen.findByText('CSV yükləndi — Excel-də açılır')).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Hesabat ixracı' })).toBeNull());
  expect(saved.find((item) => item.name)?.name).toBe(`agri-anbar-${todayIso()}.csv`);
  expect(saved.find((item) => item.text)!.text.startsWith('﻿')).toBe(true);
  expect(lines[0]).toBe(HEAD);
  expect(lines).toHaveLength(count + 1);
});

test('I-6 .. I-9: one row per screen record: field records and trees, batches, Yararsız lines', async () => {
  const { user, drawer } = await openExport();
  const lines = await download(drawer, user);
  const states = lines.slice(1).map((line) => line.split(';')[1]);
  configureApiAuth(createSessionBridge(() => undefined));
  const summary = await materialsApi.summary('f1');
  expect(states.filter((state) => state === '"Sahədə işlək"')).toHaveLength(
    summary.states.IN_FIELD ?? 0,
  );
  expect(states.filter((state) => state === '"Anbarda"')).toHaveLength(summary.states.IN_STOCK);
  expect(states.filter((state) => state === '"Yararsız"')).toHaveLength(summary.states.UNUSABLE);
  // An orphan field record, priced 3 ₼ (seed fm-4): raw qty, price with no grouping, «BƏLİ».
  expect(lines).toContain(
    '"Anker";"Sahədə işlək";"Quba Bağı";"Alma · 1-ci kvartal · cərgə 1–90";"120";"ədəd";"3";"BƏLİ"',
  );
  // A tree row has no price and no orphan flag.
  expect(
    lines.some(
      (line) =>
        /^"Ağac \(Alma\) — [^"]+";"Sahədə işlək";"Quba Bağı";"Alma · /.test(line) &&
        line.endsWith(';"ədəd";"";""'),
    ),
  ).toBe(true);
  // A batch: Yer is its line «{doc} · {date}», qty with a decimal comma, price a plain number.
  const batch = db.stockBatches.find(
    (item) => item.farmId === 'f1' && item.inStockMilli > 0 && item.effectivePrice !== null,
  )!;
  const qty = String(batch.inStockMilli / 1000).replace('.', ',');
  const price = String(batch.effectivePrice! / 100).replace('.', ',');
  expect(
    lines.some(
      (line) =>
        line.startsWith(`"${batch.materialName}";"Anbarda";"Quba Bağı";"${batch.docNo} · `) &&
        line.endsWith(`;"${qty}";"${batch.unit}";"${price}";""`),
    ),
  ).toBe(true);
});

test('I-7: a decimal qty keeps its comma, no thousands grouping', async () => {
  const batch = db.stockBatches.find((item) => item.farmId === 'f1' && item.inStockMilli > 0)!;
  batch.inStockMilli = 1_234_560;
  const { user, drawer } = await openExport();
  const lines = await download(drawer, user);
  expect(
    lines.some((line) => line.includes(`"${batch.docNo} · `) && line.includes(';"1234,56";')),
  ).toBe(true);
});

test('I-10, I-2: without money the price column is gone and the money types are not offered', async () => {
  const { user, drawer } = await openExport('operator@shoomla.az');
  expect(
    within(drawer.getByRole('combobox', { name: 'Hesabat tipi' }))
      .getAllByRole('option')
      .map((item) => (item as HTMLOptionElement).value),
    // Q131 b: only the types of modules the Operator reads (no Maliyyə, no Bağlar & Torpaq).
  ).toEqual(['fw', 'anbar', 'cilame', 'tabel']);
  const lines = await download(drawer, user);
  expect(lines[0]).toBe(HEAD.replace(';"Qiymət (₼/vahid)"', ''));
  expect(lines[1]!.split(';')).toHaveLength(7);
  expect(lines).toContain(
    '"Anker";"Sahədə işlək";"Quba Bağı";"Alma · 1-ci kvartal · cərgə 1–90";"120";"ədəd";"BƏLİ"',
  );
  expect(await screen.findByText('CSV yükləndi — Excel-də açılır')).toBeVisible();
});

test('I-11: «Bütün bağlar» lists every farm with its name', async () => {
  const previews = recordRequests('GET', /\/exports\/preview/);
  const { user, drawer } = await openExportAll();
  const count = await recordCount(null);
  expect(
    await drawer.findByText(new RegExp(`— bütün bağlar · ${String(count)} sətir\\.`)),
  ).toBeVisible();
  // «Bütün bağlar» is `farmId=all` on the wire (BW8a, owner Q446 a).
  expect(new URL(previews.at(-1) ?? '').searchParams.get('farmId')).toBe('all');
  const lines = await download(drawer, user);
  const farms = new Set(lines.slice(1).map((line) => line.split(';')[2]));
  expect(farms.size).toBeGreaterThan(1);
});

async function openExportAll() {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: ALL_FARMS });
  const view = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  await view.user.click(screen.getByRole('button', { name: 'İxrac' }));
  const drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  return { ...view, drawer };
}

test('I-12: the category card and the search do not filter the file', async () => {
  const previews = recordRequests('GET', /\/exports\/preview/);
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  await screen.findByText(t('materials.stock.footNote', BASE_TERMS));
  await user.type(screen.getByRole('textbox', { name: t('materials.stock.searchLabel') }), 'Anker');
  await user.click(screen.getByRole('button', { name: 'İxrac' }));
  const drawer = within(await screen.findByRole('dialog', { name: 'Hesabat ixracı' }));
  const count = await recordCount('f1');
  expect(await drawer.findByText(new RegExp(` · ${String(count)} sətir\\.`))).toBeVisible();
  expect(previews.at(-1)).not.toMatch(/[?&]q=/);
});

test('I-1: Baxış reads the view and exports too', async () => {
  const { drawer } = await openExport('baxis@shoomla.az');
  expect(drawer.getByRole('combobox', { name: 'Hesabat tipi' })).toHaveValue('anbar');
  expect(await drawer.findByText(/ · \d+ sətir\./)).toBeVisible();
});

// ---- gate round 1 ----

test('Q131 b (replaces B10a G-1): the Operator gets no Ziyan journal; the backend answers 403 for it', async () => {
  const { drawer } = await openExport('operator@shoomla.az');
  const options = within(drawer.getByRole('combobox', { name: 'Hesabat tipi' }))
    .getAllByRole('option')
    .map((item) => (item as HTMLOptionElement).value);
  expect(options).not.toContain('ziyan');
  expect(options).not.toContain('kvartal');
  await expect(exportsApi.preview('ziyan', { farmId: 'f1' })).rejects.toMatchObject({
    status: 403,
  });
  await expect(exportsApi.file('ziyan', { farmId: 'f1' })).rejects.toMatchObject({ status: 403 });
  // B20c B-12: no «Bağlar & Torpaq» for the Operator, so no kvartal list either.
  await expect(exportsApi.file('kvartal', { farmId: 'f1' })).rejects.toMatchObject({
    status: 403,
  });
});

test('Q131 b: the Mühasib gets the types of the modules it reads, no field-work files', async () => {
  const { drawer } = await openExport('muhasib@shoomla.az');
  expect(
    within(drawer.getByRole('combobox', { name: 'Hesabat tipi' }))
      .getAllByRole('option')
      .map((item) => (item as HTMLOptionElement).value),
  ).toEqual(['ziyan', 'fin', 'maya', 'mayaiz', 'audit', 'anbar', 'kvartal']);
  await expect(exportsApi.preview('fw', { farmId: 'f1' })).rejects.toMatchObject({ status: 403 });
  await expect(exportsApi.preview('tabel', { farmId: 'f1' })).rejects.toMatchObject({
    status: 403,
  });
});

test('Q131 b: the Aqronom reads Bağlar & Torpaq, so the kvartal file is not refused for its role', async () => {
  signInAs('aqronom@shoomla.az');
  configureApiAuth(createSessionBridge(() => undefined));
  // Built in S3 B20c (AN-156): the four Quba kvartals.
  await expect(exportsApi.preview('kvartal', { farmId: 'f1' })).resolves.toEqual({
    rowCount: 4,
    rowCountCapped: false,
  });
  await expect(exportsApi.preview('anbar', { farmId: 'f1' })).rejects.toMatchObject({
    status: 403,
  });
});

test('G-2: the header «İxrac» keeps its width on a phone (P:275)', async () => {
  signInAs('operator@shoomla.az');
  renderApp(MODULE_PATHS.materials);
  const button = await screen.findByRole('button', { name: 'İxrac' });
  expect(button).toHaveClass('max-md:grow-0!');
  expect(button).not.toHaveClass('flex-1');
});
