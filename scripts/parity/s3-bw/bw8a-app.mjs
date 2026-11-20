// Group BW slice BW8a (docs/inventory/drafts/bw8-codegen.md C-7 .. C-15): the mock contract guard and farmId=all on
// screens. Opens every module (and the Maliyyə sub-tabs) as teskilat@ under «Bütün bağlar» and on one farm, and as
// sahib@ / baxis@; prints every 4xx / 5xx answer of /v1 and every console error. A 422 VALIDATION here is a request the
// drift list does not cover. Dev server: npx vite (5173).
// Usage: node scripts/parity/s3-bw/bw8a-app.mjs [width] > scripts/parity/s3-bw/out/bw8a-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const MODULES = ['/', '/orchards', '/plantings', '/field-work', '/materials', '/finance', '/registry', '/alerts', '/audit'];
const FIN = ['income', 'opex', 'cash', 'cost-price', 'capex', 'shipments', 'storage-lots', 'write-offs'];
const paths = [...MODULES, ...FIN.map((tab) => `/finance/${tab}`), '/registry/customers', '/registry/employees'];

async function run(email, selection) {
  const page = await openApp(browser, '/', width, 900, email);
  const bad = [];
  let v1 = 0;
  let all = 0;
  page.on('request', (r) => {
    if (!r.url().includes('/v1/')) return;
    v1 += 1;
    if (r.url().includes('farmId=all')) all += 1;
  });
  page.on('response', async (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400) {
      let body = '';
      try {
        body = (await r.text()).slice(0, 200);
      } catch {}
      bad.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')} ${body}`);
    }
  });
  page.on('console', (m) => {
    if (m.type() === 'error') bad.push(`console: ${m.text().slice(0, 200)}`);
  });
  if (selection) {
    await page.evaluate(
      (s) => localStorage.setItem('shoomla.farm-scope', JSON.stringify({ state: { selection: s }, version: 1 })),
      selection,
    );
  }
  for (const path of paths) {
    await page.goto(`http://localhost:5173${path}`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(400);
  }
  console.log(`${email} ${selection ?? '(default)'}: ${v1} /v1 requests, ${all} with farmId=all, ${bad.length} problem(s)`);
  for (const line of bad) console.log(`  ${line}`);
  await page.context().close();
}

await run('teskilat@shoomla.az', 'all');
await run('teskilat@shoomla.az', null);
await run('sahib@shoomla.az', null);
await run('baxis@shoomla.az', null);
await run('bos@shoomla.az', 'all');
await browser.close();
