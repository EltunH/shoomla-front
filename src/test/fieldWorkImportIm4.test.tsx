// S3 IM4 (audit FW-14 import half, inventory docs/inventory/drafts/fieldwork-import-fwj-im4.md, maps wiki/prototype/
// Field Work Journal Logic.md §3, §7 and Registry Import Logic.md §2-§3): the «Sahə işləri» header «İmport» for the
// journal (`fwj`, «Sahə işləri jurnalı — «köhnə qeyd» kimi») on the shared import modal. Owner answers
// (docs/questions/import-im.md): Q160 b (all or nothing; a stored entry is skipped), Q161 b / Q162 a (hidden without
// field-work write and in «Bütün bağlar»; the mock still refuses), Q163 b (strict number cells, «İşçi sayı» whole),
// Q164 a (the owner's template, fixed), Q173 a (empty kvartal allowed, unknown XƏTA), Q174 a (ambiguous XƏTA), Q175 a
// (observation tasks accepted, quantity ignored), Q176 a (the task's own unit), Q177 a (stored duplicates of the
// orchard only, cancelled ones aside), Q178 a (real calendar), Q179 a (the orchard's own term). The mock (MSW) is the
// backend: every status, error, normalised value, count and written entry comes from it. Every date is fixed inside
// the seed window; no rule reads today.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { defaultJournalView } from '@/features/field-work/journalView';
import { useJournalViewStore } from '@/features/field-work/store/useJournalViewStore';
import { db } from '@/mocks/db';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { workCsvRows } from '@/mocks/handlers/fieldWork';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatQuantity, formatWeight } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { slowDoubleClick } from './requests';
import { server } from './server';

const URL_IMPORT = `${env.apiBaseUrl}/v1/imports/work-entries`;
const TITLE = 'İmport — Sahə işləri jurnalı — «köhnə qeyd» kimi';
// The owner's template header (sources/import-sablonlar/7-sahe-isleri-jurnali.csv).
const HEAD = 'Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd';
const INFO = (term: string) =>
  `Hər sətir «tamamlandı» jurnal qeydi kimi yazılır — pul, anbar və davamiyyət dəyişmir. Bu bağda eyni tarix, iş növü, ${term} və miqdarla olan qeyd ötürülür (ləğv olunmuş qeyd sayılmır). Ya hamısı, ya heç biri: bir XƏTA sətri olsa belə heç nə yazılmır — əvvəl faylı düzəldin.`;
const ERR = {
  format: 'tarix formatı: GG.AA.İİİİ və ya İİİİ-AA-GG',
  invalid: (raw: string) => `tarix ağlabatan deyil: ${raw}`,
  locked: 'bağlı dövrdədir — kilidi açıb import edin',
  count: '«İşçi sayı» rəqəm deyil',
  countWhole: '«İşçi sayı» tam ədəd olmalıdır',
  qty: '«Fakt (kəmiyyət)» rəqəm deyil',
  taskEmpty: 'iş növü boşdur',
  task: (raw: string) =>
    `iş növü tanınmadı: «${raw}» — əvvəl Əməliyyat növləri reyestr-importunu edin`,
  unknown: (term: string, raw: string) => `${term} tanınmadı: «${raw}»`,
  ambiguous: (term: string, raw: string) => `${term} birmənalı deyil: «${raw}» — tam adı yazın`,
  dup: 'faylda təkrar sətir',
};
/** A listed preview row: «{line} {BADGE} {values joined « · », cut to 90}[ — {error}]». */
const row = (line: number, badge: string, values: string[], error?: string) =>
  `${String(line)} ${badge} ${values.join(' · ').slice(0, 90)}${error ? ` — ${error}` : ''}`;
const plain = (text: string) => text.replace(/ /g, ' ');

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

const importButton = () => screen.queryByRole('button', { name: 'İmport' });

async function openImport(email = 'sahib@shoomla.az', selection = 'f1') {
  useFarmScopeStore.setState({ selection });
  signInAs(email);
  const view = renderApp(MODULE_PATHS.fieldWork);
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
    .queryAllByRole('combobox')
    .map(
      (select) =>
        `${(select as HTMLSelectElement).labels[0]?.textContent ?? ''}=${(select as HTMLSelectElement).selectedOptions[0]?.textContent ?? ''}`,
    );

/** A direct call of the import endpoint as this user (the mock is the backend). */
const post = (email: string, body: object) => {
  const user = USERS.find((candidate) => candidate.email === email);
  const { accessToken } = issueSession(user?.id ?? '');
  return fetch(URL_IMPORT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
};
const cells = (line: number, date: string, task: string, kv = '', qty = '', note = '') => ({
  line,
  date,
  task,
  kv,
  who: '',
  count: '',
  qty,
  note,
});

test('I-1, I-3, B-1: «İmport» before «İxrac» with its title, on both tabs, opens the fwj modal', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  const button = await screen.findByRole('button', { name: 'İmport' });
  expect(button).toBeEnabled();
  expect(button).toHaveAttribute('title', 'CSV faylından və ya Excel-dən yapışdırmaqla gətir');
  const exportButton = screen.getByRole('button', { name: 'İxrac' });
  expect(
    button.compareDocumentPosition(exportButton) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Davamiyyət tabeli' }));
  await user.click(screen.getByRole('button', { name: 'İmport' }));
  const dialog = await screen.findByRole('dialog');
  expect(dialog).toHaveAccessibleName(TITLE);
  expect(within(dialog).getByRole('button', { name: 'Yaz — 0 qeyd' })).toBeDisabled();
});

test('I-2, B-47, B-48 (Q161 b): Menecer and Operator see it; Aqronom and Baxış do not', async () => {
  for (const email of ['menecer@shoomla.az', 'operator@shoomla.az']) {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(email);
    renderApp(MODULE_PATHS.fieldWork);
    expect(await screen.findByRole('button', { name: 'İmport' })).toBeEnabled();
    cleanup();
  }
  for (const email of ['aqronom@shoomla.az', 'baxis@shoomla.az']) {
    useFarmScopeStore.setState({ selection: 'f1' });
    signInAs(email);
    renderApp(MODULE_PATHS.fieldWork);
    expect(await screen.findByRole('button', { name: 'İxrac' })).toBeInTheDocument();
    expect(importButton()).toBeNull();
    cleanup();
  }
});

test('B-46 (Q162 a): no «İmport» in «Bütün bağlar»', async () => {
  useFarmScopeStore.setState({ selection: 'all' });
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.fieldWork);
  expect(await screen.findByRole('button', { name: 'İxrac' })).toBeInTheDocument();
  expect(importButton()).toBeNull();
});

test('I-19, B-48 (Q160 b, Q161 b, Q162 a): the mock refuses a view role, no orchard, an unknown one and error rows', async () => {
  const good = cells(2, '20.08.2026', 'Budama');
  for (const email of ['baxis@shoomla.az', 'aqronom@shoomla.az']) {
    expect((await post(email, { farmId: 'f1', dryRun: true, rows: [good] })).status).toBe(403);
  }
  expect((await post('sahib@shoomla.az', { dryRun: false, rows: [good] })).status).toBe(422);
  expect(
    (await post('sahib@shoomla.az', { farmId: 'f-none', dryRun: false, rows: [good] })).status,
  ).toBe(404);
  // The Operator holds f1 only.
  expect(
    (await post('operator@shoomla.az', { farmId: 'f2', dryRun: true, rows: [good] })).status,
  ).toBe(404);
  const before = db.workEntries.length;
  const mixed = await post('sahib@shoomla.az', {
    farmId: 'f1',
    dryRun: false,
    rows: [good, cells(3, '20.08.2026', 'Kəsmə')],
  });
  expect(mixed.status).toBe(422);
  expect(db.workEntries).toHaveLength(before);
});

test('I-4 .. I-8, B-2, B-4 (Q164 a): the empty modal, the seven fields auto-mapped and the owner template', async () => {
  const { dialog, paste, user } = await openImport();
  expect(dialog).toHaveAccessibleName(TITLE);
  await user.click(within(dialog).getByRole('button', { name: 'Nümunə şablon (CSV)' }));
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  expect(saved.find((item) => item.name)?.name).toBe('import-sablon-fwj.csv');
  // The owner's file; its second sample names the kvartal in full (Q174 a: «3-cü kvartal» alone may fit two).
  expect(saved.find((item) => item.text)?.text).toBe(
    `﻿${HEAD}\n20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;köhnə dəftərdən köçürülüb\n21.08.2026;Dərmanlama;Alma bağı · 3-cü kvartal;Həmyəlidən gələnlər;4;6;\n`,
  );
  paste(`${HEAD}\n20.08.2026;Budama`);
  expect(mapping(dialog)).toEqual([
    'Tarix *=Sütun 1 — Tarix',
    'İş növü *=Sütun 2 — İş növü',
    'Kvartal=Sütun 3 — Kvartal',
    'Briqada/kateqoriya=Sütun 4 — Briqada',
    'İşçi sayı=Sütun 5 — Say',
    'Fakt (kəmiyyət)=Sütun 6 — Fakt',
    'Qeyd=Sütun 7 — Qeyd',
  ]);
  // The template itself is all YENİ on Quba Bağı.
  paste(saved.find((item) => item.text)?.text.replace('﻿', '') ?? '');
  await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
});

test('I-9 .. I-12, B-5 .. B-32 (Q163 b, Q173 .. Q178 a): the row rules in order, values, counts, info, «Yaz — 0» with any XƏTA', async () => {
  const settings = FARM_SETTINGS.f1;
  if (!settings) throw new Error('no f1 settings');
  settings.lockDate = '2026-06-30';
  const { dialog, paste } = await openImport();
  paste(
    [
      HEAD,
      '20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;köhnə dəftərdən köçürülüb',
      '21.08.2026;Dərmanlama;3-cü kvartal;Həmyəlidən gələnlər;4;6;',
      '21.08.2026;Budama;1-ci kvartal;;;5;',
      '2026-08-22;budama;alma bağı · 1-ci kvartal;;;;',
      '5/8/2026;Suvarma;Alma bağı · 9-cu kvartal;;;2,5;test qeyd',
      '01-08-2026;Budama',
      '32.08.2026;Budama',
      '31.09.2026;Budama',
      '29.02.2026;Budama',
      '15.06.1999;Budama',
      '15.06.2026;Budama',
      '30.06.2026;Budama',
      '01.07.2026;Budama',
      '02.07.2026;Budama;;;abc',
      '02.07.2026;Budama;;;2.5',
      '02.07.2026;Budama;;;;-5',
      '02.07.2026;Budama;;;;5kq',
      '03.07.2026;Budama;;;1 000;1 000',
      '04.07.2026;B',
      '04.07.2026;',
      '04.07.2026;Kəsmə',
      '04.07.2026;Scouting;Alma bağı · 2-ci kvartal;;;7;baxış',
      '20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;köhnə dəftərdən köçürülüb',
      '01.10.2026;Budama;Şaftalı bağı · 1-ci kvartal;;;10;',
      '01.10.2026;Budama;Şaftalı bağı · 1-ci kvartal;;;10,0;',
      '15.10.2026;Suvarma;Alma bağı · 2-ci kvartal;;;;',
      '2026-8-27;Budama',
      '27.08.26;Budama',
      ';Budama',
      '05.07.2026;IPLE BAGLAMA',
    ].join('\n'),
  );
  await counts(dialog, '8 yeni · 1 dəyişiksiz (ötürülür) · 21 xəta');
  const kv = (raw: string) => ERR.unknown('kvartal', raw);
  expect(rows(dialog)).toEqual([
    row(2, 'YENİ', [
      '20.08.2026',
      'Ot biçini',
      'Alma bağı · 2-ci kvartal',
      'Daimi briqada',
      '3',
      '12',
      'köhnə dəftərdən köçürülüb',
    ]),
    // Q174 a: a label one parcel has resolves to its full name; one two have is XƏTA.
    row(3, 'YENİ', [
      '21.08.2026',
      'Dərmanlama',
      'Alma bağı · 3-cü kvartal',
      'Həmyəlidən gələnlər',
      '4',
      '6',
    ]),
    row(
      4,
      'XƏTA',
      ['21.08.2026', 'Budama', '1-ci kvartal', '5'],
      ERR.ambiguous('kvartal', '1-ci kvartal'),
    ),
    // The catalogue spelling and the kvartal's full name, any case; the date as typed.
    row(5, 'YENİ', ['2026-08-22', 'Budama', 'Alma bağı · 1-ci kvartal']),
    // Q173 a: a filled kvartal the orchard does not have.
    row(
      6,
      'XƏTA',
      ['5/8/2026', 'Suvarma', 'Alma bağı · 9-cu kvartal', '2.5', 'test qeyd'],
      kv('Alma bağı · 9-cu kvartal'),
    ),
    row(7, 'XƏTA', ['01-08-2026', 'Budama'], ERR.format),
    row(8, 'XƏTA', ['32.08.2026', 'Budama'], ERR.invalid('32.08.2026')),
    // Q178 a: a day the month does not have.
    row(9, 'XƏTA', ['31.09.2026', 'Budama'], ERR.invalid('31.09.2026')),
    row(10, 'XƏTA', ['29.02.2026', 'Budama'], ERR.invalid('29.02.2026')),
    row(11, 'XƏTA', ['15.06.1999', 'Budama'], ERR.invalid('15.06.1999')),
    // The lock day itself is closed (R-52).
    row(12, 'XƏTA', ['15.06.2026', 'Budama'], ERR.locked),
    row(13, 'XƏTA', ['30.06.2026', 'Budama'], ERR.locked),
    row(14, 'YENİ', ['01.07.2026', 'Budama']),
    row(15, 'XƏTA', ['02.07.2026', 'Budama', 'abc'], ERR.count),
    // Q163 b: «İşçi sayı» whole, the whole cell a number.
    row(16, 'XƏTA', ['02.07.2026', 'Budama', '2.5'], ERR.countWhole),
    row(17, 'XƏTA', ['02.07.2026', 'Budama', '-5'], ERR.qty),
    row(18, 'XƏTA', ['02.07.2026', 'Budama', '5kq'], ERR.qty),
    row(19, 'YENİ', ['03.07.2026', 'Budama', '1000', '1000']),
    row(20, 'XƏTA', ['04.07.2026', 'B'], ERR.taskEmpty),
    row(21, 'XƏTA', ['04.07.2026'], ERR.taskEmpty),
    row(22, 'XƏTA', ['04.07.2026', 'Kəsmə'], ERR.task('Kəsmə')),
    // Q175 a: an observation task is known; its quantity is not kept.
    row(23, 'YENİ', ['04.07.2026', 'Scouting', 'Alma bağı · 2-ci kvartal', 'baxış']),
    row(
      24,
      'XƏTA',
      [
        '20.08.2026',
        'Ot biçini',
        'Alma bağı · 2-ci kvartal',
        'Daimi briqada',
        '3',
        '12',
        'köhnə dəftərdən köçürülüb',
      ],
      ERR.dup,
    ),
    // Q177 a: the seed's Sİ-001 (01.10.2026 Budama Şaftalı 1-ci kvartal 10); the skipped row takes the key too.
    row(25, 'DƏYİŞİKSİZ', ['01.10.2026', 'Budama', 'Şaftalı bağı · 1-ci kvartal', '10']),
    row(26, 'XƏTA', ['01.10.2026', 'Budama', 'Şaftalı bağı · 1-ci kvartal', '10'], ERR.dup),
    // Q177 a: the cancelled Sİ-006 does not count.
    row(27, 'YENİ', ['15.10.2026', 'Suvarma', 'Alma bağı · 2-ci kvartal']),
    row(28, 'XƏTA', ['2026-8-27', 'Budama'], ERR.format),
    row(29, 'XƏTA', ['27.08.26', 'Budama'], ERR.format),
    row(30, 'XƏTA', ['Budama'], ERR.format),
    // The prototype's folded match (P:7747-7750): case and diacritics aside.
    row(31, 'YENİ', ['05.07.2026', 'İplə bağlama']),
  ]);
  expect(within(dialog).getByText(INFO('kvartal'))).toBeInTheDocument();
  // Q160 b: one XƏTA row and nothing is written.
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
});

test('I-13 .. I-18, I-20, B-36 .. B-45 (Q173 a, Q175 a, Q176 a): a double click writes once; completed entries on the journal', async () => {
  const writes: Promise<{ dryRun: boolean }>[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url === URL_IMPORT) {
      writes.push(request.clone().json() as Promise<{ dryRun: boolean }>);
    }
  };
  server.events.on('request:start', onRequest);
  const sequence = db.docSequence;
  const finance = db.workEntries.flatMap((entry) => entry.financeRecords).length;
  const attendance = db.attendanceDays.length;
  // The journal shows August 2026 (the default range is the last month).
  useJournalViewStore.setState({
    view: {
      ...defaultJournalView(),
      filters: { from: '2026-08-01', to: '2026-08-31', parcelId: '', status: '', group: '' },
    },
  });
  try {
    const { dialog, paste } = await openImport();
    paste(
      [
        HEAD,
        '20.08.2026;Ot biçini;Alma bağı · 2-ci kvartal;Daimi briqada;3;12;köhnə dəftərdən köçürülüb',
        '2026-08-22;Budama;Alma bağı · 1-ci kvartal;;;;',
        '05.08.2026;Suvarma;Alma bağı · 3-cü kvartal;;;2,5;test qeyd',
        '26.08.2026;Məhsul yığımı;Şaftalı bağı · 1-ci kvartal;;;50;',
        '27.08.2026;Budama;;;;0;yalnız qeyd',
        '28.08.2026;Scouting;;Aqronom;;7;',
      ].join('\n'),
    );
    await counts(dialog, '6 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
    await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
    expect(saveButton(dialog)).toHaveTextContent('Yaz — 6 qeyd');
    await slowDoubleClick(saveButton(dialog));
    expect(await screen.findByText('İmport: 6 yeni, 0 ötürüldü')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect((await Promise.all(writes)).filter((body) => !body.dryRun)).toHaveLength(1);
    expect(screen.getAllByText('İmport: 6 yeni, 0 ötürüldü')).toHaveLength(1);

    const docNo = (n: number) => `Sİ-${String(sequence + n).padStart(3, '0')}`;
    const imported = db.workEntries.filter((entry) => entry.imported);
    const base = {
      farmId: 'f1',
      status: 'COMPLETED',
      imported: true,
      planText: '',
      crew: [],
      staffIds: [],
      wageTotal: null,
      wageShare: null,
      wageStatus: null,
      materials: [],
      financeRecords: [],
      attendeeIds: [],
    };
    expect(imported).toEqual([
      expect.objectContaining({
        ...base,
        docNo: docNo(1),
        businessDate: '2026-08-20',
        parcelId: 'f1k2',
        taskTypeId: 'tt-f1-mow',
        crewText: 'Daimi briqada 3 nəfər',
        actualMilli: 12_000,
        note: 'köhnə dəftərdən köçürülüb',
      }),
      expect.objectContaining({
        ...base,
        docNo: docNo(2),
        businessDate: '2026-08-22',
        parcelId: 'f1k1',
        crewText: '',
        actualMilli: null,
        note: null,
      }),
      expect.objectContaining({
        docNo: docNo(3),
        businessDate: '2026-08-05',
        parcelId: 'f1k3',
        actualMilli: 2_500,
        note: 'test qeyd',
      }),
      expect.objectContaining({ docNo: docNo(4), parcelId: 'f1k4', actualMilli: 50_000 }),
      // Q173 a: no kvartal = no parcel; a 0 quantity is no fact.
      expect.objectContaining({
        docNo: docNo(5),
        parcelId: null,
        parcelNo: null,
        actualMilli: null,
        note: 'yalnız qeyd',
      }),
      // Q175 a: the observation keeps no quantity; a crew text without a count.
      expect.objectContaining({
        docNo: docNo(6),
        taskTypeId: 'tt-f1-scout',
        parcelId: null,
        crewText: 'Aqronom',
        actualMilli: null,
      }),
    ]);
    expect(db.docSequence).toBe(sequence + 6);
    // No money, stock or attendance (P:9417-9418).
    expect(db.workEntries.flatMap((entry) => entry.financeRecords)).toHaveLength(finance);
    expect(db.attendanceDays).toHaveLength(attendance);

    // The journal re-read: the new completed lines with the task's own unit (Q176 a) and the facts.
    const line = async (no: string) =>
      (await screen.findByText(no, {}, { timeout: 6000 })).closest('tr') as HTMLElement;
    const first = await line(docNo(1));
    expect(within(first).getByText('Alma bağı · 2-ci kvartal')).toBeInTheDocument();
    expect(within(first).getByText('Daimi briqada 3 nəfər')).toBeInTheDocument();
    expect(plain(first.textContent)).toContain(
      `${plain(formatQuantity(12_000, 'cərgə'))} · köhnə dəftərdən köçürülüb`,
    );
    expect(within(first).getByText('tamamlandı')).toBeInTheDocument();
    expect(plain((await line(docNo(2))).textContent)).toContain('köhnə qeyd (import)');
    expect(plain((await line(docNo(3))).textContent)).toContain(
      `${plain(formatQuantity(2_500, 'cərgə'))} · test qeyd`,
    );
    expect(plain((await line(docNo(4))).textContent)).toContain(plain(formatWeight(50_000)));
    const noParcel = await line(docNo(5));
    expect(within(noParcel).getByText('—', { selector: 'span' })).toBeInTheDocument();
    expect(plain(noParcel.textContent)).toContain('yalnız qeyd');
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('B-44 (Q177 a): written rows are DƏYİŞİKSİZ on the same orchard only; a resent write creates nothing', async () => {
  const rowsOf = [cells(2, '27.08.2026', 'Budama', '', '', 'yalnız qeyd')];
  const first = await post('sahib@shoomla.az', { farmId: 'f1', dryRun: false, rows: rowsOf });
  expect(await first.json()).toEqual({ data: { created: 1, skipped: 0 } });
  const again = await post('sahib@shoomla.az', { farmId: 'f1', dryRun: false, rows: rowsOf });
  expect(await again.json()).toEqual({ data: { created: 0, skipped: 1 } });
  const other = await post('sahib@shoomla.az', { farmId: 'f2', dryRun: true, rows: rowsOf });
  const answer = (await other.json()) as { data: { rows: { status: string }[] } };
  expect(answer.data.rows[0]?.status).toBe('NEW');
});

/** Two imported lines as the gate wrote them (P:9552-9554): no kvartal and no crew; a kvartal and a crew of 2. */
async function importGateLines() {
  const line = (n: number, date: string, kv: string, who: string, count: string, qty: string) => ({
    ...cells(n, date, 'Ot biçini', kv, qty),
    who,
    count,
  });
  const answer = await post('sahib@shoomla.az', {
    farmId: 'f1',
    dryRun: false,
    rows: [
      line(2, '11.09.2026', '', '', '', ''),
      line(3, '12.09.2026', 'Alma bağı · 2-ci kvartal', 'Gate briqada', '2', '12'),
      line(4, '13.09.2026', '', 'Aqronom', '', ''),
    ],
  });
  expect(await answer.json()).toEqual({ data: { created: 3, skipped: 0 } });
  return db.workEntries.filter((entry) => entry.imported).map((entry) => entry.docNo);
}

test("I-21, B-53, B-54 (gate IM G-1, G-2): the `fw` export writes «—» for an imported line's missing kvartal, its plan and its missing crew", async () => {
  const [bare, crewed] = await importGateLines();
  const [head, ...body] = workCsvRows([{ id: 'f1', name: 'Quba Bağı' }], true);
  expect(head).toEqual([
    'Sənəd',
    'Tarix',
    'Bağ',
    'Kvartal',
    'İş',
    'Plan',
    'Fakt',
    'Status',
    'Briqada',
  ]);
  const cellsOf = (docNo: string | undefined) => {
    const found = body.find((cells) => cells[0] === docNo);
    return found && [found[3], found[5], found[7], found[8]];
  };
  // P:9552-9554 `block:(o.vals.kv||'—')`, `crew:'—'`, `plan:'—'`; live `out/proto-fw-detail.txt` P4.
  expect(cellsOf(bare)).toEqual(['—', '—', 'tamamlandı', '—']);
  expect(cellsOf(crewed)).toEqual([
    'Alma bağı · 2-ci kvartal',
    '—',
    'tamamlandı',
    'Gate briqada 2 nəfər',
  ]);
});

test('B-55, B-56 (gate IM G-3, Q191 a): the detail «İcra edənlər» of an imported line lists its crew and head count, no money', async () => {
  const [bare, crewed, single] = await importGateLines();
  useJournalViewStore.setState({
    view: {
      ...defaultJournalView(),
      filters: { from: '2026-09-01', to: '2026-09-30', parcelId: '', status: '', group: '' },
    },
  });
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.fieldWork);
  const workers = async (docNo: string | undefined) => {
    const no = await screen.findByText(docNo ?? '', {}, { timeout: 6000 });
    await user.click(
      within(no.closest('tr') as HTMLElement).getByRole('button', {
        name: `${docNo ?? ''} — ətraflı bax`,
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: new RegExp(docNo ?? '') });
    const cell = within(dialog).getByText('İcra edənlər').parentElement as HTMLElement;
    const lines = [...cell.children]
      .slice(1)
      .map((line) => [...line.children].map((part) => plain(part.textContent)));
    await user.click(within(dialog).getByRole('button', { name: 'Bağla' }));
    return lines;
  };
  // P:4553-4561, P:15259: «{who}» and «{count} nəfər» (the money parts left out, Q191 a); no crew: none.
  expect(await workers(crewed)).toEqual([['Gate briqada', '2 nəfər']]);
  // A crew without a count is one worker (`count:(cn||1)`, P:9553).
  expect(await workers(single)).toEqual([['Aqronom', '1 nəfər']]);
  expect(await workers(bare)).toEqual([]);
});

test('I-9, B-57 (Q196 b): an orchard with its own term also takes the base word «kvartal» for the same place', async () => {
  const { dialog, paste } = await openImport('sahib@shoomla.az', 'f2');
  paste(
    [
      'Tarix;İş növü;Parsel;Fakt',
      '20.08.2026;Budama;Üzüm bağı · 1-ci kvartal;5',
      // The same place in the orchard's own term (folded case): the same key, so a repeat in the file.
      '20.08.2026;Budama;üzüm bağı · 1-ci PARSEL;5',
      // The base word by the label only fits two places (Üzüm and Alma «2-ci»): still ambiguous (Q174 a).
      '20.08.2026;Budama;2-ci kvartal;5',
      '20.08.2026;Budama;Üzüm bağı · 3-cü kvartal;5',
    ].join('\n'),
  );
  await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 3 xəta');
  expect(rows(dialog)).toEqual([
    row(2, 'YENİ', ['20.08.2026', 'Budama', 'Üzüm bağı · 1-ci parsel', '5']),
    row(3, 'XƏTA', ['20.08.2026', 'Budama', 'Üzüm bağı · 1-ci parsel', '5'], ERR.dup),
    row(
      4,
      'XƏTA',
      ['20.08.2026', 'Budama', '2-ci kvartal', '5'],
      ERR.ambiguous('parsel', '2-ci kvartal'),
    ),
    row(
      5,
      'XƏTA',
      ['20.08.2026', 'Budama', 'Üzüm bağı · 3-cü kvartal', '5'],
      ERR.unknown('parsel', 'Üzüm bağı · 3-cü kvartal'),
    ),
  ]);
});

test('I-9, B-58 (Q196 b, wider): the word in the term position is not checked; the place keeps the orchard term', async () => {
  const settings = FARM_SETTINGS.f2;
  if (!settings) throw new Error('no f2 settings');
  const term = settings.terminologyL2;
  // A free-text term (owner 2026-11-17: an orchard may call its places anything).
  settings.terminologyL2 = 'Əbdülrəhim';
  try {
    const { dialog, paste } = await openImport('sahib@shoomla.az', 'f2');
    paste(
      [
        HEAD,
        '20.08.2026;Budama;Üzüm bağı · 1-ci parsel;;;5;',
        '20.08.2026;Budama;üzüm bağı · 1-ci KVARTAL;;;5;',
        '20.08.2026;Budama;Üzüm bağı · 1-ci Əbdülrəhim;;;5;',
        // The label only: «1-ci» is Üzüm and Alma (Q174 a).
        '20.08.2026;Budama;1-ci sahə;;;6;',
        '20.08.2026;Budama;Alma bağı · 2-ci parsel;;;6;',
        // No place with that number; two words where the term goes.
        '20.08.2026;Budama;Üzüm bağı · 3-cü kvartal;;;6;',
        '20.08.2026;Budama;Üzüm bağı · 1-ci iki söz;;;7;',
      ].join('\n'),
    );
    await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 5 xəta');
    const own = (product: string, n: string) => `${product} bağı · ${n} əbdülrəhim`;
    expect(rows(dialog)).toEqual([
      row(2, 'YENİ', ['20.08.2026', 'Budama', own('Üzüm', '1-ci'), '5']),
      row(3, 'XƏTA', ['20.08.2026', 'Budama', own('Üzüm', '1-ci'), '5'], ERR.dup),
      row(4, 'XƏTA', ['20.08.2026', 'Budama', own('Üzüm', '1-ci'), '5'], ERR.dup),
      row(
        5,
        'XƏTA',
        ['20.08.2026', 'Budama', '1-ci sahə', '6'],
        ERR.ambiguous('əbdülrəhim', '1-ci sahə'),
      ),
      row(6, 'YENİ', ['20.08.2026', 'Budama', own('Alma', '2-ci'), '6']),
      row(
        7,
        'XƏTA',
        ['20.08.2026', 'Budama', 'Üzüm bağı · 3-cü kvartal', '6'],
        ERR.unknown('əbdülrəhim', 'Üzüm bağı · 3-cü kvartal'),
      ),
      row(
        8,
        'XƏTA',
        ['20.08.2026', 'Budama', 'Üzüm bağı · 1-ci iki söz', '7'],
        ERR.unknown('əbdülrəhim', 'Üzüm bağı · 1-ci iki söz'),
      ),
    ]);
  } finally {
    settings.terminologyL2 = term;
  }
  // A label alone that fits one place, in a word that is not the orchard's term (Quba: only Alma has a «2-ci»).
  const answer = await post('sahib@shoomla.az', {
    farmId: 'f1',
    dryRun: true,
    rows: [cells(2, '20.08.2026', 'Budama', '2-ci parsel', '5')],
  });
  const body = (await answer.json()) as {
    data: { rows: { status: string; values: { kv: string } }[] };
  };
  expect(body.data.rows[0]).toMatchObject({
    status: 'NEW',
    values: { kv: 'Alma bağı · 2-ci kvartal' },
  });
});

test('I-6, I-12 (Q179 a): an orchard with its own term names the field, the info and the errors with it', async () => {
  const { dialog, paste } = await openImport('sahib@shoomla.az', 'f2');
  paste(
    [
      'Tarix;İş növü;Parsel;Fakt',
      '20.08.2026;Budama;Üzüm bağı · 1-ci parsel;5',
      '20.08.2026;Budama;2-ci parsel;5',
      '20.08.2026;Budama;Üzüm bağı · 3-cü kvartal;5',
    ].join('\n'),
  );
  await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 2 xəta');
  expect(mapping(dialog)).toContain('Parsel=Sütun 3 — Parsel');
  expect(rows(dialog)).toEqual([
    row(2, 'YENİ', ['20.08.2026', 'Budama', 'Üzüm bağı · 1-ci parsel', '5']),
    row(
      3,
      'XƏTA',
      ['20.08.2026', 'Budama', '2-ci parsel', '5'],
      ERR.ambiguous('parsel', '2-ci parsel'),
    ),
    row(
      4,
      'XƏTA',
      ['20.08.2026', 'Budama', 'Üzüm bağı · 3-cü kvartal', '5'],
      ERR.unknown('parsel', 'Üzüm bağı · 3-cü kvartal'),
    ),
  ]);
  expect(within(dialog).getByText(INFO('parsel'))).toBeInTheDocument();
  cleanup();
  // sezon@: «Böyük Bağ» has the «Parsel» term, «Sezon Bağı» the base «Kvartal».
  for (const [selection, label] of [
    ['f5', 'Parsel'],
    ['f4', 'Kvartal'],
  ] as const) {
    const opened = await openImport('sezon@shoomla.az', selection);
    opened.paste('Tarix;İş növü\n20.08.2026;Budama');
    expect(mapping(opened.dialog)[2]).toBe(`${label}=— yoxdur`);
    cleanup();
  }
});

test('I-22, B-51: a failed dry run shows the error in the preview; a failed write toasts and keeps the modal', async () => {
  server.use(http.post(URL_IMPORT, () => apiError(503, 'UNAVAILABLE', 'down'), { once: true }));
  const { dialog, paste, user } = await openImport();
  paste(`${HEAD}\n20.08.2026;Budama`);
  expect(
    await within(dialog).findByText(
      'Yoxlama alınmadı: Server müvəqqəti məşğuldur — bir az sonra yenidən cəhd edin.',
    ),
  ).toBeInTheDocument();
  expect(saveButton(dialog)).toBeDisabled();
  paste(`${HEAD}\n21.08.2026;Budama`);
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
  expect(db.workEntries.some((entry) => entry.imported)).toBe(false);
});
