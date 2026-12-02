// Gate BG6 round 1, checker B: FC2 tara block save path in the app (sahib@, Quba Bağı, one page): Tara page read
// first (cached), then a sale with «Plastik yeşik» 2 Qayıdır + «Taxta palet» 1 Qayıtmır: failed POST (500), refused
// POST (422 taraLines), delayed POST (button disabled + spinner, double click = one POST), then the readers: Gəlir row,
// Məsrəf (no «Qablaşdırma» / «Export tarası» record, owner Q453 b), Kassa, Tara balances / types / journal / receipt
// detail, the sale detail.
// Usage: node scripts/parity/gates/bg6/B/B-tara-save.mjs [width] > <scratch>/B-tara-save-<width>.txt
import { launch } from '../lock.mjs';
import {
  block, counts, drawer, fillSale, flush, go, inject, open, openDrawer, resetHandlers, saveBtn, show, step, tara,
  toastList, types, wait,
} from './B-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const SALES = '*/v1/finance/sales';
const browser = await launch();
const flat = (s) => s.replace(/\s+/g, ' ').trim();
async function taraPage(p, tag) {
  await go(p, '/materials');
  await p.getByRole('button', { name: 'Tara', exact: true }).click();
  await wait(p, 1500);
  const card = p.locator('section', { has: p.getByRole('heading', { name: 'Balans — kimdə nə var' }) });
  show(`${tag} balances`, await card.locator('li > button').evaluateAll((a) => a.map((b) => b.innerText.replace(/\n/g, ' | '))));
  const typesCard = p.locator('section', { has: p.getByRole('heading', { name: /^Tara növləri/ }) });
  show(`${tag} types`, await typesCard.innerText().then((t) => t.split('\n').filter((x) => /Plastik|Taxta|Bim|bağda|kənarda/.test(x)).slice(0, 8)));
}

try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance', width });
  await step('R-0 Tara before', () => taraPage(p, 'R-0'));
  await go(p, '/finance');
  await openDrawer(p);
  await step('fill', async () => {
    await fillSale(p);
    await tara(p).click();
    await wait(p, 900);
    await counts(p).first().fill('2');
    await drawer(p).getByRole('button', { name: 'Tara sətri' }).click();
    await wait(p, 500);
    await types(p).nth(1).selectOption({ label: 'Taxta palet' });
    await counts(p).nth(1).fill('1');
    await drawer(p).getByRole('button', { name: 'Qayıtmır' }).nth(1).click();
    await wait(p, 1500);
    const b = await block(p);
    show('before save', { rows: b.rows.map((r) => [r.type, r.count, r.balance, r.notes.map((n) => n.split(' | ')[0])]), saveDisabled: b.saveDisabled });
  });
  const posts = [];
  p.on('request', (r) => {
    if (r.method() === 'POST' && /\/v1\/finance\/sales$/.test(new URL(r.url()).pathname)) posts.push(r.postData() ?? '');
  });
  await step('B-18a failed POST 500', async () => {
    await inject(p, 'post', SALES, { status: 500, body: { error: { code: 'INTERNAL', message: 'boom', requestId: 'gate' } } });
    await saveBtn(p).click();
    await wait(p, 1500);
    const b = await block(p);
    show('B-18a 500', { toasts: await toastList(p), drawer: await drawer(p).count(), rows: b.rows.map((r) => [r.type, r.count]), saveDisabled: b.saveDisabled, posts: posts.length });
    await resetHandlers(p);
  });
  await step('B-18b refused POST 422 taraLines', async () => {
    await inject(p, 'post', SALES, { status: 422, body: { error: { code: 'VALIDATION', message: 'Balans çatmır', requestId: 'gate', rule: 'R-54', details: { field: 'taraLines' } } } });
    await wait(p, 600);
    await saveBtn(p).click();
    await wait(p, 1800);
    const b = await block(p);
    show('B-18b 422', { toasts: await toastList(p), drawer: await drawer(p).count(), rows: b.rows.map((r) => [r.type, r.count, r.notes.map((n) => n.split(' | ')[0])]), saveDisabled: b.saveDisabled, posts: posts.length });
    await resetHandlers(p);
    await wait(p, 4000);
  });
  let docNo = '';
  await step('B-17 delayed POST, double click', async () => {
    await inject(p, 'post', SALES, { mode: 'delay', ms: 2500 });
    const before = posts.length;
    await saveBtn(p).dblclick();
    await wait(p, 500);
    const busy = await saveBtn(p).evaluate((b) => ({ disabled: b.disabled, ariaBusy: b.getAttribute('aria-busy'), spinner: !!b.querySelector('svg.animate-spin, .animate-spin') })).catch((e) => String(e).split('\n')[0]);
    show('B-17 in flight', busy);
    await saveBtn(p).click({ force: true, timeout: 1500 }).catch(() => {});
    await wait(p, 3500);
    show('B-17 POSTs of the double click (+ forced third click in flight)', posts.length - before);
    show('B-17 body', posts.at(-1)?.slice(0, 600));
    const t = await toastList(p);
    show('B-17 toasts', t);
    docNo = /GS-\d+/.exec(t.join(' '))?.[0] ?? '';
    show('B-17 drawer open', await drawer(p).count());
    await resetHandlers(p);
  });
  await step('R-1 Gəlir first row', async () => {
    show('R-1 Gəlir', await p.locator('main tbody tr').evaluateAll((r) => r.slice(0, 1).map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 200))));
  });
  await step('R-2 sale detail', async () => {
    await p.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
    await wait(p, 1300);
    const text = await p.locator('[role=dialog]').last().innerText();
    show('R-2 sale detail', text.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 40));
    await p.keyboard.press('Escape');
    await wait(p, 600);
  });
  await step('R-3 Məsrəf', async () => {
    await p.locator('nav[aria-label] button', { hasText: 'Məsrəf' }).first().click();
    await wait(p, 1000);
    for (const q of ['Export tarası', 'Qablaşdırma', docNo]) {
      await p.locator('main input[placeholder^="axtar"]').first().fill(q);
      await wait(p, 1200);
      show(`R-3 Məsrəf «${q}»`, await p.locator('main tbody tr').evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 200))));
    }
  });
  await step('R-4 Kassa', async () => {
    await p.locator('nav[aria-label] button', { hasText: 'Kassa' }).first().click();
    await wait(p, 1200);
    show('R-4 Kassa rows of the sale', await p.locator('main tr', { hasText: docNo }).evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 160))));
  });
  await step('R-5 Tara after (stale cache read first)', async () => {
    await taraPage(p, 'R-5');
    show('R-5 journal of the sale', await p.locator('main tr', { hasText: docNo }).evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 200))));
    await p.locator('main tr', { hasText: 'qayıtmır' }).filter({ hasText: docNo }).first().click();
    await wait(p, 1000);
    show('R-5 satış receipt detail', (await p.locator('[role=dialog]').last().innerText()).split('\n').map((x) => flat(x)).filter(Boolean));
    await p.keyboard.press('Escape');
    await wait(p, 500);
    await p.locator('main tr', { hasText: docNo }).filter({ hasNotText: 'qayıtmır' }).first().click();
    await wait(p, 1000);
    show('R-5 göndərmə receipt detail', (await p.locator('[role=dialog]').last().innerText()).split('\n').map((x) => flat(x)).filter(Boolean));
    await p.keyboard.press('Escape');
  });
  flush('app', log);
  show('writes', log.writes.filter((w) => !/preview|auth/.test(w)));
} finally {
  await browser.close();
}
