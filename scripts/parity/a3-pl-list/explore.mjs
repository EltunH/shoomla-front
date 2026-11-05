// A3-PL list slice: read the prototype's Əkmələr KPI cards and «Kvartallar» rows per farm (owner data), and the app's.
// Usage: node scripts/parity/a3-pl-list/explore.mjs [proto|app] [width]
import { chromium, openApp, openProto, protoFarm, protoNav, PLIST } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const W = Number(process.argv[3] ?? 1280);
const KPI = '.agri-view > div:first-child > div';

async function rows(page, list) {
  return page.locator(`${list} .agri-row, ${list} li`).evaluateAll((els) =>
    els.map((e) => {
      const spans = [...e.querySelectorAll('span')].filter((s) => s.offsetParent);
      const chip = spans.find((s) => /məhsuldar|cavan|^—$/.test(s.innerText.trim()));
      const c = chip ? getComputedStyle(chip) : null;
      return [
        e.innerText.replace(/\n+/g, ' | '),
        chip ? `chip ${c.color} ${c.backgroundColor} ${c.fontSize} ${c.fontWeight}` : 'no chip',
      ].join(' || ');
    }),
  );
}

const browser = await chromium.launch();
try {
  if (side === 'proto') {
    const farms = process.argv[4]?.split(',') ?? [
      'Quba Bağı',
      'QA-SEZON',
      'QA-Bağ',
      'Şamaxı Bağı',
      'Bütün bağlar',
    ];
    for (const farm of farms) {
      const p = await openProto(browser, W);
      await protoNav(p, W);
      if (farm !== 'Quba Bağı') await protoFarm(p, farm);
      const kpis = await p.locator(KPI).evaluateAll((els) => els.map((e) => e.innerText.replace(/\n+/g, ' | ')));
      console.log(`\n== ${farm}\nKPI ${JSON.stringify(kpis)}`);
      console.log('LIST', (await p.locator(PLIST).innerText()).replace(/\n+/g, ' | ').slice(0, 160));
      for (const line of await rows(p, PLIST)) console.log('ROW', line);
      await p.context().close();
    }
  } else {
    for (const path of ['/plantings']) {
      const page = await openApp(browser, path, W);
      await page.waitForTimeout(800);
      const kpis = await page
        .locator('main .grid.grid-cols-3 > *')
        .evaluateAll((els) => els.map((e) => e.innerText.replace(/\n+/g, ' | ')));
      console.log(`\n== app ${path}\nKPI ${JSON.stringify(kpis)}`);
      for (const line of await rows(page, 'main')) console.log('ROW', line);
      await page.context().close();
    }
  }
} finally {
  await browser.close();
}
