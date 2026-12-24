// Group BW8c, sub-slice BW8c2 (docs/inventory/drafts/bw8c-parties-employees.md «BW8c2», rows C2-1 .. C2-16): the party
// import and the opening balances move to the backend contract (api/openapi.json at 82533ed). Owner questions on their
// «Tövsiyəm»: Q511 a (= Q-BW8c-5: the browser writes the mapped rows as the template CSV; per line: skipped → «mövcud» /
// «faylda təkrar», a row error → «xəta» with its column and the backend message; LANDOWNER and the customer «Növ» →
// `legalForm` stay mock extras BR-27 / BR-28), Q514 a (= Q-BW8c-8: the opening row's party name joined from the farm's
// parties, switched-off ones included; a deleted one «—»).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { onTestFinished } from 'vitest';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { todayIso } from '@/features/plantings';
import { db } from '@/mocks/db';
import { USERS } from '@/mocks/fixtures';
import { apiError, ok } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS, ROUTES } from '@/shared/config/routes';
import type { PartyTabSegment } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/format';
import xlsxFixture from './fixtures/parties-import.xlsx.b64?raw';
import { renderApp, signInAs } from './renderApp';
import { recordRequests } from './requests';
import { server } from './server';

vi.setConfig({ testTimeout: 30_000 });
const t = i18n.t.bind(i18n);
const v1 = `${env.apiBaseUrl}/v1`;
const URL_IMPORT = `${v1}/imports/parties`;
const HEAD = 'Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd';
// The owner's `sources/import-sablonlar/1-techizatcilar.csv` (BOM, CRLF), byte for byte.
const OWNER_SUPPLIERS =
  '﻿Ad;Növ;Telefon;Ünvan;VÖEN;Qeyd\r\nAqroKimya Servis MMC;Gübrə-dərman;050 123 45 67;Bakı, Nizami küç. 12;1401234567;əsas dərman təchizatçısı\r\nQuba Ting Bazası;Ting;055 987 65 43;Quba rayonu;;\r\n';

type Body = Record<string, unknown>;

/** Every request of this method to a path under /v1 matching `path`, with its JSON body. */
function recordBodies(method: string, path: RegExp) {
  const seen: { url: string; body: Body | null }[] = [];
  const on = ({ request }: { request: Request }) => {
    if (request.method !== method || !path.test(new URL(request.url).pathname)) return;
    const entry: { url: string; body: Body | null } = { url: request.url, body: null };
    seen.push(entry);
    void request
      .clone()
      .text()
      .then((text) => {
        entry.body = text ? (JSON.parse(text) as Body) : null;
      });
  };
  server.events.on('request:start', on);
  onTestFinished(() => {
    server.events.removeListener('request:start', on);
  });
  return seen;
}

const keysOf = (body: Body | null) => Object.keys(body ?? {}).toSorted();
const queryOf = (url: string) =>
  [...new URL(url).searchParams.entries()].toSorted(([a], [b]) => a.localeCompare(b));

async function send(email: string, method: string, path: string, body?: unknown) {
  const user = USERS.find((item) => item.email === email)!;
  const response = await fetch(`${v1}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${issueSession(user.id).accessToken}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
  });
  const text = await response.text();
  const json = (text ? JSON.parse(text) : {}) as {
    data?: unknown;
    error?: { code: string; rule?: string; details?: unknown };
  };
  return { status: response.status, ...json };
}

// --- import ------------------------------------------------------------------------------------------------------------

async function openImport(tab: PartyTabSegment = 'customers') {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f1' });
  const view = renderApp(ROUTES.registryTab(tab));
  await view.user.click(await screen.findByRole('button', { name: t('registry.import') }));
  const dialog = await screen.findByRole('dialog');
  const box = within(dialog).getByRole<HTMLTextAreaElement>('textbox');
  const paste = (text: string) => fireEvent.change(box, { target: { value: text } });
  return { ...view, dialog, box, paste };
}

/** The listed preview rows as «{line} {BADGE} {text}». */
const rows = (dialog: HTMLElement) =>
  within(within(dialog).getByRole('list', { name: t('importModal.previewLabel') }))
    .getAllByRole('listitem')
    .map((item) => [...item.children].map((cell) => cell.textContent).join(' '));
const saveButton = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: /^Yaz — / });
const counts = (dialog: HTMLElement, text: string) =>
  within(dialog).findByText(text, {}, { timeout: 6000 });
const countText = (fresh: number, skipped: number, errors: number) =>
  t('importModal.counts', { new: fresh, unchanged: skipped, error: errors });
const dryRuns = (sent: { body: Body | null }[]) =>
  sent.filter((item) => item.body?.dryRun === true);
const writes = (sent: { body: Body | null }[]) =>
  sent.filter((item) => item.body?.dryRun === false);
const IMPORT_PATH = /\/v1\/imports\/parties$/;

/** A dry-run answer of the backend for this test only; the write goes on to the mock. */
function answerDryRun(answer: () => Response) {
  server.use(
    http.post(URL_IMPORT, async ({ request }) => {
      const body = (await request.clone().json()) as Body;
      return body.dryRun === true ? answer() : undefined;
    }),
  );
}

describe('BW8c2 import', () => {
  test('C2-1: «Təchizatçılar», the owner file: body keys exactly farmId, csv, partyType, dryRun; csv = template header + mapped rows', async () => {
    const sent = recordBodies('POST', IMPORT_PATH);
    const { dialog, paste } = await openImport('suppliers');
    paste(OWNER_SUPPLIERS);
    await counts(dialog, countText(2, 0, 0));
    const body = dryRuns(sent).at(-1)!.body!;
    expect(keysOf(body)).toEqual(['csv', 'dryRun', 'farmId', 'partyType']);
    expect(body).toEqual({
      farmId: 'f1',
      partyType: 'SUPPLIER',
      dryRun: true,
      csv: [
        HEAD,
        'AqroKimya Servis MMC;Gübrə-dərman;050 123 45 67;Bakı, Nizami küç. 12;1401234567;əsas dərman təchizatçısı',
        'Quba Ting Bazası;Ting;055 987 65 43;Quba rayonu;;',
      ].join('\n'),
    });
    // The row's non-empty cells as typed, cut to 90 (P:9570).
    expect(rows(dialog)).toEqual([
      `2 YENİ ${'AqroKimya Servis MMC · Gübrə-dərman · 050 123 45 67 · Bakı, Nizami küç. 12 · 1401234567 · əsas dərman təchizatçısı'.slice(0, 90)}`,
      '3 YENİ Quba Ting Bazası · Ting · 055 987 65 43 · Quba rayonu',
    ]);
  });

  test('C2-1: a cell holding «;» or «"» goes quoted, «""» inside', async () => {
    const sent = recordBodies('POST', IMPORT_PATH);
    const { dialog, paste } = await openImport('suppliers');
    paste('Ad\tQeyd\nAta; Oğul MMC\tdedi "salam"');
    await counts(dialog, countText(1, 0, 0));
    expect(dryRuns(sent).at(-1)!.body!.csv).toBe(`${HEAD}\n"Ata; Oğul MMC";;;;;"dedi ""salam"""`);
  });

  test('C2-2 (Q166 b): an .xlsx file gives the same csv as its rows typed', async () => {
    const sent = recordBodies('POST', IMPORT_PATH);
    const { dialog, user, box } = await openImport();
    const bytes = Uint8Array.from(atob(xlsxFixture.trim()), (char) => char.charCodeAt(0));
    await user.upload(
      within(dialog).getByLabelText(t('importModal.fileLabel')),
      new File([bytes], 'tereflər.xlsx', {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
    );
    await waitFor(() => expect(box.value).not.toBe(''));
    await waitFor(() => expect(dryRuns(sent).length).toBeGreaterThan(0));
    const expected = `${HEAD}\nExcel Alıcı;Hüquqi;050 123 45 67;;1401234567;\nExcel Alıcı;;12.5;;true;`;
    await waitFor(() => expect(dryRuns(sent).at(-1)!.body?.csv).toBe(expected));
  });

  test('C2-3: skipped EXISTS line «DƏYİŞİKSİZ», the others «YENİ»; counts from the answer; «Yaz — 2 qeyd»', async () => {
    answerDryRun(() =>
      ok({ dryRun: true, created: 2, skipped: [{ line: 3, name: 'İkinci', reason: 'EXISTS' }] }),
    );
    const { dialog, paste } = await openImport();
    paste('Ad\nBirinci\nİkinci\nÜçüncü');
    await counts(dialog, countText(2, 1, 0));
    expect(rows(dialog)).toEqual(['2 YENİ Birinci', '3 DƏYİŞİKSİZ İkinci', '4 YENİ Üçüncü']);
    await waitFor(() => expect(saveButton(dialog)).toHaveTextContent('Yaz — 2 qeyd'));
    expect(saveButton(dialog)).toBeEnabled();
  });

  test('C2-3: without a header line the backend line (header = line 1 of the csv) maps back to the pasted line', async () => {
    answerDryRun(() =>
      ok({ dryRun: true, created: 1, skipped: [{ line: 3, name: 'İkinci', reason: 'EXISTS' }] }),
    );
    const { dialog, paste, user } = await openImport();
    paste('Birinci\nİkinci');
    await user.click(within(dialog).getByRole('switch', { name: t('importModal.header') }));
    await counts(dialog, countText(1, 1, 0));
    expect(rows(dialog)).toEqual(['1 YENİ Birinci', '2 DƏYİŞİKSİZ İkinci']);
  });

  test('C2-4 (Q160 b): an empty name: 422 IM-rows → that line «XƏTA» with its column; «Yaz» off', async () => {
    const { dialog, paste } = await openImport();
    paste(`${HEAD}\nYaxşı Alıcı;;\n;Hüquqi;050 111 22 33`);
    await counts(dialog, countText(1, 0, 1));
    expect(rows(dialog)).toEqual([
      '2 YENİ Yaxşı Alıcı',
      `3 XƏTA Hüquqi · 050 111 22 33 — ${t('registry.importRowError', { column: 'Ad', message: 'A party has a name' })}`,
    ]);
    expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
    expect(saveButton(dialog)).toBeDisabled();
  });

  test('C2-5: 422 IM-format names the line in the dry-run error', async () => {
    answerDryRun(() =>
      apiError(422, 'VALIDATION', 'not the template', {
        rule: 'IM-format',
        details: { errors: [{ line: 1, message: 'The first line must be the template’s header' }] },
      }),
    );
    const { dialog, paste } = await openImport();
    paste('Ad\nFormat Alıcı');
    expect(
      await within(dialog).findByText(
        t('importModal.dryRunError', { message: t('registry.importFormat', { line: 1 }) }),
        {},
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();
    expect(saveButton(dialog)).toBeDisabled();
  });

  test('C2-6 (AN-198): «Yaz» sends the same body with dryRun false; toast «2 yeni, 1 ötürüldü»; written', async () => {
    const sent = recordBodies('POST', IMPORT_PATH);
    const { dialog, paste, user } = await openImport();
    paste(`${HEAD}\nYazılan Bir;;\nYazılan İki;;\nBakı Marketləri ASC;;`);
    await counts(dialog, countText(2, 1, 0));
    await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
    await user.click(saveButton(dialog));
    expect(
      await screen.findByText(t('registry.importDone', { created: 2, skipped: 1 })),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const write = writes(sent);
    expect(write).toHaveLength(1);
    expect(keysOf(write[0]!.body)).toEqual(['csv', 'dryRun', 'farmId', 'partyType']);
    expect(write[0]!.body).toMatchObject({
      farmId: 'f1',
      partyType: 'CUSTOMER',
      csv: dryRuns(sent).at(-1)!.body!.csv,
    });
    expect(db.parties.filter((party) => party.name.startsWith('Yazılan'))).toHaveLength(2);
    expect((await screen.findAllByRole('button', { name: 'Yazılan Bir' })).length).toBeGreaterThan(
      0,
    );
  });

  test('C2-7 (Q610 a): a name twice in the file: the backend skips it REPEATED, the app lists it XƏTA «faylda təkrar ad»', async () => {
    const { dialog, paste } = await openImport();
    paste('Ad\nTəkrar Ad\ntəkrar ad');
    await counts(dialog, countText(1, 0, 1));
    expect(rows(dialog)).toEqual([
      '2 YENİ Təkrar Ad',
      `3 XƏTA təkrar ad — ${t('registry.importRule.NAME_REPEATED')}`,
    ]);
  });

  test('C2-8 (Q165 b, BR-27): «Torpaq sahibləri» sends partyType LANDOWNER and the full template header; the mock writes', async () => {
    const sent = recordBodies('POST', IMPORT_PATH);
    const { dialog, paste, user } = await openImport('landowners');
    paste('Ad;Telefon;Ünvan;VÖEN;Qeyd\nİdxal Sahibi;050 222 33 44;Quba;;icarə');
    await counts(dialog, countText(1, 0, 0));
    expect(dryRuns(sent).at(-1)!.body).toEqual({
      farmId: 'f1',
      partyType: 'LANDOWNER',
      dryRun: true,
      csv: `${HEAD}\nİdxal Sahibi;;050 222 33 44;Quba;;icarə`,
    });
    await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
    await user.click(saveButton(dialog));
    await screen.findByText(t('registry.importDone', { created: 1, skipped: 0 }));
    expect(db.parties.find((party) => party.name === 'İdxal Sahibi')).toMatchObject({
      type: 'LANDOWNER',
      farmId: 'f1',
      legalForm: null,
      category: null,
      phone: '050 222 33 44',
    });
  });

  test('C2-8: the real backend refuses LANDOWNER (422 without a rule): the dry-run error, «Yaz» off', async () => {
    answerDryRun(() =>
      apiError(422, 'VALIDATION', 'Validation failed', {
        details: [{ field: 'partyType', constraints: ['partyType must be one of'] }],
      }),
    );
    const { dialog, paste } = await openImport('landowners');
    paste('Ad\nRədd Sahibi');
    expect(
      await within(dialog).findByText(
        t('importModal.dryRunError', { message: t('common.errors.generic') }),
        {},
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();
    expect(saveButton(dialog)).toBeDisabled();
  });

  test('C2-9 (Q167 a, BR-28): the customer «Növ» goes in the csv as typed; the mock stores legalForm', async () => {
    const sent = recordBodies('POST', IMPORT_PATH);
    const { dialog, paste, user } = await openImport();
    paste('Ad;Növ\nHüquqi Alıcı;hüquqi\nYanlış Növ;Topdan');
    await counts(dialog, countText(1, 0, 1));
    expect(dryRuns(sent).at(-1)!.body!.csv).toBe(
      `${HEAD}\nHüquqi Alıcı;hüquqi;;;;\nYanlış Növ;Topdan;;;;`,
    );
    expect(rows(dialog)[1]).toBe(
      `3 XƏTA Yanlış Növ · Topdan — ${t('registry.importRule.NOV_INVALID', { value: 'Topdan' })}`,
    );
    paste('Ad;Növ\nHüquqi Alıcı;hüquqi');
    await counts(dialog, countText(1, 0, 0));
    await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
    await user.click(saveButton(dialog));
    await screen.findByText(t('registry.importDone', { created: 1, skipped: 0 }));
    expect(db.parties.find((party) => party.name === 'Hüquqi Alıcı')).toMatchObject({
      type: 'CUSTOMER',
      legalForm: 'LEGAL',
      category: null,
    });
  });

  test('C2-10: over ~100 KB: 400 BAD_REQUEST from the mock; the dry-run error says the file is too large', async () => {
    const big = await send('sahib@shoomla.az', 'POST', '/imports/parties', {
      farmId: 'f1',
      partyType: 'CUSTOMER',
      dryRun: true,
      csv: `${HEAD}\n${'x'.repeat(110 * 1024)};;;;;`,
    });
    expect(big.status).toBe(400);
    expect(big.error?.code).toBe('BAD_REQUEST');
    answerDryRun(() => apiError(400, 'BAD_REQUEST', 'The request body is over the 100 KB limit'));
    const { dialog, paste } = await openImport();
    paste('Ad\nBöyük Alıcı');
    expect(
      await within(dialog).findByText(
        t('importModal.dryRunError', { message: t('registry.importTooLarge') }),
        {},
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();
  });

  test('C2-1 mock: a header that is not the template is 422 IM-format; rows are listed under IM-rows', async () => {
    const wrong = await send('sahib@shoomla.az', 'POST', '/imports/parties', {
      farmId: 'f1',
      partyType: 'SUPPLIER',
      dryRun: true,
      csv: 'Ad;Telefon\nX;1',
    });
    expect(wrong).toMatchObject({ status: 422, error: { code: 'VALIDATION', rule: 'IM-format' } });
    const broken = await send('sahib@shoomla.az', 'POST', '/imports/parties', {
      farmId: 'f1',
      partyType: 'SUPPLIER',
      dryRun: false,
      csv: `${HEAD}\nYaxşı Təchizatçı;;;;;\n;;;;;qeyd\n${'U'.repeat(201)};;;;;`,
    });
    expect(broken).toMatchObject({
      status: 422,
      error: {
        rule: 'IM-rows',
        details: {
          errors: [
            { line: 3, column: 'Ad', message: 'A party has a name' },
            { line: 4, column: 'Ad', message: 'At most 200 characters' },
          ],
        },
      },
    });
    expect(db.parties.some((party) => party.name === 'Yaxşı Təchizatçı')).toBe(false);
  });
});

// --- opening balances --------------------------------------------------------------------------------------------------

const o = (key: string, options: Record<string, string | number> = {}) =>
  i18n.t(`finance.opening.${key}` as never, options as never) as unknown as string;
const money = (qepik: number) => formatMoney(qepik).replace(/ /g, ' ');
const OPENINGS = /\/v1\/finance\/opening-balances$/;

async function openOpening(card: 'receivableExternal' | 'payableExternal' = 'receivableExternal') {
  signInAs('sahib@shoomla.az');
  useFarmScopeStore.setState({ selection: 'f1' });
  const view = renderApp(`${MODULE_PATHS.finance}?tab=cash`);
  await screen.findByText(t('finance.cash.balanceOf', { farm: 'Quba Bağı' }));
  await view.user.click(
    await screen.findByRole('button', { name: new RegExp(`^${t(`finance.balances.${card}`)}`) }),
  );
  await view.user.click(await screen.findByRole('button', { name: o('button') }));
  const dialog = await screen.findByRole('dialog', { name: o('title', { farm: 'Quba Bağı' }) });
  return { ...view, dialog };
}
const party = (dialog: HTMLElement) => within(dialog).getByRole('combobox');
const amount = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(o('amount'), { exact: false });
const saveOpening = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', { name: o('save') });
const listOf = (dialog: HTMLElement) =>
  within(within(dialog).getByRole('list', { name: o('listTitle') }));

type SeedOpening = (typeof db.openingBalances)[number];
function seedOpening(extra: Partial<SeedOpening> & Pick<SeedOpening, 'id' | 'partyId'>) {
  const row: SeedOpening = {
    farmId: 'f1',
    direction: 'RECEIVABLE',
    amount: 10_000,
    businessDate: '2026-01-10',
    note: null,
    status: 'CONFIRMED',
    voidReason: null,
    createdAt: '2026-01-10T08:00:00.000Z',
    ...extra,
  };
  db.openingBalances = [...db.openingBalances, row];
  return row;
}

describe('BW8c2 opening balances', () => {
  test('C2-11: the list reads GET /v1/finance/opening-balances?farmId=f1 every page; RECEIVABLE / PAYABLE / CONFIRMED texts', async () => {
    seedOpening({ id: 'ob-c2-1', partyId: 'pty-c-01', amount: 30_000 });
    seedOpening({
      id: 'ob-c2-2',
      partyId: 'pty-s-01',
      direction: 'PAYABLE',
      amount: 20_000,
      status: 'VOID',
      voidReason: 'səhv',
      createdAt: '2026-01-11T08:00:00.000Z',
    });
    const reads = recordRequests('GET', OPENINGS);
    const { dialog } = await openOpening();
    const list = await waitFor(() => listOf(dialog));
    expect(queryOf(reads[0]!)).toEqual([
      ['farmId', 'f1'],
      ['limit', '100'],
      ['page', '1'],
    ]);
    expect(list.getByText(`${o('rowIn')} · 10.01.2026`)).toBeVisible();
    expect(
      list.getByText(`${o('rowOut')} · 10.01.2026 · ${o('voided', { reason: 'səhv' })}`),
    ).toBeVisible();
    // Only the CONFIRMED one can be cancelled.
    expect(list.getAllByRole('button', { name: o('cancel') })).toHaveLength(1);
  });

  test('C2-12 (Q514 a): `partyName` of the row names a switched-off party and a deleted one (BR-80)', async () => {
    seedOpening({ id: 'ob-c2-3', partyId: 'pty-c-05', amount: 40_000 });
    seedOpening({ id: 'ob-c2-4', partyId: 'pty-deleted', amount: 50_000 });
    db.deletedPartyNames.set('pty-deleted', 'Silinmiş Alıcı MMC');
    const { dialog } = await openOpening();
    const list = await waitFor(() => listOf(dialog));
    expect(await list.findByText('Fermer Kooperativi')).toBeVisible();
    expect(list.getByText('Silinmiş Alıcı MMC')).toBeVisible();
  });

  test('C2-13: add 500 ₼ «bizə borcludur» for «Aaf Meyvə MMC»: POST /v1/finance/opening-balances with the DTO keys', async () => {
    const sent = recordBodies('POST', OPENINGS);
    const { dialog, user } = await openOpening();
    await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
    fireEvent.change(amount(dialog), { target: { value: '500' } });
    await user.type(within(dialog).getByLabelText(o('note')), 'köhnə borc');
    await user.click(saveOpening(dialog));
    expect(await screen.findByText(o('saved'))).toBeVisible();
    await waitFor(() => expect(sent[0]?.body).not.toBeNull());
    expect(keysOf(sent[0]!.body)).toEqual([
      'amount',
      'businessDate',
      'clientUuid',
      'direction',
      'farmId',
      'note',
      'partyId',
    ]);
    expect(sent[0]!.body).toMatchObject({
      farmId: 'f1',
      partyId: 'pty-c-02',
      direction: 'RECEIVABLE',
      amount: 50_000,
      businessDate: todayIso(),
      note: 'köhnə borc',
    });
    expect(listOf(dialog).getByText('Aaf Meyvə MMC')).toBeVisible();
    expect(listOf(dialog).getByText(money(50_000))).toBeVisible();
    // No note: the optional, non-nullable key is left out.
    await user.click(within(dialog).getByRole('button', { name: o('out') }));
    await user.selectOptions(party(dialog), 'AgroKimya MMC');
    fireEvent.change(amount(dialog), { target: { value: '20' } });
    await user.click(saveOpening(dialog));
    await waitFor(() => expect(sent[1]?.body).toBeTruthy());
    expect(keysOf(sent[1]!.body)).not.toContain('note');
    expect(sent[1]!.body).toMatchObject({
      direction: 'PAYABLE',
      partyId: 'pty-s-01',
      amount: 2_000,
    });
  });

  test('C2-14: 422 3.9.5-opening-balance → «bu tərəf üçün artıq var» in the form; «Yaz» off', async () => {
    server.use(
      http.post(`${v1}/finance/opening-balances`, () =>
        apiError(422, 'VALIDATION', 'The party already has a live opening balance', {
          rule: '3.9.5-opening-balance',
          details: { field: 'direction', openingId: 'ob-x' },
        }),
      ),
    );
    const { dialog, user } = await openOpening();
    await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
    fireEvent.change(amount(dialog), { target: { value: '500' } });
    await user.click(saveOpening(dialog));
    expect(await within(dialog).findByText(o('errors.taken'))).toBeVisible();
    expect(saveOpening(dialog)).toBeDisabled();
    // Another party clears it.
    await user.selectOptions(party(dialog), 'Bakı Marketləri ASC');
    expect(within(dialog).queryByText(o('errors.taken'))).toBeNull();
  });

  test('C2-15: 423 LOCKED R-52 → the lock text', async () => {
    server.use(
      http.post(`${v1}/finance/opening-balances`, () =>
        apiError(423, 'LOCKED', 'Period is locked', {
          rule: 'R-52',
          details: {
            farmId: 'f1',
            lockDate: '2026-12-31',
            field: 'businessDate',
            date: todayIso(),
          },
        }),
      ),
    );
    const { dialog, user } = await openOpening();
    await user.selectOptions(party(dialog), 'Aaf Meyvə MMC');
    fireEvent.change(amount(dialog), { target: { value: '500' } });
    await user.click(saveOpening(dialog));
    expect(await screen.findByText(t('common.errors.locked'))).toBeVisible();
  });

  test('C2-16: cancel «səhv»: POST /v1/finance/opening-balances/{id}/cancel {farmId, reason}; a void one → 409 toast, back', async () => {
    seedOpening({ id: 'ob-c2-5', partyId: 'pty-c-01', amount: 30_000 });
    seedOpening({ id: 'ob-c2-6', partyId: 'pty-c-02', amount: 60_000 });
    const sent = recordBodies('POST', /\/v1\/finance\/opening-balances\/[^/]+\/cancel$/);
    const { dialog, user } = await openOpening();
    const cancelOf = (name: string) =>
      within(
        listOf(dialog)
          .getAllByRole('listitem')
          .find((item) => within(item).queryByText(name))!,
      ).getByRole('button', { name: o('cancel') });
    await waitFor(() => expect(listOf(dialog).getAllByRole('listitem')).toHaveLength(2));
    await user.click(cancelOf('Bakı Marketləri ASC'));
    await user.type(within(dialog).getByLabelText(o('reason')), 'səhv');
    await user.click(within(dialog).getByRole('button', { name: o('cancelConfirm') }));
    expect(await screen.findByText(o('cancelled'))).toBeVisible();
    await waitFor(() => expect(sent[0]?.body).not.toBeNull());
    expect(sent[0]!.url).toBe(`${v1}/finance/opening-balances/ob-c2-5/cancel`);
    expect(sent[0]!.body).toEqual({ farmId: 'f1', reason: 'səhv' });
    expect(db.openingBalances.find((row) => row.id === 'ob-c2-5')).toMatchObject({
      status: 'VOID',
    });
    // Voided elsewhere meanwhile: 409 → toast, back to the form, the list re-read.
    db.openingBalances = db.openingBalances.map((row) =>
      row.id === 'ob-c2-6' ? { ...row, status: 'VOID', voidReason: 'başqa' } : row,
    );
    await user.click(cancelOf('Aaf Meyvə MMC'));
    await user.type(within(dialog).getByLabelText(o('reason')), 'səhv');
    await user.click(within(dialog).getByRole('button', { name: o('cancelConfirm') }));
    expect(await screen.findByText(t('common.errors.stale'))).toBeVisible();
    expect(party(dialog)).toBeVisible();
    await waitFor(() =>
      expect(listOf(dialog).queryAllByRole('button', { name: o('cancel') })).toHaveLength(0),
    );
  });

  test('C2-16 mock: the cancel needs the row farm; another farm is 404; a deleted party 422 3.8.5-party', async () => {
    seedOpening({ id: 'ob-c2-7', partyId: 'pty-c-01' });
    seedOpening({ id: 'ob-c2-8', partyId: 'pty-gone' });
    const path = (id: string) => `/finance/opening-balances/${id}/cancel`;
    expect(
      (await send('sahib@shoomla.az', 'POST', path('ob-c2-7'), { farmId: 'f2', reason: 'səhv' }))
        .status,
    ).toBe(404);
    expect(
      await send('sahib@shoomla.az', 'POST', path('ob-c2-8'), { farmId: 'f1', reason: 'səhv' }),
    ).toMatchObject({
      status: 422,
      error: { rule: '3.8.5-party' },
    });
    const done = await send('sahib@shoomla.az', 'POST', path('ob-c2-7'), {
      farmId: 'f1',
      reason: 'səhv',
    });
    expect(done.status).toBe(200);
    expect(Object.keys(done.data as object).toSorted()).toEqual([
      'amount',
      'businessDate',
      'direction',
      'farmId',
      'id',
      'note',
      'partyId',
      'partyName',
      'status',
      'voidReason',
    ]);
    expect(
      (await send('sahib@shoomla.az', 'POST', path('ob-c2-7'), { farmId: 'f1', reason: 'səhv' }))
        .status,
    ).toBe(409);
  });
});
