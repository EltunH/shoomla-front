// Group FX5 inventories (draft): prototype facts, live on the owner export, read only (nothing written).
// K: Kassa & Balanslar «Verəcək — kənar» / «Alacaq» row sub-lines («son ödəniş» P:2153 vs «son hərəkət» P:2123), Q646.
// M: the Əkmə kvartal panel season cards: every «Mənfəət» value and its colour (P:1179), Q385.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/fx5/fx5-proto.mjs > scripts/parity/fx5/out/fx5-proto.txt
import { LOGINS, openAs, show, wait, step, mainLines } from '../s3-au/au-lib.mjs';
import { protoNav, PLIST, PPANEL } from '../a3-pl/gate/h.mjs';
import { launch } from '../gates/bg5/lock.mjs';

const browser = await launch();
try {
  const p = await openAs(browser, 1280, LOGINS.sahib);

  await step('K Kassa sub-lines', async () => {
    await p.locator('.agri-nav', { hasText: 'Maliyyə' }).first().click({ timeout: 8000 }); await wait(p, 800);
    await p.locator('main').getByText('Kassa', { exact: true }).first().click({ timeout: 8000 }); await wait(p, 900);
    // One section open at a time (a second click may close the first): read each right after opening it.
    for (const head of [/^Verəcək — kənar/, /^Alacaq/]) {
      const btn = p.locator('main button, main [role=button], main div', { hasText: head }).first();
      show(`K head ${head}`, (await btn.innerText().catch(() => 'none')).replace(/\s+/g, ' '));
      await btn.click().catch(() => {}); await wait(p, 800);
      const lines = await mainLines(p, 500);
      show(`K ${head} son ödəniş lines`, lines.filter((l) => /son ödəniş/.test(l)).slice(0, 6));
      show(`K ${head} son hərəkət lines`, lines.filter((l) => /son hərəkət/.test(l)).slice(0, 6));
    }
  });

  await step('M season Mənfəət', async () => {
    await protoNav(p, 1280);
    const rows = p.locator(`${PLIST} .agri-row`);
    const n = Math.min(await rows.count(), 25);
    show('M rows', n);
    for (let i = 0; i < n; i += 1) {
      await rows.nth(i).click({ position: { x: 20, y: 10 } }).catch(() => {}); await wait(p, 500);
      // The season cards sit on the panel's «Tarixçə» tab (P:1170-1180).
      await p.locator(PPANEL).getByText('Tarixçə', { exact: true }).first().click().catch(() => {}); await wait(p, 500);
      const panelText = (await p.locator(PPANEL).innerText().catch(() => '')).replace(/\s+/g, ' ');
      if (i === 0) show('M panel 0', panelText.slice(0, 500));
      const cards = await p.locator(PPANEL).evaluate((panel) =>
        [...panel.querySelectorAll('span')].filter((s) => s.textContent.trim() === 'Mənfəət').map((s) => {
          const v = s.nextElementSibling;
          return v ? `${v.textContent.trim()} | ${getComputedStyle(v).color}` : 'no value';
        }),
      ).catch(() => []);
      if (cards.length) show(`M row ${i} ${(await rows.nth(i).innerText()).replace(/\s+/g, ' ').slice(0, 60)}`, cards);
    }
  });
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
