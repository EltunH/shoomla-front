// Group AM slice AM2: the builder's own live run of the void block before the save (audit M-18) and «Tam qeydə bax» of
// a Maya line (audit Y-8), measured like am-proto.mjs V0 .. V3 / maya. ONE login, in-app navigation only (a reload ends a
// real-backend session, BR-02). Mock (seed=1): the «spent» state through the mock modules the app runs on (a received
// ÖD-901 of 30 000 and a paid-out ÖD-990 of 50 000 ₼ that leaves the f1 kassa below zero, both today); then ÖD-990
// is taken out and the void saves. Real backend (seed=0): no writes; the first received payment's void dialog is opened and closed.
// Usage: node scripts/parity/am/am2-void-maya-app.mjs [appUrl] [width] [seed=1|0] > out/am2-app-<mock|real>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const seed = process.argv[4] !== '0';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
const reqs = [];
const bad = [];
page.on('response', async (r) => {
  const u = new URL(r.url());
  if (!u.pathname.startsWith('/v1/')) return;
  const method = r.request().method();
  if (/void-check|\/cancel$|maya\/explain$/.test(u.pathname)) {
    const body = await r.json().catch(() => null);
    reqs.push(
      `${method} ${u.pathname} ${r.status()} answer=${JSON.stringify(body?.data ?? body?.error ?? null).slice(0, 220)}`,
    );
  } else if (r.status() >= 400) bad.push(`${r.status()} ${method} ${u.pathname}`);
});
page.on('console', (m) => {
  if (m.type() === 'error' || /contract|zod/i.test(m.text())) bad.push(m.text().split('\n')[0].slice(0, 200));
});
const flush = (tag) => {
  show(`${tag} requests`, reqs.splice(0));
  if (bad.length) show(`${tag} errors`, bad.splice(0));
};
const style = (locator) =>
  locator.evaluate((e) => {
    const s = getComputedStyle(e);
    const b = e.getBoundingClientRect();
    return `${Math.round(b.width)}x${Math.round(b.height)}|${s.fontSize} ${s.fontWeight} ${s.color}|bg ${s.backgroundColor}|border ${s.borderTopWidth} ${s.borderTopColor}|r ${s.borderRadius}|${s.cursor}|disabled=${e.disabled ?? '-'}`;
  });
/** The mock modules the app runs on (their `?t=` URLs from the resources): `spend` or `unspend` the f1 kassa. */
const mockState = (mode) =>
  page.evaluate(async (what) => {
    const urls = performance.getEntriesByType('resource').map((e) => e.name);
    const dbUrl = urls.find((n) => /\/src\/mocks\/db\.ts(\?|$)/.test(n));
    if (!dbUrl) return 'db module url not listed';
    const { db } = await import(/* @vite-ignore */ dbUrl);
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const receipt = (id, docNo, direction, amount) => ({
      id, docNo, direction, amount, farmId: 'f1', partyId: 'pty-c-02', partyKind: 'PARTY', targets: [],
      assignedById: null, executedById: 'emp-f1-1', note: null, status: 'CONFIRMED', voidReason: null,
      businessDate: today, createdAt: new Date().toISOString(),
    });
    if (what === 'spend') {
      db.payments.push(receipt('pay-am2-in', 'ÖD-901', 'IN', 30000));
      // Far over any seed kassa (the mock's 1 250 000 qəpik target): the f1 kassa goes below zero today.
      db.payments.push(receipt('pay-am2-out', 'ÖD-990', 'OUT', 5000000));
    } else db.payments = db.payments.filter((p) => p.id !== 'pay-am2-out');
    return `${what} done, f1 payments ${db.payments.filter((p) => p.farmId === 'f1').length}`;
  }, mode);

await step('login', async () => {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
});
show('width', width);
if (seed) await step('seed', async () => show('seed', await mockState('spend')));
await step('nav kassa', async () => {
  if (width < 1024) await page.getByRole('button', { name: /menyu|menu/i }).first().click();
  await page.getByRole('link', { name: 'Maliyyə' }).first().click();
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: /^Kassa/ }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 800);
});
const voidButton = () =>
  seed
    ? page.getByRole('button', { name: 'ÖD-901 ödənişini ləğv et' })
    : page.getByRole('button', { name: /ödənişini ləğv et$/ }).first();
const dialog = () => page.getByRole('dialog', { name: 'Maliyyə qeydini ləğv et?' });
const confirm = () => dialog().getByRole('button', { name: 'Ləğv et', exact: true });
const openAndMeasure = async (tag) => {
  await voidButton().click();
  await wait(page, 900);
  show(`${tag} dialog`, await style(dialog()));
  const callout = dialog().locator('div').filter({ hasText: /xərclənib|bağlayar/ }).last();
  show(
    `${tag} callout`,
    (await callout.count()) ? [await callout.innerText(), await style(callout)] : 'none',
  );
  show(`${tag} button no reason`, await style(confirm()));
  await dialog().getByRole('textbox', { name: 'Ləğv səbəbi' }).fill('səhv yazılıb');
  await wait(page, 300);
  show(`${tag} button with reason`, await style(confirm()));
};
const close = async () => {
  await page.keyboard.press('Escape');
  await wait(page, 400);
  show('closed', !(await dialog().isVisible()));
};
await step('V1 spent', async () => {
  await openAndMeasure('V1');
  await confirm().click({ force: true });
  await wait(page, 500);
  show('V3 blocked click: dialog still open', await dialog().isVisible());
  await close();
});
flush('V1');
if (seed) {
  await step('V2 not spent', async () => {
    show('unspend', await mockState('unspend'));
    await openAndMeasure('V2');
    await confirm().click();
    await wait(page, 900);
    show('V3 toasts', await page.locator('[data-toast]').allTextContents());
  });
  flush('V2');
}
await step('Y8 maya line', async () => {
  await page.getByRole('button', { name: /^Maya/ }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  const card = page.getByRole('heading', { name: /Xərc-izahat/ }).locator('xpath=ancestor::section[1]');
  const first = card.locator('button').filter({ hasText: /MS-\d+/ }).first();
  show('Y8 first record', (await first.innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 160));
  await first.click();
  await wait(page, 500);
  const line = page.getByRole('dialog').last();
  show('Y8 line dialog', [await line.getAttribute('aria-labelledby'), await style(line)]);
  const full = line.getByRole('button', { name: 'Tam qeydə bax' });
  show('Y8 button', await style(full));
  if (await full.isEnabled()) {
    await full.click();
    await wait(page, 1200);
    const titles = await page.getByRole('dialog').evaluateAll((list) =>
      list.map((d) => d.querySelector('h2, [id$="title"]')?.textContent?.slice(0, 120) ?? d.innerText.slice(0, 80)),
    );
    show('Y8 after click', { path: new URL(page.url()).pathname + new URL(page.url()).search, dialogs: titles });
  }
  show('Y8 overflow', await page.evaluate(() => `${document.documentElement.scrollWidth}/${window.innerWidth}`));
});
flush('Y8');
await browser.close();
