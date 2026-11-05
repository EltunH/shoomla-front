// A3-PL list slice: the «Kvartallar» search edge set on both sides. Prints the row names left and the KPI line per input.
// Usage: node scripts/parity/a3-pl-list/search.mjs [proto|app] [farm]
import { chromium, openApp, openProto, protoFarm, protoNav, PLIST } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const farm = process.argv[3] ?? 'QA-SEZON';
const INPUTS = ['FUJI', '  fuji  ', 'əkmə', 'ƏKMƏ', 'alma', 'GALA', 'zzz', ''];

const browser = await chromium.launch();
try {
  let page;
  let list;
  if (side === 'proto') {
    page = await openProto(browser);
    await protoNav(page, 1280);
    if (farm !== 'Quba Bağı') await protoFarm(page, farm);
    list = page.locator(PLIST);
  } else {
    page = await openApp(browser, '/plantings');
    list = page.locator('main section, main [class*="flex-[1_1_440px]"]').first();
  }
  const box = page.getByPlaceholder('Axtar: kvartal, sort…');
  for (const input of INPUTS) {
    await box.fill(input);
    await page.waitForTimeout(400);
    const text = (await list.innerText()).replace(/\n+/g, ' | ');
    console.log(`${JSON.stringify(input)} -> ${text.slice(0, 220)}`);
  }
} finally {
  await browser.close();
}
