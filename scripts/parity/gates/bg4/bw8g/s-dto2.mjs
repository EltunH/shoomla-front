// (s-dto2) Gate BG4 r1, bw8g: DTO-only Sİ-010 detail (planSize split line, crew totals) and the «Tamamla» machine label of Sİ-011.
// Derived from s-journal.mjs. BW8g1 rows with the answers cut to the openapi DTOs (every mock BR extra stripped): G1-7 (task name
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
await step('DTO-only Sİ-010 detail and Sİ-011 complete', async () => {
  await fresh([
    { method: 'GET', path: LIST, fn: stripFn({}) },
    { method: 'GET', path: DETAIL, fn: stripFn({}) },
  ]);
  show('Sİ-010 detail', await openDetail('Sİ-010'));
  show('Sİ-011 detail texnika', (await openDetail('Sİ-011')).filter((l) => /Texnika|saat|Yanacaq|Sürücü|Elnur/.test(l)));
  await page.getByRole('row', { name: /Sİ-011/ }).getByRole('button', { name: 'Tamamla', exact: true }).click();
  await page.getByRole('dialog').waitFor();
  await wait(page, 1800);
  show('Sİ-011 complete machine lines', lines(await page.getByRole('dialog').innerText()).filter((l) => /Motor-saat|Texnika|Belarus|Yanacaq/.test(l)));
});
await browser.close();
