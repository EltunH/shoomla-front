// Gate BG4 r1, bw8g BW8g2 rows run with forced answers: G2-6 / G2-7 (201 edited: one / two entries, reiWarnings),
// G2-9 (preview 404), G2-10 .. G2-17 (the plan refusals by rule and field), 423 / 500, G2-18 (double click on a slow
// POST), Escape on a half-filled drawer. Sahib on Quba Bağı. Prints the POST bodies' keys, the texts shown (toasts,
// field / form errors with their x range), overflow.
// Usage: node scripts/parity/gates/bg4/bw8g/s-plan.mjs [width]
import {
  alertsIn, chromium, clearToasts, err, go, keysOf, lines, openStubbed, overflow, pickFarm, setRules, show, takeLog, toasts, wait,
} from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const page = await openStubbed(browser, '/field-work', width);
if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
await pickFarm(page, 'Quba Bağı');
console.log(`== width ${width} ==`);

const drawer = () => page.getByRole('dialog', { name: 'Yeni əməliyyat' });
const TASK = 'iş növü seçin';
const isOpen = async () => (await drawer().count()) > 0;
let before = [];
const openDrawer = async () => {
  if (!(await isOpen())) {
    await page.getByRole('button', { name: 'Yeni iş qeydi', exact: true }).click();
    await drawer().waitFor();
    await wait(page, 1500);
  }
};
const pick = async (label, option) => {
  const box = drawer().getByRole('combobox', { name: label, exact: true }).last();
  await box.click();
  await wait(page, 300);
  await box.locator('xpath=..').getByRole('option', { name: option, exact: true }).click();
  await wait(page, 400);
};
const posts = async () =>
  (await takeLog(page)).filter((c) => c.method === 'POST' && /^\/v1\/work-entries$/.test(c.path));
const save = async () => {
  await clearToasts(page);
  before = (await isOpen()) ? lines(await drawer().innerText()) : [];
  await drawer().getByRole('button', { name: 'Yadda saxla', exact: true }).click();
  await wait(page, 1800);
};
const state = async (tag) => {
  show(`${tag} toasts`, await toasts(page));
  const open = await isOpen();
  show(`${tag} drawer open`, open);
  if (open) {
    const now = lines(await drawer().innerText());
    show(`${tag} new texts`, now.filter((l) => !before.includes(l)));
    show(`${tag} errors`, await alertsIn(drawer()));
  }
};
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const CREATE = '^/v1/work-entries$';

let body;
await step('probe', async () => {
  await openDrawer();
  await pick(TASK, 'Budama');
  await setRules(page, [{ method: 'POST', path: CREATE, status: 500, body: err('INTERNAL', 'boom'), times: 1 }]);
  await takeLog(page);
  await save();
  const sent = await posts();
  body = sent[0]?.body;
  show('probe body keys', keysOf(body));
  show('probe entries keys', body?.entries?.map(keysOf));
  show('probe workers', body?.workers);
  await state('500');
  show('500 overflow', await overflow(page));
});
const cat = body?.workers?.[0]?.categoryId ?? 'x';

const cases = [
  ['G2-10 N2 businessDate', 422, err('VALIDATION', 'no attendance', '3.6.5-N2', { field: 'businessDate' })],
  ['G2-11 N2 workers', 422, err('VALIDATION', 'over', '3.6.5-N2', { field: 'workers', categoryId: cat, planned: 6, came: 4 })],
  ['G2-11 N2 staffIds[1] (no staff in body)', 422, err('VALIDATION', 'staff', '3.6.5-N2', { field: 'staffIds[1]' })],
  ['G2-13 day-over length', 422, err('VALIDATION', 'len', '3.6.5-day-over', { field: 'dayOverReason', min: 5, max: 200 })],
  ['G2-14 piece-rate pieceRates', 422, err('VALIDATION', 'rate', '3.6.5-piece-rate', { field: 'pieceRates' })],
  ['G2-14 crew (day plan)', 422, err('VALIDATION', 'crew', '3.6.5-crew', { field: 'workers' })],
  ['G2-15 responsible', 422, err('VALIDATION', 'resp', '3.6.5-responsible', { field: 'responsibleId' })],
  ['G2-16 R-17', 422, err('VALIDATION', 'r17', 'R-17', { field: 'entries[0].parcelId' })],
  ['G2-16 rows', 422, err('VALIDATION', 'rows', '3.6.5-rows', { field: 'entries[0].rowRanges' })],
  ['G2-16 variety', 422, err('VALIDATION', 'var', '3.6.5-variety', { field: 'entries[0].varietyId' })],
  ['G2-17 driver', 422, err('VALIDATION', 'drv', '3.6.5-driver', { field: 'entries[0].driverId' })],
  ['G2-17 implement', 422, err('VALIDATION', 'impl', '3.12.5-implement', { field: 'entries[0].implementId' })],
  ['G2-5 rate', 422, err('VALIDATION', 'rate', '3.6.4-rate', { field: 'workers[0].rate' })],
  ['fk archived', 422, err('VALIDATION', 'fk', '3.10.5-fk', { field: 'entries[0].taskTypeId' })],
  ['423 lock', 423, err('LOCKED', 'locked', 'R-52')],
  ['403', 403, err('FORBIDDEN_SCOPE', 'no')],
];
for (const [tag, status, answer] of cases) {
  await step(tag, async () => {
    await openDrawer();
    await setRules(page, [{ method: 'POST', path: CREATE, status, body: answer, times: 1 }]);
    await takeLog(page);
    await save();
    show(`${tag} posts`, (await posts()).length);
    await state(tag);
  });
}

await step('G2-12 day-over items then reason', async () => {
  await openDrawer();
  await setRules(page, [
    { method: 'POST', path: CREATE, status: 422, body: err('VALIDATION', 'over', '3.6.5-day-over', { items: [{ categoryId: cat, used: 30, need: 6, came: 20 }] }), times: 1 },
  ]);
  await takeLog(page);
  await save();
  await state('G2-12 items');
  const reason = drawer().getByRole('textbox', { name: /adam-günü davamiyyətdən çoxdur/ });
  show('G2-12 reason visible', await reason.isVisible().catch(() => false));
  show('G2-12 reason focused', await reason.evaluate((n) => n === document.activeElement).catch(() => 'n/a'));
  const box = await reason.locator('xpath=ancestor::*[3]').innerText().catch(() => '');
  show('G2-12 box', lines(box).slice(0, 6));
  await reason.fill('iki növbə işlədi').catch(() => {});
  // the edited 201: two entries and a MACHINE re-entry warning on the first (G2-6 / G2-7)
  await setRules(page, [
    {
      method: 'POST', path: CREATE, times: 1,
      fn: "const d=json.data; if(d&&d.entries&&d.entries[0]){d.entries=[d.entries[0],{...d.entries[0],id:d.entries[0].id+'b',docNo:'Sİ-998'}]; d.reiWarnings=[{kind:'MACHINE',safeOn:'2026-12-05',items:[],workEntryId:d.entries[0].id}];} return json;",
    },
  ]);
  await save();
  const sent = await posts();
  show('G2-12 posts', sent.length);
  show('G2-12 dayOverReason sent', sent.at(-1)?.body?.dayOverReason);
  await state('G2-6/7 after 201');
});

await step('G2-9 preview 404 then save', async () => {
  await openDrawer();
  await setRules(page, [{ method: 'POST', path: '^/v1/work-entries/preview', status: 404, body: err('NOT_FOUND', 'no route') }]);
  await pick(TASK, 'Ot biçini');
  await drawer().getByLabel('Nəfər sayı').first().fill('3');
  await wait(page, 1500);
  show('G2-9 footer', await drawer().getByText(/(Günəmuzd haqqı|İş haqqı \(fakt × qiymət\)) ·/).allInnerTexts());
  show('G2-9 save disabled', await drawer().getByRole('button', { name: 'Yadda saxla', exact: true }).isDisabled());
  await takeLog(page);
  await save();
  show('G2-9 posts', (await posts()).length);
  await state('G2-9');
  // the day-over may refuse: write a reason and save again
  const reason = drawer().getByRole('textbox', { name: /adam-günü davamiyyətdən çoxdur/ });
  if (await reason.isVisible().catch(() => false)) {
    await reason.fill('iki növbə işlədi');
    await save();
    show('G2-9 posts 2', (await posts()).length);
    await state('G2-9 2');
  }
});

await step('G2-18 double click on a slow POST', async () => {
  await openDrawer();
  await pick(TASK, 'Budama');
  await drawer().getByRole('textbox', { name: /adam-günü davamiyyətdən çoxdur/ }).fill('iki növbə işlədi').catch(() => {});
  await setRules(page, [{ method: 'POST', path: CREATE, delay: 1500, fn: 'return json;' }]);
  await takeLog(page);
  const btn = drawer().getByRole('button', { name: 'Yadda saxla', exact: true });
  await btn.dblclick();
  await wait(page, 300);
  show('G2-18 busy', await btn.evaluate((b) => ({ disabled: b.disabled, ariaBusy: b.getAttribute('aria-busy'), spinner: !!b.querySelector('svg.animate-spin, [class*=spin]') })).catch(() => 'gone'));
  await wait(page, 2500);
  show('G2-18 posts', (await posts()).length);
  await state('G2-18');
});

await step('Escape on a half-filled drawer', async () => {
  await openDrawer();
  await pick(TASK, 'Budama');
  await drawer().getByLabel('Nəfər sayı').first().fill('');
  await page.keyboard.press('Escape');
  await wait(page, 700);
  show('esc drawer open', await drawer().isVisible().catch(() => false));
  show('esc confirm', await page.getByRole('alertdialog').allInnerTexts().catch(() => []));
  await page.keyboard.press('Escape');
  await wait(page, 500);
});

await step('empty headcount / 0 heads', async () => {
  await setRules(page, []);
  await openDrawer();
  await pick(TASK, 'Budama');
  for (const v of ['', '0', '2,5', '-1']) {
    await drawer().getByLabel('Nəfər sayı').first().fill(v);
    await takeLog(page);
    await save();
    show(`heads «${v}» posts`, (await posts()).length);
    show(`heads «${v}» errors`, await alertsIn(drawer()).catch(() => 'closed'));
    if (!(await isOpen())) break;
  }
});
show('console', page.__bad);
await browser.close();
