// A3-PLL gate: KPI text and the whole «Kvartallar» card text (group titles included) per farm, both sides.
// Usage: node scripts/parity/a3-pl-list/gate/lists.mjs [proto|app] [width] [farm,farm,...]
import { chromium, openApp, openProto, protoFarm, protoNav, PLIST } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const W = Number(process.argv[3] ?? 1280);
const farms = (process.argv[4] ?? (side === 'app' ? 'Quba Bağı,Şamaxı Bağı,Bütün bağlar' : 'Quba Bağı,Şamaxı Bağı,Bütün bağlar')).split(',');

export async function appFarm(page, name) {
  await page.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
  await page.waitForTimeout(300);
  await page.getByText(name, { exact: true }).last().click();
  await page.waitForTimeout(1200);
}

const browser = await chromium.launch();
try {
  for (const farm of farms) {
    let page;
    let kpi;
    let list;
    if (side === 'proto') {
      page = await openProto(browser, W);
      await protoNav(page, W);
      if (farm !== 'Quba Bağı') await protoFarm(page, farm);
      kpi = page.locator('.agri-view > div:first-child > div');
      list = page.locator(PLIST);
    } else {
      page = await openApp(browser, '/plantings', W);
      if (farm !== 'Quba Bağı') await appFarm(page, farm);
      await page.waitForTimeout(800);
      kpi = page.locator('main .grid.grid-cols-3 > *');
      list = page.locator('main [class*="flex-[1_1_440px]"]').first();
    }
    const kpis = await kpi.evaluateAll((els) => els.map((e) => e.innerText.replace(/\n+/g, ' | ')));
    console.log(`\n== ${side} ${farm} ${W}\nKPI ${JSON.stringify(kpis)}`);
    const heads = await list.evaluate((root) =>
      [...root.querySelectorAll('div[style*="letter-spacing"], h3')].map((e) => e.innerText.trim()),
    );
    console.log('GROUPS', JSON.stringify(heads));
    console.log('TEXT', (await list.innerText()).replace(/\n+/g, ' | '));
    await page.context().close();
  }
} finally {
  await browser.close();
}
