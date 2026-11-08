// Gate finance-maya-whole-manat round 2: the Maya attention list amounts on both sides (P:12191-12194, P:16905-16906;
// app MayaAttention.tsx). Opens the list and every «Ətraflı», prints each item's visible text with code-point marks
// ([nb] U+00A0, [minus] U+2212).
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/fin-m/gate-mayamanat/r2/attention.mjs <proto|app> [width] [variant]
//   proto: base | young (userKvMature f1k3 = 2030: Alma 3-cü kvartal becomes a young kvartal)
//   app:   base | edge (overview answer swapped in the page: young cost 131 150 qəpik with kvartals at 50 and 131 100,
//          noHarvest amount 49 950)
import { chromium, show, openProto } from '../../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const variant = process.argv[4] ?? 'base';

const browser = await chromium.launch();
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width, {
      noNav: true,
      mutate: (u) => { if (variant === 'young') u.userKvMature = { ...(u.userKvMature || {}), f1k3: '2030' }; },
    });
    p.on('dialog', (d) => d.dismiss());
    await protoNav(p, width, 'Maliyyə');
    await p.getByText('Maya', { exact: true }).last().click();
  } else {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript((variant) => {
      if (variant !== 'edge') return;
      const real = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const res = await real(input, init);
        const url = typeof input === 'string' ? input : input.url;
        if (!/\/finance\/maya\/overview/.test(url) || !res.ok) return res;
        const body = await res.clone().json();
        const at = body.data.attention;
        at.young = { cost: 131150, parcels: [{ name: 'Alma bağı · Kvartal 9', cost: 50, productiveYear: 2030, harvestGram: 0 }, { name: 'Alma bağı · Kvartal 8', cost: 131100, productiveYear: 2029, harvestGram: 0 }] };
        if (at.noHarvest) at.noHarvest.amount = 49950;
        return new Response(JSON.stringify(body), { status: res.status, headers: res.headers });
      };
    }, variant);
    p = await context.newPage();
    p.on('console', (m) => { if (m.type() === 'error') console.log('console error:', m.text()); });
    await p.goto('http://localhost:5173/finance?tab=cost-price');
    await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
  }
  await p.waitForTimeout(1500);
  const head = p.getByText(/Maya hesabında diqqət/).first();
  if (await head.count()) { await head.click(); await p.waitForTimeout(400); }
  for (let i = 0; i < 4; i++) {
    const more = p.getByText(/^Ətraflı/).first();
    if (!(await more.count())) break;
    await more.click();
    await p.waitForTimeout(300);
  }
  show('items', await p.evaluate(() => {
    const mark = (s) => s.replace(/ /g, '[nb]').replace(/−/g, '[minus]');
    const leaves = [...document.querySelectorAll('div, span, p, button')].filter((e) => e.offsetParent && /(Cavan kvartallar|Yığımsız kvartallar)/.test(e.textContent) && ![...e.children].some((c) => /(Cavan kvartallar|Yığımsız kvartallar)/.test(c.textContent)));
    return leaves.map((e) => mark(e.textContent.trim().replace(/[ \t\n]+/g, ' ')));
  }));
} finally {
  await browser.close();
}
