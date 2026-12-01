// S3 IM1b (audit AR-16 import part, inventory docs/inventory/drafts/registry-import-save-im1b.md, map
// wiki/prototype/Registry Import Logic.md §3.2-§3.4): the dry run of the mapped rows, the preview, «Yaz — N qeyd» and
// the save. Owner answers (docs/questions/import-im.md): Q160 b (all or nothing; an existing name is skipped, never
// filled: no YENİLƏMƏ), Q161 b / Q162 a (hidden without party write and in «Bütün bağlar»: IM1a tests; the mock still
// refuses), Q165 b (landowner import), Q167 a (customers «Növ» Fiziki / Hüquqi), Q168 a (the form's name rule, 120),
// Q169 a (one leading «'» dropped). The mock (MSW) is the backend: every status, error and count comes from it.
// BW8c2 (owner Q511 a, Q442 b «the mock follows the backend contract»): the rules are the backend's
// (BE:src/modules/imports/services/party-import.service.ts): a name, each text at most 200, the customer «Növ» Fiziki /
// Hüquqi (BR-28 mock extra); a name the orchard holds, of any type, or an earlier line holds, is skipped (OQ2 §49
// Z-17). OA13 (owner Q542 re-decided b, BR-76): the app keeps the prototype's name 2..120, phone and «another type =
// XƏTA» rules on top of the backend's answer (oa13PartyImportRules.test.tsx).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import type { PartyTabSegment } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

const URL_IMPORT = `${env.apiBaseUrl}/v1/imports/parties`;
const INFO =
  'Dublikat qaydası: bu bağda eyni adlı tərəf varsa sətir ötürülür, mövcud qeyd dəyişmir. Ya hamısı, ya heç biri: bir XƏTA sətri olsa belə heç nə yazılmır — əvvəl faylı düzəldin.';
const HEAD = 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd';

async function openImport(tab: PartyTabSegment = 'customers', email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(ROUTES.registryTab(tab));
  await view.user.click(await screen.findByRole('button', { name: 'İmport' }));
  const dialog = await screen.findByRole('dialog');
  const box = within(dialog).getByRole<HTMLTextAreaElement>('textbox');
  const paste = (text: string) => fireEvent.change(box, { target: { value: text } });
  return { ...view, dialog, paste };
}

/** The listed preview rows as «{line} {BADGE} {text}». */
const rows = (dialog: HTMLElement) =>
  within(within(dialog).getByRole('list', { name: 'Önizləmə' }))
    .getAllByRole('listitem')
    .map((item) => [...item.children].map((cell) => cell.textContent).join(' '));
const saveButton = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: /^Yaz — / });
/** Waits until the dry run of the current text has answered with these counts. */
const counts = (dialog: HTMLElement, text: string) =>
  within(dialog).findByText(text, {}, { timeout: 6000 });

test('B-1 .. B-6, I-2 .. I-5, I-7 .. I-11, I-14: the rules, counts, badges, the line and the info note', async () => {
  const { dialog, paste } = await openImport();
  paste(
    [
      HEAD,
      `${'A'.repeat(201)};;`,
      `${'B'.repeat(200)};;`,
      'C;;',
      '   ;Fiziki;',
      'Kiçik növ;hüquqi;',
      'FİZİKİ böyük;FİZİKİ;',
      'Cüt Ad;Şirkət;',
      'Uzun tel;;+994 50 123 45 67 89 00 11',
      `Uzun qeyd;;;;;${'q'.repeat(201)}`,
    ].join('\n'),
  );
  // All or nothing: the 422 lists the broken rows only; the rest show YENİ.
  // OA13 (Q542 b): 1 character, over 120 and the 26-character phone are the app's XƏTA rows too.
  await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 7 xəta');
  expect(within(dialog).getByText('ÖNİZLƏMƏ')).toBeInTheDocument();
  expect(rows(dialog)).toEqual([
    `2 XƏTA ${'A'.repeat(90)} — ad 120 simvoldan uzundur; «Ad»: At most 200 characters`,
    `3 XƏTA ${'B'.repeat(90)} — ad 120 simvoldan uzundur`,
    '4 XƏTA C — ad boş və ya çox qısadır',
    '5 XƏTA Fiziki — «Ad»: A party has a name',
    // The cells as typed (the backend answers no stored values).
    '6 YENİ Kiçik növ · hüquqi',
    '7 YENİ FİZİKİ böyük · FİZİKİ',
    // The app's words, the backend's English reason not repeated (P:9491; gate BG1b G-50).
    '8 XƏTA Cüt Ad · Şirkət — «Növ» yalnız Fiziki və ya Hüquqi ola bilər: Şirkət',
    '9 XƏTA Uzun tel · +994 50 123 45 67 89 00 11 — telefon düzgün deyil: +994 50 123 45 67 89 00 11',
    `10 XƏTA ${`Uzun qeyd · ${'q'.repeat(201)}`.slice(0, 90)} — «Qeyd»: At most 200 characters`,
  ]);
  const badge = within(dialog).getAllByText('YENİ')[0] as HTMLElement;
  expect(badge).toHaveClass('bg-brand-50', 'text-brand-700', 'text-[10px]', 'font-extrabold');
  expect(within(dialog).getAllByText('XƏTA')[0]).toHaveClass(
    'bg-danger-tint',
    'text-danger-strong',
  );
  expect(within(dialog).getByText(INFO)).toBeInTheDocument();
  // Q160 b: one XƏTA row and nothing is written.
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
});

test('B-4 (Q168 a, Q610 a): a name an earlier line holds is XƏTA «faylda təkrar ad», folded as the backend name key', async () => {
  const { dialog, paste } = await openImport();
  paste(['Ad', 'Ab', 'Ab', 'ab', 'Baki Yeni Alıcı', 'Bakı Yenı Alıcı'].join('\n'));
  await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 3 xəta');
  expect(rows(dialog)).toEqual([
    '2 YENİ Ab',
    '3 XƏTA Ab — faylda təkrar ad',
    '4 XƏTA ab — faylda təkrar ad',
    '5 YENİ Baki Yeni Alıcı',
    // Case and ı / i do not count (owner Q168 a, Z-18).
    '6 XƏTA Bakı Yenı Alıcı — faylda təkrar ad',
  ]);
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
});

test("B-7 .. B-9 (Q160 b, Q168 a, Z-17 b): an own-type name is DƏYİŞİKSİZ, another type's XƏTA (OA13)", async () => {
  const { dialog, paste } = await openImport();
  paste(
    [
      HEAD,
      'BAKI MARKETLƏRİ ASC;;;Bakı, Nizami küç.;1401234567;',
      'Aaf Meyve MMC;Hüquqi;',
      'Araz Market ASC;;',
      'Fermer Kooperativi;;;;;x',
      'AgroKimya MMC;;',
      'Quba Bələdiyyəsi;;',
    ].join('\n'),
  );
  await counts(dialog, '1 yeni · 3 dəyişiksiz (ötürülür) · 2 xəta');
  expect(rows(dialog)).toEqual([
    // Folded as the backend name key (Z-18, 3.10-registry.md:95): case and ı / i do not count.
    '2 DƏYİŞİKSİZ BAKI MARKETLƏRİ ASC · Bakı, Nizami küç. · 1401234567',
    // ə / e is another name now: «Aaf Meyvə MMC» exists, «Aaf Meyve MMC» is new.
    '3 YENİ Aaf Meyve MMC · Hüquqi',
    '4 DƏYİŞİKSİZ Araz Market ASC',
    // A deactivated party still holds its name.
    '5 DƏYİŞİKSİZ Fermer Kooperativi · x',
    // A supplier's and a landowner's name: XƏTA again (Z-17 b, owner Q542 b, OA13; skipped in BW8c2).
    '6 XƏTA AgroKimya MMC — bu ad başqa tərəfdə var',
    '7 XƏTA Quba Bələdiyyəsi — bu ad başqa tərəfdə var',
  ]);
  expect(within(dialog).getAllByText('DƏYİŞİKSİZ')[0]).toHaveClass('bg-canvas', 'text-subtle');
});

test('B-10: suppliers take any «Növ»; a customer name is XƏTA there (OA13, Q542 b)', async () => {
  const { dialog, paste } = await openImport('suppliers');
  paste(
    'Ad;Növ;Telefon\nGübrə Satan;Gübrə-dərman;050 123 45 67\nYara Azerbaijan;Gübrə;\nBakı Marketləri ASC;;',
  );
  await counts(dialog, '1 yeni · 1 dəyişiksiz (ötürülür) · 1 xəta');
  expect(rows(dialog)).toEqual([
    '2 YENİ Gübrə Satan · Gübrə-dərman · 050 123 45 67',
    '3 DƏYİŞİKSİZ Yara Azerbaijan · Gübrə',
    '4 XƏTA Bakı Marketləri ASC — bu ad başqa tərəfdə var',
  ]);
});

test('B-11, I-6, I-15: 100 valid rows: 40 listed, «Yaz — 100 qeyd» enabled', async () => {
  const { dialog, paste } = await openImport();
  paste(['Ad', ...Array.from({ length: 100 }, (_, i) => `Toplu Alıcı ${i + 1}`)].join('\n'));
  await counts(dialog, '100 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
  expect(rows(dialog)).toHaveLength(40);
  expect(rows(dialog)[39]).toBe('41 YENİ Toplu Alıcı 40');
  await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 100 qeyd');
});

test('B-23, I-15 (gate IM G-7): an edit shows «Yaz — 0 qeyd» off until the answer for the new text', async () => {
  const { dialog, paste } = await openImport();
  paste('Ad\nKöhnə Say Alıcı');
  await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
  await waitFor(() => expect(saveButton(dialog)).toHaveTextContent('Yaz — 1 qeyd'));
  expect(saveButton(dialog)).toBeEnabled();
  // P:17133-17134: the count follows the text at once; before the backend's answer it is 0 and grey.
  paste('Ad\nKöhnə Say Alıcı\nYeni Say Alıcı');
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
  await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
  await waitFor(() => expect(saveButton(dialog)).toHaveTextContent('Yaz — 2 qeyd'));
  expect(saveButton(dialog)).toBeEnabled();
});

test('B-12, I-6: every XƏTA row or one of the first 40, at most 60', async () => {
  const { dialog, paste } = await openImport();
  // A row with a note and no name is an XƏTA row on the backend's rules.
  paste(
    [
      'Ad;Qeyd',
      ...Array.from({ length: 30 }, (_, i) => `Yaxşı ${i + 1};`),
      ...Array.from({ length: 70 }, () => ';x'),
    ].join('\n'),
  );
  await counts(dialog, '30 yeni · 0 dəyişiksiz (ötürülür) · 70 xəta');
  expect(rows(dialog)).toHaveLength(60);
  paste(
    [
      'Ad;Qeyd',
      ...Array.from({ length: 62 }, (_, i) => (i === 50 || i === 61 ? ';x' : `Yaxşı ${i + 1};`)),
    ].join('\n'),
  );
  await counts(dialog, '60 yeni · 0 dəyişiksiz (ötürülür) · 2 xəta');
  const listed = rows(dialog);
  expect(listed).toHaveLength(42);
  expect(listed.slice(40)).toEqual([
    '52 XƏTA x — «Ad»: A party has a name',
    '63 XƏTA x — «Ad»: A party has a name',
  ]);
});

test('B-13, I-14: only XƏTA rows: «Yaz — 0 qeyd» off; header line only: no preview, no info', async () => {
  const { dialog, paste } = await openImport();
  paste('Ad;Qeyd\n;x\n;y');
  await counts(dialog, '0 yeni · 0 dəyişiksiz (ötürülür) · 2 xəta');
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
  paste('Ad');
  await waitFor(() => expect(within(dialog).queryByText('ÖNİZLƏMƏ')).toBeNull());
  expect(within(dialog).queryByText(INFO)).toBeNull();
});

test('B-14, I-16, I-17, I-22: save: a double click writes once, one toast, modal closed, the list refreshed', async () => {
  const bodies: Promise<{ dryRun: boolean }>[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url === URL_IMPORT) {
      bodies.push(request.clone().json() as Promise<{ dryRun: boolean }>);
    }
  };
  server.events.on('request:start', onRequest);
  try {
    const { dialog, paste, user } = await openImport();
    expect(await screen.findByText('Reyestr · 4 qeyd')).toBeInTheDocument();
    paste(
      [
        HEAD,
        'İmport Yeni Bir;Fiziki;050 111 22 33;Quba;;import testi',
        'İmport Yeni İki;;;;;',
        'Bakı Marketləri ASC;;;Bakı, Nizami küç.;1401234567;',
      ].join('\n'),
    );
    await counts(dialog, '2 yeni · 1 dəyişiksiz (ötürülür) · 0 xəta');
    await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
    expect(saveButton(dialog)).toHaveTextContent('Yaz — 2 qeyd');
    await user.dblClick(saveButton(dialog));
    expect(await screen.findByText('İmport: 2 yeni, 1 ötürüldü')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect((await Promise.all(bodies)).filter((body) => !body.dryRun)).toHaveLength(1);
    expect(screen.getAllByText('İmport: 2 yeni, 1 ötürüldü')).toHaveLength(1);
    expect(await screen.findByText('Reyestr · 6 qeyd')).toBeInTheDocument();
    expect(screen.getAllByText('İmport Yeni Bir').length).toBeGreaterThan(0);
    const created = db.parties.find((party) => party.name === 'İmport Yeni Bir');
    expect(created).toMatchObject({
      farmId: 'f1',
      type: 'CUSTOMER',
      legalForm: 'INDIVIDUAL',
      category: null,
      phone: '050 111 22 33',
      address: 'Quba',
      taxId: null,
      note: 'import testi',
      source: 'IMPORT',
      active: true,
    });
    // Q160 b: the existing party is skipped, never filled.
    expect(db.parties.find((party) => party.id === 'pty-c-01')).toMatchObject({
      address: null,
      taxId: null,
    });
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('B-15: the saved rows imported again are DƏYİŞİKSİZ, nothing to write', async () => {
  const { dialog, paste, user } = await openImport();
  paste('Ad;Növ\nTəkrar Alıcı;Hüquqi');
  await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
  await user.click(saveButton(dialog));
  await screen.findByText('İmport: 1 yeni, 0 ötürüldü');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await user.click(screen.getByRole('button', { name: 'İmport' }));
  const again = await screen.findByRole('dialog');
  fireEvent.change(within(again).getByRole('textbox'), {
    target: { value: 'Ad;Növ\nTəkrar Alıcı;Fiziki' },
  });
  await counts(again, '0 yeni · 1 dəyişiksiz (ötürülür) · 0 xəta');
  expect(saveButton(again)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(again)).toBeDisabled();
});

test('B-18 (Q165 b): Torpaq sahibləri writes landowners', async () => {
  const { dialog, paste, user } = await openImport('landowners');
  paste('Ad;Telefon;Ünvan;VÖEN;Qeyd\nYeni Sahib;050 222 33 44;Quba;;icarə');
  await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
  expect(rows(dialog)).toEqual(['2 YENİ Yeni Sahib · 050 222 33 44 · Quba · icarə']);
  await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
  await user.click(saveButton(dialog));
  expect(await screen.findByText('İmport: 1 yeni, 0 ötürüldü')).toBeInTheDocument();
  expect(db.parties.find((party) => party.name === 'Yeni Sahib')).toMatchObject({
    type: 'LANDOWNER',
    farmId: 'f1',
    phone: '050 222 33 44',
    address: 'Quba',
    note: 'icarə',
    legalForm: null,
    category: null,
    source: 'IMPORT',
  });
  expect((await screen.findAllByText('Yeni Sahib')).length).toBeGreaterThan(0);
});

test("Q169 a: one leading «'» of an exported cell is dropped", async () => {
  const { dialog, paste } = await openImport();
  paste("Ad;Telefon\n'Dırnaq Alıcı;'+994 12 555 10 21\n''İki Dırnaq;");
  await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
  expect(rows(dialog)).toEqual(['2 YENİ Dırnaq Alıcı · +994 12 555 10 21', "3 YENİ 'İki Dırnaq"]);
});

test('I-19, I-20 (Q161 b, Q162 a): the mock refuses a non-writer (403) and a write with no orchard (422)', async () => {
  const post = (email: string, body: object) => {
    const user = USERS.find((candidate) => candidate.email === email);
    const { accessToken } = issueSession(user?.id ?? '');
    return fetch(URL_IMPORT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  };
  const csv = `${HEAD}\nRol Alıcı;;;;;`;
  expect(
    (await post('baxis@shoomla.az', { partyType: 'CUSTOMER', farmId: 'f1', dryRun: true, csv }))
      .status,
  ).toBe(403);
  expect(
    (await post('sahib@shoomla.az', { partyType: 'CUSTOMER', dryRun: false, csv })).status,
  ).toBe(422);
  expect(
    (
      await post('sahib@shoomla.az', {
        partyType: 'CUSTOMER',
        farmId: 'f-none',
        dryRun: false,
        csv,
      })
    ).status,
  ).toBe(404);
  // All or nothing on the server too: a write with an error row is refused and writes nothing.
  const mixed = await post('sahib@shoomla.az', {
    partyType: 'CUSTOMER',
    farmId: 'f1',
    dryRun: false,
    csv: `${csv}\n;;;;;x`,
  });
  expect(mixed.status).toBe(422);
  expect(db.parties.some((party) => party.name === 'Rol Alıcı')).toBe(false);
});

test('B-20, I-23: a failed dry run shows the error in the preview; a failed write toasts and keeps the modal', async () => {
  server.use(http.post(URL_IMPORT, () => apiError(503, 'UNAVAILABLE', 'down'), { once: true }));
  const { dialog, paste, user } = await openImport();
  paste('Ad\nUğursuz Alıcı');
  expect(
    await within(dialog).findByText(
      'Yoxlama alınmadı: Server müvəqqəti məşğuldur — bir az sonra yenidən cəhd edin.',
    ),
  ).toBeInTheDocument();
  expect(saveButton(dialog)).toBeDisabled();
  paste('Ad\nUğursuz Alıcı İki');
  await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
  server.use(
    http.post(URL_IMPORT, async ({ request }) => {
      const body = (await request.clone().json()) as { dryRun: boolean };
      return body.dryRun ? undefined : apiError(503, 'UNAVAILABLE', 'down');
    }),
  );
  await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
  await user.click(saveButton(dialog));
  expect(
    await screen.findByText('Server müvəqqəti məşğuldur — bir az sonra yenidən cəhd edin.'),
  ).toBeInTheDocument();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
  expect(db.parties.some((party) => party.name === 'Uğursuz Alıcı İki')).toBe(false);
});

test('B-24, I-23 (gate IM G-6): after a failed dry run the same text again tries it again', async () => {
  server.use(http.post(URL_IMPORT, () => apiError(503, 'UNAVAILABLE', 'down'), { once: true }));
  const { dialog } = await openImport();
  const box = within(dialog).getByRole<HTMLTextAreaElement>('textbox');
  fireEvent.input(box, { target: { value: 'Ad\nBərpa Alıcı' } });
  const failed = 'Yoxlama alınmadı: Server müvəqqəti məşğuldur — bir az sonra yenidən cəhd edin.';
  expect(await within(dialog).findByText(failed)).toBeInTheDocument();
  // The same text pasted again (an input event with an unchanged value).
  fireEvent.input(box, { target: { value: 'Ad\nBərpa Alıcı' } });
  await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
  expect(within(dialog).queryByText(failed)).not.toBeInTheDocument();
  await waitFor(() => expect(saveButton(dialog)).toHaveTextContent('Yaz — 1 qeyd'));
});
