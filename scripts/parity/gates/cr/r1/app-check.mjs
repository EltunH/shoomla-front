// Gate CR round 1: live hit testing of the clickable rows (CR-1..CR-8) and two lists the group tables miss.
// Usage: node scripts/parity/gates/cr/r1/app-check.mjs   (app on http://localhost:5173, MSW mock)
// Output: scripts/parity/gates/cr/r1/out/app-check.txt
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

async function hitAt(page, x, y) {
  return page.evaluate(
    ([px, py]) => {
      const el = document.elementFromPoint(px, py);
      if (!el) return { cursor: 'none', tag: 'none' };
      return { cursor: getComputedStyle(el).cursor, tag: el.tagName.toLowerCase(), cls: (el.className?.baseVal ?? el.className ?? '').toString().slice(0, 40) };
    },
    [x, y],
  );
}
async function centre(loc) {
  const b = await loc.boundingBox();
  return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2, b } : null;
}
async function dialogs(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((d) => {
      const id = d.getAttribute('aria-labelledby');
      const t = (id && document.getElementById(id)?.innerText) || d.getAttribute('aria-label') || d.querySelector('h1,h2,h3')?.innerText || '';
      return t.replace(/\s+/g, ' ').slice(0, 50);
    }),
  );
}
async function nested(page) {
  return page.evaluate(
    () =>
      document.querySelectorAll(
        'main a :is(a,button,input,select,textarea,[role=switch]), main button :is(a,button,input,select,textarea,[role=switch])',
      ).length,
  );
}
async function escapeAll(page) {
  for (let i = 0; i < 3; i++) {
    if ((await dialogs(page)).length === 0) return;
    await page.keyboard.press('Escape');
    await wait(page, 400);
  }
}
async function clickProbe(page, label, x, y) {
  const h = await hitAt(page, x, y);
  const before = page.url();
  await page.mouse.click(x, y);
  await wait(page, 900);
  const d = await dialogs(page);
  log(`${label}: hit <${h.tag} ${h.cls}> cursor=${h.cursor} url ${before === page.url() ? 'same' : '-> ' + new URL(page.url()).pathname} dialogs=${JSON.stringify(d)}`);
  return { h, d, moved: before !== page.url() };
}

async function land(browser, width, email, allFarms) {
  const page = await openApp(browser, '/orchards', width, 900, email);
  await wait(page, 1500);
  if (allFarms) {
    await page.getByRole('button', { name: /^Bağ seçimi:/ }).click();
    await page.getByRole('menuitemradio', { name: /Bütün bağlar/ }).click();
    await wait(page, 1500);
  }
  const tag = `LAND ${email.split('@')[0]}${allFarms ? ' allFarms' : ''} ${width}`;
  log(`${tag} nested interactive in main: ${await nested(page)}`);
  if (width >= 1024) {
    const row = page.getByRole('table').getByRole('row').filter({ has: page.getByRole('link') }).first();
    await row.waitFor({ timeout: 15000 });
    const geo = await row.evaluate((r) => {
      const s = getComputedStyle(r);
      return { h: r.getBoundingClientRect().height, pad: s.padding, cursor: s.cursor, links: r.querySelectorAll('a').length, buttons: r.querySelectorAll('button').length, name: r.querySelector('a').innerText };
    });
    log(`${tag} row geometry ${JSON.stringify(geo)}`);
    // hover a number cell: does the name underline (stretched link hover)?
    const c3 = await centre(row.getByRole('cell').nth(3));
    await page.mouse.move(c3.x, c3.y);
    await wait(page, 300);
    const deco = await row.evaluate((r) => getComputedStyle(r.querySelector('a')).textDecorationLine);
    const bg = await row.evaluate((r) => getComputedStyle(r).backgroundColor);
    log(`${tag} hover on rows cell: name text-decoration=${deco} row bg=${bg}`);
    for (const [i, nm] of [[2, 'tenure'], [3, 'rows'], [4, 'area'], [5, 'trees'], [7, 'chevron']]) {
      const c = await centre(row.getByRole('cell').nth(i));
      const r = await clickProbe(page, `${tag} click ${nm} cell`, c.x, c.y);
      if (r.moved) {
        const head = await page.getByRole('heading').first().innerText().catch(() => '?');
        log(`  heading «${head.slice(0, 40)}» (row name «${geo.name}»)`);
        await page.goBack();
        await wait(page, 1200);
      }
    }
    // left padding of the row (outside every cell)
    const rb = await row.boundingBox();
    await clickProbe(page, `${tag} click row left padding`, rb.x + 4, rb.y + rb.height / 2);
    if (page.url().includes('/orchards/')) {
      await page.goBack();
      await wait(page, 1200);
    }
    // keyboard
    await row.getByRole('link').focus();
    await page.keyboard.press('Enter');
    await wait(page, 900);
    log(`${tag} keyboard Enter on name: url ${new URL(page.url()).pathname}`);
  } else {
    const card = page.locator('main li > a.rounded-card-sm').first();
    await card.waitFor({ timeout: 15000 });
    const b = await card.boundingBox();
    const geo = await card.evaluate((a) => ({ h: a.getBoundingClientRect().height, pad: getComputedStyle(a).padding, cursor: getComputedStyle(a).cursor }));
    log(`${tag} card geometry ${JSON.stringify(geo)}`);
    await clickProbe(page, `${tag} click card bottom-right`, b.x + b.width - 10, b.y + b.height - 8);
  }
  await page.context().close();
}

const CATALOGUE = ['staff', 'workers', 'products', 'varieties', 'materials', 'units', 'categories'];
const PARTIES = ['customers', 'suppliers', 'landowners'];

async function registry(browser, width) {
  const page = await openApp(browser, '/registry/staff', width, 900);
  for (const tab of [...CATALOGUE, ...PARTIES, 'losses']) {
    await page.goto(`${APP_URL}/registry/${tab}`);
    await page.locator(width >= 1024 ? 'main table tbody tr' : 'main li.rounded-card-sm').first().waitFor({ timeout: 15000 }).catch(() => {});
    await wait(page, 500);
    const tag = `REG ${tab} ${width}`;
    const nest = await nested(page);
    if (width >= 1024) {
      const row = page.locator('main table tbody tr').first();
      if (!(await row.count())) {
        log(`${tag}: no table row`);
        continue;
      }
      const cells = row.locator('td');
      const n = await cells.count();
      const c = await centre(cells.nth(Math.min(1, n - 1)));
      log(`${tag} nested=${nest} cells=${n}`);
      await clickProbe(page, `${tag} click td[1]`, c.x, c.y);
      await escapeAll(page);
      continue;
    }
    const card = page.locator('main li.rounded-card-sm').first();
    if (!(await card.count())) {
      log(`${tag}: no phone card (nested=${nest})`);
      continue;
    }
    const geo = await card.evaluate((li) => ({ h: li.getBoundingClientRect().height, pad: getComputedStyle(li).padding, cursor: getComputedStyle(li).cursor, buttons: li.querySelectorAll('button').length, switches: li.querySelectorAll('[role=switch]').length }));
    log(`${tag} nested=${nest} card ${JSON.stringify(geo)}`);
    const pill = card.locator('span.rounded-full').first();
    const pc = await centre(pill);
    await clickProbe(page, `${tag} click status pill`, pc.x, pc.y);
    await escapeAll(page);
    const cb = await card.boundingBox();
    await clickProbe(page, `${tag} click card left padding`, cb.x + 5, cb.y + cb.height / 2);
    await escapeAll(page);
    const edit = card.getByRole('button', { name: 'Redaktə' });
    if (await edit.count()) {
      const ec = await centre(edit);
      await clickProbe(page, `${tag} click Redaktə`, ec.x, ec.y);
      await escapeAll(page);
    }
    const sw = card.locator('[role=switch]').first();
    if (await sw.count()) {
      const sc = await centre(sw);
      const r = await clickProbe(page, `${tag} click switch`, sc.x, sc.y);
      if (r.d.length) {
        const dlg = page.locator('[role=dialog],[role=alertdialog]').last();
        const hb = await centre(dlg.locator('h1,h2,h3,p').first());
        if (hb) await clickProbe(page, `${tag}   click inside confirm`, hb.x, hb.y);
        const cancel = dlg.getByRole('button', { name: /Ləğv|İmtina|Bağla|Geri/ }).first();
        if (await cancel.count()) {
          await cancel.click();
          await wait(page, 800);
          log(`${tag}   after confirm cancel dialogs=${JSON.stringify(await dialogs(page))}`);
        }
      }
      await escapeAll(page);
    }
    if (tab === 'staff') {
      const asideBtn = card.locator('span.shrink-0 button, span.shrink-0 a').first();
      if (await asideBtn.count()) {
        const ac = await centre(asideBtn);
        const r = await clickProbe(page, `${tag} click aside control`, ac.x, ac.y);
        if (r.moved) {
          await page.goBack();
          await wait(page, 1200);
        }
        await escapeAll(page);
      } else log(`${tag} aside: no control on the first card`);
    }
    const headBtn = card.locator('button').first();
    await headBtn.focus();
    await page.keyboard.press('Enter');
    await wait(page, 900);
    log(`${tag} keyboard Enter on head (${await headBtn.innerText().then((s) => s.slice(0, 20).replace(/\s+/g, ' '))}): dialogs=${JSON.stringify(await dialogs(page))}`);
    await escapeAll(page);
  }
  await page.context().close();
}

async function finance(browser, width) {
  const page = await openApp(browser, '/finance?tab=cash&section=receivable', width, 900);
  await wait(page, 2000);
  const tag = `FIN receivable ${width}`;
  const row = page.locator('main div[title="Sətrə klik — tərəfin açıq borcunun tərkibi"]').first();
  if (!(await row.count())) {
    log(`${tag}: no row with the row title`);
    await page.context().close();
    return;
  }
  const geo = await row.evaluate((r) => ({ h: r.getBoundingClientRect().height, pad: getComputedStyle(r).padding, cursor: getComputedStyle(r).cursor, buttons: r.querySelectorAll('button').length }));
  log(`${tag} nested=${await nested(page)} row ${JSON.stringify(geo)}`);
  const amt = await centre(row.locator('span.tnum').last());
  await clickProbe(page, `${tag} click amount`, amt.x, amt.y);
  await escapeAll(page);
  const rb = await row.boundingBox();
  await clickProbe(page, `${tag} click row right padding`, rb.x + rb.width - 6, rb.y + rb.height / 2);
  await escapeAll(page);
  const pay = row.getByRole('button', { name: /Ödəniş al/ });
  if (await pay.count()) {
    const pc = await centre(pay);
    const r = await clickProbe(page, `${tag} click Ödəniş al`, pc.x, pc.y);
    if (r.d.length) {
      const dlg = page.locator('[role=dialog]').last();
      const hb = await centre(dlg.locator('h1,h2,h3').first());
      if (hb) await clickProbe(page, `${tag}   click inside payment heading`, hb.x, hb.y);
      const inp = dlg.locator('input').first();
      if (await inp.count()) {
        const ic = await centre(inp);
        await clickProbe(page, `${tag}   click payment input`, ic.x, ic.y);
      }
      await page.keyboard.press('Escape');
      await wait(page, 800);
      log(`${tag}   after Escape dialogs=${JSON.stringify(await dialogs(page))}`);
    }
    await escapeAll(page);
  } else log(`${tag}: no Ödəniş al on the first row`);
  const eye = row.getByRole('button', { name: /./ }).nth(1);
  const ec = await centre(eye);
  await clickProbe(page, `${tag} click eye`, ec.x, ec.y);
  await escapeAll(page);
  await row.locator('button').first().focus();
  await page.keyboard.press('Enter');
  await wait(page, 900);
  log(`${tag} keyboard Enter on name: dialogs=${JSON.stringify(await dialogs(page))}`);
  await escapeAll(page);
  await page.context().close();
}

async function missing(browser, width) {
  // P:1606 Maya fruit rows (CostPriceView FruitTable)
  const page = await openApp(browser, '/finance?tab=cost-price', width, 900);
  await wait(page, 2500);
  const head = page.getByText('Bağ üzrə meyvə mayası', { exact: false }).first();
  if (await head.count()) {
    const fruitBtn = page.locator('main button[aria-expanded]').filter({ hasText: /₼|—/ }).first();
    const b = await fruitBtn.boundingBox();
    if (b) {
      await fruitBtn.scrollIntoViewIfNeeded();
      const bb = await fruitBtn.boundingBox();
      const right = Math.min(bb.x + bb.width, width) - 20;
      await clickProbe(page, `MISS maya-fruit ${width} click fruit row right visible part`, right, bb.y + bb.height / 2);
      const exp = await fruitBtn.getAttribute('aria-expanded');
      log(`  aria-expanded=${exp}`);
    } else log(`MISS maya-fruit ${width}: fruit row button not found`);
  } else log(`MISS maya-fruit ${width}: fruit table not shown for sahib@ current farm`);
  // P:1120 plantings kvartal accordion (ParcelPlantingPanel)
  await page.goto(APP_URL + '/plantings');
  await wait(page, 2000);
  await page.locator('main ul > li.relative > div > button').first().click();
  await wait(page, 1800);
  const acc = page.locator('li > button[aria-expanded]').first();
  if (await acc.count()) {
    await acc.scrollIntoViewIfNeeded();
    const b = await acc.boundingBox();
    log(`MISS plantings-accordion ${width} before aria-expanded=${await acc.getAttribute('aria-expanded')}`);
    await clickProbe(page, `MISS plantings-accordion ${width} click right part`, b.x + b.width * 0.85, b.y + b.height / 2);
    log(`  aria-expanded=${await acc.getAttribute('aria-expanded')} url=${new URL(page.url()).pathname + new URL(page.url()).search}`);
  } else log(`MISS plantings-accordion ${width}: accordion not reached (url ${page.url()})`);
  await page.context().close();
}

const browser = await chromium.launch();
try {
  for (const w of [1280, 390]) {
    for (const [fn, name] of [
      [() => land(browser, w, 'sahib@shoomla.az', false), 'land'],
      [() => registry(browser, w), 'registry'],
      [() => finance(browser, w), 'finance'],
      [() => missing(browser, w), 'missing'],
    ]) {
      try {
        await fn();
      } catch (e) {
        log(`ERROR ${name} ${w}: ${e.message.split('\n')[0]}`);
      }
    }
  }
  try {
    await land(browser, 1280, 'teskilat@shoomla.az', true);
  } catch (e) {
    log(`ERROR land teskilat: ${e.message.split('\n')[0]}`);
  }
} finally {
  await browser.close();
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, lines.join('\n') + '\n');
}
