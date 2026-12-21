// LT5 finance dialogs live check at 1280 / 390: each changed dialog opens without horizontal overflow and its new «i»
// opens inside the viewport. Usage: node scripts/parity/lt/finance-dialogs-check.mjs (app on http://localhost:5173, MSW).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const az = JSON.parse(
  readFileSync(new URL('../../../src/shared/i18n/locales/az.json', import.meta.url), 'utf8'),
);
const t = (key) => key.split('.').reduce((node, part) => node[part], az);
const esc = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A key with {{x}} slots as a regex (any text in a slot). */
const rx = (key, anchored = true) =>
  new RegExp(`${anchored ? '^' : ''}${esc(t(key)).replace(/\\\{\\\{\w+\\\}\\\}/g, '.*')}`);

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

async function tip(p, w, name) {
  const button = p.locator('[role="dialog"] button[aria-label="İzah"]').first();
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await p.waitForTimeout(700);
  console.log(w, name, 'tip', JSON.stringify((await facts(p)).boxes.at(-1)));
  const onTop = await p.evaluate(() => {
    const tipEl = [...document.querySelectorAll('[role="dialog"]')].at(-1);
    const r = tipEl.getBoundingClientRect();
    return tipEl.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  });
  console.log(w, name, 'onTop', onTop);
  await p.screenshot({ path: `${OUT}finance-dialogs-${name}-${w}.png` });
  await p.keyboard.press('Escape');
}

const CASES = [
  ['cash-op', 'cash', async (p) => p.getByRole('button', { name: t('finance.tabs.cash.action') }).click(), false],
  ['count', 'cash', async (p) => p.getByRole('button', { name: t('finance.cash.count') }).click(), false],
  [
    'lot',
    'storage-lots',
    async (p) => p.getByRole('button', { name: rx('finance.lots.openOf') }).first().click(),
    true,
  ],
  ['expense', 'opex', async (p) => p.getByRole('button', { name: t('finance.tabs.opex.action') }).click(), true],
  [
    'income-tara',
    'income',
    async (p) => {
      await p.getByRole('button', { name: t('finance.tabs.income.action') }).click();
      await p.waitForTimeout(800);
      await p.getByRole('switch', { name: t('finance.incomeForm.tara') }).click();
    },
    true,
  ],
  [
    'payment-out',
    'cash',
    async (p) => {
      await p.getByRole('button', { name: rx('finance.balances.payableExternal') }).first().click();
      await p.waitForTimeout(800);
      await p.getByRole('button', { name: rx('finance.payment.titleOut') }).first().click();
      await p.waitForTimeout(1200);
    },
    true,
  ],
];

const browser = await chromium.launch();
try {
  for (const [w, h] of [
    [1280, 1000],
    [390, 844],
  ]) {
    for (const [name, tab, openIt, hasTip] of CASES) {
      const p = await openApp(browser, `/finance?tab=${tab}`, w, h);
      try {
        await p.waitForTimeout(1500);
        await openIt(p);
        await p.waitForTimeout(1000);
        console.log(w, name, JSON.stringify(await facts(p)));
        if (hasTip) await tip(p, w, name);
        else await p.screenshot({ path: `${OUT}finance-dialogs-${name}-${w}.png` });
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
