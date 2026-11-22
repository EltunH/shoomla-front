// S3 IM3 (audit M-04, inventory docs/inventory/drafts/materials-import-anb-im3.md, maps wiki/prototype/Materials Stock
// Logic.md §11 and Registry Import Logic.md §3): the materials header «İmport» for the opening stock (`anb`, «Anbar
// ilkin qalığı — «köhnə qeyd» kimi») on the shared import modal. Owner answers (docs/questions/import-im.md): Q160 b
// (all or nothing; a row imported before is skipped, never filled), Q161 b / Q162 a (hidden without materials write and
// in «Bütün bağlar»; the mock still refuses), Q163 b (strict number cells), Q164 a (the prototype's header-line
// template), Q171 a (no date, place «{orchard} anbarı», first in FIFO), Q172 a (on the Tara segment too). The mock
// (MSW) is the backend: every status, error, normalised value, count and stock effect comes from it.
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18n from 'i18next';
import { http } from 'msw';
import { useFarmScopeStore } from '@/features/farm-scope/store/useFarmScopeStore';
import { db } from '@/mocks/db';
import { FARM_SETTINGS, USERS } from '@/mocks/fixtures';
import { apiError } from '@/mocks/respond';
import { issueSession } from '@/mocks/session';
import { env } from '@/shared/config/env';
import { MODULE_PATHS } from '@/shared/config/routes';
import { formatMoney, formatQuantity } from '@/shared/lib/format';
import { renderApp, signInAs } from './renderApp';
import { slowDoubleClick } from './requests';
import { server } from './server';

const URL_IMPORT = `${env.apiBaseUrl}/v1/imports/stock`;
const TITLE = 'İmport — Anbar ilkin qalığı — «köhnə qeyd» kimi';
const HEAD = 'Material;Miqdar;Qiymət (₼/vahid);Qeyd';
const INFO =
  'Hər sətir anbara bir partiya kimi düşür (aktiv bağ). Kassa, borc və məsrəf YARANMIR — «Köhnə qeyd» alışı ilə eyni. Material əvvəlcə Reyestr → Materiallar-da olmalıdır. Qiymət boşdursa partiya qiymətsiz qalır (maya üçün sonra «Toplu qiymət ver»). Əvvəl import olunmuş eyni material, miqdar və qiymət ötürülür. Ya hamısı, ya heç biri: bir XƏTA sətri olsa belə heç nə yazılmır — əvvəl faylı düzəldin.';
const UNKNOWN = (name: string) =>
  `material kataloqda yoxdur: «${name}» — əvvəl Reyestr → Materiallar`;
const money = (qepik: number) => formatMoney(qepik).replace(/\u00a0/g, ' ');
const qty = (milli: number, unit: string) => formatQuantity(milli, unit).replace(/\u00a0/g, ' ');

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

async function openImport(email = 'sahib@shoomla.az') {
  signInAs(email);
  const view = renderApp(MODULE_PATHS.materials);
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

test('I-1, I-2 (Q172 a), B-1, B-2: «İmport» before «İxrac» with its title, on Anbar and Tara, opens the anb modal', async () => {
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.materials);
  const button = await screen.findByRole('button', { name: 'İmport' });
  expect(button).toHaveAttribute('title', 'CSV faylından və ya Excel-dən yapışdırmaqla gətir');
  const exportButton = screen.getByRole('button', { name: 'İxrac' });
  expect(
    button.compareDocumentPosition(exportButton) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Tara' }));
  await user.click(await screen.findByRole('button', { name: 'İmport' }));
  const dialog = await screen.findByRole('dialog');
  expect(dialog).toHaveAccessibleName(TITLE);
  expect(within(dialog).getByRole('button', { name: 'Yaz — 0 qeyd' })).toBeDisabled();
});

test('I-3, B-36 .. B-39 (Q161 b): Menecer sees it; Mühasib, Baxış and Operator do not', async () => {
  signInAs('menecer@shoomla.az');
  renderApp(MODULE_PATHS.materials);
  expect(await screen.findByRole('button', { name: 'İmport' })).toBeEnabled();
  cleanup();
  for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az', 'operator@shoomla.az']) {
    signInAs(email);
    renderApp(MODULE_PATHS.materials);
    expect(await screen.findByRole('button', { name: 'İxrac' })).toBeInTheDocument();
    expect(importButton()).toBeNull();
    cleanup();
  }
});

test('I-9, B-35 (Q162 a): no «İmport» in «Bütün bağlar»', async () => {
  useFarmScopeStore.setState({ selection: 'all' });
  signInAs('sahib@shoomla.az');
  renderApp(MODULE_PATHS.materials);
  expect(await screen.findByRole('button', { name: 'İxrac' })).toBeInTheDocument();
  expect(importButton()).toBeNull();
});

test('I-24, I-9 (Q161 b, Q162 a, Q160 b): the mock refuses a non-writer, no orchard, an unknown orchard and error rows', async () => {
  const row = { line: 2, material: 'Anker', qty: '2', price: '', note: '' };
  expect((await post('baxis@shoomla.az', { farmId: 'f1', dryRun: true, rows: [row] })).status).toBe(
    403,
  );
  expect((await post('sahib@shoomla.az', { dryRun: false, rows: [row] })).status).toBe(422);
  expect(
    (await post('sahib@shoomla.az', { farmId: 'f-none', dryRun: false, rows: [row] })).status,
  ).toBe(404);
  const before = db.stockBatches.length;
  const mixed = await post('sahib@shoomla.az', {
    farmId: 'f1',
    dryRun: false,
    rows: [row, { line: 3, material: 'Yoxdur', qty: '1', price: '', note: '' }],
  });
  expect(mixed.status).toBe(422);
  expect(db.stockBatches).toHaveLength(before);
});

test('I-4, I-5, I-8 (Q164 a), B-3: the empty modal, the four fields and the header-line template', async () => {
  const { dialog, paste, user } = await openImport();
  expect(dialog).toHaveAccessibleName(TITLE);
  await user.click(within(dialog).getByRole('button', { name: 'Nümunə şablon (CSV)' }));
  await waitFor(() => expect(saved.find((item) => item.text)).toBeDefined());
  expect(saved.find((item) => item.name)?.name).toBe('import-sablon-anb.csv');
  expect(saved.find((item) => item.text)?.text).toBe(`\uFEFF${HEAD}\n`);
  paste(`${HEAD}\nAnker;2`);
  expect(mapping(dialog)).toEqual([
    'Material *=Sütun 1 — Material',
    'Miqdar *=Sütun 2 — Miqdar',
    'Qiymət (₼/vahid)=Sütun 3 — Qiymət (₼/vahid)',
    'Qeyd=Sütun 4 — Qeyd',
  ]);
});

test('I-10 .. I-17, B-5 .. B-22 (Q163 b): the row rules in order, normalised values, counts, info and «Yaz — 0» with any XƏTA', async () => {
  const { dialog, paste } = await openImport();
  paste(
    [
      HEAD,
      'Parsinka (stolba);10;7;köhnə dəftər',
      'parsinka (STOLBA);10;7',
      'Parsinka (stolba);10,0;7.00;başqa qeyd',
      'Yoxdur;5',
      'Parsinka (stolba);0;1',
      'Parsinka (stolba);;1',
      'Parsinka (stolba);-3',
      'Parsinka (stolba);abc',
      'Anker;3,5',
      'Anker;3.5',
      'Tros;1 000;0,8',
      'Tros;12abc',
      'Məftil;2;-1',
      'Məftil;2;0',
      ';5',
      'Topaz 100 EC;1,5;2,25;qeyd',
      'meftil;4',
      'Alma tingi;5',
      'Gripler;1.000',
      'Gripler;1,234',
      'KARBAMİD;2;1',
      'Tros;0,0004',
      'Anker;1 2345',
      'Tros;2;1.5.0',
    ].join('\n'),
  );
  await counts(dialog, '8 yeni · 0 dəyişiksiz (ötürülür) · 16 xəta');
  expect(rows(dialog)).toEqual([
    '2 YENİ Parsinka (stolba) · 10 · 7 · köhnə dəftər',
    // The catalogue spelling, the same material, quantity and price (the note does not count).
    '3 XƏTA Parsinka (stolba) · 10 · 7 — faylda təkrar sətir',
    '4 XƏTA Parsinka (stolba) · 10 · 7 · başqa qeyd — faylda təkrar sətir',
    `5 XƏTA Yoxdur · 5 — ${UNKNOWN('Yoxdur')}`,
    '6 XƏTA Parsinka (stolba) · 0 · 1 — miqdar 0-dan böyük olmalıdır',
    '7 XƏTA Parsinka (stolba) · 1 — miqdar 0-dan böyük olmalıdır',
    '8 XƏTA Parsinka (stolba) · -3 — «Miqdar» rəqəm deyil',
    '9 XƏTA Parsinka (stolba) · abc — «Miqdar» rəqəm deyil',
    '10 YENİ Anker · 3.5',
    '11 XƏTA Anker · 3.5 — faylda təkrar sətir',
    '12 YENİ Tros · 1000 · 0.8',
    // Q163 b: the whole cell must be a number (the prototype took 12).
    '13 XƏTA Tros · 12abc — «Miqdar» rəqəm deyil',
    '14 XƏTA Məftil · 2 · -1 — «Qiymət (₼/vahid)» rəqəm deyil',
    '15 YENİ Məftil · 2 · 0',
    `16 XƏTA 5 — ${UNKNOWN('')}`,
    '17 YENİ Topaz 100 EC · 1.5 · 2.25 · qeyd',
    // No ə / e folding, no partial names (P:9479).
    `18 XƏTA meftil · 4 — ${UNKNOWN('meftil')}`,
    `19 XƏTA Alma tingi · 5 — ${UNKNOWN('Alma tingi')}`,
    '20 YENİ Gripler · 1',
    '21 YENİ Gripler · 1.234',
    // Azerbaijani case: «İ» is «i».
    '22 YENİ Karbamid · 2 · 1',
    // Stored in thousandths, as the purchase form: below that it is 0.
    '23 XƏTA Tros · 0 — miqdar 0-dan böyük olmalıdır',
    '24 XƏTA Anker · 1 2345 — «Miqdar» rəqəm deyil',
    '25 XƏTA Tros · 2 · 1.5.0 — «Qiymət (₼/vahid)» rəqəm deyil',
  ]);
  expect(within(dialog).getByText(INFO)).toBeInTheDocument();
  // Q160 b: one XƏTA row and nothing is written.
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 0 qeyd');
  expect(saveButton(dialog)).toBeDisabled();
});

test('B-26 .. B-28: header off (number before catalogue), tab paste in another order by the synonyms', async () => {
  const { dialog, paste, user } = await openImport();
  paste(`${HEAD}\nAnker;2`);
  await user.click(within(dialog).getByRole('switch', { name: 'İlk sətir başlıqdır' }));
  await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 1 xəta');
  expect(rows(dialog)).toEqual([
    '1 XƏTA Material · Miqdar · Qiymət (₼/vahid) · Qeyd — «Miqdar» rəqəm deyil',
    '2 YENİ Anker · 2',
  ]);
  await user.click(within(dialog).getByRole('switch', { name: 'İlk sətir başlıqdır' }));
  paste('Qeyd\tMiqdar\tAd\tPrice\nx\t4\tAnker\t2');
  await counts(dialog, '1 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
  expect(mapping(dialog)).toEqual([
    'Material *=Sütun 3 — Ad',
    'Miqdar *=Sütun 2 — Miqdar',
    'Qiymət (₼/vahid)=Sütun 4 — Price',
    'Qeyd=Sütun 1 — Qeyd',
  ]);
  expect(rows(dialog)).toEqual(['2 YENİ Anker · 4 · 2 · x']);
  await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 1 qeyd');
});

test('I-10, B-34: a closed period covering today makes every row XƏTA before any other check', async () => {
  const settings = FARM_SETTINGS.f1;
  if (!settings) throw new Error('no f1 settings');
  const lockDate = settings.lockDate;
  settings.lockDate = '2099-01-01';
  try {
    const { dialog, paste } = await openImport();
    paste(`${HEAD}\nAnker;2\nYoxdur;abc`);
    await counts(dialog, '0 yeni · 0 dəyişiksiz (ötürülür) · 2 xəta');
    expect(rows(dialog)).toEqual([
      '2 XƏTA Anker · 2 — bu günün tarixi bağlı dövrdədir',
      '3 XƏTA Yoxdur · abc — bu günün tarixi bağlı dövrdədir',
    ]);
    expect(saveButton(dialog)).toBeDisabled();
  } finally {
    settings.lockDate = lockDate;
  }
});

test('I-19, B-45 (gate IM G-4): the «Dövr kilidi» open items count an unpriced imported batch in every closed period', async () => {
  const owner = USERS.find((candidate) => candidate.email === 'sahib@shoomla.az');
  const { accessToken } = issueSession(owner?.id ?? '');
  const unpriced = async (lockDate: string) => {
    const response = await fetch(`${env.apiBaseUrl}/v1/farm-settings/lock-date/preview`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmIds: ['f1'], lockDate }),
    });
    return ((await response.json()) as { data: { openItems: { unpricedBatches: number } } }).data
      .openItems.unpricedBatches;
  };
  const before = await unpriced('2026-10-31');
  const earliest = await unpriced('2000-01-01');
  const written = await post('sahib@shoomla.az', {
    farmId: 'f1',
    dryRun: false,
    rows: [{ line: 2, material: 'Anker', qty: '3,5', price: '', note: 'gate' }],
  });
  expect(await written.json()).toEqual({ data: { created: 1, skipped: 0 } });
  // `_lkNoPr` P:16125 counts it (live `out/proto-lock-count.txt` P0 → P2); undated and first in FIFO (Q171 a), it is
  // inside any closed period (AN-200).
  expect(await unpriced('2026-10-31')).toBe(before + 1);
  expect(await unpriced('2000-01-01')).toBe(earliest + 1);
});

test('B-46 (gate IM G-4, live K1): the lock dialog opened again after an import reads the open items anew', async () => {
  useFarmScopeStore.setState({ selection: 'f1' });
  signInAs('sahib@shoomla.az');
  const { user } = renderApp(MODULE_PATHS.finance);
  const t = i18n.t.bind(i18n);
  const nav = () => within(screen.getByRole('navigation', { name: t('finance.tabsLabel') }));
  await screen.findByRole('heading', { name: t('shell.nav.finance') });
  const openItems = async () => {
    await user.click(await nav().findByRole('button', { name: t('finance.lock') }));
    const dialog = within(
      await screen.findByRole('dialog', { name: t('finance.lockDialog.title') }),
    );
    fireEvent.change(dialog.getByLabelText(t('finance.lockDialog.date')), {
      target: { value: '2026-10-29' },
    });
    const line = await dialog.findByText(/qiymətsiz material partiyası/);
    const text = line.textContent;
    await user.click(dialog.getByRole('button', { name: t('finance.lockDialog.close') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    return text;
  };
  const before = await openItems();
  const written = await post('sahib@shoomla.az', {
    farmId: 'f1',
    dryRun: false,
    rows: [{ line: 2, material: 'Anker', qty: '3,5', price: '', note: 'gate' }],
  });
  expect(await written.json()).toEqual({ data: { created: 1, skipped: 0 } });
  const n = Number(/(\d+) qiymətsiz/.exec(before)?.[1]);
  expect(await openItems()).toContain(`${String(n + 1)} qiymətsiz material partiyası`);
});

test('B-9, B-33: the catalogue is the orchard own; a seedling batch stays a seedling', async () => {
  const dry = async (farmId: string, material: string) => {
    const answer = await post('sahib@shoomla.az', {
      farmId,
      dryRun: true,
      rows: [{ line: 2, material, qty: '5', price: '3', note: '' }],
    });
    return ((await answer.json()) as { data: { rows: { status: string }[] } }).data.rows[0]?.status;
  };
  expect(await dry('f2', 'Bordo qarışığı')).toBe('ERROR');
  expect(await dry('f2', 'Topaz 100 EC')).toBe('NEW');
  expect(await dry('f1', 'Bordo qarışığı')).toBe('NEW');
  const write = await post('sahib@shoomla.az', {
    farmId: 'f1',
    dryRun: false,
    rows: [{ line: 2, material: 'Alma tingi (M9)', qty: '5', price: '3', note: '' }],
  });
  expect(write.status).toBe(200);
  expect(db.stockBatches.find((batch) => batch.source === 'IMPORT')).toMatchObject({
    materialId: 'mat-f1-seedling',
    isSeedling: true,
    inStockMilli: 5_000,
    unitPrice: 300,
  });
});

test('I-18 .. I-23, B-31, B-32 (Q171 a): a double click writes once, toast, closed; the batches lead FIFO with no date', async () => {
  const writes: Promise<{ dryRun: boolean }>[] = [];
  const onRequest = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url === URL_IMPORT) {
      writes.push(request.clone().json() as Promise<{ dryRun: boolean }>);
    }
  };
  server.events.on('request:start', onRequest);
  const purchases = db.purchases.length;
  const cash = db.cashOperations.length;
  try {
    const { dialog, paste, user } = await openImport();
    paste(`${HEAD}\nParsinka (stolba);10;7;köhnə dəftər\nAnker;3,5`);
    await counts(dialog, '2 yeni · 0 dəyişiksiz (ötürülür) · 0 xəta');
    await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
    expect(saveButton(dialog)).toHaveTextContent('Yaz — 2 qeyd');
    await slowDoubleClick(saveButton(dialog));
    expect(await screen.findByText('İmport: 2 yeni, 0 ötürüldü')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect((await Promise.all(writes)).filter((body) => !body.dryRun)).toHaveLength(1);
    expect(screen.getAllByText('İmport: 2 yeni, 0 ötürüldü')).toHaveLength(1);

    const imported = db.stockBatches.filter((batch) => batch.source === 'IMPORT');
    expect(imported).toEqual([
      expect.objectContaining({
        farmId: 'f1',
        materialId: 'mat-f1-post',
        receivedOn: null,
        docNo: 'Quba Bağı anbarı',
        inStockMilli: 10_000,
        unitPrice: 700,
        effectivePrice: 700,
        unpriced: false,
        unusableMilli: 0,
      }),
      expect.objectContaining({
        materialId: 'mat-f1-anchor',
        receivedOn: null,
        docNo: 'Quba Bağı anbarı',
        inStockMilli: 3_500,
        unitPrice: null,
        unpriced: true,
      }),
    ]);
    // First in FIFO (Q171 a): before every dated batch of the orchard.
    const firstOfFarm = db.stockBatches.findIndex((batch) => batch.farmId === 'f1');
    expect(db.stockBatches[firstOfFarm]?.source).toBe('IMPORT');
    // No purchase, kassa, debt or expense (P:9558-9561).
    expect(db.purchases).toHaveLength(purchases);
    expect(db.cashOperations).toHaveLength(cash);

    // The stock list re-read: the batch is its own line «{orchard} anbarı», no date, first.
    // The accessible name keeps the no-break space of the figure; the unit is the unit row's short (BW8h1).
    const post = await screen.findByRole('button', {
      name: `Parsinka (stolba) ${formatQuantity(1_475_000, 'əd')}`,
    });
    await user.click(post);
    const line = screen.getByText('Quba Bağı anbarı');
    expect(line.nextElementSibling).toHaveTextContent(`${money(700)}/əd`);
    expect(line.nextElementSibling?.nextElementSibling).toHaveTextContent(qty(10_000, 'əd'));
    expect(screen.getByText('MA-004 · 10.04.2026')).toBeVisible();
    expect(
      line.compareDocumentPosition(screen.getByText('MA-004 · 10.04.2026')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  } finally {
    server.events.removeListener('request:start', onRequest);
  }
});

test('I-15, B-23, B-44: rows imported before are DƏYİŞİKSİZ (note aside, price 0 = none); other price or qty is YENİ', async () => {
  const first = await post('sahib@shoomla.az', {
    farmId: 'f1',
    dryRun: false,
    rows: [
      { line: 2, material: 'Parsinka (stolba)', qty: '10', price: '7', note: 'köhnə dəftər' },
      { line: 3, material: 'Anker', qty: '3,5', price: '', note: '' },
    ],
  });
  expect(await first.json()).toEqual({ data: { created: 2, skipped: 0 } });
  const { dialog, paste } = await openImport();
  paste(`${HEAD}\nParsinka (stolba);10;7;başqa\nAnker;3.5;0\nAnker;3.5;1\nParsinka (stolba);10`);
  await counts(dialog, '2 yeni · 2 dəyişiksiz (ötürülür) · 0 xəta');
  expect(rows(dialog)).toEqual([
    '2 DƏYİŞİKSİZ Parsinka (stolba) · 10 · 7 · başqa',
    '3 DƏYİŞİKSİZ Anker · 3.5 · 0',
    '4 YENİ Anker · 3.5 · 1',
    '5 YENİ Parsinka (stolba) · 10',
  ]);
  await waitFor(() => expect(saveButton(dialog)).toBeEnabled());
  expect(saveButton(dialog)).toHaveTextContent('Yaz — 2 qeyd');
  // The same write sent again (a retry after a cut) creates nothing.
  const again = await post('sahib@shoomla.az', {
    farmId: 'f1',
    dryRun: false,
    rows: [{ line: 2, material: 'Parsinka (stolba)', qty: '10', price: '7', note: '' }],
  });
  expect(await again.json()).toEqual({ data: { created: 0, skipped: 1 } });
});

test('B-42: a failed dry run shows the error in the preview; a failed write toasts and keeps the modal', async () => {
  server.use(http.post(URL_IMPORT, () => apiError(503, 'UNAVAILABLE', 'down'), { once: true }));
  const { dialog, paste, user } = await openImport();
  paste(`${HEAD}\nAnker;2`);
  expect(
    await within(dialog).findByText(
      'Yoxlama alınmadı: Server müvəqqəti məşğuldur — bir az sonra yenidən cəhd edin.',
    ),
  ).toBeInTheDocument();
  expect(saveButton(dialog)).toBeDisabled();
  paste(`${HEAD}\nAnker;3`);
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
  expect(db.stockBatches.some((batch) => batch.source === 'IMPORT')).toBe(false);
});
