// AR-03 extra probe: in «Bütün bağlar» the search box, a search, the status column and an inactive party's row.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/registry-parties-g/proto-allfarms-search.mjs [width]
import { chromium, openProto } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const log = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  const p = await openProto(browser, width);
  if (width < 820) {
    await p.locator('button:visible').first().click();
    await p.locator('.agri-nav', { hasText: 'Reyestr' }).waitFor();
  }
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
  const sub = p.locator('aside div', { hasText: /^Müştərilər$/ }).last();
  await sub.waitFor();
  await sub.dispatchEvent('click');
  if (width < 820) await p.mouse.click(380, 600).catch(() => {});
  await p.locator('button').filter({ hasText: /Quba Bağı/ }).first().click();
  await p.getByText('Bütün bağlar', { exact: true }).last().click();
  await p.locator('main', { hasText: 'yalnız baxış' }).first().waitFor();
  const inputs = await p.evaluate(() =>
    [...document.querySelectorAll('main input')]
      .filter((i) => i.offsetParent)
      .map((i) => {
        const r = i.getBoundingClientRect();
        return `${i.type}|ph=${i.placeholder}|${Math.round(r.width)}x${Math.round(r.height)}`;
      }),
  );
  log('inputs', inputs);
  const banner = await p.evaluate(() => {
    const el = [...document.querySelectorAll('main div')].find(
      (d) => d.innerText.startsWith('Bütün bağlar — yalnız baxış') && d.children.length <= 3,
    );
    if (!el) return null;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { text: el.innerText, bg: s.backgroundColor, color: s.color, border: s.borderTopColor, box: `${Math.round(r.width)}x${Math.round(r.height)}` };
  });
  log('banner', banner);
  const search = p.locator('main input').first();
  if (await search.isVisible().catch(() => false)) {
    await search.fill('test');
    await p.waitForFunction(() => document.querySelectorAll('main table tbody tr, main [style*="cursor: pointer"]').length >= 0);
    log(
      'search «test» rows',
      await p.evaluate(() =>
        [...document.querySelectorAll('main table tbody tr')].map((r) => r.cells[0]?.innerText.trim()),
      ),
    );
    log('search head', await p.evaluate(() => document.querySelector('main').innerText.split('\n').slice(0, 3)));
    await search.fill('');
  }
} catch (error) {
  console.error('FAILED', error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
