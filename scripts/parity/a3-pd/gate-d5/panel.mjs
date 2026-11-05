// Gate D5 (round 1): which kvartal panel shows after a header create save, and whether the new record is expanded:
// (A) no panel open, (B) the target kvartal's panel open, (C) another kvartal's panel open. Both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d5/panel.mjs [proto|app] [width] [A|B|C]
import { PPANEL } from '../../a3-pl/gate/h.mjs';
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const kase = process.argv[4] ?? 'A';
const browser = await chromium.launch();
const d = (p) => drawerOf(p, side);

const T = side === 'app'
  ? { kv: 'Alma bağı · 3-cü kvartal', row: '3-cü kvartal', other: '1-ci kvartal', a: '1', b: '2', rows: '1–2' }
  : { kv: 'Şaftalı bağı · 2-ci kvartal', row: '2-ci kvartal', other: '1-ci kvartal', a: '52', b: '53', rows: '52–53' };

const panelState = (p) =>
  p.evaluate(({ side, PPANEL, rows }) => {
    const vis = (e) => e && e.offsetParent !== null;
    const panel = side === 'app' ? document.querySelector('[data-testid="parcel-panel"], [aria-label*="kvartal" i][role="region"], aside, section[aria-labelledby]') : document.querySelector(PPANEL);
    const heads = [...document.querySelectorAll('h2, h3')].filter(vis).map((h) => h.innerText.trim());
    const edits = [...document.querySelectorAll('button')].filter((b) => vis(b) && b.innerText.trim() === 'Redaktə');
    const card = edits.map((b) => {
      let e = b;
      for (let i = 0; i < 8 && e && !e.innerText.includes('Cərgələr'); i++) e = e.parentElement;
      return e ? e.innerText.replace(/\s+/g, ' ').trim().slice(0, 160) : null;
    });
    return { url: location.search, panelText: vis(panel) ? panel.innerText.replace(/\s+/g, ' ').trim().slice(0, 90) : null, heads, expandedCards: card, newRowsShown: card.some((c) => c && c.includes(rows)) };
  }, { side, PPANEL, rows: T.rows });

const clickRow = async (p, label) => {
  await p.getByText(label, { exact: true }).filter({ visible: true }).first().click();
  await p.waitForTimeout(900);
};

try {
  const p = await openPlantings(browser, side, width);
  if (side === 'proto') {
    // The owner data's product groups: Şaftalı 2-ci is the second «2-ci kvartal» on the list (after Alma 2-ci).
    if (kase === 'B') {
      await p.getByText('2-ci kvartal', { exact: true }).filter({ visible: true }).nth(1).click();
      await p.waitForTimeout(900);
    }
    if (kase === 'C') await clickRow(p, T.other);
  } else {
    if (kase === 'B') await clickRow(p, T.row);
    if (kase === 'C') await clickRow(p, T.other);
  }
  show(`P0 ${kase} before`, await panelState(p));
  if (width < 960 && kase !== 'A' && side === 'proto') {
    // Phone: the panel replaces the list; go back to the screen header button if hidden.
  }
  await openHeaderCreate(p, side);
  await pick(p, side, 'kvartal axtar…', T.kv);
  if (side === 'app') await pick(p, side, 'sort axtar…', 'Gala');
  await d(p).getByPlaceholder('başlanğıc').first().fill(T.a);
  await d(p).getByPlaceholder('son').first().fill(T.b);
  if (side === 'app') await d(p).locator('[title^="Hər cərgədə ağac sayı"]').first().fill('5');
  await d(p).locator('input[type="date"]:not([title])').first().fill('2024-03-15');
  await p.waitForTimeout(1000);
  await p.getByRole('button', { name: /^Əkməni yarat$/ }).click();
  await p.waitForTimeout(1500);
  show(`P1 ${kase} after save`, await panelState(p));
  await p.screenshot({ path: `${process.env.SHOT_DIR ?? '.'}/d5-panel-${side}-${width}-${kase}.png` });
} finally {
  await browser.close();
}
