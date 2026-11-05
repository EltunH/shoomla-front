// A3-PLL gate: does the «Kvartallar» search text survive an orchard switch, «Bütün bağlar» and leaving the screen?
// Usage: node scripts/parity/a3-pl-list/gate/persist.mjs [proto|app]
import { chromium, openApp, openProto, protoFarm, protoNav } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const browser = await chromium.launch();
try {
  const page = side === 'proto' ? await openProto(browser) : await openApp(browser, '/plantings');
  if (side === 'proto') await protoNav(page, 1280);
  const box = () => page.getByPlaceholder('Axtar: kvartal, sort…');
  const farm = async (name) => {
    if (side === 'proto') return protoFarm(page, name);
    await page.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar/ }).first().click();
    await page.waitForTimeout(300);
    await page.getByText(name, { exact: true }).last().click();
    await page.waitForTimeout(1200);
  };
  await box().fill('golden');
  console.log('typed', JSON.stringify(await box().inputValue()));
  await farm(side === 'proto' ? 'Şamaxı Bağı' : 'Şamaxı Bağı');
  console.log('after orchard switch', JSON.stringify(await box().inputValue()));
  await farm('Bütün bağlar');
  console.log('after «Bütün bağlar»', JSON.stringify(await box().inputValue()));
  await farm('Quba Bağı');
  console.log('back on Quba Bağı', JSON.stringify(await box().inputValue()));
  await box().fill('golden');
  if (side === 'proto') {
    await protoNav(page, 1280, 'Bağlar & Torpaq');
    await protoNav(page, 1280);
  } else {
    await page.getByRole('link', { name: /Bağlar/ }).first().click();
    await page.waitForTimeout(800);
    await page.getByRole('link', { name: /Əkmələr/ }).first().click();
    await page.waitForTimeout(1200);
  }
  console.log('after leaving the screen and back', JSON.stringify(await box().inputValue()));
} finally {
  await browser.close();
}
