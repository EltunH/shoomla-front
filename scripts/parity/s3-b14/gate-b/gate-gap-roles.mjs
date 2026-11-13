// Gate S3 B14b round 1: (1) the gap from the kvartal detail breadcrumb to the first card under it with the finder
// panel open, prototype and app; (2) Operator: no «Bağlar & Torpaq» on either side (qa-operator@qa.az / operator@).
// Usage: SHOOMLA_OWNER_DATA=<file> node gate-gap-roles.mjs [width]
import { readFileSync } from 'node:fs';
import { chromium, openApp, protoNav } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';
import { PROTO_URL } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

async function protoAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  if (email) { await p.locator('input').first().fill(email); await p.locator('input[type=password]').fill('demo1234'); }
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  return p;
}

try {
  // (1) prototype
  let p = await protoAs('');
  await protoNav(p, width, 'Bağlar & Torpaq');
  await p.locator('header button').nth(1).click(); await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText('Quba Bağı', { exact: true }).first().click(); await p.waitForTimeout(900);
  await p.locator('main button').filter({ hasText: /^Filtr/ }).first().click(); await p.waitForTimeout(400);
  await p.locator('main button').filter({ hasText: /^Fuji$/ }).first().click(); await p.waitForTimeout(400);
  await p.locator('main').getByText('Alma bağı · 1-ci kvartal', { exact: true }).first().click(); await p.waitForTimeout(900);
  show('proto crumb and next block', await p.evaluate(() => {
    const sep = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === '›');
    const row = sep.parentElement; const r = row.getBoundingClientRect();
    let next = row.nextElementSibling; while (next && !next.offsetParent) next = next.nextElementSibling;
    const n = next.getBoundingClientRect();
    return `crumb y ${Math.round(r.y)} h ${Math.round(r.height)} mb ${getComputedStyle(row).marginBottom}; next ${next.tagName} y ${Math.round(n.y)} mt ${getComputedStyle(next).marginTop}; gap ${Math.round(n.y - r.bottom)}`;
  }));
  await p.context().close();
  p = await protoAs('qa-operator@qa.az');
  show('proto qa-operator nav has «Bağlar & Torpaq»', await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).count());
  await p.context().close();

  // (1) app
  p = await openApp(browser, '/orchards', width, 900, 'sahib@shoomla.az');
  await p.waitForTimeout(1500);
  await p.locator('header button[aria-label*=":"]').first().click(); await p.waitForTimeout(500);
  await p.locator('[role=menuitemradio]').filter({ hasText: 'Quba' }).first().click(); await p.waitForTimeout(1500);
  await p.locator('main button:visible').filter({ hasText: /^Filtr/ }).first().click(); await p.waitForTimeout(600);
  await p.locator('#land-sort-finder button[aria-pressed]').filter({ hasText: /^Fuji$/ }).click(); await p.waitForTimeout(600);
  await p.locator('#land-sort-finder ul > li > *').filter({ hasText: 'Alma bağı · 1-ci kvartal' }).first().click(); await p.waitForTimeout(1500);
  show('app crumb and next block', await p.evaluate(() => {
    const row = document.querySelector('main nav[aria-label]'); const r = row.getBoundingClientRect();
    const next = row.nextElementSibling; const n = next.getBoundingClientRect();
    return `crumb y ${Math.round(r.y)} h ${Math.round(r.height)} mb ${getComputedStyle(row).marginBottom}; next ${next.tagName} y ${Math.round(n.y)}; gap ${Math.round(n.y - r.bottom)}`;
  }));
  await p.context().close();
  p = await openApp(browser, '/orchards', width, 900, 'operator@shoomla.az');
  await p.waitForTimeout(1500);
  show('app operator@ path after /orchards', new URL(p.url()).pathname);
  show('app operator@ links to /orchards', await p.locator('a[href="/orchards"]').count());
  await p.context().close();
} finally {
  await browser.close();
}
