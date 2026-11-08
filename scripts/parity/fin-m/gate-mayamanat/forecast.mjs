// Gate finance-maya-whole-manat, forecast money cells (context, P:12222-12225 `fmt(revN)`, «marja {+}{fmt}»): «Proqnoz»
// on, the first kvartal row gets ton / price drafts, the three forecast cells are read raw (NBSP «·», U+2212 «MINUS»).
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/fin-m/gate-mayamanat/forecast.mjs <proto|app> [width]
import { chromium, show, openProto } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const CASES = [['2,5', '0,123'], ['1234,5', '1'], ['2,5', '0,6'], ['0,001', '0,1']];
const browser = await chromium.launch();
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width, { noNav: true });
    p.on('dialog', (d) => d.dismiss());
    await protoNav(p, width, 'Maliyyə');
    await p.getByText('Maya', { exact: true }).last().click();
    await p.waitForTimeout(1200);
    await p.getByText(/^Proqnoz/).first().click();
  } else {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    p = await context.newPage();
    await p.goto('http://localhost:5173/finance?tab=cost-price');
    await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await p.getByLabel('Parol').fill('demo1234');
    await p.getByRole('button', { name: 'Daxil ol' }).click();
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(1500);
    await p.getByRole('button', { name: /^Proqnoz/ }).first().click();
  }
  await p.waitForTimeout(700);
  const inputs = p.locator('input[inputmode="decimal"]');
  for (const [ton, price] of CASES) {
    await inputs.nth(0).fill(ton);
    await inputs.nth(0).blur();
    await inputs.nth(1).fill(price);
    await inputs.nth(1).blur();
    await p.waitForTimeout(side === 'app' ? 1200 : 500);
    const cells = await inputs.nth(0).evaluate((inp) => {
      let row = inp;
      while (row && getComputedStyle(row).display !== 'grid') row = row.parentElement;
      const kids = [...row.children].filter((c) => c.tagName !== 'BUTTON' || c.innerText.trim());
      const i = kids.findIndex((c) => c.contains(inp));
      return { cost: kids[i - 2]?.textContent.replace(/ /g, '·'), fc: kids.slice(i + 1, i + 3).map((c) => c.textContent.replace(/ /g, '·').replace(/−/g, 'MINUS')) };
    });
    show(`${ton} t × ${price}`, cells);
  }
} finally {
  await browser.close();
}
