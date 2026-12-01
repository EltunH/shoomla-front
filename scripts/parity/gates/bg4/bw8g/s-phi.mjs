// Gate BG4 r1, bw8g BW8g4 rows with forced answers: G4-2 (a stubbed 422 on a 5+ reason), G4-4 (409 STALE / 422 R-30 on
// the mark; 409 on the reopen), G4-5 (Menecer's mark answered 403), G4-6 (a flag with 2 items, DTO only), G4-8 (cancel:
// empty / 2-char reason, 422 3.6.5-fuel with fuelDocNos, 409, double click on a slow POST), G4-9 (Operator's cancel 403),
// G4-12 (import dry run 404), the mark's double click. Sahib on Quba Bağı unless named.
// Usage: node scripts/parity/gates/bg4/bw8g/s-phi.mjs [width]
import {
  chromium, clearFilters, clearToasts, err, go, keysOf, lines, openStubbed, pickFarm, setRules, show, takeLog, toasts, wait,
} from './lib.mjs';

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
const fresh = async (email = 'sahib@shoomla.az', rules = null) => {
  if (page) await page.context().close();
  page = await openStubbed(browser, '/field-work', width, email, 900, rules);
  if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
  if (email === 'sahib@shoomla.az') await pickFarm(page, 'Quba Bağı');
  await clearFilters(page);
};
const openDetail = async (docNo) => {
  await page.getByRole('button', { name: `${docNo} — ətraflı bax` }).click();
  await page.getByRole('dialog').first().waitFor();
  await wait(page, 1500);
  return page.getByRole('dialog').first();
};
const phiBlock = async (box) => lines(await box.innerText()).filter((l) => /PHI|HƏLL|Partiya|xəbərdarlıq|vurulub/.test(l));
const writes = async () => (await takeLog(page)).filter((c) => c.method !== 'GET').map((c) => `${c.method} ${c.path.replace(/\/v1\/work-entries\/[^/]+/, '/{id}')} ${JSON.stringify(keysOf(c.body))}`);
const mark = async (box, reason, tag, { dbl = false } = {}) => {
  await clearToasts(page);
  await box.getByRole('button', { name: 'Partiya həll edildi' }).click().catch(() => {});
  await box.getByLabel('Həll səbəbi').fill(reason);
  await takeLog(page);
  const ok = box.getByRole('button', { name: 'Təsdiq et' });
  if (dbl) await ok.dblclick();
  else await ok.click();
  await wait(page, 1800);
  show(`${tag} writes`, await writes());
  show(`${tag} toasts`, await toasts(page));
  show(`${tag} alerts`, await box.getByRole('alert').allInnerTexts().catch(() => []));
  show(`${tag} block`, await phiBlock(box));
};
console.log(`== width ${width} ==`);

const PHI = '/phi-resolution$';
if (process.env.ONLY !== 'cancel') await step('G4-2 / G4-4 mark refusals', async () => {
  await fresh();
  const box = await openDetail('Sİ-027');
  for (const [tag, status, body] of [
    ['G4-2 422 reason', 422, err('VALIDATION', 'short', undefined, [{ field: 'reason', constraints: { minLength: 'x' } }])],
    ['G4-4 422 R-30', 422, err('VALIDATION', 'no flag', 'R-30', { field: 'id' })],
    ['G4-4 409', 409, err('STALE_UPDATE', 'already')],
    ['500', 500, err('INTERNAL', 'boom')],
  ]) {
    await setRules(page, [{ method: 'POST', path: PHI, status, body, times: 1 }]);
    await mark(box, 'analiz №12', tag);
  }
  await setRules(page, [{ method: 'POST', path: PHI, delay: 1500, fn: 'return json;' }]);
  await mark(box, 'analiz №12', 'mark dbl', { dbl: true });
  await setRules(page, [{ method: 'POST', path: '/phi-reopen$', status: 409, body: err('STALE_UPDATE', 'not marked'), times: 1 }]);
  await clearToasts(page);
  await takeLog(page);
  await box.getByRole('button', { name: 'Geri al' }).click();
  const ask = page.getByRole('dialog', { name: /PHI həlli geri alınsın/ });
  show('reopen confirm shown', await ask.count());
  await ask.getByRole('button', { name: 'Geri al' }).click();
  await wait(page, 1500);
  show('reopen 409 writes', await writes());
  show('reopen 409 toasts', await toasts(page));
});

if (process.env.ONLY !== 'cancel') await step('G4-6 two PHI items (DTO only)', async () => {
  const fn = "const fix=(r)=>{ if(r.docNo==='Sİ-027'&&r.phiFlag){ r.phiFlag={reason:'iki preparat',safeOn:'2026-11-06',items:[{materialId:'mat-f1-bordo',appliedOn:'2026-10-20',phiDays:14,safeOn:'2026-11-03'},{materialId:'mat-f1-unknown',appliedOn:'2026-10-22',phiDays:15,safeOn:'2026-11-06'}],spray:null}; } return r; }; if(Array.isArray(json.data)) json.data=json.data.map(fix); else if(json.data&&json.data.docNo) json.data=fix(json.data); return json;";
  await fresh('sahib@shoomla.az', [
    { method: 'GET', path: '^/v1/work-entries', fn },
  ]);
  const box = await openDetail('Sİ-027');
  show('G4-6 block', await phiBlock(box));
  show('G4-6 chip', await page.locator('tbody tr', { hasText: 'Sİ-027' }).first().locator('[title]').evaluateAll((n) => n.map((x) => x.getAttribute('title')).filter((t) => /PHI/.test(t))));
  await page.keyboard.press('Escape');
});

if (process.env.ONLY !== 'cancel') await step('G4-5 Menecer 403', async () => {
  await fresh('menecer@shoomla.az', [{ method: 'POST', path: PHI, status: 403, body: err('FORBIDDEN_SCOPE', 'owner only') }]);
  await pickFarm(page, 'Quba Bağı').catch(() => {});
  await clearFilters(page);
  const box = await openDetail('Sİ-027');
  await mark(box, 'analiz №12', 'G4-5 403');
});

await step('G4-8 cancel edges', async () => {
  await fresh();
  const open = async () => {
    await page.getByRole('button', { name: 'Sİ-011 — səhər planını ləğv et' }).click();
    await page.getByRole('dialog').waitFor();
    await wait(page, 500);
    return page.getByRole('dialog');
  };
  let box = await open();
  for (const [tag, reason, rule] of [
    ['empty', '', null],
    ['2 chars', 'ab', null],
    ['3.6.5-fuel', 'səhv plan', { status: 422, body: err('VALIDATION', 'fuel', '3.6.5-fuel', { field: 'id', fuelDocNos: ['YN-004', 'YN-007'] }) }],
    ['409', 'səhv plan', { status: 409, body: err('STALE_UPDATE', 'not pending') }],
  ]) {
    if ((await page.getByRole('dialog').count()) === 0) box = await open();
    await clearToasts(page);
    await setRules(page, rule ? [{ method: 'POST', path: '/cancel$', times: 1, ...rule }] : []);
    await box.getByLabel(/Ləğv səbəbi/).fill(reason);
    await takeLog(page);
    const btn = box.getByRole('button', { name: 'Ləğv et', exact: true });
    show(`cancel ${tag} button disabled`, await btn.isDisabled());
    show(`cancel ${tag} typed length`, (await box.getByLabel(/Ləğv səbəbi/).inputValue()).length);
    if (!(await btn.isDisabled())) await btn.click();
    await wait(page, 1500);
    show(`cancel ${tag} writes`, await writes());
    show(`cancel ${tag} toasts`, await toasts(page));
    show(`cancel ${tag} open`, await page.getByRole('dialog').count());
    if (await page.getByRole('dialog').count()) show(`cancel ${tag} alerts`, await box.getByRole('alert').allInnerTexts());
  }
  if ((await page.getByRole('dialog').count()) === 0) box = await open();
  await setRules(page, [{ method: 'POST', path: '/cancel$', status: 422, body: err('VALIDATION', 'long', undefined, [{ field: 'reason', constraints: { maxLength: 'x' } }]), times: 1 }]);
  await box.getByLabel(/Ləğv səbəbi/).fill('x'.repeat(201));
  await takeLog(page);
  await box.getByRole('button', { name: 'Ləğv et', exact: true }).click();
  await wait(page, 1500);
  show('cancel 201 (DTO 422 stub) writes', await writes());
  show('cancel 201 (DTO 422 stub) toasts', await toasts(page));
  show('cancel 201 (DTO 422 stub) alerts', await box.getByRole('alert').allInnerTexts().catch(() => []));
  if ((await page.getByRole('dialog').count()) === 0) box = await open();
  await setRules(page, [{ method: 'POST', path: '/cancel$', delay: 1500, fn: 'return json;' }]);
  await box.getByLabel(/Ləğv səbəbi/).fill('səhv plan');
  await takeLog(page);
  await box.getByRole('button', { name: 'Ləğv et', exact: true }).dblclick();
  await wait(page, 2500);
  show('cancel dbl writes', await writes());
});

if (process.env.ONLY !== 'cancel') await step('G4-9 Operator cancel 403', async () => {
  await fresh('operator@shoomla.az', [{ method: 'POST', path: '/cancel$', status: 403, body: err('FORBIDDEN_SCOPE', 'no void') }]);
  await page.getByRole('button', { name: 'Sİ-011 — səhər planını ləğv et' }).click();
  const box = page.getByRole('dialog');
  await box.getByLabel(/Ləğv səbəbi/).fill('səhv plan');
  await takeLog(page);
  await box.getByRole('button', { name: 'Ləğv et', exact: true }).click();
  await wait(page, 1500);
  show('G4-9 writes', await writes());
  show('G4-9 toasts', await toasts(page));
  await page.keyboard.press('Escape');
  await wait(page, 500);
  show('G4-9 row', await page.locator('tbody tr', { hasText: 'Sİ-011' }).first().innerText().then((t) => t.replace(/\s+/g, ' ')));
});

if (process.env.ONLY !== 'cancel') await step('G4-12 import 404', async () => {
  await fresh('sahib@shoomla.az', [{ method: 'POST', path: '^/v1/imports/work-entries', status: 404, body: err('NOT_FOUND', 'no route') }]);
  await page.getByRole('button', { name: 'İmport', exact: true }).click();
  const box = page.getByRole('dialog');
  await box.waitFor();
  await box.getByRole('textbox').fill('Tarix;İş növü;Kvartal;Briqada;Say;Fakt;Qeyd\n20.08.2026;Budama');
  await wait(page, 2000);
  show('G4-12 dialog', lines(await box.innerText()).slice(-8));
  show('G4-12 toasts', await toasts(page));
});
show('console', page.__bad);
await browser.close();
