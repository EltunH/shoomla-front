// A3-PD D4 gate round 2: inventory I-8 gap (G-3) - «ağac/cərgə» -3, row «6.5» and row «-3» are refused at the field
// (OQ-33 b) and give no banner in the app; the prototype reads them. Both sides, f1k1 Gala.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d4/refuse.mjs [proto|app] [width]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { banners, d, fill, short, show } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const errors = (p) =>
  d(p, side).evaluate((root) => [
    ...[...root.querySelectorAll('[aria-invalid="true"]')].map((e) => `invalid:${e.getAttribute('placeholder') ?? e.title}`),
    ...[...root.querySelectorAll('[role="alert"], [id$="-error"]')].map((e) => `msg:${e.innerText.trim()}`).filter((t) => t !== 'msg:'),
  ]);
const step = async (p, tag) => {
  show(`${tag} banners`, short(await banners(p, side)));
  show(`${tag} field`, await errors(p));
};

try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  await pick(p, side, 'kvartal axtar…', 'Alma bağı · 1-ci kvartal');
  await pick(p, side, 'sort axtar…', 'Gala');
  const n = await d(p, side).getByPlaceholder('başlanğıc').count();
  for (let i = 1; i < n; i += 1) await fill(p, side, i, '', '', '');
  await fill(p, side, 0, '6', '9', '-3');
  await step(p, 'R1 6-9 tpr -3');
  await fill(p, side, 0, '6.5', '9', '');
  await step(p, 'R2 6.5-9');
  await fill(p, side, 0, '-3', '9', '');
  await step(p, 'R3 -3-9');
  await fill(p, side, 0, '6', '9', '');
  await step(p, 'R4 6-9 back');
} finally {
  await browser.close();
}
