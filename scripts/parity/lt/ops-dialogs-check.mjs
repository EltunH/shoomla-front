// LT5 ops dialogs live check at 1280 / 390: each changed dialog opens without horizontal overflow and its new «i»
// opens inside the viewport. Usage: node scripts/parity/lt/ops-dialogs-check.mjs (app on http://localhost:5173, MSW).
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

/** Clicks the «i» next to the text `label` inside the open dialog. */
async function tip(p, w, name, label) {
  const button = p
    .locator('[role="dialog"]')
    .getByText(label, { exact: true })
    .locator('xpath=..')
    .getByRole('button', { name: 'İzah' });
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
  await p.screenshot({ path: `${OUT}ops-dialogs-${name}-${w}.png` });
  await p.keyboard.press('Escape');
}

async function journal(p) {
  const clear = p.getByRole('button', { name: t('common.actions.clear') });
  if (await clear.count()) await clear.first().click();
  await p.waitForTimeout(800);
}

const CASES = [
  [
    'planting-edit',
    '/plantings?parcel=f1k2',
    async (p) => {
      const panel = p.getByRole('region', { name: 'Alma · 2-ci kvartal' });
      await panel.getByRole('button', { name: /Golden/ }).first().click();
      await panel.getByRole('button', { name: t('plantings.card.edit') }).click();
    },
    null,
  ],
  [
    'plan-piece',
    '/field-work',
    async (p) => {
      await journal(p);
      await p.getByRole('button', { name: t('fieldWork.add') }).click();
      await p.waitForTimeout(800);
      await p.getByRole('button', { name: t('fieldWork.plan.payPiece') }).click();
    },
    t('fieldWork.plan.payMode'),
  ],
  [
    'complete-dose',
    '/field-work',
    async (p) => {
      await journal(p);
      await p
        .locator('tr', { hasText: 'Sİ-014' })
        .getByRole('button', { name: t('fieldWork.journal.complete') })
        .click();
      await p.waitForTimeout(1500);
    },
    t('fieldWork.dose.title'),
  ],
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
        else await p.screenshot({ path: `${OUT}ops-dialogs-${name}-${w}.png` });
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
