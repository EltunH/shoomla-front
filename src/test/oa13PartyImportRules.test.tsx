// Phase OA slice OA13 (owner Q542 re-decided b, Z-17 b, 2026-11-30; docs/inventory/drafts/oa-small-slices.md «OA13»,
// rows S13-1 .. S13-18): the party import's row rules (P:9485-9497): a 1-character name, a name over 120, a broken phone
// and a name another party type of the orchard holds are XƏTA rows; one XƏTA row and «Yaz» writes nothing (Q160 b).
// Sync A3 F7: the rules are the backend's (BR-76), the app words them by their code.
import { fireEvent, screen, within } from '@testing-library/react';
import i18n from 'i18next';
import { onTestFinished } from 'vitest';
import { ROUTES } from '@/shared/config/routes';
import type { PartyTabSegment } from '@/shared/config/routes';
import { renderApp, signInAs } from './renderApp';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const HEAD = 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd';
const SHORT = 'ad boş və ya çox qısadır';
const LONG = 'ad 120 simvoldan uzundur';
const TAKEN = 'bu ad başqa tərəfdə var';
const phoneBad = (phone: string) => `telefon düzgün deyil: ${phone}`;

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
const counts = (dialog: HTMLElement, text: string) =>
  within(dialog).findByText(text, {}, { timeout: 6000 });

test('S13-1 .. S13-6: name 2 .. 120, an empty name in its own words; one text per broken cell', async () => {
  const { dialog, paste } = await openImport();
  paste(
    [
      HEAD,
      'C;;',
      'Ab;;',
      `${'N'.repeat(121)};;`,
      `${'M'.repeat(120)};;`,
      `${'L'.repeat(201)};;`,
      ';;;;;x',
    ].join('\n'),
  );
  await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 4 xəta');
  expect(rows(dialog)).toEqual([
    `2 XƏTA C — ${SHORT}`,
    '3 YENİ Ab',
    `4 XƏTA ${'N'.repeat(90)} — ${LONG}`,
    `5 YENİ ${'M'.repeat(90)}`,
    `6 XƏTA ${'L'.repeat(90)} — ${LONG}`,
    '7 XƏTA x — ad boşdur',
  ]);
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
});

test('S13-7, S13-8: the phone: digits / + / spaces / ()-, at least 5 digits, at most 20 characters', async () => {
  const { dialog, paste } = await openImport();
  paste(
    [
      HEAD,
      'Tel Bir;;050 1',
      'Tel İki;;abc 1234567',
      'Tel Üç;;+994 50 123 45 67 89 00 11',
      'Tel Dörd;;+994 (12) 555-10-21',
      'Tel Beş;;050 123 45 67',
    ].join('\n'),
  );
  await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 3 xəta');
  expect(rows(dialog)).toEqual([
    `2 XƏTA Tel Bir · 050 1 — ${phoneBad('050 1')}`,
    `3 XƏTA Tel İki · abc 1234567 — ${phoneBad('abc 1234567')}`,
    `4 XƏTA Tel Üç · +994 50 123 45 67 89 00 11 — ${phoneBad('+994 50 123 45 67 89 00 11')}`,
    '5 YENİ Tel Dörd · +994 (12) 555-10-21',
    '6 YENİ Tel Beş · 050 123 45 67',
  ]);
  expect(saveButton(dialog)).toBeDisabled();
});

test("S13-9, S13-10, S13-13, S13-14: another type's name is XƏTA (case folded); the own type DƏYİŞİKSİZ; nothing to write", async () => {
  const writes: string[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && new URL(request.url).pathname.endsWith('/v1/imports/parties'))
      void request
        .clone()
        .json()
        .then((body: { dryRun?: boolean }) => {
          if (!body.dryRun) writes.push(request.url);
        });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  const { dialog, paste, user } = await openImport();
  paste(
    [
      HEAD,
      'AgroKimya MMC;;',
      'quba bələdiyyəsi;;',
      'BAKI MARKETLƏRİ ASC;;',
      'Yeni OA13 Alıcı;;',
    ].join('\n'),
  );
  await counts(dialog, '1 yeni · 1 dəyişiksiz (ötürülür) · 2 xəta');
  expect(rows(dialog)).toEqual([
    `2 XƏTA AgroKimya MMC — ${TAKEN}`,
    `3 XƏTA quba bələdiyyəsi — ${TAKEN}`,
    '4 DƏYİŞİKSİZ BAKI MARKETLƏRİ ASC',
    '5 YENİ Yeni OA13 Alıcı',
  ]);
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
  await user.click(saveButton(dialog));
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(writes).toHaveLength(0);
});

test("S13-11: on the suppliers tab a customer's name is XƏTA", async () => {
  const { dialog, paste } = await openImport('suppliers');
  paste('Ad;Növ\nBakı Marketləri ASC;\nYara Azerbaijan;Gübrə\nOA13 Satıcı;Ting');
  await counts(dialog, '1 yeni · 1 dəyişiksiz (ötürülür) · 1 xəta');
  expect(rows(dialog)).toEqual([
    `2 XƏTA Bakı Marketləri ASC — ${TAKEN}`,
    '3 DƏYİŞİKSİZ Yara Azerbaijan · Gübrə',
    '4 YENİ OA13 Satıcı · Ting',
  ]);
});

test("S13-12: on the landowners tab a customer's name is XƏTA", async () => {
  const { dialog, paste } = await openImport('landowners');
  paste('Ad;Telefon\nAraz Market ASC;\nOA13 Sahib;050 222 33 44');
  await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 1 xəta');
  expect(rows(dialog)).toEqual([
    `2 XƏTA Araz Market ASC — ${TAKEN}`,
    '3 YENİ OA13 Sahib · 050 222 33 44',
  ]);
});

test('S13-19 (P:9487, Q610 a; gate BG1b G-50): a name an earlier line holds is XƏTA «faylda təkrar ad»', async () => {
  const { dialog, paste } = await openImport();
  paste(['Ad;Növ', 'F13 Yeni Alıcı;', 'Ab;', 'F13 Yeni Alıcı;', 'ab;'].join('\n'));
  await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 2 xəta');
  expect(rows(dialog)).toEqual([
    '2 YENİ F13 Yeni Alıcı',
    '3 YENİ Ab',
    '4 XƏTA F13 Yeni Alıcı — faylda təkrar ad',
    '5 XƏTA ab — faylda təkrar ad',
  ]);
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
});

test('S13-20 (P:9491, Q167 a; gate BG1b G-50): a customer «Növ» other than Fiziki / Hüquqi is XƏTA in the app words', async () => {
  const { dialog, paste } = await openImport();
  paste(['Ad;Növ', 'Növ Bir;Şirkət', 'Növ İki;hüquqi', 'Növ Üç;FİZİKİ'].join('\n'));
  await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 1 xəta');
  expect(rows(dialog)).toEqual([
    '2 XƏTA Növ Bir · Şirkət — «Növ» yalnız Fiziki və ya Hüquqi ola bilər: Şirkət',
    '3 YENİ Növ İki · hüquqi',
    '4 YENİ Növ Üç · FİZİKİ',
  ]);
});

test('S13-21 (P:9494-9496, Q160 b; gate BG1b G-49): on a refused file an own-type name is DƏYİŞİKSİZ and the counts are true', async () => {
  const { dialog, paste } = await openImport();
  paste(
    [
      'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd',
      ';;;;;x',
      'BAKI MARKETLƏRİ ASC;;',
      'S21 Yeni Bir;;',
      'S21 Yeni İki;;',
    ].join('\n'),
  );
  await counts(dialog, '2 yeni · 1 dəyişiksiz (ötürülür) · 1 xəta');
  expect(rows(dialog)).toEqual([
    '2 XƏTA x — ad boşdur',
    '3 DƏYİŞİKSİZ BAKI MARKETLƏRİ ASC',
    '4 YENİ S21 Yeni Bir',
    '5 YENİ S21 Yeni İki',
  ]);
});

test('S13-16: the English rule texts', async () => {
  await i18n.changeLanguage('en');
  onTestFinished(async () => {
    await i18n.changeLanguage('az');
  });
  expect(t('registry.importRule.NAME_EMPTY')).toBe('name is empty');
  expect(t('registry.importRule.TEXT_LONG', { label: 'Note' })).toBe(
    '«Note» is longer than 200 characters',
  );
  expect(t('registry.importRule.NAME_SHORT')).toBe('name empty or too short');
  expect(t('registry.importRule.NAME_LONG')).toBe('name longer than 120 characters');
  expect(t('registry.importRule.PHONE_INVALID', { value: '12' })).toBe('phone is not valid: 12');
  expect(t('registry.importRule.NAME_TAKEN')).toBe('this name belongs to another party');
  expect(t('registry.importRule.NAME_REPEATED')).toBe('name repeated in the file');
  expect(t('registry.importRule.NOV_INVALID', { value: 'X' })).toBe(
    '«Type» can only be Fiziki or Hüquqi: X',
  );
});
