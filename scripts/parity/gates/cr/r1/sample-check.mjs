// Gate CR round 1: Maya fruit / variety rows (P:1606-1607) at both widths and a sample of group-table «ok» rows.
// Usage: MSYS_NO_PATHCONV=1 node scripts/parity/gates/cr/r1/sample-check.mjs   Output: out/sample-check.txt
import { chromium, openApp, APP_URL } from '../../../proto.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out', 'sample-check.txt');
const lines = [];
const log = (s) => {
  lines.push(s);
  console.log(s);
};
const probe = async (page, label, loc, fx) => {
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  const x = Math.min(b.x + b.width * fx, page.viewportSize().width - 8);
  const y = b.y + b.height / 2;
  const hit = await page.evaluate(([px, py]) => {
    const el = document.elementFromPoint(px, py);
    return el ? `${el.tagName.toLowerCase()} cursor=${getComputedStyle(el).cursor}` : 'none';
  }, [x, y]);
  const before = page.url();
  const exp = await loc.getAttribute('aria-expanded');
  await page.mouse.click(x, y);
  await page.waitForTimeout(900);
  const dlg = await page.locator('[role=dialog]').count();
  log(`${label}: hit ${hit} url ${before === page.url() ? 'same' : '-> ' + new URL(page.url()).pathname} dialogs=${dlg} expanded ${exp} -> ${await loc.getAttribute('aria-expanded').catch(() => '?')}`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
};

const browser = await chromium.launch();
for (const w of [1280, 390]) {
  const page = await openApp(browser, '/finance?tab=cost-price', w, 900);
  await page.waitForTimeout(2500);
  try {
    const fruit = page.locator('main button[aria-expanded]').filter({ hasText: /₼|—/ }).first();
    await probe(page, `MAYA fruit ${w}`, fruit, 0.08);
    const variety = page.locator('main button[title]').filter({ hasText: /₼|—/ }).first();
    if (await variety.count()) await probe(page, `MAYA variety ${w}`, variety, 0.08);
    else log(`MAYA variety ${w}: no variety row after expanding`);
  } catch (e) {
    log(`MAYA ${w} ERROR ${e.message.split('\n')[0]}`);
  }
  for (const [label, path, sel] of [
    ['FIN-5 opex tr td[2]', '/finance?tab=opex', 'main table tbody tr td:nth-child(3)'],
    ['FIN-1 cashbook tr td[2]', '/finance?tab=cash', 'main table tbody tr td:nth-child(3)'],
    ['REG-10 audit tr td[2]', '/audit', 'main table tbody tr td:nth-child(3)'],
  ]) {
    try {
      await page.goto(APP_URL + path);
      const cell = page.locator(sel).first();
      await cell.waitFor({ timeout: 15000 });
      await page.waitForTimeout(500);
      await probe(page, `${label} ${w}`, cell, 0.5);
    } catch (e) {
      log(`${label} ${w}: ${e.message.split('\n')[0]}`);
    }
  }
  await page.context().close();
}
await browser.close();
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, lines.join('\n') + '\n');
