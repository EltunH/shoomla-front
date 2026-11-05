// Gate D5 (round 1): «Yeni əkin» save gate against the sapling stock (P:13427 `enough`), both sides (app f1k3 Gala
// row 1, the builder's I-14 case; prototype owner data free row Şaftalı 2-ci 52).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d5/newstock.mjs [proto|app]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from '../h.mjs';

const side = process.argv[2] ?? 'proto';
const browser = await chromium.launch();
const d = (p) => drawerOf(p, side);
const state = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const save = [...document.querySelectorAll('button')].find((x) => vis(x) && /^Əkməni yarat$/.test(x.innerText.trim()));
    const status = [...document.querySelectorAll('div, span, p')].find((e) => vis(e) && e.children.length === 0 && /(Anbarda kifayət edir|Çatmır —)/.test(e.innerText));
    return { save: getComputedStyle(save).backgroundColor, status: status?.innerText.trim() };
  });
try {
  const p = await openPlantings(browser, side, 1280);
  await openHeaderCreate(p, side);
  await d(p).locator('button').filter({ hasText: /Yeni əkin/ }).filter({ hasText: /Ting anbardan/ }).first().click();
  await p.waitForTimeout(500);
  if (side === 'app') {
    await pick(p, side, 'kvartal axtar…', 'Alma bağı · 3-cü kvartal');
    await pick(p, side, 'sort axtar…', 'Gala');
  } else await pick(p, side, 'kvartal axtar…', 'Şaftalı bağı · 2-ci kvartal');
  const a = side === 'app' ? '1' : '52';
  await d(p).getByPlaceholder('başlanğıc').first().fill(a);
  await d(p).getByPlaceholder('son').first().fill(a);
  for (const t of ['2', '300', '5000']) {
    await d(p).locator('[title^="Hər cərgədə ağac sayı"]').first().fill(t);
    await p.waitForTimeout(1000);
    show(`K row ${a} with ${t}`, await state(p));
  }
} finally {
  await browser.close();
}
