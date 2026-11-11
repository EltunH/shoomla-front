// Gate S3 B11b: the balance block and its two modals per prototype role (owner data logins): rows, deposit text,
// «Qaytar» in the location detail, the «harada nə qədər» rows.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-balance-proto-roles.mjs [width]
import { readFileSync } from 'node:fs';
import { chromium, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const data = JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
const cardText = (p) => p.evaluate(() => [...document.querySelectorAll('div.agri-modal-card')].at(-1)?.innerText.split('\n').map((t) => t.trim()).filter(Boolean) ?? null);

try {
  for (const email of ['sahib@agroshefa.az', 'kamran@agroshefa.az', 'test@agroshefa.az', 'aqronom@agroshefa.az', 'qa-baxis@qa.az', 'qa-operator@qa.az', 'qa-muhasib@qa.az']) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript((seed) => { if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return; for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1'); }, seed);
    const p = await context.newPage();
    await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
    await p.locator('input').first().fill(email);
    await p.locator('input[type=password]').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForTimeout(1500);
    const nav = await p.locator('.agri-nav', { hasText: 'Materiallar & Anbar' }).count();
    if (!nav) { show(`${email}`, 'no Materiallar nav'); await context.close(); continue; }
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await p.waitForTimeout(700);
    const rows = await p.evaluate(() => [...document.querySelectorAll('div[title="Klik — ətraflı"]')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\n+/g, ' | ')));
    show(`${email} farm + rows`, { farm: await p.evaluate(() => [...document.querySelectorAll('button span')].find((s) => s.offsetParent && /Bağı|QA-|Test|Bütün bağlar/.test(s.innerText))?.innerText), rows });
    const party = p.locator('div[title="Klik — ətraflı"]').filter({ hasText: 'tərəf' }).first();
    if (await party.count()) {
      await party.click();
      await p.waitForTimeout(400);
      show(`${email} detail`, await cardText(p));
      await p.locator('div.agri-modal-card button', { hasText: /^Bağla$/ }).last().click();
    }
    await context.close();
  }
} finally {
  await browser.close();
}
