// Gate CR round 2: re-check of G-1, G-2 (CR-9..CR-11) and G-6 (CR-15) live.
// Usage: node scripts/parity/gates/cr/r2/app-check.mjs   (app on http://localhost:5173, MSW mock)
// Output: scripts/parity/gates/cr/r2/out/app-check.txt
import { chromium, openApp, APP_URL } from '../../../proto.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out', 'app-check.txt');
const lines = [];
const log = (s) => {
  lines.push(s);
  console.log(s);
};
const wait = (p, ms = 700) => p.waitForTimeout(ms);
const path = (p) => new URL(p.url()).pathname;
async function centre(loc) {
  const b = await loc.boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, b };
}
async function hit(page, x, y) {
  return page.evaluate(([px, py]) => {
    const el = document.elementFromPoint(px, py);
    return el ? `${el.tagName.toLowerCase()} cursor=${getComputedStyle(el).cursor}` : 'none';
  }, [x, y]);
}

async function land(browser, email, allFarms) {
  const page = await openApp(browser, '/orchards', 1280, 900, email);
  await wait(page, 1500);
  if (allFarms) {
    await page.getByRole('button', { name: /^Bağ seçimi:/ }).click();
    await page.getByRole('menuitemradio', { name: /Bütün bağlar/ }).click();
    await wait(page, 1500);
  }
  const tag = `CR-15 ${email.split('@')[0]}${allFarms ? ' allFarms' : ''} 1280`;
  const row = () => page.getByRole('table').getByRole('row').filter({ has: page.getByRole('link') }).first();
  await row().waitFor({ timeout: 15000 });
  const name = await row().getByRole('link').innerText();
  const deco = () => row().evaluate((r) => getComputedStyle(r.querySelector('a')).textDecorationLine);
  log(`${tag} row name «${name}», resting deco=${await deco()}`);
  for (const [i, nm] of [[3, 'rows'], [5, 'trees']]) {
    const c = await centre(row().getByRole('cell').nth(i));
    await page.mouse.move(c.x, c.y);
    await wait(page, 300);
    log(`${tag} hover ${nm} cell: name deco=${await deco()}`);
  }
  const l = await centre(row().getByRole('link'));
  await page.mouse.move(l.x, l.y);
  await wait(page, 300);
  log(`${tag} hover name: deco=${await deco()} hit=${await hit(page, l.x, l.y)}`);
  // click a number cell
  const c = await centre(row().getByRole('cell').nth(4));
  log(`${tag} area cell hit=${await hit(page, c.x, c.y)}`);
  await page.mouse.click(c.x, c.y);
  await wait(page, 1200);
  log(`${tag} click area cell -> ${path(page)} heading «${(await page.getByRole('heading').first().innerText().catch(() => '?')).slice(0, 40)}»`);
  await page.goBack();
  await wait(page, 1500);
  await row().waitFor({ timeout: 15000 });
  const l2 = await centre(row().getByRole('link'));
  await page.mouse.click(l2.x, l2.y);
  await wait(page, 1200);
  log(`${tag} click name -> ${path(page)}`);
  await page.goBack();
  await wait(page, 1500);
  await row().waitFor({ timeout: 15000 });
  await row().getByRole('link').focus();
  await page.keyboard.press('Enter');
  await wait(page, 1200);
  log(`${tag} Enter on name -> ${path(page)}`);
  await page.context().close();
}

async function maya(browser, width) {
  const page = await openApp(browser, '/finance?tab=cost-price', width, 900);
  await wait(page, 2500);
  const tag = `CR-10/11 ${width}`;
  const fruit = page.locator('main button[aria-expanded]').filter({ hasText: /₼|—/ }).first();
  if (!(await fruit.count())) {
    log(`${tag}: fruit row not found`);
    return page.context().close();
  }
  await fruit.scrollIntoViewIfNeeded();
  const b = await fruit.boundingBox();
  const x = Math.min(b.x + b.width, width) - 20;
  const y = b.y + b.height / 2;
  log(`${tag} fruit «${(await fruit.innerText()).split('\n')[0]}» before expanded=${await fruit.getAttribute('aria-expanded')} hit=${await hit(page, x, y)}`);
  await page.mouse.click(x, y);
  await wait(page, 900);
  log(`${tag} after click expanded=${await fruit.getAttribute('aria-expanded')}`);
  const variety = page.locator(`main button[title="Xərc-izahat — bu sorta düşən xərclər"]`).first();
  const vCount = await page.locator(`main button[title="Xərc-izahat — bu sorta düşən xərclər"]`).count();
  log(`${tag} variety rows=${vCount}`);
  if (vCount) {
    const vb = await variety.boundingBox();
    const vx = Math.min(vb.x + vb.width, width) - 20;
    const vy = vb.y + vb.height / 2;
    const vname = (await variety.innerText()).split('\n')[0];
    const explainBefore = await page.evaluate(() => document.querySelector('main')?.innerText.match(/Xərc-izahat[^\n]*\n[^\n]*/g)?.slice(0, 3) ?? []);
    log(`${tag} variety «${vname}» hit=${await hit(page, vx, vy)}; explain text before ${JSON.stringify(explainBefore)}`);
    await page.mouse.click(vx, vy);
    await wait(page, 1500);
    const explainAfter = await page.evaluate(() => document.querySelector('main')?.innerText.match(/Xərc-izahat[^\n]*\n[^\n]*/g)?.slice(0, 3) ?? []);
    const dlg = await page.locator('[role=dialog]').count();
    const vis = await page.getByText(vname, { exact: false }).count();
    log(`${tag} after variety click: dialogs=${dlg} url=${path(page)}${new URL(page.url()).search} explain text ${JSON.stringify(explainAfter)} name mentions=${vis}`);
    // Click fruit row again: collapses
    await fruit.scrollIntoViewIfNeeded();
    const b2 = await fruit.boundingBox();
    await page.mouse.click(Math.min(b2.x + b2.width, width) - 20, b2.y + b2.height / 2);
    await wait(page, 700);
    log(`${tag} second fruit click expanded=${await fruit.getAttribute('aria-expanded')}`);
  }
  await page.context().close();
}

async function plantings(browser, width) {
  const page = await openApp(browser, '/plantings', width, 900);
  await wait(page, 2000);
  await page.locator('main ul > li.relative > div > button').first().click();
  await wait(page, 1800);
  const tag = `CR-9 ${width}`;
  const acc = page.locator('li > button[aria-expanded]').first();
  if (!(await acc.count())) {
    log(`${tag}: accordion not reached (${page.url()})`);
    return page.context().close();
  }
  await acc.scrollIntoViewIfNeeded();
  const b = await acc.boundingBox();
  const x = b.x + b.width * 0.85;
  const y = b.y + b.height / 2;
  log(`${tag} before expanded=${await acc.getAttribute('aria-expanded')} hit=${await hit(page, x, y)} h=${Math.round(b.height)}`);
  await page.mouse.click(x, y);
  await wait(page, 700);
  log(`${tag} after click 85% expanded=${await acc.getAttribute('aria-expanded')}`);
  await page.mouse.click(b.x + b.width * 0.5, y);
  await wait(page, 700);
  log(`${tag} after click 50% expanded=${await acc.getAttribute('aria-expanded')} url=${path(page)}`);
  await page.context().close();
}

const browser = await chromium.launch();
try {
  const jobs = [
    () => land(browser, 'sahib@shoomla.az', false),
    () => land(browser, 'teskilat@shoomla.az', true),
    () => plantings(browser, 1280),
    () => plantings(browser, 390),
    () => maya(browser, 1280),
    () => maya(browser, 390),
  ];
  for (const j of jobs) {
    try {
      await j();
    } catch (e) {
      log(`ERROR ${e.message.split('\n')[0]}`);
    }
  }
} finally {
  await browser.close();
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, lines.join('\n') + '\n');
}
