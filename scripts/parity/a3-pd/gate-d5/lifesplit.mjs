// Gate D5 (round 2, G-5 side effect): edit of a planting with its own lifespan (7), the field cleared, and a second
// range with its own age («sort/tarix fərqləndir»), save. Prototype P:13481: group 0 keeps 7, group 1 gets the product
// default with no custom flag. Both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d5/lifesplit.mjs [proto|app] [width]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const d = (p) => drawerOf(p, side);
const life = (p) => d(p).locator('input[placeholder^="boşsa"]');
const bodies = [];
const lists = [];
try {
  const p = await openPlantings(browser, side, width);
  p.on('request', (req) => {
    if (req.method() === 'PATCH' && /\/v1\/plantings\//.test(req.url())) bodies.push(req.postData());
  });
  p.on('response', async (res) => {
    if (res.request().method() === 'GET' && /\/v1\/plantings(\?|$)/.test(res.url())) {
      try { lists.push(await res.json()); } catch { /* not json */ }
    }
  });
  if (side === 'proto') await p.getByText('2-ci kvartal', { exact: true }).filter({ visible: true }).nth(1).click();
  else await p.getByText('3-cü kvartal', { exact: true }).filter({ visible: true }).first().click();
  await p.waitForTimeout(900);
  await openHeaderCreate(p, side);
  if (side === 'app') {
    await pick(p, side, 'kvartal axtar…', 'Alma bağı · 3-cü kvartal');
    await pick(p, side, 'sort axtar…', 'Gala');
    await d(p).getByPlaceholder('başlanğıc').first().fill('1');
    await d(p).getByPlaceholder('son').first().fill('2');
    await d(p).locator('[title^="Hər cərgədə ağac sayı"]').first().fill('5');
  } else {
    await pick(p, side, 'kvartal axtar…', 'Şaftalı bağı · 2-ci kvartal');
    await d(p).getByPlaceholder('başlanğıc').first().fill('52');
    await d(p).getByPlaceholder('son').first().fill('53');
  }
  await d(p).locator('input[type="date"]:not([title])').first().fill('2024-03-15');
  await life(p).fill('7');
  await life(p).blur();
  await p.waitForTimeout(1000);
  await p.getByRole('button', { name: /^Əkməni yarat$/ }).click();
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: /^Redaktə$/ }).filter({ visible: true }).last().click();
  await p.waitForTimeout(1200);
  show('S1 edit open, lifespan', await life(p).inputValue());
  await life(p).fill('');
  await life(p).blur();
  await d(p).getByRole('button', { name: /İnterval əlavə et/ }).click();
  await p.waitForTimeout(300);
  await d(p).getByPlaceholder('başlanğıc').nth(1).fill(side === 'app' ? '3' : '54');
  await d(p).getByPlaceholder('son').nth(1).fill(side === 'app' ? '3' : '54');
  if (side === 'app') await d(p).locator('[title^="Hər cərgədə ağac sayı"]').nth(1).fill('5');
  await d(p).getByRole('button', { name: /sort\/tarix fərqləndir/ }).nth(1).click();
  await p.waitForTimeout(300);
  await d(p).getByPlaceholder('yaş').nth(0).fill('3');
  await p.waitForTimeout(1200);
  const save = p.getByRole('button', { name: /^Yadda saxla$/ });
  show('S2 save', await save.evaluate((b) => `${getComputedStyle(b).backgroundColor} disabled=${b.disabled}`));
  await save.click();
  await p.waitForTimeout(1800);
  if (side === 'app') {
    show('S3 PATCH body', bodies);
    const last = lists.at(-1);
    const items = Array.isArray(last) ? last : last?.items ?? last?.data ?? [];
    show('S3 records', items
      .filter((e) => e.parcelId === 'f1k3' && e.rowRanges?.some((r) => r.fromRow <= 3 && r.toRow >= 1) && /gala/.test(e.varietyId))
      .map((e) => ({ rows: e.rowRanges, age: e.treeAge, life: e.lifespanYears, def: e.lifespanDefault })));
  } else {
    show('S3 proto records', await p.evaluate(() => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userEkmeler || [])
      .filter((e) => /\[5[234],5[234]/.test(JSON.stringify(e.rowRanges)))
      .map((e) => ({ rows: e.rowRanges, age: e.treeAge, life: e.lifespanYears, custom: e.lifespanCustom }))));
  }
} finally {
  await browser.close();
}
