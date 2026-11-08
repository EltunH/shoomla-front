// Gate finance-wage-record-detail: the view-only roles' row controls and the wage record detail they open
// (prototype QA-SEZON «Baxış» on MS-104; app menecer@ / baxis@ on MS-021).
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-wagedetail/roles-view.mjs
import { chromium, openFin, LOGINS } from '../../fin-a/lib.mjs';
import { openApp } from '../../a3-sz/gate-s1/lib.mjs';
import { readDetail } from './read.mjs';
const browser = await chromium.launch();
const brief = (d) => JSON.stringify({ lines: d?.lines, edit: d?.edit?.input, noEdit: d?.noEdit?.t, labour: d?.labour?.lines.map((x) => x.t) });
try {
  const p = await openFin(browser, 1280, { email: LOGINS.baxis, tab: 'Məsrəf' });
  console.log('proto baxis rows', JSON.stringify(await p.locator('main tr').evaluateAll((r) => r.slice(0, 8).map((x) => x.innerText.replace(/s+/g, ' ').slice(0, 60)))));
  const row = p.locator('main tr', { hasText: /QA-S Yığımçılar|QA-S Budamaçılar/ }).first();
  console.log('proto baxis row', await row.count(), JSON.stringify(await row.locator('button').evaluateAll((b) => b.map((x) => x.title || x.innerText.trim()))));
  if (await row.count()) {
    const eye = row.locator('button[title="Ətraflı bax"]');
    if (await eye.count()) await eye.first().click(); else await row.click();
    await p.waitForTimeout(600);
    console.log('proto baxis wage', brief(await readDetail(p)));
  }
  await p.context().close();
  for (const who of ['menecer', 'baxis']) {
    const q = await openApp(browser, 1280, `${who}@shoomla.az`, '/finance?tab=opex');
    await q.waitForTimeout(1500);
    console.log('app', who, 'rows', JSON.stringify(await q.locator('main tr').evaluateAll((r) => r.slice(0, 8).map((x) => x.innerText.replace(/s+/g, ' ').slice(0, 60)))));
    const r = q.locator('main tr', { hasText: 'MS-029' }).first();
    console.log('app', who, 'row', await r.count(), JSON.stringify(await r.locator('button').evaluateAll((b) => b.map((x) => x.getAttribute('aria-label') || x.innerText.trim()))));
    if (await r.count()) {
      const btn = r.getByRole('button', { name: /ətraflı bax/ });
      if (await btn.count()) await btn.first().click(); else await r.click();
      await q.waitForTimeout(900);
      console.log('app', who, 'MS-029', brief(await readDetail(q)));
    }
    await q.context().close();
  }
} finally {
  await browser.close();
}
