// IM4 inventory draft, app side before the build (dev server 5173 + MSW): the «Sahə işləri» header «İmport» per role and
// width (box, disabled, title, the ComingSoon wrapper), and whether a click opens anything. Compare with fwj-proto.mjs H1.
// Usage: node scripts/parity/s3-im/fwj-app.mjs [width] [email] [one|all]
import { chromium } from '@playwright/test';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const scope = process.argv[4] ?? 'one';
const show = (t, v) => console.log(`${t}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const p = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
await p.goto('http://localhost:5173/field-work');
await p.getByLabel('E-poçt').fill(email);
await p.getByLabel('Parol').fill('demo1234');
await p.getByRole('button', { name: 'Daxil ol' }).click();
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
if (scope === 'all') {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Sezon Bağı|Test Bağı/ }).first().click();
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await p.waitForTimeout(1200);
}
show('A0 url', p.url());
show('A1 header buttons', await p.evaluate(() => {
  const imp = [...document.querySelectorAll('button')].find((b) => b.offsetParent && b.innerText.trim() === 'İmport');
  if (!imp) return 'no İmport';
  const row = imp.closest('div:has(> * button)')?.parentElement ?? imp.parentElement;
  return [...row.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => {
    const r = b.getBoundingClientRect();
    const wrap = b.parentElement;
    return `${b.innerText.trim()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} disabled=${b.disabled} title=${b.title} wrapTitle=${wrap?.title ?? ''} wrapText=${wrap?.getAttribute('aria-label') ?? ''}`;
  });
}));
const imp = p.locator('button', { hasText: /^İmport$/ }).first();
if (await imp.count()) {
  await imp.click({ force: true }).catch(() => {});
  await p.waitForTimeout(400);
  show('A2 dialog after click', await p.locator('[role=dialog]').count());
  await imp.hover({ force: true }).catch(() => {});
  await p.waitForTimeout(600);
  show('A3 tooltip text', await p.locator('[role=tooltip]').allInnerTexts().catch(() => []));
}
await browser.close();
