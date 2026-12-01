// BG1b round 1 fix G-12: «Bütün bağlar» on «Günəmuzd kateqoriyaları» names each row's orchard (column at 1280, card
// line at 390, the detail's «Bağ»); one orchard keeps its five columns. Usage: node …/workers-allfarms-fix.mjs [width]
import { dlg, launchLocked, pickFarm, show, start, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launchLocked();
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };

try {
  const p = await start(browser, '/registry/workers', width, 'sahib@shoomla.az');
  await step('one orchard', async () => {
    show(`Quba @${width} headers`, await p.locator('main table thead th').evaluateAll((ths) => ths.filter((th) => th.getClientRects().length).map((th) => th.innerText.trim())));
  });
  await step('all farms', async () => {
    await pickFarm(p, 'Bütün bağlar'); await wait(p, 1000);
    if (width >= 768) {
      show('all headers', await p.locator('main table thead th').evaluateAll((ths) => ths.map((th) => th.innerText.trim())));
      show('all rows', await p.locator('main table tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].slice(0, 3).map((td) => td.innerText.trim()).join(' | '))));
      await p.locator('main table tbody tr').filter({ hasText: 'Həmyəlidən gələnlər' }).nth(1).getByRole('button', { name: 'Həmyəlidən gələnlər' }).click();
    } else {
      show('all cards', await p.locator('main ul[aria-label] > li').evaluateAll((lis) => lis.map((li) => li.innerText.trim().replace(/\n+/g, ' | '))));
      await p.locator('main ul[aria-label] > li').filter({ hasText: 'Həmyəlidən gələnlər' }).nth(1).locator('button').first().click();
    }
    await wait(p, 600);
    show('detail of the second «Həmyəlidən gələnlər»', (await dlg(p).innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 8));
    show('no side scroll', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  });
} finally {
  await browser.close();
}
