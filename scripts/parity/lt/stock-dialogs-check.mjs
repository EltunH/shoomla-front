// LT5 stock dialogs live check at 1280 / 390: each changed dialog opens without horizontal overflow and its new «i»
// opens inside the viewport. Usage: node scripts/parity/lt/stock-dialogs-check.mjs (app on http://localhost:5173, MSW).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const az = JSON.parse(
  readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'),
);
const t = (key) => key.split('.').reduce((node, part) => node[part], az);

const facts = (p) =>
  p.evaluate(() => {
    const boxes = [...document.querySelectorAll('[role="dialog"]')].map((d) => {
      const r = d.getBoundingClientRect();
      return {
        x: Math.round(r.x),
        right: Math.round(r.right),
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
        inner: d.scrollWidth - d.clientWidth,
        text: d.textContent.slice(0, 40),
      };
    });
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      vw: innerWidth,
      vh: innerHeight,
      boxes,
    };
  });

/** Clicks the «i» inside the open dialog's element that has the text `label`. */
async function tip(p, w, name, label) {
  const button = p
    .locator('[role="dialog"] span', { hasText: label })
    .first()
    .getByRole('button', { name: 'İzah' });
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await p.waitForTimeout(700);
  console.log(w, name, 'tip', JSON.stringify((await facts(p)).boxes.at(-1)));
  // On top: the element under the tip's centre belongs to the tip (not the modal above it).
  const onTop = await p.evaluate(() => {
    const tip = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    const r = tip.getBoundingClientRect();
    return tip.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  });
  console.log(w, name, 'tip on top', onTop);
  await p.screenshot({ path: `${OUT}stock-dialogs-${name}-${w}.png` });
  await p.keyboard.press('Escape');
}

/** Clicks `action` on the Topaz row of the «Anbarda» group. */
const stockRow = (action) => async (p) => {
  const section = p.locator('section', {
    has: p.getByRole('heading', { name: t('materials.stock.states.IN_STOCK.label') }),
  });
  await section
    .getByRole('button', { name: /^Topaz 100 EC/ })
    .locator('xpath=..')
    .getByRole('button', { name: action })
    .click();
};

const machine = (action) => async (p) => {
  const card = p.getByRole('region', { name: 'Belarus MTZ-82' });
  if (!(await card.count())) await p.getByRole('button', { name: /^Belarus MTZ-82/ }).click();
  await card.getByRole('button', { name: action }).click();
};

const CASES = [
  ['stocktake', '/materials', stockRow(t('materials.stock.count')), null],
  ['transfer', '/materials', stockRow(t('materials.stock.transfer')), 'göndərən bağ'],
  [
    'tara-receipt',
    '/materials',
    async (p) => {
      await p.getByRole('button', { name: 'Tara' }).click();
      await p.getByRole('button', { name: 'Yeni tara qəbzi' }).click();
    },
    null,
  ],
  ['machine-service', '/machinery', machine('Baxım yaz'), null],
  ['machine-edit', '/machinery', machine('Redaktə'), null],
];

const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    for (const [name, path, openIt, label] of CASES) {
      const p = await openApp(browser, path, w, h);
      try {
        await p.waitForTimeout(1500);
        await openIt(p);
        await p.waitForTimeout(1000);
        console.log(w, name, JSON.stringify(await facts(p)));
        if (label) await tip(p, w, name, label);
        else await p.screenshot({ path: `${OUT}stock-dialogs-${name}-${w}.png` });
      } catch (error) {
        console.log(w, name, 'FAILED', String(error).slice(0, 200));
      } finally {
        await p.close();
      }
    }
  }
} finally {
  await browser.close();
}
