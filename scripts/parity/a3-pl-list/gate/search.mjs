// A3-PLL gate: the «Kvartallar» search edge set on both sides (Quba Bağı, or «Bütün bağlar» with arg 3 = all).
// Prints the rows left (name | varieties) and the KPI line per input.
// Usage: node scripts/parity/a3-pl-list/gate/search.mjs [proto|app] [quba|all]
import { chromium, openApp, openProto, protoFarm, protoNav, PLIST } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const scope = process.argv[3] ?? 'quba';
const INPUTS = ['FUJI', '  fuji  ', 'golden · fuji', 'golden fuji', 'alma', 'ALMA 1-ci', '1-ci kvartal alma', 'kvartal', 'əkmə yoxdur', '—', 'Quba', 'şaftalı', 'ŞAFTALI', 'zzz', ''];

const browser = await chromium.launch();
try {
  let page;
  if (side === 'proto') {
    page = await openProto(browser);
    await protoNav(page, 1280);
    if (scope === 'all') await protoFarm(page, 'Bütün bağlar');
  } else {
    page = await openApp(browser, '/plantings');
    if (scope === 'all') {
      await page.getByRole('button', { name: /Quba Bağı/ }).first().click();
      await page.waitForTimeout(300);
      await page.getByText('Bütün bağlar', { exact: true }).last().click();
      await page.waitForTimeout(1500);
    }
  }
  const list = side === 'proto' ? page.locator(PLIST) : page.locator('main [class*="flex-[1_1_440px]"]').first();
  const kpi = side === 'proto' ? page.locator('.agri-view > div:first-child') : page.locator('main .grid.grid-cols-3');
  const box = page.getByPlaceholder('Axtar: kvartal, sort…');
  for (const input of INPUTS) {
    await box.fill(input);
    await page.waitForTimeout(500);
    const rows = await list.evaluate((root) =>
      [...root.querySelectorAll('.agri-row, li')].map((r) => r.innerText.split('\n').slice(0, 2).join(' / ')),
    );
    const empty = (await list.innerText()).includes('Kvartal tapılmadı.');
    const k = (await kpi.innerText()).replace(/\n+/g, ' ');
    console.log(`${JSON.stringify(input)} -> ${rows.length} rows${empty ? ' + «Kvartal tapılmadı.»' : ''}: ${rows.join(' ; ').slice(0, 260)}`);
    console.log(`   KPI ${k}`);
  }
} finally {
  await browser.close();
}
