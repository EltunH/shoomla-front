// Gate CR round 2: Maya fruit / variety rows at 390, clicks at several points of the visible row part.
// Usage: node scripts/parity/gates/cr/r2/maya-390.mjs   Output: scripts/parity/gates/cr/r2/out/maya-390.txt
import { chromium, openApp } from '../../../proto.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out', 'maya-390.txt');
const lines = [];
const log = (s) => (lines.push(s), console.log(s));
const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/finance?tab=cost-price', 390, 900);
  await page.waitForTimeout(2500);
  const fruit = page.locator('main button[aria-expanded]').filter({ hasText: /₼|—/ }).first();
  await fruit.scrollIntoViewIfNeeded();
  const b = await fruit.boundingBox();
  const clip = await fruit.evaluate((el) => {
    let p = el.parentElement;
    while (p && getComputedStyle(p).overflowX === 'visible') p = p.parentElement;
    const r = p?.getBoundingClientRect();
    return p ? { tag: p.tagName, ox: getComputedStyle(p).overflowX, x: Math.round(r.x), w: Math.round(r.width) } : null;
  });
  log(`fruit box x=${Math.round(b.x)} w=${Math.round(b.width)} y=${Math.round(b.y)} h=${Math.round(b.height)} scroller=${JSON.stringify(clip)}`);
  for (const fx of [0.1, 0.5]) {
    const visR = Math.min(b.x + b.width, clip ? clip.x + clip.w : 390);
    const x = b.x + (visR - b.x) * fx;
    const y = b.y + b.height / 2;
    const h = await page.evaluate(([px, py]) => {
      const el = document.elementFromPoint(px, py);
      return `${el.tagName.toLowerCase()} in-button=${!!el.closest('button[aria-expanded]')} cursor=${getComputedStyle(el).cursor}`;
    }, [x, y]);
    const before = await fruit.getAttribute('aria-expanded');
    await page.mouse.click(x, y);
    await page.waitForTimeout(800);
    log(`click at ${Math.round(x)},${Math.round(y)} (${fx * 100}% of visible part) hit=${h}: expanded ${before} -> ${await fruit.getAttribute('aria-expanded')}`);
  }
  // open again and click a variety row inside its visible part
  if ((await fruit.getAttribute('aria-expanded')) !== 'true') await fruit.click();
  await page.waitForTimeout(800);
  const v = page.locator('main button[title="Xərc-izahat — bu sorta düşən xərclər"]').first();
  log(`variety rows=${await page.locator('main button[title="Xərc-izahat — bu sorta düşən xərclər"]').count()}`);
  const vb = await v.boundingBox();
  const grab = () => page.evaluate(() => document.querySelector('main')?.innerText.match(/Xərc-izahat — qeyd-qeyd\n[^\n]*/g) ?? []);
  const before = await grab();
  const vx = vb.x + Math.min(vb.width, 300) * 0.6;
  const vy = vb.y + vb.height / 2;
  const vh = await page.evaluate(([px, py]) => {
    const el = document.elementFromPoint(px, py);
    return `${el.tagName.toLowerCase()} in-variety=${!!el.closest('button[title]')} cursor=${getComputedStyle(el).cursor}`;
  }, [vx, vy]);
  await page.mouse.click(vx, vy);
  await page.waitForTimeout(1500);
  log(`variety «${(await v.innerText()).split('\n')[0]}» click hit=${vh}; explain ${JSON.stringify(before)} -> ${JSON.stringify(await grab())}; dialogs=${await page.locator('[role=dialog]').count()}`);
} catch (e) {
  log(`ERROR ${e.message.split('\n')[0]}`);
} finally {
  await browser.close();
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, lines.join('\n') + '\n');
}
