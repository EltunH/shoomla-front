// Gate BG4 r1, bw8g BW8g3 rows with forced answers, under the real-backend condition (every complete-preview 404):
// G3-2 (no preview: «—», no submit block), G3-7 R-56, G3-8 R-62 (gate from details, resend carries reiReason), G3-9
// R-30 on a harvest, G3-10 R-27 / R-36 / R-07f, G3-11 R-07g, G3-12 409 STOCK_INSUFFICIENT, G3-13 OVERDRAFT /
// HARD_CAP_RETRO, G3-14 403 R-53, G3-15 R-26, G3-16 3.6.5-crew, G3-5 piece-amount, G3-6 piece fields, G3-20 409 STALE /
// double click on a slow POST, 423, 500, fact «0» / empty / «abc», Escape. Sahib on Quba Bağı.
// Usage: node scripts/parity/gates/bg4/bw8g/s-complete.mjs [width]
import {
  chromium, clearFilters, clearToasts, err, go, keysOf, lines, openStubbed, pickFarm, setRules, show, takeLog, toasts, wait,
} from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const page = await openStubbed(browser, '/field-work', width);
if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
await pickFarm(page, 'Quba Bağı');
await clearFilters(page);
console.log(`== width ${width} ==`);

const PREVIEW404 = { method: 'POST', path: '/complete-preview$', status: 404, body: err('NOT_FOUND', 'no route') };
const COMPLETE = '/v1/work-entries/[^/]+/complete$';
const box = () => page.getByRole('dialog').last();
const isOpen = async () => (await page.getByRole('dialog').count()) > 0;
const openComplete = async (docNo) => {
  if (await isOpen()) {
    await page.keyboard.press('Escape');
    await wait(page, 600);
  }
  await page.getByRole('row', { name: new RegExp(docNo) }).getByRole('button', { name: 'Tamamla', exact: true }).click();
  await box().waitFor();
  await wait(page, 1500);
};
const pick = async (label, option) => {
  await box().getByRole('combobox', { name: new RegExp(label) }).click();
  await box().getByRole('option', { name: option }).first().click();
};
const wageStep = async (paid) => {
  await box().getByRole('button', { name: paid ? /^Verildi/ : /^Veriləcək/ }).click();
  await pick('Tapşırıq verən', 'Elşən Quliyev');
  if (paid) await pick('Ödəyən', /\(siz\)/);
};
let before = [];
const submit = async (tag, { dbl = false } = {}) => {
  await clearToasts(page);
  before = lines(await box().innerText());
  await takeLog(page);
  const btn = box().getByRole('button', { name: 'İşi tamamla', exact: true });
  if (dbl) await btn.dblclick();
  else await btn.click();
  if (dbl) {
    await wait(page, 300);
    show(`${tag} busy`, await btn.evaluate((b) => ({ disabled: b.disabled, ariaBusy: b.getAttribute('aria-busy') })).catch(() => 'gone'));
  }
  await wait(page, 2200);
  const posts = (await takeLog(page)).filter((c) => c.method === 'POST' && new RegExp(COMPLETE).test(c.path));
  show(`${tag} posts`, posts.length);
  if (posts[0]) show(`${tag} body keys`, keysOf(posts.at(-1).body));
  show(`${tag} toasts`, await toasts(page));
  const open = await isOpen();
  show(`${tag} open`, open);
  if (open) show(`${tag} new texts`, lines(await box().innerText()).filter((l) => !before.includes(l)));
  return posts;
};
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 500);
  }
};
const fillReasons = async () => {
  const reasons = box().getByPlaceholder(/səbəb/i);
  for (let i = 0; i < (await reasons.count()); i += 1) await reasons.nth(i).fill('yoxlanılıb, səbəb yazıldı', { timeout: 2000 }).catch(() => {});
};

await setRules(page, [PREVIEW404]);
await step('G3-2 no preview on Sİ-011', async () => {
  await openComplete('Sİ-011');
  show('G3-2 dialog', lines(await box().innerText()).filter((l) => /—|norma|stok|qalıq|₼/.test(l)).slice(0, 12));
  await wageStep(false);
  for (const v of ['', '0', 'abc', '-3', '12,5']) {
    await box().getByLabel('Axşam: faktiki kəmiyyət').fill(v);
    await wait(page, 400);
    await setRules(page, [PREVIEW404, { method: 'POST', path: COMPLETE, status: 500, body: err('INTERNAL', 'x'), times: 1 }]);
    await submit(`fact «${v}»`);
  }
});

const cases = [
  ['G3-7 R-56', 422, err('VALIDATION', 'rows', 'R-56', { field: 'actualMilli', maxMilli: 10000 })],
  ['G3-8 R-62', 422, err('VALIDATION', 'rei', 'R-62', { field: 'reiReason', kind: 'HAND', safeOn: '2026-10-28', materialIds: ['mat-f1-bordo'] }), true],
  ['G3-10 R-27', 422, err('VALIDATION', 'norm', 'R-27', { field: 'belowNormReason' }), true],
  ['G3-10 R-36', 422, err('VALIDATION', 'dose', 'R-36', { field: 'doseReason', materialIds: ['mat-f1-bordo'] })],
  ['G3-10 R-07f', 422, err('VALIDATION', 'late', 'R-07f', { field: 'lateReason' })],
  ['G3-15 R-26 wageStatus', 422, err('VALIDATION', 'wage', 'R-26', { field: 'wageStatus' })],
  ['G3-15 R-26 assignedById', 422, err('VALIDATION', 'wage', 'R-26', { field: 'assignedById' })],
  ['G3-16 crew attendee', 422, err('VALIDATION', 'crew', '3.6.5-crew', { field: 'attendeeIds[0]' })],
  ['G3-5 piece-amount', 422, err('VALIDATION', 'zero', '3.6.5-piece-amount', { field: 'pieceSplit' })],
  ['G3-12 STOCK_INSUFFICIENT', 409, err('STOCK_INSUFFICIENT', 'stock')],
  ['G3-13 HARD_CAP_RETRO', 409, err('HARD_CAP_RETRO', 'cap')],
  ['G3-14 R-53', 403, err('FORBIDDEN_SCOPE', 'payer', 'R-53', { field: 'paidById' })],
  ['423 lock', 423, err('LOCKED', 'locked', 'R-52')],
  ['500', 500, err('INTERNAL', 'boom')],
  ['G3-13 OVERDRAFT (PAID)', 409, err('OVERDRAFT', 'od'), false, true],
  ['G3-20 STALE', 409, err('STALE_UPDATE', 'stale')],
];
for (const [tag, status, answer, resend, paid] of cases) {
  await step(tag, async () => {
    await openComplete('Sİ-011');
    await box().getByLabel('Axşam: faktiki kəmiyyət').fill('10');
    await wageStep(Boolean(paid));
    const att = box().getByRole('button', { name: 'Elşən Quliyev', exact: true });
    if (tag.startsWith('G3-16') && (await att.getAttribute('aria-pressed').catch(() => null)) === 'false') await att.click();
    await setRules(page, [PREVIEW404, { method: 'POST', path: COMPLETE, status, body: answer, times: 1 }]);
    await submit(tag);
    if (resend && (await isOpen())) {
      await fillReasons();
      await setRules(page, [PREVIEW404, { method: 'POST', path: COMPLETE, status: 500, body: err('INTERNAL', 'x'), times: 1 }]);
      const sent = await submit(`${tag} resend`);
      show(`${tag} resend reasons`, sent.map((c) => Object.keys(c.body).filter((k) => /Reason/.test(k))));
    }
  });
}

await step('G3-20 double click on a slow POST', async () => {
  await openComplete('Sİ-028');
  await box().getByLabel('Axşam: faktiki kəmiyyət').fill('10');
  await wageStep(false);
  await fillReasons();
  await setRules(page, [PREVIEW404, { method: 'POST', path: COMPLETE, delay: 1500, fn: 'return json;' }]);
  await submit('G3-20 dbl', { dbl: true });
});

await step('G3-9 R-30 on harvest Sİ-012', async () => {
  await openComplete('Sİ-012');
  await box().getByRole('textbox', { name: /kq/ }).first().fill('100');
  await wageStep(false);
  await setRules(page, [PREVIEW404, { method: 'POST', path: COMPLETE, status: 422, body: err('VALIDATION', 'phi', 'R-30', { field: 'phiReason', safeOn: '2026-11-04', materialIds: ['mat-f1-bordo'] }), times: 1 }]);
  await submit('G3-9');
  await fillReasons();
  await setRules(page, [PREVIEW404, { method: 'POST', path: COMPLETE, status: 422, body: err('VALIDATION', 'done', 'R-07g', { field: 'harvestDoneReason', varietyIds: ['var-f1-golden'] }), times: 1 }]);
  const sent = await submit('G3-11 R-07g after PHI resend');
  show('G3-9 resend reasons', sent.map((c) => Object.keys(c.body).filter((k) => /Reason/.test(k))));
  await fillReasons();
  await setRules(page, [PREVIEW404]);
  const sent2 = await submit('G3-11 resend (to the mock)');
  show('G3-11 resend reasons', sent2.map((c) => Object.keys(c.body).filter((k) => /Reason/.test(k))));
});

await step('G3-6 piece fields on Sİ-015', async () => {
  await openComplete('Sİ-015');
  await box().getByLabel('Axşam: faktiki kəmiyyət').fill('30');
  await box().getByLabel(/^Cərgələr/).fill('1-30');
  await box().getByLabel('Ödəniləcək ağac sayı:').fill('140').catch(() => {});
  await wageStep(false);
  for (const [tag, answer] of [
    ['trees max', err('VALIDATION', 'trees', '3.6.5-piece-rate', { field: 'pieceTrees', max: 120 })],
    ['rows outside', err('VALIDATION', 'rows', '3.6.5-rows', { field: 'pieceRowRanges', rowCount: 25 })],
    ['rows fact', err('VALIDATION', 'rows', '3.6.5-piece-rows', { field: 'pieceRowRanges', factRows: 30 })],
  ]) {
    await setRules(page, [PREVIEW404, { method: 'POST', path: COMPLETE, status: 422, body: answer, times: 1 }]);
    await submit(`G3-6 ${tag}`);
  }
  for (const v of ['0', '30-1', 'abc', '']) {
    await page.keyboard.press('Escape');
    await wait(page, 500);
    await openComplete('Sİ-015');
    await box().getByLabel('Axşam: faktiki kəmiyyət').fill('30');
    await wageStep(false);
    await box().getByLabel(/^Cərgələr/).fill(v);
    await setRules(page, [PREVIEW404, { method: 'POST', path: COMPLETE, status: 500, body: err('INTERNAL', 'x'), times: 1 }]);
    const sent = await submit(`G3-6 rows «${v}»`);
    show(`G3-6 rows «${v}» sent`, sent.map((c) => c.body.pieceRowRanges));
  }
});

await step('Escape on a half-filled completion', async () => {
  await openComplete('Sİ-028');
  await box().getByLabel('Axşam: faktiki kəmiyyət').fill('7');
  await page.keyboard.press('Escape');
  await wait(page, 600);
  show('esc dialogs', await page.getByRole('dialog').count());
  show('esc alertdialog', await page.getByRole('alertdialog').count());
});
show('console', page.__bad);
await browser.close();
