// CF1F (gate CF1 G-1 re-check): the gate's stale-focus repro (`scripts/parity/gates/cf/gate-app.mjs` part «stale»,
// copied, not changed there) at 1280 AND 390: the 390 list is cards, so the row locators follow the gate's own 390
// `openParty`. Party A's detail opened by keyboard and closed; party B's name and its «Sil» by a dispatched click (no
// focus move, as Safari / Firefox on macOS); Escape: where does focus go? Same for a switch confirm.
// Never confirms. Usage: timeout 200 node scripts/parity/cf/cf1f-stale.mjs <width>
import { openApp } from '../proto.mjs';
import { launch } from '../gates/bg5/lock.mjs';
import { show, wait, step, dialog, act, top } from '../gates/cf/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const wide = width >= 820;
const noFocusClick = (loc) =>
  loc.evaluate((e) => e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));

const browser = await launch();
try {
  await step('STALE', async () => {
    const p = await openApp(browser, '/registry/customers', width, 900);
    await wait(p, 1500);
    try {
      const names = wide
        ? p.locator('main tbody tr button:visible')
        : p.locator('main button:visible').filter({ hasText: /MMC|ASC|Market/ });
      const a = await names.nth(0).innerText();
      await names.nth(0).focus();
      await p.keyboard.press('Enter');
      await dialog(p).waitFor();
      await wait(p, 500);
      show('STALE detail A', await top(p));
      await p.keyboard.press('Escape');
      await wait(p, 500);
      show('STALE after detail A closed', { top: await top(p), focus: await act(p) });
      const rowB = wide ? p.locator('main tbody tr').nth(1).locator('button:visible').first() : names.nth(1);
      const bName = await rowB.innerText();
      await noFocusClick(rowB);
      await wait(p, 800);
      show('STALE detail B', { top: await top(p), focus: await act(p), rowA: a, rowB: bName });
      await noFocusClick(p.locator('[role="dialog"] button:visible').filter({ hasText: /^Sil$/ }).last());
      await dialog(p).waitFor();
      await wait(p, 600);
      show('STALE confirm B', await top(p));
      await p.keyboard.press('Escape');
      await wait(p, 600);
      const after = await act(p);
      show('STALE focus after confirm B closed', { top: await top(p), focus: after, rowA: a, rowB: bName });
      show('STALE result B', after.includes(bName.trim().slice(0, 30)) ? 'B row (ok)' : `NOT B: ${after}`);
      const sw = wide
        ? p.locator('main tbody tr').nth(2).locator('[role="switch"][aria-checked="true"]')
        : p.locator('main [role="switch"][aria-checked="true"]:visible').nth(2);
      if (await sw.count()) {
        const label = await sw.first().getAttribute('aria-label');
        await p.locator('body').focus().catch(() => {});
        await noFocusClick(sw.first());
        await dialog(p).waitFor();
        await wait(p, 500);
        show('STALE switch confirm', { top: await top(p), opener: label });
        await p.keyboard.press('Escape');
        await wait(p, 600);
        const f = await act(p);
        show('STALE focus after switch confirm closed', { top: await top(p), focus: f, opener: label });
        show('STALE result switch', f.includes(String(label).slice(0, 30)) ? 'the switch (ok)' : `NOT the switch: ${f}`);
      } else show('STALE switch', 'no active switch found');
    } finally {
      await p.context().close();
    }
  });
} finally {
  await browser.close();
}
