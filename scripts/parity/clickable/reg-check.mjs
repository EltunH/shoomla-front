// Clickable rows audit, group «reg» (Registry, Shell, Audit, Alerts, Super Admin). Read-only live check.
// Usage: node scripts/parity/clickable/reg-check.mjs [1280|390]  (no arg = both; app dev server already on http://localhost:5173, MSW mock)
// For every list: open the page, take the first row / card, click with page.mouse at a point that is NOT the name
// link, record what is under the point, its cursor, and whether a dialog opened or the URL changed.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = 'http://localhost:5173';
const out = [];
const log = (s) => {
  out.push(s);
};

async function login(page, path, email, passLabel = 'Parol') {
  await page.goto(BASE + path);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel(passLabel).fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForTimeout(1500);
}

// pick(page) returns { x, y } inside the target area of the first row / card.
async function probe(page, id, path, rowSel, pick) {
  try {
    await page.goto(BASE + path);
    const row = page.locator(rowSel).first();
    await row.waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(400);
    const pt = await pick(page, row);
    const before = page.url();
    const hit = await page.evaluate(({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      if (!el) return { tag: 'none' };
      return {
        tag: el.tagName.toLowerCase(),
        text: (el.textContent || '').trim().slice(0, 40),
        cursor: getComputedStyle(el).cursor,
      };
    }, pt);
    await page.mouse.click(pt.x, pt.y);
    await page.waitForTimeout(900);
    const dialogs = await page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible').count();
    const after = page.url();
    const opened = dialogs > 0 ? `dialog(${dialogs})` : after !== before ? `url ${after.replace(BASE, '')}` : 'NOTHING';
    log(`${id} | ${path} | hit <${hit.tag}> "${hit.text}" | cursor ${hit.cursor} | ${opened}`);
  } catch (e) {
    log(`${id} | ${path} | ERROR ${String(e.message).split('\n')[0]}`);
  }
}

const tdPick = (index) => async (_page, row) => {
  const b = await row.locator('td').nth(index).boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
// A point in the card's bottom strip, between the pill and the end button (empty space).
const cardBottomPick = async (_page, row) => {
  const b = await row.boundingBox();
  return { x: b.x + b.width * 0.5, y: b.y + b.height - 14 };
};
const pillPick = async (_page, row) => {
  const b = await row.locator('span.rounded-full').first().boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const endPick = async (_page, row) => {
  const b = await row.boundingBox();
  return { x: b.x + b.width - 30, y: b.y + b.height / 2 };
};

const catalog = ['staff', 'workers', 'products', 'varieties', 'tasks', 'materials', 'units', 'losses', 'categories'];
const parties = ['customers', 'suppliers', 'landowners'];

const browser = await chromium.launch();
try {
  const widths = process.argv[2] ? [Number(process.argv[2])] : [1280, 390];
  for (const width of widths) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    await login(page, '/registry/customers', 'sahib@shoomla.az');
    log(`--- width ${width} (sahib@) ---`);
    if (width === 1280) {
      // Party table: td 4 = address (plain text, not the name, not the tel link).
      for (const s of parties) await probe(page, `party-table ${s} td4`, `/registry/${s}`, 'table tbody tr', tdPick(s === 'landowners' ? 3 : 4));
      // Catalogue table: td 1 = the second text column.
      for (const s of catalog) await probe(page, `catalog-table ${s} td1`, `/registry/${s}`, 'table tbody tr', tdPick(1));
      await probe(page, 'audit-table td2 (module)', '/audit', 'table tbody tr', tdPick(2));
    } else {
      for (const s of parties) await probe(page, `party-card ${s} bottom`, `/registry/${s}`, 'main ul li', cardBottomPick);
      for (const s of parties) await probe(page, `party-card ${s} pill`, `/registry/${s}`, 'main ul li', pillPick);
      for (const s of catalog) await probe(page, `catalog-card ${s} bottom`, `/registry/${s}`, 'main ul[aria-label] li', cardBottomPick);
      for (const s of catalog) await probe(page, `catalog-card ${s} pill`, `/registry/${s}`, 'main ul[aria-label] li', pillPick);
      await probe(page, 'audit-table 390 td1 (time, in view)', '/audit', 'table tbody tr', tdPick(1));
    }
    await probe(page, 'alert-row end (badge side)', '/alerts', 'main li.relative', endPick);
    await ctx.close();

    const pctx = await browser.newContext({ viewport: { width, height: 900 } });
    const pp = await pctx.newPage();
    await login(pp, '/platform', 'admin@shoomla.az', 'Şifrə');
    log(`--- width ${width} (admin@ platform) ---`);
    if (width === 1280) {
      await probe(pp, 'platform-customers last td', '/platform/customers', 'table tbody tr', async (_p, row) => {
        const b = await row.locator('td').last().boundingBox();
        return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      });
    } else {
      await probe(pp, 'platform-customers td1 (in view)', '/platform/customers', 'table tbody tr', tdPick(1));
    }
    await probe(pp, 'platform-overview alert end', '/platform', 'main ul li button', endPick);
    await pctx.close();
  }
} finally {
  await browser.close();
  mkdirSync('scripts/parity/clickable/out', { recursive: true });
  writeFileSync(`scripts/parity/clickable/out/reg-check${process.argv[2] ? '-' + process.argv[2] : ''}.txt`, out.join('\n') + '\n');
}
