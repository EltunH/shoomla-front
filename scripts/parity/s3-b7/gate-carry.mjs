// S3 B7 gate round 1, app side: the Xərc-izahat lines of one kvartal · sort (opened from its sort-table row), to
// recompute the R-07g carry-out by hand: field cost dated after the «yığım bitdi» date.
// Usage: node scripts/parity/s3-b7/gate-carry.mjs [kvartal number] [sort]
import { chromium, login, show } from '../s3-b4/gate-lib.mjs';

const kv = process.argv[2] ?? '1';
const sort = process.argv[3] ?? 'Golden';
const browser = await chromium.launch();

try {
  const p = await login(browser, { width: 1280, path: '/finance?tab=cost-price' });
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.waitForTimeout(800);
  await p.locator(`button[aria-expanded][aria-label="Alma bağı · Kvartal ${kv}"]`).click();
  await p.waitForTimeout(400);
  const row = p.locator('table tr').filter({ hasText: new RegExp(`^${sort}`) }).first();
  show('C0 sort row', (await row.innerText()).replace(/\s+/g, ' '));
  await row.click();
  await p.waitForTimeout(1200);
  for (let i = 0; i < 10; i++) {
    const more = p.getByRole('button', { name: /Daha .* göstər|Daha çox/ }).last();
    if (!(await more.count()) || !(await more.isVisible())) break;
    await more.click();
    await p.waitForTimeout(500);
  }
  const lines = await p.evaluate(() =>
    [...document.querySelectorAll('button, li, div')]
      .filter((e) => e.offsetParent && /^\d{2}\.\d{2}\.\d{4} · /.test(e.innerText.trim()) && e.innerText.length < 400)
      .map((e) => e.innerText.replace(/\s+/g, ' ')),
  );
  show('C1 explain lines', [...new Set(lines)]);
  show('C1 explain head', await p.evaluate(() => [...document.querySelectorAll('div, span, p')].filter((e) => e.offsetParent && /qeyd · \d+ bölgü sətri/.test(e.innerText) && e.children.length === 0).map((e) => e.innerText).at(-1)));
  await p.context().close();
} finally {
  await browser.close();
}
