// A3-PLL gate: clicking a row outside its name (varieties line, area column, chip, yield) opens the panel; cursor there.
// Also: the first row's background with the mouse away (no hover). Usage: node .../gate/hit.mjs [proto|app] [width]
import { chromium, openApp, openProto, protoNav, PLIST, PPANEL } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const W = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
try {
  for (const part of [1, 2, 3, 4]) {
    const page = side === 'proto' ? await openProto(browser, W) : await openApp(browser, '/plantings', W);
    if (side === 'proto') await protoNav(page, W);
    await page.waitForTimeout(800);
    const row = side === 'proto' ? page.locator(`${PLIST} .agri-row`).first() : page.locator('main li').first();
    await page.mouse.move(0, 0);
    await page.waitForTimeout(150);
    const bg = await row.evaluate((e) => getComputedStyle(e).backgroundColor);
    // part 1: varieties line, 2: area column, 3: chip, 4: yield
    const target = await row.evaluate((e, part) => {
      const cells = [...e.children];
      const el = part === 1 ? cells[0].children[1] : cells[part - 1];
      const r = el.getBoundingClientRect();
      const x = r.x + r.width / 2;
      const y = r.y + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      return { x, y, label: el.innerText.replace(/\n/g, ' / '), hitTag: hit.tagName, cursor: getComputedStyle(hit).cursor };
    }, part);
    await page.mouse.click(target.x, target.y);
    await page.waitForTimeout(600);
    const open =
      side === 'proto'
        ? await page.locator(PPANEL).count()
        : await page.locator('main section[aria-label*="·"]').filter({ has: page.locator('[role="tablist"], button[title], h2') }).count();
    console.log(side, W, 'part', part, JSON.stringify(target), 'row bg (mouse away)', bg, '-> panel', open, 'url', page.url().replace(/^.*\/plantings/, ''));
    await page.context().close();
  }
} finally {
  await browser.close();
}
