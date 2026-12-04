// Slice CF1b: the registry delete replaces the party detail (one dialog state), so its opener «Sil» is gone on close.
// Focus goes back to the row's name button that opened the detail (Modal `lastReturn`, CF1-B7), when that button had
// focus (keyboard, or a click on the name). A click on a bare table cell focuses nothing: then focus stays on the body.
// Mock app (5173), sahib@. Usage: node scripts/parity/cf/cf1b-party-focus.mjs [width]
import { openApp } from '../proto.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { show, wait, step, runConfirm } from './cf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  for (const via of ['keyboard', 'cell click']) {
    await step(via, async () => {
      const p = await openApp(browser, '/registry/customers', width, 900);
      try {
        await wait(p, 1200);
        const name = p.locator('main tbody tr button:visible').first();
        if (via === 'keyboard') {
          await name.focus();
          await p.keyboard.press('Enter');
        } else {
          await p.locator('main tbody tr td:visible').nth(2).click();
        }
        await wait(p, 800);
        await p.locator('[role="dialog"] button:visible').filter({ hasText: /^Sil$/ }).last().click();
        await p.locator('[role="dialog"]').last().waitFor({ timeout: 5000 });
        show(`PARTY (${via}) opener`, await name.innerText());
        await runConfirm(p, `PARTY (${via})`);
      } finally {
        await p.context().close();
      }
    });
  }
  // CF1-F5 (Ziyan «stock moved» warning, P:6806-6808): a store / field material row has no × in the app (Q605 a), so
  // its delete confirm cannot open. Count the Material rows and their delete buttons.
  await step('ZIYAN material rows', async () => {
    const p = await openApp(browser, '/finance', width, 900);
    try {
      await wait(p, 1200);
      await p.getByRole('tab', { name: /Ziyan/ }).or(p.locator('button:visible').filter({ hasText: /^Ziyan/ })).first().click();
      await wait(p, 1500);
      const rows = await p.evaluate(() =>
        [...document.querySelectorAll('main tbody tr, main [role="row"]')]
          .filter((r) => /Material/.test(r.innerText))
          .map((r) => ({
            text: r.innerText.replace(/\s+/g, ' ').slice(0, 90),
            deleteButton: !!r.querySelector('button[aria-label$="— sil"]'),
          })),
      );
      show('ZIYAN material rows', rows);
      show('ZIYAN any × on the page', await p.locator('button[aria-label$="— sil"]').count());
    } finally {
      await p.context().close();
    }
  });
} finally {
  await browser.close();
}
