// M3 Tara tab per role (QA logins of the owner data): header actions, segment-side buttons, row buttons, banner.
// Map: wiki/prototype/Materials Tara Logic.md (§4-§5, Live checks).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/mat/tara-roles.mjs proto [width]
// Read-only: it logs in, opens Materiallar & Anbar › Tara and reads buttons; nothing is saved.
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

try {
  for (const email of ['qa-operator@qa.az', 'qa-baxis@qa.az']) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
    const p = await context.newPage();
    await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
    await p.locator('input').first().fill(email);
    await p.locator('input[type=password]').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForTimeout(1500);
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await p.waitForTimeout(700);
    show(`${email} buttons`, await p.locator('button').evaluateAll((a) => a.filter((b) => b.offsetParent).map((b) => b.innerText.trim() || b.title).filter((t) => t && t.length < 40)));
    show(`${email} banner`, await p.evaluate(() => [...document.querySelectorAll('span')].find((s) => s.offsetParent && /yalnız baxışdır/.test(s.innerText))?.innerText ?? null));
    show(`${email} view head`, await p.evaluate(() => { const v = [...document.querySelectorAll('.agri-view')].find((e) => e.offsetParent); return v ? v.innerText.split('\n').filter(Boolean).slice(0, 25) : null; }));
    await context.close();
  }
} finally {
  await browser.close();
}
