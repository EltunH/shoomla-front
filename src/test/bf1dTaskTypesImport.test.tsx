// Group BF1x, slice BF1d (owner Q250 a; inventory docs/inventory/drafts/bf1d-operation-types-import.md, map
// wiki/prototype/Registry Import Logic.md §1-§4): the Əməliyyatlar catalogue header «İmport» / «İxrac». Owner answers:
// Q160 b (all or nothing, a held task DƏYİŞİKSİZ and never filled), Q161 b + Q162 a («İmport» only where the catalogue
// is written), Q131 b («İxrac» for every reader and «Bütün bağlar»), Q164 a (the owner's template file), Q542 b (the
// form's name length 120), Q640 a + Q449 a (a base task is held by its stored name and its shown label), AN-11, Q637 a
// precedent («Vahid» an active unit, else XƏTA), Q236 a (a norm is empty or above 0), Q644 a (an empty «Vahid» is
// «cərgə», the export's «müşahidə (kəmiyyətsiz)» an observation task), Q645 a («Bütün bağlar» file: one row per orchard,
// «Bağ» last). The mock (MSW) is the backend (BR-103 import, BR-104 export): every status, error, count and the file
// come from it; the norm is the orchard's hand norm of BR-29.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { TASK_TYPES } from '@/mocks/fieldWork';
import { USERS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { slowDoubleClick } from './requests';
import { server } from './server';

const v1 = `${env.apiBaseUrl}/v1`;
const URL_IMPORT = `${v1}/imports/task-types`;
const URL_EXPORT = `${v1}/task-types/export`;
// The owner's file `sources/import-sablonlar/6-emeliyyat-novleri.csv`, byte for byte.
const OWNER_TEMPLATE =
  '﻿Ad;Vahid;Norma (adambaşı/gün)\r\nKöklərin açılması;cərgə;8\r\nQış budaması;ağac;40\r\n';
const HEAD = 'Ad;Vahid;Norma (adambaşı/gün)';
const INFO =
  'Dublikat qaydası: bu bağda eyni adlı əməliyyat varsa (baza əməliyyatı da) sətir ötürülür, mövcud qeyd və norması dəyişmir. Boş «Vahid» cərgə sayılır. Ya hamısı, ya heç biri: bir XƏTA sətri olsa belə heç nə yazılmır — əvvəl faylı düzəldin.';
const UNIT_TEXT = (value: string) => `vahid tanınmadı: «${value}» — əvvəl Reyestr → Vahidlər`;
const NUMBER_TEXT = (value: string) => `«Norma (adambaşı/gün)» rəqəm deyil: ${value}`;
const ZERO_TEXT = 'Norma 0-dan böyük rəqəm olmalıdır (məs. 400 və ya 1,5).';
const OBSERVATION_TEXT = 'müşahidə işinin norması olmur — «Norma» boş qalmalıdır';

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
    data?: { content: string; created: number; skipped: unknown[] };
    error?: { code: string };
  };
  return { status: response.status, ...json };
}

async function openImport(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(ROUTES.registryTab('tasks'));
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
  const view = renderApp(ROUTES.registryTab('tasks'));
  await view.user.click(await screen.findByRole('button', { name: 'İxrac' }));
  expect(await screen.findByText('CSV yükləndi — import formatı ilə uyğundur')).toBeInTheDocument();
  expect(saved.map((file) => file.name)).toEqual([`agri-reyestr-tasks-${todayIso()}.csv`]);
  return (await saved[0]!.text).split('\r\n');
};
const userTask = (name: string) =>
  TASK_TYPES.find((item) => item.farmId === 'f1' && item.name === name && !item.systemKey);

test('T-1, T-2, B-15, B-16 (Q161 b, Q162 a, Q131 b): «İmport» for the catalogue writers on an orchard, «İxrac» for every reader', async () => {
  for (const email of ['sahib@shoomla.az', 'menecer@shoomla.az']) {
    signInAs(email);
    renderApp(ROUTES.registryTab('tasks'));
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
    renderApp(ROUTES.registryTab('tasks'));
    expect(await screen.findByRole('button', { name: 'İxrac' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'İmport' })).toBeNull();
    cleanup();
  }
  useFarmScopeStore.setState({ selection: 'all' });
  signInAs('sahib@shoomla.az');
  renderApp(ROUTES.registryTab('tasks'));
  expect(await screen.findByRole('button', { name: 'İxrac' })).toBeEnabled();
  expect(screen.queryByRole('button', { name: 'İmport' })).toBeNull();
});

test('T-3 .. T-6, B-1, B-2 (Q164 a, G-1): the modal titled by the prototype `lbl`, the owner template file, the three fields', async () => {
  const { dialog, paste, user } = await openImport();
  // P:9416 `lbl` «Əməliyyat növləri», not the tab label «Əməliyyatlar» (gate BF1x G-1).
  expect(dialog).toHaveAccessibleName('İmport — Əməliyyat növləri');
  expect(saveButton(dialog)).toBeDisabled();
  await user.click(within(dialog).getByRole('button', { name: 'Nümunə şablon (CSV)' }));
  expect(saved.map((file) => file.name)).toEqual(['import-sablon-tasks.csv']);
  expect(await saved[0]!.text).toBe(OWNER_TEMPLATE);
  paste(OWNER_TEMPLATE);
  expect(mapping(dialog)).toEqual([
    'Ad *=Sütun 1 — Ad',
    'Vahid=Sütun 2 — Vahid',
    'Norma (adambaşı/gün)=Sütun 3 — Norma (adambaşı/',
    // FX5d (owner Q651 a): the «Bütün bağlar» file's «Bağ» column; the template has none.
    'Bağ=— yoxdur',
  ]);
});

test('B-3, T-10 (Q637 a precedent): the owner template on Quba Bağı: «cərgə» YENİ, «ağac» (no unit of the orchard) XƏTA', async () => {
  const { dialog, paste } = await openImport();
  paste(OWNER_TEMPLATE);
  await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 1 xəta');
  expect(rows(dialog)).toEqual([
    '2 YENİ Köklərin açılması · cərgə · 8',
    `3 XƏTA Qış budaması · ağac · 40 — ${UNIT_TEXT('ağac')}`,
  ]);
  expect(within(dialog).getByText(INFO)).toBeInTheDocument();
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
});

test('B-4 .. B-11, T-7 .. T-13 (Q542 b, AN-11, Q640 a, Q236 a, Q644 a): the row rules, XƏTA rows, «Yaz — 0 qeyd» off', async () => {
  const { dialog, paste } = await openImport();
  paste(
    [
      HEAD,
      'Köklərin açılması;cərgə;8',
      'X;cərgə;',
      'Köklərin açılması;cərgə;5',
      'Hərf BF;cərgə;abc',
      'Mənfi BF;cərgə;-2',
      'Sıfır BF;cərgə;0',
      'Vahidsiz BF;;3',
      'Qutu BF;qutu;1,5',
      'Kəsr BF;KQ;1,5',
      'Normasız BF;metr;',
      ';;',
      `${'U'.repeat(121)};cərgə;`,
      'Dərmanlama;cərgə;9',
      'spraying;cərgə;',
      'Kölgələmə toru;metr;12',
      'Müşahidə BF;müşahidə (kəmiyyətsiz);',
      'Müşahidə normalı BF;Müşahidə (kəmiyyətsiz);2',
      'Sönük vahid BF;Bağlama;',
    ].join('\n'),
  );
  await counts(dialog, '5 yeni · 3 dəyişiksiz (ötürülür) · 9 xəta');
  expect(rows(dialog)).toEqual([
    '2 YENİ Köklərin açılması · cərgə · 8',
    '3 XƏTA X · cərgə — ad boş və ya çox qısadır',
    '4 XƏTA Köklərin açılması · cərgə · 5 — faylda təkrar ad',
    `5 XƏTA Hərf BF · cərgə · abc — ${NUMBER_TEXT('abc')}`,
    `6 XƏTA Mənfi BF · cərgə · -2 — ${NUMBER_TEXT('-2')}`,
    `7 XƏTA Sıfır BF · cərgə · 0 — ${ZERO_TEXT}`,
    '8 YENİ Vahidsiz BF · 3',
    `9 XƏTA Qutu BF · qutu · 1.5 — ${UNIT_TEXT('qutu')}`,
    '10 YENİ Kəsr BF · KQ · 1.5',
    '11 YENİ Normasız BF · metr',
    `13 XƏTA ${`${'U'.repeat(121)} · cərgə`.slice(0, 90)} — ad 120 simvoldan uzundur`,
    '14 DƏYİŞİKSİZ Dərmanlama · cərgə · 9',
    '15 DƏYİŞİKSİZ spraying · cərgə',
    '16 DƏYİŞİKSİZ Kölgələmə toru · metr · 12',
    '17 YENİ Müşahidə BF · müşahidə (kəmiyyətsiz)',
    `18 XƏTA Müşahidə normalı BF · Müşahidə (kəmiyyətsiz) · 2 — ${OBSERVATION_TEXT}`,
    `19 XƏTA Sönük vahid BF · Bağlama — ${UNIT_TEXT('Bağlama')}`,
  ]);
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
});

test('B-12, B-13, T-14, T-17 (Q160 b, Q644 a, BR-29): a double click writes once, toast, modal closed, rows and norms in the catalogue', async () => {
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
      'Köklərin açılması;cərgə;8',
      'Vahidsiz BF;;3',
      'Kəsr BF;kq;1,5',
      'Müşahidə BF;müşahidə (kəmiyyətsiz);',
      'Kölgələmə toru;cərgə;12',
    ].join('\n'),
  );
  await counts(dialog, '4 yeni · 1 dəyişiksiz (ötürülür) · 0 xəta');
  await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
  await slowDoubleClick(saveButton(dialog));
  expect(await screen.findByText('İmport: 4 yeni, 1 ötürüldü')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect((await Promise.all(bodies)).filter((body) => !body.dryRun)).toHaveLength(1);
  // The list reads the new rows with the orchard's hand norm (BR-29).
  const table = screen.getByRole('table');
  await waitFor(() =>
    expect(
      within(table)
        .getAllByRole('row')
        .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === 'Köklərin açılması'),
    ).toBeTruthy(),
  );
  const shownNorm = (name: string) =>
    within(table)
      .getAllByRole('row')
      .find((tr) => within(tr).queryAllByRole('cell')[0]?.textContent === name)
      ?.querySelector('input')?.value;
  expect(shownNorm('Köklərin açılması')).toBe('8');
  expect(shownNorm('Kəsr BF')).toBe('1,5');
  const fresh = { systemKey: null, group: 'GENERAL', needsMaterial: false, active: true };
  expect(userTask('Köklərin açılması')).toMatchObject({ ...fresh, unit: 'cərgə', norm: 8 });
  expect(userTask('Vahidsiz BF')).toMatchObject({ ...fresh, unit: 'cərgə', norm: 3 });
  expect(userTask('Kəsr BF')).toMatchObject({ ...fresh, unit: 'kq', norm: 1.5 });
  expect(userTask('Müşahidə BF')).toMatchObject({ ...fresh, unit: null, norm: null });
  // Q160 b: the held task is never filled or changed.
  expect(userTask('Kölgələmə toru')).toMatchObject({ unit: 'metr', norm: 400 });
  expect(TASK_TYPES.filter((item) => item.name === 'Köklərin açılması')).toHaveLength(1);
});

test('B-13: a failed write toasts and keeps the modal', async () => {
  const { dialog, paste } = await openImport();
  paste([HEAD, 'Köklərin açılması;cərgə;8'].join('\n'));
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
  expect(userTask('Köklərin açılması')).toBeUndefined();
});

test('T-19 .. T-21, B-17: «İxrac» saves the backend file and toasts, for a read role too', async () => {
  const lines = await exportLines('sahib@shoomla.az');
  expect(lines[0]).toBe('﻿"Ad";"Vahid";"Norma (adambaşı/gün)";"Mənbə";"Status"');
  expect(lines.slice(1)).toEqual([
    '"Dərmanlama";"cərgə";"";"baza";"aktiv"',
    '"Suvarma";"cərgə";"";"baza";"aktiv"',
    '"Fertiqasiya";"cərgə";"";"baza";"aktiv"',
    '"Budama";"cərgə";"";"baza";"aktiv"',
    '"Gübrələmə";"cərgə";"";"baza";"aktiv"',
    '"Parsinka basdırma";"əd";"";"baza";"aktiv"',
    '"İplə bağlama";"metr";"";"baza";"aktiv"',
    '"Ot biçini";"cərgə";"";"baza";"aktiv"',
    '"Məhsul yığımı";"kq";"";"baza";"aktiv"',
    '"Scouting";"müşahidə (kəmiyyətsiz)";"";"baza";"aktiv"',
    '"Kölgələmə toru";"metr";"400";"əlavə";"aktiv"',
    '"Baxış işi";"müşahidə (kəmiyyətsiz)";"";"əlavə";"aktiv"',
  ]);
  cleanup();
  saved.length = 0;
  expect(await exportLines('muhasib@shoomla.az')).toContain(
    '"Kölgələmə toru";"metr";"400";"əlavə";"aktiv"',
  );
});

test('B-18, T-20, T-22 (Q645 a): «Bütün bağlar» gives each orchard its own rows and norm, «Bağ» last', async () => {
  useFarmScopeStore.setState({ selection: 'all' });
  const lines = await exportLines('sahib@shoomla.az');
  expect(lines[0]).toBe('﻿"Ad";"Vahid";"Norma (adambaşı/gün)";"Mənbə";"Status";"Bağ"');
  expect(lines.filter((line) => line.startsWith('"Dərmanlama";'))).toEqual([
    '"Dərmanlama";"cərgə";"";"baza";"aktiv";"Quba Bağı"',
    '"Dərmanlama";"cərgə";"25";"baza";"aktiv";"Şamaxı Bağı"',
  ]);
  expect(lines).toContain('"Torpaq yumşaltma";"ha";"1.5";"əlavə";"aktiv";"Şamaxı Bağı"');
});

test('B-19: a failed export toasts and saves nothing', async () => {
  server.use(http.get(URL_EXPORT, () => apiError(503, 'UNAVAILABLE', 'down')));
  signInAs('baxis@shoomla.az');
  const view = renderApp(ROUTES.registryTab('tasks'));
  await view.user.click(await screen.findByRole('button', { name: 'İxrac' }));
  expect(await screen.findByText('Fayl hazırlanmadı — yenidən cəhd edin.')).toBeInTheDocument();
  expect(saved).toHaveLength(0);
});

test('BR-103, BR-104: the mock refuses a non-writer (403) and an unknown orchard (404); the export reads back in', async () => {
  const body = (farmId: string, csv = `${HEAD}\nA1 BF;əd;2`, dryRun = false) => ({
    farmId,
    csv,
    dryRun,
  });
  expect(await send('muhasib@shoomla.az', 'POST', '/imports/task-types', body('f1'))).toMatchObject(
    {
      status: 403,
      error: { code: 'FORBIDDEN_SCOPE' },
    },
  );
  expect(await send('sahib@shoomla.az', 'POST', '/imports/task-types', body('f1'))).toMatchObject({
    status: 200,
    data: { created: 1 },
  });
  expect(
    (await send('sahib@shoomla.az', 'POST', '/imports/task-types', body('f-none'))).status,
  ).toBe(404);
  const file = await send('baxis@shoomla.az', 'GET', '/task-types/export?farmId=f1');
  const lines = file.data!.content.replace('﻿', '').split('\r\n');
  expect(lines).toContain('"A1 BF";"əd";"2";"əlavə";"aktiv"');
  // The app's own file, its first three columns, is all DƏYİŞİKSİZ on the same orchard (T-19, Q644 a).
  const csv = [
    HEAD,
    ...lines.slice(1).map((line) =>
      line
        .split(';')
        .slice(0, 3)
        .map((cell) => cell.slice(1, -1))
        .join(';'),
    ),
  ].join('\n');
  expect(
    await send('sahib@shoomla.az', 'POST', '/imports/task-types', body('f1', csv, true)),
  ).toMatchObject({ status: 200, data: { created: 0 } });
});
