// A3-PD D4 gate round 1: the edge set of the banners on «Alma bağı · 1-ci kvartal», both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d4/edges.mjs [proto|app] [width]
import { chromium, openHeaderCreate, openPlantings, pick } from '../h.mjs';
import { addRange, banners, d, fill, pickRange, short, show } from './g.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const b = async (p, tag) => show(tag, short(await banners(p, side)));
const custom = async (p, name) => {
  await pick(p, side, 'sort axtar…', 'Digər sort…');
  await d(p, side).getByPlaceholder(/Sortun adını yazın/).first().fill(name);
  await p.waitForTimeout(900);
};
const reset = async (p) => {
  const n = await d(p, side).getByPlaceholder('başlanğıc').count();
  for (let i = 0; i < n; i += 1) await fill(p, side, i, '', '', '');
};

try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  await pick(p, side, 'kvartal axtar…', 'Alma bağı · 1-ci kvartal');
  await pick(p, side, 'sort axtar…', 'Gala');
  await fill(p, side, 0, '', '', '');
  await b(p, 'E0 Gala, no rows');
  await addRange(p, side);
  await fill(p, side, 1, '6', '9');
  await b(p, 'E1 empty range + 6-9');
  await reset(p);
  await fill(p, side, 0, '6', '');
  await b(p, 'E2 from 6 only');
  await fill(p, side, 0, '', '10');
  await b(p, 'E3 to 10 only');
  await fill(p, side, 0, '0', '0');
  await b(p, 'E4a 0-0');
  await fill(p, side, 0, '85', '85');
  await b(p, 'E4b 85-85');
  await fill(p, side, 0, '1', '1');
  await fill(p, side, 1, '90', '99');
  await b(p, 'E4c 1-1 + 90-99');
  await fill(p, side, 1, '', '');
  await fill(p, side, 0, '6', '9', '0');
  await b(p, 'E5 6-9 tpr 0');
  await fill(p, side, 0, '6', '9', '-3');
  await b(p, 'E6 6-9 tpr -3');
  await fill(p, side, 0, '6.5', '9', '');
  await b(p, 'E7 6.5-9');
  await fill(p, side, 0, '-3', '9', '');
  await b(p, 'E7b -3-9');
  await fill(p, side, 0, '9', '11', '3');
  await b(p, 'E8 9-11 with 3');
  await fill(p, side, 0, '1', '84', '');
  await b(p, 'E9 1-84');
  await fill(p, side, 0, '6', '9', '');
  // E11 base Golden, range 6-9 overridden to Gala
  await pick(p, side, 'sort axtar…', 'Golden');
  await d(p, side).getByRole('button', { name: 'sort/tarix fərqləndir' }).first().click();
  await p.waitForTimeout(300);
  await pickRange(p, side, 0, 'Gala');
  await b(p, 'E11 base Golden, 6-9 override Gala');
  // E12 base Gala, range 1-5 overridden to Golden
  await pick(p, side, 'sort axtar…', 'Gala');
  await fill(p, side, 0, '1', '5');
  await pickRange(p, side, 0, 'Golden');
  await b(p, 'E12 base Gala, 1-5 override Golden');
  await d(p, side).getByRole('button', { name: 'fərqləndirməni ləğv et' }).first().click();
  await p.waitForTimeout(900);
  // E13 typed names
  await custom(p, 'golden');
  await b(p, 'E13a custom «golden» 1-5');
  await custom(p, ' Golden ');
  await b(p, 'E13b custom « Golden » 1-5');
  await custom(p, '');
  await b(p, 'E14a custom empty 1-5');
  await fill(p, side, 0, '6', '9', '3');
  await b(p, 'E14b custom empty 6-9 with 3');
  await pick(p, side, 'sort axtar…', 'Fuji');
  await fill(p, side, 0, '60', '61', '');
  await b(p, 'E10 Fuji 60-61');
  await fill(p, side, 0, '60', '64', '');
  await b(p, 'E10b Fuji 60-64');
} finally {
  await browser.close();
}
