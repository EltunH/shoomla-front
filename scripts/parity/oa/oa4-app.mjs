// Group OA slice OA4: the builder's own live run of docs/inventory/drafts/oa4-money-finance.md (B1 .. B16, owner rule
// Q611): the role editor's money switch and the Finance level.
// Usage: node scripts/parity/oa/oa4-app.mjs [appUrl] [width] [part] > scripts/parity/oa/out/oa4-app-<part>-<width>.txt
//   appUrl: http://localhost:5173 (mock, default) | http://localhost:5180 (real backend)
//   part: mock (default; writes only into the page's own mock) | backend (one Sahib login, in-app navigation only, 1280
//   then 390 in the same session, read only: no role write)
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'mock';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();

const context = await browser.newContext({ viewport: { width, height: 900 } });
const page = await context.newPage();
const writes = [];
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().split('\n')[0].slice(0, 200));
});
page.on('response', async (r) => {
  const u = new URL(r.url());
  if (r.request().method() !== 'PUT' || !u.pathname.startsWith('/v1/')) return;
  const j = await r.json().catch(() => null);
  writes.push(`${r.status()} ${u.pathname} ${r.request().postData()} ${j?.error ? JSON.stringify(j.error) : ''}`);
});
await page.goto(`${APP}/login`);
await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
await page.getByLabel('Parol').fill('demo1234');
await page.getByRole('button', { name: 'Daxil ol' }).click();
await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
await page.waitForLoadState('networkidle');
await wait(page, 900);

async function goUsers() {
  await page.evaluate(() => {
    window.history.pushState({}, '', '/registry/users');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
}
async function pickFarm(name) {
  const picker = page.getByRole('button', { name: /^Bağ seçimi/ }).first();
  if (!(await picker.isVisible().catch(() => false))) return show('pickFarm', 'no picker visible');
  await picker.click();
  const item = page.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).first();
  if (await item.isVisible().catch(() => false)) await item.click();
  else await page.keyboard.press('Escape');
  await wait(page, 900);
}
const dialogState = () =>
  page.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].find((e) => /Rol icazələri/.test(e.innerText));
    if (!d) return null;
    const fin = d.querySelector('[role="group"][aria-label="Maliyyə"]');
    return {
      finance: [...(fin?.querySelectorAll('button') ?? [])].find((b) => b.getAttribute('aria-pressed') === 'true')?.innerText.trim(),
      financeSwitches: [...d.querySelectorAll('[role="switch"]')]
        .map((s) => s.getAttribute('aria-label'))
        .filter((l) => l.startsWith('Maliyyə'))
        .map((l) => `${l}=${d.querySelector(`[role="switch"][aria-label="${l}"]`).getAttribute('aria-checked')}`),
      overflow: `${document.documentElement.scrollWidth - window.innerWidth} / dialog ${d.scrollWidth - d.clientWidth}`,
    };
  });
const toasts = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-toast]')].map((t) => {
      const r = t.getBoundingClientRect();
      return `${t.getAttribute('role')} «${t.innerText.replace(/\n/g, ' ')}» ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} in view=${r.left >= 0 && r.right <= window.innerWidth}`;
    }),
  );
async function openRole(label) {
  const button = page.getByRole('button', { name: `Rolun icazələrini redaktə et: ${label}` }).first();
  if (!(await button.isVisible().catch(() => false))) {
    show(`open ${label}`, 'no edit button');
    return false;
  }
  await button.click();
  await wait(page, 700);
  return true;
}
async function closeRole() {
  const close = page.locator('[role="dialog"] button[aria-label="Bağla"]').first();
  if (await close.isVisible().catch(() => false)) await close.click();
  else await page.keyboard.press('Escape');
  await wait(page, 500);
}
const click = async (name) => {
  const target = page.getByRole('button', { name, exact: true }).first();
  if (await target.isVisible().catch(() => false)) await target.click();
  else show(`click ${name}`, 'not visible');
  await wait(page, 1200);
};
const flipMoney = async () => {
  const s = page.getByRole('switch', { name: 'Maliyyə: Pul məbləğlərini görür' }).first();
  if (await s.isVisible().catch(() => false)) await s.click();
  else show('money switch', 'not visible');
  await wait(page, 1200);
};

const tag = `${part === 'backend' ? 'R' : 'M'} ${width}`;
await goUsers();
await pickFarm('Quba Bağı');
for (const label of ['Baxış', 'Mühasib', 'Menecer', 'Aqronom', 'Operator']) {
  if (!(await openRole(label))) continue;
  show(`${tag} B1 B3 B4 ${label}`, await dialogState());
  if (label !== 'Operator') await closeRole();
}
if (part !== 'backend') {
  // Operator modal is open: B5, B6, B7, B8.
  const before = writes.length;
  await click('Maliyyə: Baxır');
  show(`${tag} B5 raise with money off: toasts`, await toasts());
  show(`${tag} B5 writes`, writes.slice(before));
  show(`${tag} B5 state`, await dialogState());
  await click('Maliyyə: Tam');
  show(`${tag} B5 «Tam» writes`, writes.slice(before));
  await flipMoney();
  show(`${tag} B6 money on`, await dialogState());
  await click('Maliyyə: Baxır');
  show(`${tag} B6 Baxır`, await dialogState());
  await click('Maliyyə: Görmür');
  show(`${tag} B7 back to Görmür`, await dialogState());
  await flipMoney();
  await click('Maliyyə: Tam');
  show(`${tag} B8 money off then Tam: toasts`, await toasts());
  show(`${tag} B8 state`, await dialogState());
  show(`${tag} writes`, writes.slice(before));
  await closeRole();
} else {
  await closeRole();
  show(`${tag} writes (must be none)`, writes);
}
show(`${tag} console errors`, errors);
await browser.close();
