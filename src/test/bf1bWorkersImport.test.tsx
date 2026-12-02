// Group BF1x, slice BF1b (owner Q250 a; inventory docs/inventory/drafts/bf1b-workers-categories-import.md, map
// wiki/prototype/Registry Import Logic.md §1-§4): the Günəmuzd kateqoriyaları catalogue header «İmport» / «İxrac». Owner
// answers: Q160 b (all or nothing, an existing name DƏYİŞİKSİZ and never filled), Q161 b + Q162 a («İmport» only where
// the catalogue is written), Q131 b («İxrac» for every reader and «Bütün bağlar»), Q164 a (the owner's template file),
// Q542 b (the form's name length 120), Q641 a (an empty «Kişi ₼/gün» is XƏTA), Q645 a («Bütün bağlar» file: one row per
// orchard, «Bağ» last), Q650 a (a name a person of the orchard holds is XƏTA). The mock (MSW) is the backend (BR-99
// import, BR-100 export): every status, error, count and the file come from it.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { WORKER_CATEGORIES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { slowDoubleClick } from './requests';
import { server } from './server';

const v1 = `${env.apiBaseUrl}/v1`;
const URL_IMPORT = `${v1}/imports/worker-categories`;
const URL_EXPORT = `${v1}/worker-categories/export`;
// The owner's file `sources/import-sablonlar/3-gunemuzd-kateqoriyalari.csv`, byte for byte.
const OWNER_TEMPLATE =
  '﻿Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün\r\nBudama ustası;35;30\r\nYığım fəhləsi;25;25\r\n';
const HEAD = 'Kateqoriya adı;Kişi ₼/gün;Qadın ₼/gün';
const INFO =
  'Dublikat qaydası: bu bağda eyni adlı kateqoriya varsa sətir ötürülür, mövcud qeyd dəyişmir. Ya hamısı, ya heç biri: bir XƏTA sətri olsa belə heç nə yazılmır — əvvəl faylı düzəldin.';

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

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const json = (await response.json()) as {
    data?: { content: string; created: number };
    error?: { code: string };
  };
  return { status: response.status, ...json };
}

async function openImport(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(ROUTES.registryTab('workers'));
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
const exportLines = async (email: string) => {
  signInAs(email);
  const view = renderApp(ROUTES.registryTab('workers'));
  await view.user.click(await screen.findByRole('button', { name: 'İxrac' }));
  expect(await screen.findByText('CSV yükləndi — import formatı ilə uyğundur')).toBeInTheDocument();
  expect(saved.map((file) => file.name)).toEqual([`agri-reyestr-workers-${todayIso()}.csv`]);
  return (await saved[0]!.text).split('\r\n');
};

test('W-1, W-2, B-15, B-16 (Q161 b, Q162 a, Q131 b): «İmport» for the catalogue writers on an orchard, «İxrac» for every reader', async () => {
  for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az']) {
    signInAs(email);
    renderApp(ROUTES.registryTab('workers'));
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
    renderApp(ROUTES.registryTab('workers'));
    expect(await screen.findByRole('button', { name: 'İxrac' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'İmport' })).toBeNull();
    cleanup();
  }
  useFarmScopeStore.setState({ selection: 'all' });
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.registryTab('workers'));
  expect(await screen.findByRole('button', { name: 'İxrac' })).toBeEnabled();
  expect(screen.queryByRole('button', { name: 'İmport' })).toBeNull();
});

test('W-3, W-4, W-6, B-1, B-2 (Q164 a): the modal, the owner template file, the three fields', async () => {
  const { dialog, paste, user } = await openImport();
  expect(dialog).toHaveAccessibleName('İmport — Günəmuzd kateqoriyaları');
  expect(saveButton(dialog)).toBeDisabled();
  await user.click(within(dialog).getByRole('button', { name: 'Nümunə şablon (CSV)' }));
  expect(saved.map((file) => file.name)).toEqual(['import-sablon-workers.csv']);
  expect(await saved[0]!.text).toBe(OWNER_TEMPLATE);
  paste(OWNER_TEMPLATE);
  expect(mapping(dialog)).toEqual([
    'Kateqoriya adı *=Sütun 1 — Kateqoriya adı',
    'Kişi ₼/gün=Sütun 2 — Kişi ₼/gün',
    'Qadın ₼/gün=Sütun 3 — Qadın ₼/gün',
    // FX5d (owner Q651 a): the «Bütün bağlar» file's «Bağ» column; the template has none.
    'Bağ=— yoxdur',
  ]);
});

test('B-3, W-13 (Q160 b): the owner template on Quba Bağı: «Yığım fəhləsi» (off) is held, DƏYİŞİKSİZ; «Budama ustası» YENİ', async () => {
  const { dialog, paste } = await openImport();
  paste(OWNER_TEMPLATE);
  await counts(dialog, '1 yeni · 1 dəyişiksiz (ötürülür) · 0 xəta');
  expect(rows(dialog)).toEqual([
    '2 YENİ Budama ustası · 35 · 30',
    '3 DƏYİŞİKSİZ Yığım fəhləsi · 25 · 25',
  ]);
  expect(within(dialog).getByText(INFO)).toBeInTheDocument();
  await waitFor(() => expect(saveButton(dialog)).toHaveTextContent('Yaz — 1 qeyd'));
  expect(saveButton(dialog)).toBeEnabled();
});

test('B-4 .. B-10, W-7 .. W-12 (Q542 b, Q641 a, Q650 a): the row rules, XƏTA rows, «Yaz — 0 qeyd» off', async () => {
  const { dialog, paste } = await openImport();
  paste(
    [
      HEAD,
      'X;10;',
      `${'U'.repeat(121)};10;`,
      'Budama ustası;35;30',
      'BUDAMA USTASI;40;',
      'Mənfi BF;-5;',
      'Hərf BF;abc;',
      'Onluq BF;22,5;0',
      'Tarifsiz BF;;',
      'Yalnız qadın BF;;18',
      'Sıfır BF;0;',
      'Böyük BF;1000001;',
      'Qadın mənfi;20;-1',
      ';;',
      'Həmyəlidən gələnlər;30;',
      'Elşən Quliyev;30;',
    ].join('\n'),
  );
  await counts(dialog, '2 yeni · 1 dəyişiksiz (ötürülür) · 11 xəta');
  expect(rows(dialog)).toEqual([
    '2 XƏTA X · 10 — ad boş və ya çox qısadır',
    `3 XƏTA ${`${'U'.repeat(121)} · 10`.slice(0, 90)} — ad 120 simvoldan uzundur`,
    '4 YENİ Budama ustası · 35 · 30',
    '5 XƏTA BUDAMA USTASI · 40 — faylda təkrar ad',
    '6 XƏTA Mənfi BF · -5 — «Kişi ₼/gün» rəqəm deyil: -5',
    '7 XƏTA Hərf BF · abc — «Kişi ₼/gün» rəqəm deyil: abc',
    '8 YENİ Onluq BF · 22.5 · 0',
    '9 XƏTA Tarifsiz BF — «Kişi ₼/gün» boşdur',
    '10 XƏTA Yalnız qadın BF · 18 — «Kişi ₼/gün» boşdur',
    '11 XƏTA Sıfır BF · 0 — «Kişi ₼/gün» 0-dan böyük, ən çox 1 000 000 olmalıdır: 0',
    '12 XƏTA Böyük BF · 1000001 — «Kişi ₼/gün» 0-dan böyük, ən çox 1 000 000 olmalıdır: 1000001',
    '13 XƏTA Qadın mənfi · 20 · -1 — «Qadın ₼/gün» rəqəm deyil: -1',
    '15 DƏYİŞİKSİZ Həmyəlidən gələnlər · 30',
    '16 XƏTA Elşən Quliyev · 30 — bu ad İşçilər siyahısında var',
  ]);
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
});

test('B-11, B-12, W-15, W-19 (Q160 b): a double click writes once, toast, modal closed, the rows in the catalogue', async () => {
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
  paste([HEAD, 'Budama ustası;35;30', 'Onluq BF;22,5;0', 'Həmyəlidən gələnlər;30;'].join('\n'));
  await counts(dialog, '2 yeni · 1 dəyişiksiz (ötürülür) · 0 xəta');
  await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
  await slowDoubleClick(saveButton(dialog));
  expect(await screen.findByText('İmport: 2 yeni, 1 ötürüldü')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect((await Promise.all(bodies)).filter((body) => !body.dryRun)).toHaveLength(1);
  expect(await screen.findAllByText('Onluq BF')).not.toHaveLength(0);
  const of = (name: string) =>
    WORKER_CATEGORIES.find((item) => item.farmId === 'f1' && item.name === name);
  expect(of('Budama ustası')).toMatchObject({
    kind: 'DAILY',
    rate: 3500,
    rateFemale: 3000,
    schedule: null,
    active: true,
  });
  // «0» is no women's rate (the form's rule, P:9531).
  expect(of('Onluq BF')).toMatchObject({ rate: 2250, rateFemale: null });
  // Q160 b: the existing row is never filled or changed.
  expect(of('Həmyəlidən gələnlər')).toMatchObject({ rate: 2500, rateFemale: 2000 });
});

test('B-13: a failed write toasts and keeps the modal', async () => {
  const { dialog, paste } = await openImport();
  paste([HEAD, 'Budama ustası;35;30'].join('\n'));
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
  expect(WORKER_CATEGORIES.some((item) => item.name === 'Budama ustası')).toBe(false);
});

test('W-21, W-22, B-17, B-18: «İxrac» saves the backend file and toasts, for a read role too', async () => {
  const lines = await exportLines('sahib@shoomla.az');
  expect(lines[0]).toBe('﻿"Kateqoriya adı";"Kişi ₼/gün";"Qadın ₼/gün";"Mənbə";"Status"');
  expect(lines[1]).toBe('"Həmyəlidən gələnlər";"25";"20";"əlavə";"aktiv"');
  expect(lines).toContain('"Qonaqkənddən";"25";"";"əlavə";"aktiv"');
  expect(lines).toContain('"Yığım fəhləsi";"25";"25";"əlavə";"deaktiv"');
  cleanup();
  saved.length = 0;
  expect(await exportLines('muhasib@shoomla.az')).toContain(
    '"Həmyəlidən gələnlər";"25";"20";"əlavə";"aktiv"',
  );
});

test('B-20, W-23 (Q645 a): «Bütün bağlar» gives each orchard its own rows, «Bağ» last', async () => {
  useFarmScopeStore.setState({ selection: 'all' });
  const lines = await exportLines('sahib@shoomla.az');
  expect(lines[0]).toBe('﻿"Kateqoriya adı";"Kişi ₼/gün";"Qadın ₼/gün";"Mənbə";"Status";"Bağ"');
  const hemyeli = lines.filter((line) => line.startsWith('"Həmyəlidən gələnlər";'));
  expect(hemyeli).toEqual([
    '"Həmyəlidən gələnlər";"25";"20";"əlavə";"aktiv";"Quba Bağı"',
    '"Həmyəlidən gələnlər";"25";"20";"əlavə";"aktiv";"Şamaxı Bağı"',
  ]);
});

test('B-19: a failed export toasts and saves nothing', async () => {
  server.use(http.get(URL_EXPORT, () => apiError(503, 'UNAVAILABLE', 'down')));
  signInAs('baxis@shoomla.az');
  const view = renderApp(ROUTES.registryTab('workers'));
  await view.user.click(await screen.findByRole('button', { name: 'İxrac' }));
  expect(await screen.findByText('Fayl hazırlanmadı — yenidən cəhd edin.')).toBeInTheDocument();
  expect(saved).toHaveLength(0);
});

test('BR-99, BR-100: the mock refuses a non-writer (403) and an unknown orchard (404); no rates without money read', async () => {
  const body = (farmId: string) => ({ farmId, csv: `${HEAD}\nA1;10;`, dryRun: true });
  expect(
    await send('muhasib@shoomla.az', 'POST', '/imports/worker-categories', body('f1')),
  ).toMatchObject({ status: 403, error: { code: 'FORBIDDEN_SCOPE' } });
  expect(
    await send('sahib@shoomla.az', 'POST', '/imports/worker-categories', body('f1')),
  ).toMatchObject({ status: 200, data: { created: 1 } });
  expect(
    (await send('sahib@shoomla.az', 'POST', '/imports/worker-categories', body('f-none'))).status,
  ).toBe(404);
  // The Operator reads the catalogue without money (3.10-registry.md:68 ²): the rate cells stay empty.
  const file = await send('operator@shoomla.az', 'GET', '/worker-categories/export?farmId=f1');
  expect(file.data?.content.split('\r\n')[1]).toBe('"Həmyəlidən gələnlər";"";"";"əlavə";"aktiv"');
});
