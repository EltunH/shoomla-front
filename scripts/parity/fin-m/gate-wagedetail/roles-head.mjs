// Gate finance-wage-record-detail: page head for roles that found no row (prototype aqronom / baxis; app menecer / baxis).
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-wagedetail/roles-head.mjs
import { chromium, openFin, LOGINS } from '../../fin-a/lib.mjs';
import { openApp } from '../../a3-sz/gate-s1/lib.mjs';
const browser = await chromium.launch();
const head = async (p) => (await p.locator('main').first().innerText().catch(() => '')).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 25).join(' / ');
try {
  for (const who of ['aqronom', 'baxis']) {
    const p = await openFin(browser, 1280, { email: LOGINS[who], tab: 'Məsrəf' });
    console.log('proto', who, (await head(p)).slice(0, 700));
    await p.context().close();
  }
  for (const who of ['menecer', 'baxis']) {
    const p = await openApp(browser, 1280, `${who}@shoomla.az`, '/finance?tab=opex');
    console.log('app', who, p.url(), (await head(p)).slice(0, 700));
    await p.context().close();
  }
} finally {
  await browser.close();
}
