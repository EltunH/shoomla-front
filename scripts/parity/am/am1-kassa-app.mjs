// Group AM slice AM1: the builder's own live run of the Kassa «Bu gün» rows and the «Verəcək — kənar» pay schedule chip
// (docs/inventory/drafts/am1-kassa-pay-schedule.md, measured like am-proto.mjs K1 .. K4). ONE login, in-app navigation
// only (a reload ends a real-backend session, BR-02). Writes (write=1): the first clickable chip three times (weekly →
// 2 weekly → monthly → weekly, back to the general one); on the real backend the crew read is pending (BR-78) and no
// chip is expected.
// Usage: node scripts/parity/am/am1-kassa-app.mjs [appUrl] [width] [write=1|0] [email] > out/am1-app-<mock|real>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const writes = process.argv[4] !== '0';
const email = process.argv[5] ?? 'sahib@shoomla.az';
const TITLE = 'Ödəniş qrafiki (S2d) — klik dövrü dəyişir: həftəlik → 2 həftəlik → aylıq. Gün Tənzimləmələrdən.';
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
  if (/payroll-today|wages\/categories|pay-period/.test(u.pathname)) {
    const body = await r.json().catch(() => null);
    reqs.push(
      `${method} ${u.pathname} ${r.status()}${method === 'GET' ? '' : ` sent=${r.request().postData()}`} answer=${JSON.stringify(body?.data ?? body?.error ?? null).slice(0, 260)}`,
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
const toasts = () => page.locator('[data-toast]').allTextContents();

await step('login', async () => {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
});
await step('nav', async () => {
  if (width < 1024) await page.getByRole('button', { name: /menyu|menu/i }).first().click();
  await page.getByRole('link', { name: 'Maliyyə' }).first().click();
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: /^Kassa/ }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 800);
});
show('width', width);
await step('K1 today rows', async () => {
  const card = page.getByRole('heading', { name: 'Verəcəyik — bu gün' }).locator('xpath=ancestor::section[1]');
  const rows = await card.locator(':scope > div').evaluateAll((list) =>
    list.map((row) => row.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 200)),
  );
  show('K1 rows', rows);
  show('K1 overflow', await page.evaluate(() => `${document.documentElement.scrollWidth}/${window.innerWidth}`));
});
flush('K1');
await step('K2 chip', async () => {
  await page.getByRole('button', { name: /^Verəcək — kənar/ }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 600);
  const section = page.getByRole('heading', { name: /^Verəcək — kənar tərəflər/ }).locator('xpath=ancestor::section[1]');
  const crew = section.locator('[data-row]').filter({ hasText: 'İşçi / briqada' });
  show('K2 crew rows', await crew.evaluateAll((list) => list.map((row) => row.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 200))));
  const chips = section.locator('[data-row] span, [data-row] button').filter({ hasText: /növbəti/ });
  show('K2 chips', await chips.evaluateAll((list) =>
    list.map((e) => {
      const s = getComputedStyle(e);
      const b = e.getBoundingClientRect();
      return `${e.tagName}|${e.textContent}|${Math.round(b.width)}x${Math.round(b.height)}|${s.fontSize} ${s.fontWeight} ${s.color}|${s.backgroundColor}|${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}|${s.borderRadius}|${s.paddingTop} ${s.paddingLeft}|${s.cursor}|title=${e.getAttribute('title') ?? ''}`;
    }),
  ));
  show('K2 overflow', await page.evaluate(() => `${document.documentElement.scrollWidth}/${window.innerWidth}`));
});
flush('K2');
if (writes) {
  const chip = page.getByRole('button', { name: TITLE }).first();
  for (const n of [1, 2, 3]) {
    await step(`K3 click ${n}`, async () => {
      if (!(await chip.count())) {
        show(`K3 click ${n}`, 'no clickable chip');
        return;
      }
      const before = await chip.textContent();
      await chip.click();
      await page.waitForLoadState('networkidle');
      await wait(page, 700);
      show(`K3 click ${n}`, `${before} -> ${await chip.textContent()} | toasts ${JSON.stringify(await toasts())}`);
    });
    flush(`K3 ${n}`);
  }
  await step('K3 Tab focus', async () => {
    if (!(await chip.count())) return;
    await chip.focus();
    show('K3 focus', await page.evaluate(() => `${document.activeElement?.tagName}|${getComputedStyle(document.activeElement).outlineStyle}`));
  });
}
await browser.close();
