// A3-PLL gate round 2: states added for round 1 findings.
//   empty  - yeni@ on «Test Bağı» (G-11 / L-8 / L-23): KPI text and list text, at the given width.
//   reload - search text after a full reload (L-38: empty after a reload, prototype P:6957).
//   retry  - «Bütün bağlar» with every parcel-summary read failing (G-2 / L-42): list text with the errors, then
//            the failure cleared and each «Yenidən cəhd et» clicked in turn.
// Usage: node scripts/parity/a3-pl-list/gate/round2.mjs [empty|reload|retry] [width]
import { chromium, openApp } from '../../a3-pl/gate/h.mjs';

const what = process.argv[2] ?? 'empty';
const W = Number(process.argv[3] ?? 1280);
const flat = (s) => s.replace(/\n+/g, ' | ');
const browser = await chromium.launch();
try {
  if (what === 'empty') {
    const page = await openApp(browser, '/plantings', W, 900, 'yeni@shoomla.az');
    await page.waitForTimeout(1500);
    console.log('url', page.url());
    console.log('MAIN', flat(await page.locator('main').innerText()));
    const kpiCards = await page.locator('main [role="group"]').count();
    console.log('KPI cards', kpiCards);
  } else if (what === 'reload') {
    const page = await openApp(browser, '/plantings', W);
    const box = () => page.getByPlaceholder('Axtar: kvartal, sort…');
    await box().fill('golden');
    console.log('typed', JSON.stringify(await box().inputValue()));
    await page.reload();
    await page.waitForTimeout(2500);
    console.log('url after reload', page.url());
    console.log('after reload', JSON.stringify(await box().inputValue()));
  } else {
    const context = await browser.newContext({ viewport: { width: W, height: 900 } });
    await context.addInitScript(() => {
      const real = window.fetch.bind(window);
      window.__fail = null;
      window.fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input.url;
        if (window.__fail && url.includes(window.__fail)) {
          return Promise.resolve(new Response(JSON.stringify({ code: 'INTERNAL', message: 'boom' }), { status: 500, headers: { 'Content-Type': 'application/json' } }));
        }
        return real(input, init);
      };
    });
    const page = await context.newPage();
    await page.goto('http://localhost:5173/plantings');
    await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
    await page.getByLabel('Parol').fill('demo1234');
    await page.evaluate(() => { window.__fail = '/plantings/parcel-summary'; });
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForTimeout(2000);
    await page.getByRole('button', { name: /Quba Bağı/ }).first().click();
    await page.waitForTimeout(300);
    await page.getByText('Bütün bağlar', { exact: true }).last().click();
    await page.waitForTimeout(7000);
    const list = page.locator('main [class*="flex-[1_1_440px]"]').first();
    const retry = list.getByRole('button', { name: 'Yenidən cəhd et' });
    console.log('LIST failing', flat(await list.innerText()));
    console.log('retry buttons', await retry.count());
    await page.evaluate(() => { window.__fail = null; });
    let n = 0;
    while ((await retry.count()) > 0 && n < 4) {
      await retry.first().click();
      await page.waitForTimeout(1500);
      n += 1;
      console.log(`after retry ${n}: retry buttons`, await retry.count(), '|', flat(await list.innerText()));
    }
  }
} finally {
  await browser.close();
}
