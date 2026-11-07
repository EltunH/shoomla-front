// Gate A3-PR D: the blocked «Əkməni sil?» (Quba Bağı «2-ci kvartal» first planting) measured part by part, then the
// edge set: hover / grey click / double click on «Sil», Escape, outside click, «İmtina», reopen.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pr/gate-d/blocked.mjs [proto|app] [width]
import { chromium, open, show, read, toasts, askDelete, isOpen } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const parcelRe = side === 'proto' ? /2-ci kvartal/ : /^2-ci kvartal$/;
try {
  const p = await open(browser, side, width);
  show('B0 row', await askDelete(p, side, parcelRe, 0));
  show('B1 dialog', await read(p));
  const sil = p.getByRole('button', { name: /^Sil$/ }).last();
  await sil.hover();
  await p.waitForTimeout(250);
  const d = await read(p);
  show('B2 hover Sil', d.buttons.at(-1));
  await p.getByRole('button', { name: /^İmtina$/ }).last().hover();
  await p.waitForTimeout(250);
  show('B2b hover İmtina', (await read(p)).buttons[0]);
  await sil.click({ force: true });
  await p.waitForTimeout(400);
  show('B3 grey click toasts / open', [await toasts(p), await isOpen(p)]);
  await p.waitForTimeout(4500);
  await sil.dblclick({ force: true });
  await p.waitForTimeout(400);
  show('B4 grey dblclick toasts / open', [await toasts(p), await isOpen(p)]);
  show(
    'B4b visible toast count',
    await p.evaluate(() => {
      const app = document.querySelector('[data-toaster]');
      if (app) return app.children.length;
      const t = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).zIndex === '130');
      return t.map((e) => e.children.length);
    }),
  );
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  show('B5 after Escape open', await isOpen(p));
  if (!(await isOpen(p))) {
    await askDelete(p, side, parcelRe, 0);
  }
  await p.mouse.click(5, 450);
  await p.waitForTimeout(400);
  show('B6 after outside click open', await isOpen(p));
  if (!(await isOpen(p))) await askDelete(p, side, parcelRe, 0);
  // Tab order from the initial focus.
  const order = [];
  for (let i = 0; i < 4; i++) {
    await p.keyboard.press('Tab');
    order.push(await p.evaluate(() => `${document.activeElement?.tagName.toLowerCase()} ${(document.activeElement?.innerText || '').trim().slice(0, 20)}`));
  }
  show('B7 Tab order', order);
  await p.getByRole('button', { name: /^İmtina$/ }).last().click();
  await p.waitForTimeout(400);
  show('B8 after İmtina open', await isOpen(p));
  await askDelete(p, side, parcelRe, 0);
  show('B9 reopen same planting: block', (await read(p))?.block?.text?.slice(0, 60));
} finally {
  await browser.close();
}
