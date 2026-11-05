// A3-PD D2 gate round 1: which mode card each entry starts with, after a NEW chosen in the header; edit shows no
// cards; app also: Escape / outside click keep the mode, and the land detail «Əkmə qeyd et».
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/gate-d2/modes.mjs [proto|app]
import { chromium, drawerOf, openHeaderCreate, openPlantings, show } from '../h.mjs';
import { calcText, card } from './g.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
const chosen = (p) =>
  drawerOf(p, side).evaluate((root) =>
    [...root.querySelectorAll('button')]
      .filter((b) => b.offsetParent && /^(Mövcud əkinin qeydi|Yeni əkin)/.test(b.innerText))
      .map((b) => (getComputedStyle(b).backgroundColor === 'rgb(240, 253, 244)' ? '*' : '') + b.innerText.split('\n')[0]),
  );
const cancel = async (p) => {
  await drawerOf(p, side).getByRole('button', { name: 'Ləğv et' }).click();
  await p.waitForTimeout(500);
};
const headerNew = async (p) => {
  await openHeaderCreate(p, side);
  await card(p, side, 'Yeni əkin').click();
  await p.waitForTimeout(300);
  await cancel(p);
};
const plusButtons = (p) =>
  side === 'app'
    ? p.getByRole('button', { name: /^\+?\s*Əkmə$/ })
    : p.locator('button').filter({ hasText: /^\s*\+?\s*Əkmə\s*$/ });
try {
  const p = await openPlantings(browser, side);
  await headerNew(p);
  await openHeaderCreate(p, side);
  show('A header after NEW + cancel', await chosen(p));
  await cancel(p);

  if (side === 'app') {
    await openHeaderCreate(p, side);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(500);
    show('A2 Escape: drawer open', await p.getByRole('dialog').count());
    if (await p.getByRole('dialog').count()) {
      await p.mouse.click(40, 450);
      await p.waitForTimeout(600);
      show('A3 outside click: drawer open', await p.getByRole('dialog').count());
    }
    await openHeaderCreate(p, side);
    show('A4 header after Escape / outside close', await chosen(p));
    await cancel(p);
  }

  show('B list «+ Əkmə» buttons', await plusButtons(p).count());
  if (await plusButtons(p).count()) {
    await plusButtons(p).first().click();
    await p.waitForTimeout(800);
    show('B row «+ Əkmə» chosen, calc', [await chosen(p), await calcText(p, side)]);
    await cancel(p);
    await openHeaderCreate(p, side);
    show('B2 header after row entry', await chosen(p));
    await card(p, side, 'Yeni əkin').click();
    await cancel(p);
  }

  const row = side === 'app' ? p.getByRole('button', { name: /2-ci kvartal/ }).first() : p.locator('[data-screen-label="Kvartallar"] .agri-row').filter({ hasText: '2-ci kvartal' }).first();
  await row.click();
  await p.waitForTimeout(700);
  await p.getByRole('button', { name: /Əkmə bu kvartala/ }).first().click();
  await p.waitForTimeout(800);
  show('C panel «+ Əkmə bu kvartala» chosen, calc', [await chosen(p), await calcText(p, side)]);
  await cancel(p);
  await openHeaderCreate(p, side);
  show('C2 header after panel entry', await chosen(p));
  await card(p, side, 'Yeni əkin').click();
  await cancel(p);

  const pc = side === 'app' ? p.getByRole('region').getByRole('button', { name: /Golden/ }).first() : p.locator('[data-screen-label="Kvartal detalı"] .agri-row').first();
  await pc.click();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Redaktə' }).first().click();
  await p.waitForTimeout(1200);
  show('D edit: cards, calc', [await chosen(p), await calcText(p, side)]);
  await cancel(p);
  await openHeaderCreate(p, side);
  show('D2 header after cancelled edit', await chosen(p));
  await cancel(p);

  if (side === 'app') {
    await p.evaluate(() => {
      history.pushState({}, '', '/orchards/f1k4');
      dispatchEvent(new PopStateEvent('popstate'));
    });
    await p.waitForTimeout(1500);
    const b = p.getByRole('button', { name: /Əkmə qeyd et/ });
    show('E land detail «Əkmə qeyd et» buttons', await b.count());
    if (await b.count()) {
      await b.first().click();
      await p.waitForTimeout(900);
      show('E land entry chosen, calc', [await chosen(p), await calcText(p, side)]);
    }
  }
} finally {
  await browser.close();
}
