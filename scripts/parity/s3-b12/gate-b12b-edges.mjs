// S3 B12b gate round 1, edge set on one side: (1) the vertical sequence of fruit-group headers, cards / rows and paging
// buttons (top, bottom, gap to the element above) to compare spacing around the paging button; (2) hover on the first
// paging button (background, filter); (3) a double click on it (rows shown, buttons, URL and the first words of the page after);
// (4) open a group, switch to another orchard and back (still open?), then (app only) reload (closed again?).
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/gate-b12b-edges.mjs proto|app [width] [farm] [other farm]
//   proto defaults: «QA-SEZON» «Quba Bağı» (owner data); app defaults: sezon@ «Sezon Bağı» «Böyük Bağ»
import { chromium, openApp, openProto } from '../proto.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const farm = process.argv[4] ?? (side === 'proto' ? 'QA-SEZON' : 'Sezon Bağı');
const other = process.argv[5] ?? (side === 'proto' ? 'Quba Bağı' : 'Böyük Bağ');
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

async function pick(p, name) {
  if (side === 'proto') {
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText(name, { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    await p.getByRole('button', { name: /Sezon Bağı|Böyük Bağ|Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
    await p.waitForTimeout(300);
    await p.getByText(name, { exact: true }).last().click();
    await p.waitForTimeout(1500);
  }
}

const moreButtons = (p) => p.locator('main button:visible').filter({ hasText: /^(Göstər — |Daha \d+ )/ });

// Group headers (fruit), item boxes (desktop rows with a band / phone cards) and paging buttons, in page order.
const sequence = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.offsetParent !== null || e.tagName === 'TR';
    const main = document.querySelector('main') ?? document.body;
    const items = [];
    for (const e of main.querySelectorAll('*')) {
      if (!vis(e)) continue;
      const c = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      if (r.height === 0) continue;
      const t = (e.innerText ?? '').trim();
      const headerBg = ['rgb(238, 242, 246)', 'rgb(238, 242, 247)', 'rgb(241, 245, 249)'].includes(c.backgroundColor);
      if (headerBg && /BAĞI|bağı/i.test(t.split('\n')[0]) && r.height < 50) items.push(['H', t.split('\n')[0].slice(0, 14), r.top, r.bottom]);
      else if (e.tagName === 'BUTTON' && /^(Göstər — |Daha \d+ )/.test(t)) items.push(['B', t.slice(0, 22), r.top, r.bottom]);
      else if ((c.borderRadius === '12px' && c.paddingTop === '13px') || (e.tagName === 'TR' && e.querySelector('[data-testid="variety-band"]')) || (c.display === 'grid' && c.paddingTop === '11px' && c.cursor === 'pointer'))
        items.push(['R', t.split('\n')[0].slice(0, 14), r.top, r.bottom]);
    }
    // Drop nested duplicates (a header's own children) by keeping the first per top.
    const seen = new Set();
    const out = [];
    for (const it of items.sort((a, b) => a[2] - b[2])) {
      const key = `${it[0]}${Math.round(it[2])}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(it);
    }
    return out.map((it, i) => `${it[0]} ${it[1]} top:${Math.round(it[2])} h:${Math.round(it[3] - it[2])} gap:${i ? Math.round(it[2] - out[i - 1][3]) : '-'}`);
  });

const state = async (p) => ({
  url: p.url().replace(/^https?:\/\/[^/]+/, ''),
  rows: (await sequence(p)).filter((s) => s.startsWith('R')).length,
  buttons: await moreButtons(p).allInnerTexts(),
  head: (await p.locator('main').first().innerText()).replace(/\s+/g, ' ').slice(0, 220),
});

try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    if (width < 960) {
      await p.locator('button:visible').first().click();
      await p.waitForTimeout(500);
    }
    await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click();
    await p.waitForTimeout(800);
    await pick(p, farm);
  } else {
    p = await openApp(browser, '/orchards', width, 900, 'sezon@shoomla.az');
    await p.waitForTimeout(1500);
    if (farm !== 'Sezon Bağı') await pick(p, farm);
  }
  // (1) spacing sequence, the part around the paging buttons.
  const seq = await sequence(p);
  const firstB = seq.findIndex((s) => s.startsWith('B'));
  show('sequence around the buttons', firstB < 0 ? seq.slice(-6) : seq.slice(Math.max(0, firstB - 3), firstB + 6));
  show('state', await state(p));
  // (2) hover.
  const btn = moreButtons(p).first();
  if (await btn.count()) {
    await btn.scrollIntoViewIfNeeded();
    const before = await btn.evaluate((b) => `${getComputedStyle(b).backgroundColor} filter:${getComputedStyle(b).filter}`);
    await btn.hover();
    await p.waitForTimeout(300);
    const after = await btn.evaluate((b) => `${getComputedStyle(b).backgroundColor} filter:${getComputedStyle(b).filter} border:${getComputedStyle(b).borderTopColor}`);
    show('hover', { before, after });
    await p.mouse.move(0, 0);
    // (3) double click.
    await btn.dblclick();
    await p.waitForTimeout(800);
    show('after dblclick', await state(p));
  }
  // (4) switch away and back.
  await pick(p, other);
  show(`on ${other}`, await state(p));
  await pick(p, farm);
  show(`back on ${farm}`, await state(p));
  if (side === 'app') {
    await p.reload();
    await p.waitForTimeout(2500);
    show('after reload', await state(p));
  }
} finally {
  await browser.close();
}
