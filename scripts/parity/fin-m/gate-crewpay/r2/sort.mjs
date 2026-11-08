// Gate finance-crew-pay-names round 2: a wage of a line with a target sort (Sİ-012, f1k2, harvest, Golden) completed
// through the mock API (token captured in the page), then its Məsrəf row. The prototype books such a wage with
// `lines:[{kvId, amount, sort, rows}]` (P:15190), so the row reads «… : X ₼ · hədəf: Golden · qeyd: …» (finScopeStr P:8222).
// Usage: node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs scripts/parity/fin-m/gate-crewpay/r2/sort.mjs
import { chromium } from '@playwright/test';

const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  let token = null;
  p.on('request', (r) => {
    const h = r.headers().authorization;
    if (h?.startsWith('Bearer ')) token = h.slice(7);
  });
  await p.goto('http://localhost:5173/finance?tab=opex');
  await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  const res = await p.evaluate(async (token) => {
    const r = await fetch('http://localhost:3000/v1/work-entries/we-7/complete', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        farmId: 'f1',
        actualMilli: 1_000_000,
        harvest: [{ varietyId: 'var-f1-golden', quantityGram: 1_000_000 }],
        attendeeIds: [],
        wageStatus: 'PAYABLE',
        assignedById: 'emp-f1-1',
        lateReason: 'Gate yoxlaması',
        harvestDoneReason: 'Gate yoxlaması',
        phiReason: 'Gate yoxlaması',
        reEntryReason: 'Gate yoxlaması',
        agronomyReason: 'Gate yoxlaması',
        belowNormReason: 'Gate yoxlaması',
      }),
    });
    return { status: r.status, body: await r.json().catch(() => null) };
  }, token);
  show('complete', { status: res.status, wageDocNo: res.body?.wageDocNo, varietyIds: res.body?.varietyIds, err: res.status >= 300 ? res.body : undefined });
  await p.getByLabel('Məsrəflərdə axtar').fill('Sİ-012');
  await p.waitForTimeout(1300);
  show('Məsrəf row', (await p.locator('main').innerText()).split('\n').map((x) => x.trim()).filter((x) => /Sİ-012|· MS-0/.test(x)));
} finally {
  await browser.close();
}
