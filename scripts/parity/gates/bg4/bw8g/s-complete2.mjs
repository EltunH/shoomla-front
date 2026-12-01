// Gate BG4 r1, bw8g follow-ups: HARD_CAP_RETRO / R-53 with «Verildi» (Ödəyən on screen); the field errors shown for a
// fact «abc» / «-3» and for «Cərgələr» «abc» / «0» on the tree-paid Sİ-015 (aria-invalid + error text); the mock's answer
// to a plan row «0». Usage: node scripts/parity/gates/bg4/bw8g/s-complete2.mjs [width]
import { chromium, clearFilters, clearToasts, err, go, lines, openStubbed, pickFarm, setRules, show, takeLog, toasts, wait } from './lib.mjs';
const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const page = await openStubbed(browser, '/field-work', width);
if (!new URL(page.url()).pathname.startsWith('/field-work')) await go(page, '/field-work');
await pickFarm(page, 'Quba Bağı');
await clearFilters(page);
console.log(`== width ${width} ==`);
const COMPLETE = '/v1/work-entries/[^/]+/complete$';
const box = () => page.getByRole('dialog').last();
const openComplete = async (docNo) => {
  if ((await page.getByRole('dialog').count()) > 0) { await page.keyboard.press('Escape'); await wait(page, 600); }
  await page.getByRole('row', { name: new RegExp(docNo) }).getByRole('button', { name: 'Tamamla', exact: true }).click();
  await box().waitFor(); await wait(page, 1500);
};
const pick = async (label, option) => { await box().getByRole('combobox', { name: new RegExp(label) }).click(); await box().getByRole('option', { name: option }).first().click(); };
const invalid = () => box().evaluate((root) => [...root.querySelectorAll('[aria-invalid=true]')].map((n) => {
  const id = n.getAttribute('aria-describedby'); const d = id && document.getElementById(id.split(' ')[0]);
  return `${n.getAttribute('aria-label') || n.id || n.tagName}: ${d ? d.innerText : '(no text)'}`;
}));
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); } };
const press = async (tag) => {
  await clearToasts(page); await takeLog(page);
  await box().getByRole('button', { name: 'İşi tamamla', exact: true }).click(); await wait(page, 2000);
  const posts = (await takeLog(page)).filter((c) => c.method === 'POST' && new RegExp(COMPLETE).test(c.path));
  show(`${tag} posts`, posts.map((c) => c.body));
  show(`${tag} toasts`, await toasts(page));
  show(`${tag} invalid`, await invalid().catch(() => 'closed'));
};
for (const [tag, status, answer] of [
  ['HARD_CAP_RETRO PAID', 409, err('HARD_CAP_RETRO', 'cap')],
  ['R-53 PAID', 403, err('FORBIDDEN_SCOPE', 'payer', 'R-53', { field: 'paidById' })],
]) {
  await step(tag, async () => {
    await openComplete('Sİ-011');
    await box().getByLabel('Axşam: faktiki kəmiyyət').fill('10');
    await box().getByRole('button', { name: /^Verildi/ }).click();
    await pick('Tapşırıq verən', 'Elşən Quliyev'); await pick('Ödəyən', /\(siz\)/);
    await setRules(page, [{ method: 'POST', path: COMPLETE, status, body: answer, times: 1 }]);
    await press(tag);
  });
}
await step('fact edges', async () => {
  await openComplete('Sİ-011');
  await box().getByRole('button', { name: /^Veriləcək/ }).click();
  await pick('Tapşırıq verən', 'Elşən Quliyev');
  for (const v of ['abc', '-3']) {
    await box().getByLabel('Axşam: faktiki kəmiyyət').fill(v);
    await setRules(page, [{ method: 'POST', path: COMPLETE, status: 500, body: err('INTERNAL', 'x'), times: 1 }]);
    await press(`fact «${v}»`);
  }
});
for (const v of ['abc', '0', '5-3x']) {
  await step(`rows ${v}`, async () => {
    await openComplete('Sİ-015');
    await box().getByLabel('Axşam: faktiki kəmiyyət').fill('30');
    await box().getByRole('button', { name: /^Veriləcək/ }).click();
    await pick('Tapşırıq verən', 'Elşən Quliyev');
    await box().getByLabel(/^Cərgələr/).fill(v);
    await box().getByLabel(/^Cərgələr/).blur();
    await wait(page, 600);
    show(`rows «${v}» invalid before`, await invalid());
    await setRules(page, [{ method: 'POST', path: COMPLETE, status: 500, body: err('INTERNAL', 'x'), times: 1 }]);
    await press(`rows «${v}»`);
  });
}
// the mock's answer to a plan row «0» (fetch from the page: the app's own request path)
await step('plan row 0 mock answer', async () => {
  if ((await page.getByRole('dialog').count()) > 0) { await page.keyboard.press('Escape'); await wait(page, 500); }
  const ans = await page.evaluate(async () => {
    const r = await window.fetch('/v1/work-entries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
      body: JSON.stringify({ clientUuid: crypto.randomUUID(), farmId: 'f1', businessDate: new Date().toISOString().slice(0, 10), payMode: 'DAILY', workers: [{ categoryId: 'wc-f1-hemyeli', headcount: 1, gender: 'MALE' }], staffIds: [], entries: [{ parcelId: 'f1k1', taskTypeId: 'tt-f1-prune', rowRanges: [{ fromRow: 0, toRow: 0 }] }] }) });
    return `${r.status} ${(await r.text()).slice(0, 300)}`;
  });
  show('plan row 0 answer (no auth header: may be 401)', ans);
});
await browser.close();
