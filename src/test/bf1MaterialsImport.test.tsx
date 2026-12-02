// Group BF, slice BF1 (owner Q250 a; inventory docs/inventory/drafts/bf1-materials-import.md, map
// wiki/prototype/Registry Import Logic.md §1-§4): the Materiallar catalogue header «İmport» / «İxrac». Owner answers:
// Q160 b (all or nothing, an existing name DƏYİŞİKSİZ and never filled), Q161 b + Q162 a («İmport» only where the
// catalogue is written), Q131 b («İxrac» for every reader and «Bütün bağlar»), Q164 a (the owner's template file),
// Q542 b (the form's name length 120), Q637 a (an unknown «Vahid» / «Doza vahidi» is XƏTA), Q638 a («PHI (gün)» maps).
// The mock (MSW) is the backend (BR-96 import, BR-97 export): every status, error, count and the file come from it.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { MATERIALS } from '@/mocks/materials';
import { apiError } from '@/mocks/respond';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { onTestFinished } from 'vitest';
import { slowDoubleClick } from './requests';
import { server } from './server';

const URL_IMPORT = `${env.apiBaseUrl}/v1/imports/materials`;
const URL_EXPORT = `${env.apiBaseUrl}/v1/materials/catalog/export`;
// The owner's file `sources/import-sablonlar/4-materiallar.csv`, byte for byte.
const OWNER_TEMPLATE =
  '﻿Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi\r\nBordo qarışığı;litr;20;14;300;ml/100L\r\nDamcı borusu 16mm;metr;500;;;\r\n';
const HEAD = 'Ad;Vahid;Min qalıq;PHI (gün);Doza norması;Doza vahidi';
const INFO =
  'Dublikat qaydası: bu bağda eyni adlı material varsa sətir ötürülür, mövcud qeyd dəyişmir. Ya hamısı, ya heç biri: bir XƏTA sətri olsa belə heç nə yazılmır — əvvəl faylı düzəldin.';

const saved: { name: string; text: Promise<string> }[] = [];
beforeEach(() => {
  saved.length = 0;
  let blob: Blob | null = null;
  URL.createObjectURL = vi.fn((made: Blob) => {
    blob = made;
    return 'blob:mock';
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    const bytes = blob!.arrayBuffer();
    saved.push({
      name: this.download,
      text: bytes.then((buffer) => new TextDecoder('utf-8', { ignoreBOM: true }).decode(buffer)),
    });
  });
});

async function openImport(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(ROUTES.registryTab('materials'));
  await view.user.click(await screen.findByRole('button', { name: 'İmport' }));
  const dialog = await screen.findByRole('dialog');
  const box = within(dialog).getByRole<HTMLTextAreaElement>('textbox');
  const paste = (text: string) => fireEvent.change(box, { target: { value: text } });
  return { ...view, dialog, paste };
}
const rows = (dialog: HTMLElement) =>
  within(within(dialog).getByRole('list', { name: 'Önizləmə' }))
    .getAllByRole('listitem')
    .map((item) => [...item.children].map((cell) => cell.textContent).join(' '));
const saveButton = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: /^Yaz — / });
const counts = (dialog: HTMLElement, text: string) =>
  within(dialog).findByText(text, {}, { timeout: 6000 });
const mapping = (dialog: HTMLElement) =>
  within(dialog)
    .getAllByRole('combobox')
    .map(
      (select) =>
        `${(select as HTMLSelectElement).labels[0]?.textContent ?? ''}=${(select as HTMLSelectElement).selectedOptions[0]?.textContent ?? ''}`,
    );

test('M-1, M-2, B-14, B-15 (Q161 b, Q162 a, Q131 b): «İmport» for the catalogue writers on an orchard, «İxrac» for every reader', async () => {
  for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az']) {
    signInAs(email);
    renderApp(ROUTES.registryTab('materials'));
    const button = await screen.findByRole('button', { name: 'İmport' });
    expect(button).toHaveAttribute('title', 'CSV faylından və ya Excel-dən yapışdırmaqla gətir');
    expect(screen.getByRole('button', { name: 'İxrac' })).toHaveAttribute(
      'title',
      'Bu tabın siyahısını CSV çıxar — sütunlar import şablonu ilə uyğundur',
    );
    cleanup();
  }
  for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az']) {
    signInAs(email);
    renderApp(ROUTES.registryTab('materials'));
    expect(await screen.findByRole('button', { name: 'İxrac' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'İmport' })).toBeNull();
    cleanup();
  }
  useFarmScopeStore.setState({ selection: 'all' });
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.registryTab('materials'));
  expect(await screen.findByRole('button', { name: 'İxrac' })).toBeEnabled();
  expect(screen.queryByRole('button', { name: 'İmport' })).toBeNull();
});

test('M-3, M-4, M-6, B-1 (Q164 a): the modal, the owner template file, the six fields', async () => {
  const { dialog, paste, user } = await openImport();
  expect(dialog).toHaveAccessibleName('İmport — Materiallar');
  expect(saveButton(dialog)).toBeDisabled();
  await user.click(within(dialog).getByRole('button', { name: 'Nümunə şablon (CSV)' }));
  expect(saved.map((file) => file.name)).toEqual(['import-sablon-materials.csv']);
  expect(await saved[0]!.text).toBe(OWNER_TEMPLATE);
  paste(OWNER_TEMPLATE);
  // Q638 a: «PHI (gün)» maps to its own column (the prototype folds it to «phı» and loses it).
  expect(mapping(dialog)).toEqual([
    'Ad *=Sütun 1 — Ad',
    'Vahid=Sütun 2 — Vahid',
    'Min qalıq=Sütun 3 — Min qalıq',
    'PHI (gün)=Sütun 4 — PHI (gün)',
    'Doza norması=Sütun 5 — Doza norması',
    'Doza vahidi=Sütun 6 — Doza vahidi',
    // FX5d (owner Q651 a): the «Bütün bağlar» file's «Bağ» column; the template has none.
    'Bağ=— yoxdur',
  ]);
});

test('B-2, B-7 (Q638 a, Q160 b): the owner template on Quba Bağı: «Bordo qarışığı» exists, DƏYİŞİKSİZ; the drip pipe YENİ', async () => {
  const { dialog, paste } = await openImport();
  paste(OWNER_TEMPLATE);
  await counts(dialog, '1 yeni · 1 dəyişiksiz (ötürülür) · 0 xəta');
  expect(rows(dialog)).toEqual([
    '2 DƏYİŞİKSİZ Bordo qarışığı · litr · 20 · 14 · 300 · ml/100L',
    '3 YENİ Damcı borusu 16mm · metr · 500',
  ]);
  expect(within(dialog).getByText(INFO)).toBeInTheDocument();
  await waitFor(() => expect(saveButton(dialog)).toHaveTextContent('Yaz — 1 qeyd'));
  expect(saveButton(dialog)).toBeEnabled();
});

test('B-4 .. B-6, B-8 .. B-10 (Q542 b, Q637 a): the row rules, XƏTA rows, «Yaz — 0 qeyd» off', async () => {
  const { dialog, paste } = await openImport();
  paste(
    [
      HEAD,
      'X;ədəd',
      `${'U'.repeat(121)};ədəd`,
      'Təkrar ad;litr',
      'TƏKRAR AD;litr',
      'Rəqəmsiz;ədəd;abc',
      'Mənfi;ədəd;-3',
      'Vergüllü;kq;2,5',
      'Vahidsiz;',
      'Qutulu;qutu',
      'Doza xyz;litr;;;50;xyz',
      'Doza vahidsiz;litr;;;50;',
      'Yarım PHI;litr;;2,5',
      'Qramlı;kq;;7;20;g/100L',
      'karbamid;kq',
      'Anker;ədəd',
    ].join('\n'),
  );
  // A refused file still names a held name DƏYİŞİKSİZ (live run: «karbamid» showed YENİ); a base row by the name the
  // screen and the export show too (Q640 a).
  await counts(dialog, '5 yeni · 2 dəyişiksiz (ötürülür) · 8 xəta');
  expect(rows(dialog)).toEqual([
    '2 XƏTA X · ədəd — ad boş və ya çox qısadır',
    `3 XƏTA ${`${'U'.repeat(121)} · ədəd`.slice(0, 90)} — ad 120 simvoldan uzundur`,
    '4 YENİ Təkrar ad · litr',
    '5 XƏTA TƏKRAR AD · litr — faylda təkrar ad',
    '6 XƏTA Rəqəmsiz · ədəd · abc — «Min qalıq» rəqəm deyil: abc',
    '7 XƏTA Mənfi · ədəd · -3 — «Min qalıq» rəqəm deyil: -3',
    '8 YENİ Vergüllü · kq · 2.5',
    '9 YENİ Vahidsiz',
    '10 XƏTA Qutulu · qutu — vahid tanınmadı: «qutu» — əvvəl Reyestr → Vahidlər',
    '11 XƏTA Doza xyz · litr · 50 · xyz — doza vahidi tanınmadı: «xyz» — ml/100L, g/100L, L/ha və ya kq/ha',
    '12 YENİ Doza vahidsiz · litr · 50',
    '13 XƏTA Yarım PHI · litr · 2.5 — «PHI (gün)» 0 – 3650 arası tam gün olmalıdır: 2,5',
    '14 YENİ Qramlı · kq · 7 · 20 · g/100L',
    '15 DƏYİŞİKSİZ karbamid · kq',
    '16 DƏYİŞİKSİZ Anker · ədəd',
  ]);
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
});

test('B-11, M-14, M-16 (Q160 b): a double click writes once, toast, modal closed, the rows in the catalogue', async () => {
  const bodies: Promise<{ dryRun: boolean }>[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url === URL_IMPORT) {
      bodies.push(request.clone().json() as Promise<{ dryRun: boolean }>);
    }
  };
  server.events.on('request:start', onRequest);
  onTestFinished(() => {
    server.events.removeListener('request:start', onRequest);
  });
  const { dialog, paste } = await openImport();
  paste(
    [
      HEAD,
      'Damcı borusu 16mm;metr;500;;;',
      'Mis tozu;kq;2,5;21;300;',
      'Vahidsiz BF;;;;;',
      'Bordo qarışığı;litr;20;14;300;ml/100L',
    ].join('\n'),
  );
  await counts(dialog, '3 yeni · 1 dəyişiksiz (ötürülür) · 0 xəta');
  await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
  await slowDoubleClick(saveButton(dialog));
  expect(await screen.findByText('İmport: 3 yeni, 1 ötürüldü')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect((await Promise.all(bodies)).filter((body) => !body.dryRun)).toHaveLength(1);
  expect(await screen.findAllByText('Mis tozu')).not.toHaveLength(0);
  const of = (name: string) => MATERIALS.find((item) => item.farmId === 'f1' && item.name === name);
  expect(of('Damcı borusu 16mm')).toMatchObject({
    unit: 'metr',
    category: 'INVENTORY',
    minStockMilli: 500_000,
    dose: null,
  });
  // PHI or a dose makes a preparation; a dose without its unit is ml/100L (P:9536).
  expect(of('Mis tozu')).toMatchObject({
    unit: 'kq',
    category: 'AGROCHEMICAL',
    minStockMilli: 2_500,
    phiDays: 21,
    dose: { unit: 'ML_PER_100L', normMilli: 300_000 },
  });
  expect(of('Vahidsiz BF')).toMatchObject({ unit: 'ədəd', category: 'INVENTORY' });
  // Q160 b: the existing row is never filled.
  expect(of('Bordo qarışığı')).toMatchObject({
    unit: 'kq',
    dose: { unit: 'KG_PER_HA', normMilli: 3_000 },
  });
  expect(of('Bordo qarışığı')?.phiDays).toBeUndefined();
});

test('B-12: a failed write toasts and keeps the modal', async () => {
  const { dialog, paste } = await openImport();
  paste([HEAD, 'Damcı borusu 16mm;metr;500;;;'].join('\n'));
  await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
  await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
  server.use(
    http.post(URL_IMPORT, async ({ request }) => {
      const body = (await request.clone().json()) as { dryRun?: boolean };
      return body.dryRun ? undefined : apiError(503, 'UNAVAILABLE', 'down');
    }),
  );
  fireEvent.click(saveButton(dialog));
  expect(
    await screen.findByText('Server müvəqqəti məşğuldur — bir az sonra yenidən cəhd edin.'),
  ).toBeInTheDocument();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(MATERIALS.some((item) => item.name === 'Damcı borusu 16mm')).toBe(false);
});

test('M-18, M-19, B-16: «İxrac» saves the backend file and toasts', async () => {
  signInAs('sahib@shoomla.az');
  const view = renderApp(ROUTES.registryTab('materials'));
  await view.user.click(await screen.findByRole('button', { name: 'İxrac' }));
  expect(await screen.findByText('CSV yükləndi — import formatı ilə uyğundur')).toBeInTheDocument();
  expect(saved.map((file) => file.name)).toEqual([`agri-reyestr-materials-${todayIso()}.csv`]);
  const lines = (await saved[0]!.text).split('\r\n');
  expect(lines[0]).toBe(
    '﻿"Ad";"Vahid";"Min qalıq";"PHI (gün)";"Doza norması";"Doza vahidi";"Mənbə";"Status"',
  );
  // Q640 a: a base row by the name the screen shows, «baza», name and unit only (P:14301-14303).
  expect(lines[1]).toBe('"Parsinka (stolba)";"ədəd";"";"";"";"";"baza";"aktiv"');
  expect(lines).toContain('"Əlcək";"ədəd";"10";"";"";"";"əlavə";"aktiv"');
  expect(lines).toContain('"Bordo qarışığı";"kq";"";"";"3";"kq/ha";"əlavə";"aktiv"');
  // PHI 0 is no value (values > 0 only, P:14303); a switched-off row «deaktiv».
  expect(lines).toContain('"Mis kuporosu";"kq";"";"";"";"";"əlavə";"deaktiv"');
});

test('M-20, B-19 (Q645 a, gate BF1x G-3): «Bütün bağlar» gives each orchard its own rows, «Bağ» last, as the other catalogue exports', async () => {
  useFarmScopeStore.setState({ selection: 'all' });
  signInAs('sahib@shoomla.az');
  const view = renderApp(ROUTES.registryTab('materials'));
  await view.user.click(await screen.findByRole('button', { name: 'İxrac' }));
  expect(await screen.findByText('CSV yükləndi — import formatı ilə uyğundur')).toBeInTheDocument();
  const lines = (await saved[0]!.text).split('\r\n');
  expect(lines[0]).toBe(
    '﻿"Ad";"Vahid";"Min qalıq";"PHI (gün)";"Doza norması";"Doza vahidi";"Mənbə";"Status";"Bağ"',
  );
  // The same base row once per orchard (it was once in the whole file before Q645 a).
  expect(lines.filter((line) => line.startsWith('"Parsinka (stolba)";'))).toEqual([
    '"Parsinka (stolba)";"ədəd";"";"";"";"";"baza";"aktiv";"Quba Bağı"',
    '"Parsinka (stolba)";"ədəd";"";"";"";"";"baza";"aktiv";"Şamaxı Bağı"',
  ]);
  expect(lines).toContain('"Əlcək";"ədəd";"10";"";"";"";"əlavə";"aktiv";"Quba Bağı"');
});

test('B-17: a failed export toasts and saves nothing', async () => {
  server.use(http.get(URL_EXPORT, () => apiError(503, 'UNAVAILABLE', 'down')));
  signInAs('baxis@shoomla.az');
  const view = renderApp(ROUTES.registryTab('materials'));
  await view.user.click(await screen.findByRole('button', { name: 'İxrac' }));
  expect(await screen.findByText('Fayl hazırlanmadı — yenidən cəhd edin.')).toBeInTheDocument();
  expect(saved).toHaveLength(0);
});

test('BR-96: the mock refuses a non-writer (403) and an unknown orchard (404)', async () => {
  const { materialFileApi } = await import('@/features/registry/api/materialsApi');
  const dryRun = (farmId: string) =>
    materialFileApi.importCatalog({ farmId, csv: `${HEAD}\nA1;ədəd;;;;`, dryRun: true });
  signInAs('muhasib@shoomla.az');
  renderApp(ROUTES.registryTab('materials'));
  await screen.findByRole('button', { name: 'İxrac' });
  await expect(dryRun('f1')).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN_SCOPE' });
  cleanup();
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.registryTab('materials'));
  await screen.findByRole('button', { name: 'İmport' });
  await expect(dryRun('f1')).resolves.toMatchObject({ dryRun: true, created: 1 });
  await expect(dryRun('f-none')).rejects.toHaveProperty('name', 'ApiError');
});
