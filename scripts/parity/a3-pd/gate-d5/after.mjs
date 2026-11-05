// Gate D5 (round 1): the screen right after a create save (kvartal and record expanded, toast) and the edit of that
// record with a double click on «Yadda saxla», both sides, 1280 / 390.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d5/after.mjs [proto|app] [width] [click|dbl]
// `dbl` saves with a double click: in the prototype the drawer closes on the first click and the second one lands on
// the list under the button.
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const how = process.argv[4] ?? 'click';
const browser = await chromium.launch();
const d = (p) => drawerOf(p, side);

const toastsOf = (p) =>
  p.evaluate(() =>
    [...new Set([...document.querySelectorAll('body *')]
      .filter((e) => e.offsetParent && /^[✓!]\n/.test(e.innerText?.trim() ?? '') && e.innerText.trim().split('\n').length <= 3)
      .map((e) => e.innerText.replace(/\s+/g, ' ').trim()))]);

const view = (p, rows) =>
  p.evaluate((rows) => {
    const vis = (e) => e && e.offsetParent !== null;
    const hits = [...document.querySelectorAll('div, tr, li, section')].filter((e) => vis(e) && e.innerText?.includes(rows) && e.innerText.length < 400);
    const inner = hits.filter((e) => !hits.some((o) => o !== e && e.contains(o)));
    const r = inner[0]?.getBoundingClientRect();
    return {
      card: inner.map((e) => e.innerText.replace(/\s+/g, ' ').trim()).slice(0, 2),
      cardBox: r ? `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}` : null,
      inView: r ? r.top < innerHeight && r.bottom > 0 : null,
      scrollY: Math.round(scrollY),
      editButtons: [...document.querySelectorAll('button')].filter((b) => vis(b) && /Redaktə/.test(b.innerText || b.title || b.getAttribute('aria-label') || '')).map((b) => (b.innerText || b.title || b.getAttribute('aria-label')).trim()),
      url: location.pathname + location.search,
    };
  }, rows);

const bodies = [];
try {
  const p = await openPlantings(browser, side, width);
  p.on('request', (req) => {
    const path = new URL(req.url()).pathname;
    if (/^\/v1\/plantings(\/pl-[^/]+)?$/.test(path) && ['POST', 'PATCH'].includes(req.method())) bodies.push(req.method());
  });
  await openHeaderCreate(p, side);
  let rows;
  if (side === 'app') {
    await pick(p, side, 'kvartal axtar…', 'Alma bağı · 3-cü kvartal');
    await pick(p, side, 'sort axtar…', 'Gala');
    await d(p).getByPlaceholder('başlanğıc').first().fill('1');
    await d(p).getByPlaceholder('son').first().fill('2');
    await d(p).locator('[title^="Hər cərgədə ağac sayı"]').first().fill('5');
    rows = '1–2';
  } else {
    await pick(p, side, 'kvartal axtar…', 'Şaftalı bağı · 2-ci kvartal');
    await d(p).getByPlaceholder('başlanğıc').first().fill('52');
    await d(p).getByPlaceholder('son').first().fill('53');
    rows = '52–53';
  }
  await d(p).locator('input[type="date"]:not([title])').first().fill('2024-03-15');
  await p.waitForTimeout(1000);
  const create = p.getByRole('button', { name: /^Əkməni yarat$/ });
  if (how === 'dbl') await create.dblclick();
  else await create.click();
  await p.waitForTimeout(700);
  show('W1 toasts after create', await toastsOf(p));
  await p.waitForTimeout(800);
  show('W2 screen after create', await view(p, rows));
  await p.screenshot({ path: `${process.env.SHOT_DIR ?? '.'}/d5-after-${side}-${width}-${how}.png` });
  const edit = p.getByRole('button', { name: /^Redaktə$/ }).filter({ visible: true });
  // Round 2: a header save opens no panel (G-1); open the saved kvartal, where the new record is expanded.
  if (!(await edit.count()) && process.env.OPEN_SAVED) {
    const row = p.getByText(side === 'app' ? '3-cü kvartal' : '2-ci kvartal', { exact: true }).filter({ visible: true });
    await (side === 'app' ? row.first() : row.nth(1)).click();
    await p.waitForTimeout(900);
  }
  if (!(await edit.count())) {
    show('W3 no visible «Redaktə»', true);
  } else {
    await edit.last().click();
    await p.waitForTimeout(1200);
    await p.waitForTimeout(3500);
    const n = bodies.length;
    await p.getByRole('button', { name: /^Yadda saxla$/ }).dblclick();
    await p.waitForTimeout(700);
    show('W4 toasts after edit double click', await toastsOf(p));
    show('W5 requests by the edit', bodies.slice(n));
    if (side === 'proto')
      show('W5 proto records on 52-53', await p.evaluate(() => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userEkmeler || []).filter((e) => /\[\[52,53\]\]/.test(JSON.stringify(e.rowRanges))).length));
    show('W6 screen after edit', await view(p, rows));
  }
} finally {
  await browser.close();
}
