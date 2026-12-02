// Gate BG6 checker A: FC5 N-7 / B-16 probe: the empty-result text of Məsrəf / Sərmayə / Gəlir after a search that
// matches nothing (owner Q378 a: «Bu filtrə uyğun qeyd yoxdur» on the three tables). Prints the search inputs, the row
// count and every «yoxdur» line of the page before and after.
// Usage: node scripts/parity/gates/bg6/A/fc5-empty.mjs [width] > <scratch>/A-fc5-empty-<width>.txt
import { flush, go, open, show, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
try {
  const { page: p, log } = await open(browser, { email: 'sahib@shoomla.az', path: '/finance?tab=opex', width });
  await wait(p, 1200);
  for (const tab of ['opex', 'capex', 'income']) {
    await go(p, `/finance?tab=${tab}`);
    await wait(p, 800);
    const inputs = await p.locator('input').evaluateAll((i) => i.filter((x) => x.offsetParent).map((x) => x.placeholder || x.type));
    show(`${tab} inputs`, inputs);
    const q = p.locator('main input[placeholder^="axtar"]').first();
    show(`${tab} rows before`, await p.locator('main tbody tr').count());
    await q.click();
    await q.pressSequentially('zzzzqq', { delay: 40 });
    await wait(p, 2500);
    show(`${tab} input value`, await q.inputValue());
    show(`${tab} rows after`, await p.locator('main tbody tr').count());
    show(`${tab} url`, p.url());
    const lines = (await p.locator('body').innerText()).split('\n').map((x) => x.trim()).filter((x) => /yoxdur|uyğun/.test(x));
    show(`${tab} «yoxdur» lines`, lines.slice(0, 5));
    const empty = p.getByText('Bu filtrə uyğun qeyd yoxdur');
    show(`${tab} empty text`, (await empty.count()) ? await empty.first().evaluate((e) => `${getComputedStyle(e).fontSize} ${getComputedStyle(e).color} visible=${!!e.offsetParent}`) : null);
  }
  flush('empty', log);
} finally {
  await browser.close();
}
