// Usage: node scripts/parity/gates/agv/oc/dash-app.mjs [width] - dashboard chart (OC-4 ticks, OC-5 money hidden) per role.
import { openApp, save, withBrowser } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width < 500 ? 844 : 900;
const log = [];
await withBrowser(async (browser) => {
  for (const email of ['sahib@shoomla.az', 'operator@shoomla.az', 'baxis@shoomla.az', 'aqronom@shoomla.az', 'muhasib@shoomla.az', 'menecer@shoomla.az', 'yeni@shoomla.az']) {
    const reqs = [];
    const page = await openApp(browser, '/', width, height, email).catch((e) => (log.push({ email, login: String(e).slice(0, 200) }), null));
    if (!page) continue;
    page.on('response', (r) => {
      if (r.url().includes('monthly-chart')) reqs.push(r.status());
    });
    await page.reload();
    await page.waitForTimeout(2500);
    const chart = page.getByTestId('dashboard-chart');
    const entry = { email, url: page.url(), chartCount: await chart.count(), chartReq: reqs };
    if (entry.chartCount) {
      entry.text = (await chart.innerText()).slice(0, 300);
      entry.ticks = await chart.locator('[data-tick]').allInnerTexts();
      entry.title = await chart.locator('h2').first().evaluate((el) => {
        const s = getComputedStyle(el);
        return { text: el.textContent, fontSize: s.fontSize, fontWeight: s.fontWeight };
      }).catch(() => null);
      const r = await chart.evaluate((el) => el.getBoundingClientRect().toJSON());
      entry.box = { w: Math.round(r.width), h: Math.round(r.height) };
    }
    log.push(entry);
    await page.context().close();
  }
});
save(`dash-app-${width}.json`, log);
console.log(JSON.stringify(log, null, 1).slice(0, 8000));
