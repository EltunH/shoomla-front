// Gate BG4 r1, bw8g BW8g1 rows with the answers cut to the openapi DTOs (every mock BR extra stripped): G1-7 (task name
// from the task types list), G1-8 (BRİQADA without the crew extras), G1-10 (harvest FAKT without the split), G1-11 /
// G1-12 (detail without the KİM extras), G1-13 (responsible EMPLOYEE / USER me / USER other / null), G1-14 (below norm
// figures), G1-15 (dose names joined by id), G1-17 (piece TREE row with and without the finance keys), G1-2 (a typed
// «Başlanğıc» drops the pending read), G1-20 (a «Bütün bağlar» row without farmId), journal read 500 / 403.
// Usage: node scripts/parity/gates/bg4/bw8g/s-journal.mjs [width]
import { chromium, clearFilters, go, lines, openStubbed, overflow, pickFarm, setRules, show, takeLog, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const EXTRAS = [
  'taskName', 'taskUnit', 'names', 'crewText', 'crew', 'staffIds', 'planLineCount', 'dayOverReason', 'fertigation',
  'responsibleName', 'fullSize', 'agronomy', 'createdAt', 'createdBy', 'completedBy', 'financeRecords', 'wageDocNo',
  'imported', 'importedCrew', 'machineName', 'implementName', 'driverName', 'driverPay', 'farmId',
];
const LIST_ONLY = ['wageTotal', 'harvest', 'materials', 'fuel', 'attendeeIds'];
// A JS body run in the page on each answer (json, path): strips the extras, then applies `edits` by docNo.
const stripFn = (edits = {}, { keepFarm = false, noFinance = false } = {}) => `
  const EX = ${JSON.stringify(EXTRAS)}.filter((k) => !(${keepFarm} && k === 'farmId'));
  const LO = ${JSON.stringify(LIST_ONLY)};
  const edits = ${JSON.stringify(edits)};
  const fix = (row, isList) => {
    for (const k of EX) delete row[k];
    if (isList) for (const k of LO) delete row[k];
    for (const f of ['doseDeviation', 'phiFlag']) if (row[f]) for (const i of row[f].items) delete i.materialName;
    if (row.belowNorm) for (const k of ['heads','unit','isHarvest','normTotalMilli','actualTotalMilli','shortfallMilli','shortfallPct','source']) delete row.belowNorm[k];
    if (row.phiResolution) delete row.phiResolution.resolvedByName;
    for (const m of row.materials ?? []) { delete m.materialName; delete m.unit; }
    for (const f of row.fuel ?? []) { delete f.tankName; delete f.value; }
    Object.assign(row, edits[row.docNo] ?? {});
    if (${noFinance}) { delete row.pieceRateE4; delete row.pieceWage; delete row.driverWage; for (const s of row.pieceSplit ?? []) delete s.amount; for (const m of row.materials ?? []) delete m.value; }
    return row;
  };
  if (Array.isArray(json.data)) json.data = json.data.map((r) => fix(r, true));
  else if (json.data && json.data.docNo) json.data = fix(json.data, false);
  return json;`;
const LIST = '^/v1/work-entries\\?';
const DETAIL = '^/v1/work-entries/[^/?]+\\?farmId';
const rowText = (docNo) =>
  page.locator('tbody tr', { hasText: docNo }).first().innerText().then((t) => t.replace(/\s+/g, ' ').trim()).catch(() => 'absent');
const openDetail = async (docNo) => {
  await page.getByRole('button', { name: `${docNo} — ətraflı bax` }).click();
  await page.getByRole('dialog').waitFor();
  await wait(page, 1500);
  const text = lines(await page.getByRole('dialog').innerText());
  await page.keyboard.press('Escape');
  await wait(page, 500);
  return text;
};
const fresh = async (rules, email = 'sahib@shoomla.az', farm = 'Quba Bağı') => {
  if (page) await page.context().close();
  page = await openStubbed(browser, '/field-work', width, email, 900, rules);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  await pickFarm(page, farm);
  await clearFilters(page);
};
console.log(`== width ${width} ==`);

const PIECE = {
  payMode: 'PIECE', pieceUnit: 'TREE', pieceRateE4: 3000, pieceQtyMilli: 1050000, pieceQtyCalcMilli: 1050000,
  pieceEstimated: false, pieceRows: [{ fromRow: 1, toRow: 5 }], pieceRowsDiff: null, pieceWage: 31500,
  pieceSplit: [{ label: 'Əli', quantityMilli: 600000, amount: 18000 }, { label: 'Vəli', quantityMilli: 450000, amount: 13500 }], pieceSplitDiff: null,
};
const NORM = { belowNorm: { reason: 'Yeni işçilər', perHeadMilli: 800, medianPerHeadMilli: 1200, sampleSize: 10, thresholdPct: 20 } };

await step('DTO-only journal', async () => {
  const edits = { 'Sİ-010': PIECE, 'Sİ-007': NORM };
  await fresh([
    { method: 'GET', path: LIST, fn: stripFn(edits) },
    { method: 'GET', path: DETAIL, fn: stripFn(edits) },
  ]);
  for (const d of ['Sİ-010', 'Sİ-008', 'Sİ-007', 'Sİ-019', 'Sİ-027', 'Sİ-018', 'Sİ-011']) show(`G1 row ${d}`, await rowText(d));
  show('G1 chip titles', await page.locator('tbody [title]').evaluateAll((items) => items.map((i) => i.getAttribute('title')).filter((t) => /norma|Doza|PHI/.test(t)).slice(0, 5)));
  show('G1-14 Sİ-007 chip titles', await page.locator('tbody tr', { hasText: 'Sİ-007' }).first().locator('[title]').evaluateAll((n) => n.map((x) => x.getAttribute('title'))));
  show('overflow', await overflow(page));
  for (const d of ['Sİ-007']) show(`G1 detail ${d}`, await openDetail(d));
});

await step('G1-17 without finance keys', async () => {
  await fresh([
    { method: 'GET', path: LIST, fn: stripFn({ 'Sİ-010': PIECE }, { noFinance: true }) },
    { method: 'GET', path: DETAIL, fn: stripFn({ 'Sİ-010': PIECE }, { noFinance: true }) },
  ]);
  show('G1-17 nofin row', await rowText('Sİ-010'));
  show('G1-17 nofin detail', (await openDetail('Sİ-010')).filter((l) => /₼|ağac|İşə görə|Əli|Vəli/.test(l)));
});

await step('G1-13 responsible kinds', async () => {
  for (const [tag, responsible] of [
    ['EMPLOYEE', { kind: 'EMPLOYEE', id: 'emp-f1-1' }],
    ['USER me', { kind: 'USER', id: 'u-owner' }],
    ['USER other', { kind: 'USER', id: 'u-zzz' }],
    ['null', null],
  ]) {
    await fresh([{ method: 'GET', path: DETAIL, fn: stripFn({ 'Sİ-010': { responsible } }) }]);
    const d = await openDetail('Sİ-010');
    const at = d.indexOf('Məsul şəxs');
    show(`G1-13 ${tag}`, d.slice(at, at + 2));
    show(`G1-12 ${tag} KİM`, d.slice(at, at + 12));
  }
});

await step('G1-2 typed range drops the pending read', async () => {
  await fresh([]);
  await page.getByRole('button', { name: 'Təmizlə', exact: true }).first().click().catch(() => {});
  await page.reload();
  await page.waitForLoadState('networkidle');
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  await pickFarm(page, 'Quba Bağı');
  await takeLog(page);
  const from = page.getByLabel(/Başlanğıc/).first();
  show('G1-2 from value', await from.inputValue().catch(() => 'n/a'));
  await from.fill('2026-10-01');
  await wait(page, 1500);
  show('G1-2 reads after typing', (await takeLog(page)).filter((c) => c.path.startsWith('/v1/work-entries?')).map((c) => c.path.replace(/farmId=[^&]+/, 'farmId').replace(/from=[^&]+/, 'from').replace(/to=[^&]+/, 'to')));
});

await step('G1-20 Bütün bağlar without the farmId extra', async () => {
  await fresh([{ method: 'GET', path: LIST, fn: stripFn({}) }], 'sahib@shoomla.az', 'Bütün bağlar');
  const rows = await page.locator('tbody tr').evaluateAll((rs) => rs.slice(0, 4).map((r) => r.innerText.replace(/\s+/g, ' ').trim()));
  show('G1-20 rows', rows);
  const first = page.locator('tbody tr').first();
  const btn = first.getByRole('button', { name: /ətraflı bax/ });
  show('G1-20 detail buttons', await btn.count());
  if (await btn.count()) {
    await btn.first().click();
    await wait(page, 1200);
    show('G1-20 dialogs after click', await page.getByRole('dialog').count());
  }
  show('G1-20 overflow', await overflow(page));
});

await step('journal read 500 / 403', async () => {
  for (const [status, code] of [[500, 'INTERNAL'], [403, 'FORBIDDEN_SCOPE']]) {
    await fresh([{ method: 'GET', path: LIST, status, body: { error: { code, message: 'x', requestId: 'g' } } }]);
    show(`journal ${status}`, lines(await page.locator('main').innerText()).slice(8, 30));
  }
});
show('console', page.__bad);
await browser.close();
