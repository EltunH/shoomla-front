// Gate S3 B14b round 1: prototype hit box styles at rest and on hover (the box itself, read from the panel structure),
// to compare with the app hit link (finder-app-b.mjs 1a). Read-only.
// Usage: SHOOMLA_OWNER_DATA=<file> node gate-proto-hover.mjs [width]
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';
import { PROTO_URL } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
  const p = await context.newPage();
  await p.goto(PROTO_URL);
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  await protoNav(p, width, 'Bağlar & Torpaq');
  await p.locator('header button').nth(1).click(); await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText('Quba Bağı', { exact: true }).first().click(); await p.waitForTimeout(900);
  await p.locator('main button').filter({ hasText: /^Filtr/ }).first().click(); await p.waitForTimeout(400);
  await p.locator('main button').filter({ hasText: /^Fuji$/ }).first().click(); await p.waitForTimeout(400);
  const read = () => p.evaluate(() => {
    const t = [...document.querySelectorAll('main span')].find((e) => e.offsetParent && e.innerText.trim() === 'Sort tapıcı');
    const h = [...t.parentElement.parentElement.children[2].children].find((x) => x.children.length === 2);
    const c = getComputedStyle(h); const r = h.getBoundingClientRect();
    const k = [...h.children].map((s) => { const sc = getComputedStyle(s); return `${sc.fontSize}/${sc.fontWeight} ${sc.color}`; }).join(' ;; ');
    return { box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`, bg: c.backgroundColor, bd: c.borderTopColor, r: c.borderTopLeftRadius, pad: c.padding, filter: c.filter, cursor: c.cursor, cls: h.className, kids: k };
  });
  console.log('rest:', JSON.stringify(await read()));
  const b = JSON.parse(JSON.stringify(await read())).box.split(' ')[0].split(',').map(Number);
  await p.mouse.move(b[0] + 60, b[1] + 15); await p.waitForTimeout(300);
  console.log('hover:', JSON.stringify(await read()));
  await context.close();
} finally {
  await browser.close();
}
