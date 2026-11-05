// Gate D5 (round 1): edit of a planting with a custom lifespan (7), the field cleared and saved, then the edit opened
// again (P:13481: an empty field on edit keeps the old value), both sides. The create runs from the target kvartal's
// panel so the new record's «Redaktə» is on screen in the prototype too.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d5/lifeedit.mjs [proto|app] [width]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
const d = (p) => drawerOf(p, side);
const life = (p) => d(p).locator('input[placeholder^="boşsa"]');
const bodies = [];
try {
  const p = await openPlantings(browser, side, Number(process.argv[3] ?? 1280));
  p.on('request', (req) => {
    if (req.method() === 'PATCH' && /\/v1\/plantings\//.test(req.url())) bodies.push(req.postData());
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
  const edit = () => p.getByRole('button', { name: /^Redaktə$/ }).filter({ visible: true }).last();
  await edit().click();
  await p.waitForTimeout(1200);
  show('L1 edit open, lifespan', await life(p).inputValue());
  await life(p).fill('');
  await life(p).blur();
  await p.waitForTimeout(1000);
  await p.getByRole('button', { name: /^Yadda saxla$/ }).click();
  await p.waitForTimeout(1500);
  if (side === 'app') show('L2 PATCH body', bodies);
  else show('L2 proto record', await p.evaluate(() => (JSON.parse(localStorage.getItem('agriUserData.v1') || '{}').userEkmeler || []).filter((e) => /\[\[52,53\]\]/.test(JSON.stringify(e.rowRanges))).map((e) => ({ life: e.lifespanYears, custom: e.lifespanCustom }))));
  await edit().click();
  await p.waitForTimeout(1200);
  show('L3 edit again, lifespan', await life(p).inputValue());
  show('L3 card', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.offsetParent && /Məhsuldar ömür/.test(e.innerText) && /standart/.test(e.innerText) && e.innerText.length < 160).map((e) => e.innerText.replace(/\s+/g, ' ')).slice(-1)));
} finally {
  await browser.close();
}
