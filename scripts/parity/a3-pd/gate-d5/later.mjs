// Gate D5 (round 2, G-1 side effect): after a header create save with no panel open (A) or another panel open (C),
// open the saved kvartal's panel: is the new record expanded there (prototype expandedPlantings[id], P:13544)?
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d5/later.mjs [proto|app] [width] [A|C]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const kase = process.argv[4] ?? 'A';
const browser = await chromium.launch();
const d = (p) => drawerOf(p, side);

const T = side === 'app'
  ? { kv: 'Alma bağı · 3-cü kvartal', a: '1', b: '2', rows: '1–2' }
  : { kv: 'Şaftalı bağı · 2-ci kvartal', a: '52', b: '53', rows: '52–53' };

const cards = (p, rows) =>
  p.evaluate((rows) => {
    const vis = (e) => e && e.offsetParent !== null;
    const edits = [...document.querySelectorAll('button')].filter((b) => vis(b) && b.innerText.trim() === 'Redaktə');
    const card = edits.map((b) => {
      let e = b;
      for (let i = 0; i < 8 && e && !e.innerText.includes('Cərgələr'); i++) e = e.parentElement;
      return e ? e.innerText.replace(/\s+/g, ' ').trim().slice(0, 120) : null;
    });
    return { search: location.search, expanded: card.length, newExpanded: card.some((c) => c && c.includes(rows)) };
  }, rows);

// The saved kvartal's list row: app «3-cü kvartal» (first), prototype Şaftalı «2-ci kvartal» (second on the list).
const openSaved = async (p) => {
  const loc = p.getByText(side === 'app' ? '3-cü kvartal' : '2-ci kvartal', { exact: true }).filter({ visible: true });
  await (side === 'app' ? loc.first() : loc.nth(1)).click();
  await p.waitForTimeout(900);
};

try {
  const p = await openPlantings(browser, side, width);
  if (kase === 'C') {
    await p.getByText('1-ci kvartal', { exact: true }).filter({ visible: true }).first().click();
    await p.waitForTimeout(900);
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
  if (kase === 'C' && width < 960) {
    // Phone: the panel covers the list; go back to it.
    await p.getByText(/Kvartallar/).filter({ visible: true }).first().click();
    await p.waitForTimeout(700);
  }
  await openSaved(p);
  show(`L ${kase} saved kvartal opened later`, await cards(p, T.rows));
} finally {
  await browser.close();
}
