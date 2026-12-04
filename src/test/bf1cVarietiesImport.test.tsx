// Group BF1x, slice BF1c (owner Q250 a, Q233 b; inventory docs/inventory/drafts/bf1c-varieties-import.md, map
// wiki/prototype/Registry Import Logic.md §1-§4): the Sortlar catalogue header «İmport» / «İxrac». Owner answers: Q160 b
// (all or nothing, a held sort DƏYİŞİKSİZ and never filled), Q161 b + Q162 a («İmport» only where the catalogue is
// written), Q131 b («İxrac» for every reader and «Bütün bağlar»), Q164 a (the owner's template file), Q542 b (the form's
// name length 120), Q640 a + Q449 a (a base sort is held by its stored name and its shown label), AN-11 (a name the same
// product holds), Q642 a (a season or a month name), Q643 a («5», «5 ay», «4-6»), Q645 a («Bütün bağlar» file: one row
// per orchard, «Bağ» last). The mock (MSW) is the backend (BR-101 import, BR-102 export): every status, error, count and
// the file come from it.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { USERS } from '@/mocks/fixtures';
import { VARIETIES } from '@/mocks/plantings';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { slowDoubleClick } from './requests';
import { server } from './server';

const v1 = `${env.apiBaseUrl}/v1`;
const URL_IMPORT = `${v1}/imports/varieties`;
const URL_EXPORT = `${v1}/varieties/export`;
// The owner's file `sources/import-sablonlar/5-sortlar.csv`, byte for byte.
const OWNER_TEMPLATE =
  '﻿Sort adı;Məhsul;Yetişmə;Saxlama\r\nQala alması;Alma;Sentyabr;5 ay\r\nNar Göyçay;Nar;Oktyabr;3 ay\r\n';
const HEAD = 'Sort adı;Məhsul;Yetişmə;Saxlama';
const INFO =
  'Dublikat qaydası: bu bağda həmin məhsulun eyni adlı sortu varsa (baza sortu da) sətir ötürülür, mövcud qeyd dəyişmir. Ya hamısı, ya heç biri: bir XƏTA sətri olsa belə heç nə yazılmır — əvvəl faylı düzəldin.';
const RIPEN_TEXT = (value: string) =>
  `yetişmə tanınmadı: «${value}» — Yay, Yay sonu, Payız və ya ay adı (İyun – Noyabr)`;
const KEEP_TEXT = (value: string) =>
  `saxlama düzgün deyil: «${value}» — tam ay sayı (5 və ya 5 ay) və ya aralıq (4-6), ən az ən çoxdan böyük olmamalıdır`;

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
  const view = renderApp(ROUTES.registryTab('varieties'));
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
  const view = renderApp(ROUTES.registryTab('varieties'));
  await view.user.click(await screen.findByRole('button', { name: 'İxrac' }));
  expect(await screen.findByText('CSV yükləndi — import formatı ilə uyğundur')).toBeInTheDocument();
  expect(saved.map((file) => file.name)).toEqual([`agri-reyestr-varieties-${todayIso()}.csv`]);
  return (await saved[0]!.text).split('\r\n');
};

test('S-1, S-2, B-17, B-18 (Q161 b, Q162 a, Q131 b): «İmport» for the catalogue writers on an orchard, «İxrac» for every reader', async () => {
  for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az']) {
    signInAs(email);
    renderApp(ROUTES.registryTab('varieties'));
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
    renderApp(ROUTES.registryTab('varieties'));
    expect(await screen.findByRole('button', { name: 'İxrac' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'İmport' })).toBeNull();
    cleanup();
  }
  useFarmScopeStore.setState({ selection: 'all' });
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.registryTab('varieties'));
  expect(await screen.findByRole('button', { name: 'İxrac' })).toBeEnabled();
  expect(screen.queryByRole('button', { name: 'İmport' })).toBeNull();
});

test('S-3 .. S-6, B-1, B-2 (Q164 a): the modal, the owner template file, the four fields', async () => {
  const { dialog, paste, user } = await openImport();
  expect(dialog).toHaveAccessibleName('İmport — Sortlar');
  expect(saveButton(dialog)).toBeDisabled();
  await user.click(within(dialog).getByRole('button', { name: 'Nümunə şablon (CSV)' }));
  expect(saved.map((file) => file.name)).toEqual(['import-sablon-varieties.csv']);
  expect(await saved[0]!.text).toBe(OWNER_TEMPLATE);
  paste(OWNER_TEMPLATE);
  expect(mapping(dialog)).toEqual([
    'Sort adı *=Sütun 1 — Sort adı',
    'Məhsul *=Sütun 2 — Məhsul',
    'Yetişmə=Sütun 3 — Yetişmə',
    'Saxlama=Sütun 4 — Saxlama',
    // FX5d (owner Q651 a): the «Bütün bağlar» file's «Bağ» column; the template has none.
    'Bağ=— yoxdur',
  ]);
});

test('B-3, S-16, S-18 (Q642 a, Q643 a): the owner template on Quba Bağı is two YENİ rows', async () => {
  const { dialog, paste } = await openImport();
  paste(OWNER_TEMPLATE);
  await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
  expect(rows(dialog)).toEqual([
    '2 YENİ Qala alması · Alma · Sentyabr · 5 ay',
    '3 YENİ Nar Göyçay · Nar · Oktyabr · 3 ay',
  ]);
  expect(within(dialog).getByText(INFO)).toBeInTheDocument();
  await waitFor(() => expect(saveButton(dialog)).toHaveTextContent('Yaz — 2 qeyd'));
  expect(saveButton(dialog)).toBeEnabled();
});

test('B-4 .. B-12, S-7 .. S-15 (Q542 b, AN-11, Q640 a, Q642 a, Q643 a): the row rules, XƏTA rows, «Yaz — 0 qeyd» off', async () => {
  const { dialog, paste } = await openImport();
  paste(
    [
      HEAD,
      'Qala alması;Alma;Sentyabr;5 ay',
      'Nar Göyçay;Nar;Oktyabr;3 ay',
      'X;Alma;;',
      'Qala alması;Alma;;',
      'Məhsulsuz BF;;Yay;',
      'Naməlum BF;Banan;;',
      'Kiçik hərf BF;alma;Payız;4-6',
      'Yetişməsiz BF;Alma;;',
      ';;;',
      `${'U'.repeat(121)};Alma;;`,
      'Golden Delicious;Alma;;',
      'Golden;Alma;;',
      'Qala alması;Nar;;',
      'Golden Delicious;Nar;;',
      'Ay BF;Alma;xyz;',
      'Saxlama BF;Alma;;abc',
      'Tərs BF;Alma;;6-4',
      'Kəsr BF;Alma;;2,5',
      'Heyva BF;Heyva;;',
    ].join('\n'),
  );
  await counts(dialog, '6 yeni · 2 dəyişiksiz (ötürülür) · 10 xəta');
  expect(rows(dialog)).toEqual([
    '2 YENİ Qala alması · Alma · Sentyabr · 5 ay',
    '3 YENİ Nar Göyçay · Nar · Oktyabr · 3 ay',
    '4 XƏTA X · Alma — ad boş və ya çox qısadır',
    '5 XƏTA Qala alması · Alma — faylda təkrar ad',
    '6 XƏTA Məhsulsuz BF · Yay — məhsul boşdur',
    '7 XƏTA Naməlum BF · Banan — naməlum məhsul «Banan»',
    // P:9513-9514: the product in its own spelling.
    '8 YENİ Kiçik hərf BF · Alma · Payız · 4-6',
    '9 YENİ Yetişməsiz BF · Alma',
    `11 XƏTA ${`${'U'.repeat(121)} · Alma`.slice(0, 90)} — ad 120 simvoldan uzundur`,
    '12 DƏYİŞİKSİZ Golden Delicious · Alma',
    '13 DƏYİŞİKSİZ Golden · Alma',
    '14 YENİ Qala alması · Nar',
    '15 YENİ Golden Delicious · Nar',
    `16 XƏTA Ay BF · Alma · xyz — ${RIPEN_TEXT('xyz')}`,
    `17 XƏTA Saxlama BF · Alma · abc — ${KEEP_TEXT('abc')}`,
    `18 XƏTA Tərs BF · Alma · 6-4 — ${KEEP_TEXT('6-4')}`,
    `19 XƏTA Kəsr BF · Alma · 2,5 — ${KEEP_TEXT('2,5')}`,
    // NT-6 (gate BF1x G-9): the switched-off product is named as switched off.
    '20 XƏTA Heyva BF · Heyva — məhsul «Heyva» deaktivdir',
  ]);
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
});

test('B-13 .. B-15, S-19 (Q160 b, Q642 a, Q643 a): a double click writes once, toast, modal closed, the rows in the catalogue', async () => {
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
      'Qala alması;Alma;Sentyabr;5 ay',
      'Nar Göyçay;Nar;Oktyabr;3 ay',
      'Kiçik hərf BF;alma;Payız;4-6 ay',
      'Avqust BF;Alma;avqust;',
      'İyun BF;Alma;İYUN;4 AY',
      'Golden Delicious;Alma;Yay;1',
    ].join('\n'),
  );
  await counts(dialog, '5 yeni · 1 dəyişiksiz (ötürülür) · 0 xəta');
  await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
  await slowDoubleClick(saveButton(dialog));
  expect(await screen.findByText('İmport: 5 yeni, 1 ötürüldü')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect((await Promise.all(bodies)).filter((body) => !body.dryRun)).toHaveLength(1);
  expect(await screen.findAllByText('Qala alması')).not.toHaveLength(0);
  expect(screen.getAllByText('5-5')).not.toHaveLength(0);
  const of = (name: string) =>
    VARIETIES.find((item) => item.farmId === 'f1' && item.name === name && !item.systemKey);
  expect(of('Qala alması')).toMatchObject({
    productId: 'prd-f1-alma',
    ripening: 'AUTUMN',
    storageMonthsMin: 5,
    storageMonthsMax: 5,
    active: true,
  });
  expect(of('Nar Göyçay')).toMatchObject({
    productId: 'prd-f1-nar',
    ripening: 'AUTUMN',
    storageMonthsMin: 3,
    storageMonthsMax: 3,
  });
  expect(of('Kiçik hərf BF')).toMatchObject({
    productId: 'prd-f1-alma',
    ripening: 'AUTUMN',
    storageMonthsMin: 4,
    storageMonthsMax: 6,
  });
  expect(of('Avqust BF')).toMatchObject({
    ripening: 'LATE_SUMMER',
    storageMonthsMin: null,
    storageMonthsMax: null,
  });
  expect(of('İyun BF')).toMatchObject({
    ripening: 'SUMMER',
    storageMonthsMin: 4,
    storageMonthsMax: 4,
  });
  // Q160 b: the held base sort is never filled or changed.
  expect(VARIETIES.find((item) => item.id === 'var-f1-golden')).toMatchObject({
    ripening: 'AUTUMN',
    storageMonthsMin: 6,
    storageMonthsMax: 8,
  });
});

test('B-15: a failed write toasts and keeps the modal', async () => {
  const { dialog, paste } = await openImport();
  paste([HEAD, 'Qala alması;Alma;Sentyabr;5 ay'].join('\n'));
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
  expect(VARIETIES.some((item) => item.name === 'Qala alması')).toBe(false);
});

test('S-21, S-22, B-19: «İxrac» saves the backend file and toasts, for a read role too', async () => {
  const lines = await exportLines('sahib@shoomla.az');
  expect(lines[0]).toBe('﻿"Sort adı";"Məhsul";"Yetişmə";"Saxlama";"Mənbə";"Status"');
  expect(lines[1]).toBe('"Golden Delicious";"Alma";"Payız";"6-8";"baza";"aktiv"');
  expect(lines).toContain('"Cresthaven";"Şaftalı";"Yay sonu";"";"baza";"aktiv"');
  expect(lines).toContain('"Konfrans";"Armud";"Payız";"4-6";"baza";"aktiv"');
  expect(lines).toContain('"Gülöyşə";"Nar";"Payız";"2-4";"baza";"aktiv"');
  cleanup();
  saved.length = 0;
  expect(await exportLines('muhasib@shoomla.az')).toContain(
    '"Golden Delicious";"Alma";"Payız";"6-8";"baza";"aktiv"',
  );
});

test('B-19, S-22 (Q645 a): «Bütün bağlar» gives each orchard its own rows, «Bağ» last', async () => {
  useFarmScopeStore.setState({ selection: 'all' });
  const lines = await exportLines('sahib@shoomla.az');
  expect(lines[0]).toBe('﻿"Sort adı";"Məhsul";"Yetişmə";"Saxlama";"Mənbə";"Status";"Bağ"');
  expect(lines.filter((line) => line.startsWith('"Golden Delicious";'))).toEqual([
    '"Golden Delicious";"Alma";"Payız";"6-8";"baza";"aktiv";"Quba Bağı"',
    '"Golden Delicious";"Alma";"Payız";"6-8";"baza";"aktiv";"Şamaxı Bağı"',
  ]);
  expect(lines).toContain('"Bayanşirə";"Üzüm";"Payız";"";"baza";"deaktiv";"Şamaxı Bağı"');
});

test('B-20: a failed export toasts and saves nothing', async () => {
  server.use(http.get(URL_EXPORT, () => apiError(503, 'UNAVAILABLE', 'down')));
  signInAs('baxis@shoomla.az');
  const view = renderApp(ROUTES.registryTab('varieties'));
  await view.user.click(await screen.findByRole('button', { name: 'İxrac' }));
  expect(await screen.findByText('Fayl hazırlanmadı — yenidən cəhd edin.')).toBeInTheDocument();
  expect(saved).toHaveLength(0);
});

test('BR-101, BR-102: the mock refuses a non-writer (403) and an unknown orchard (404); a user sort is «əlavə»', async () => {
  const body = (farmId: string) => ({
    farmId,
    csv: `${HEAD}\nA1 BF;Alma;Payız;4-6`,
    dryRun: false,
  });
  expect(await send('muhasib@shoomla.az', 'POST', '/imports/varieties', body('f1'))).toMatchObject({
    status: 403,
    error: { code: 'FORBIDDEN_SCOPE' },
  });
  expect(await send('sahib@shoomla.az', 'POST', '/imports/varieties', body('f1'))).toMatchObject({
    status: 200,
    data: { created: 1 },
  });
  expect(
    (await send('sahib@shoomla.az', 'POST', '/imports/varieties', body('f-none'))).status,
  ).toBe(404);
  // The app's own export reads back in (Q643 a): «4-6» as written.
  const file = await send('baxis@shoomla.az', 'GET', '/varieties/export?farmId=f1');
  expect(file.data?.content.split('\r\n')).toContain(
    '"A1 BF";"Alma";"Payız";"4-6";"əlavə";"aktiv"',
  );
});
