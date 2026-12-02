// Gate BG6 checker D: the write controls each role sees in Maliyyə on one farm (every tab, Kassa › Verəcək / Alacaq,
// the role banner, the nav link), against Finance Tabs Logic §4. Usage:
// node …/D/roles.mjs <width> [emails comma list] > <scratch>/D-roles-<width>.txt
import { launch } from '../lock.mjs';
import { closeAll, flush, go, open, show, state, step, switcher, TABS, text, wait } from './dlib.mjs';

const width = Number(process.argv[2] ?? 1280);
const emails = (process.argv[3] ?? 'sahib,muhasib,menecer,aqronom,operator,baxis,sezonbaxis').split(',');
const t0 = Date.now();
const browser = await launch();
try {
  for (const name of emails) {
    await step(name, async () => {
      const { context, page: p, log } = await open(browser, { email: `${name}@shoomla.az`, path: '/', width });
      const nav = await p.evaluate(() => [...document.querySelectorAll('a[href="/finance"]')].length);
      show(`${name} farm`, (await switcher(p).innerText().catch(() => '?')).replace(/\s+/g, ' '));
      show(`${name} finance links in DOM`, nav);
      await go(p, '/finance?tab=income');
      show(`${name} /finance url`, p.url().replace('http://localhost:5173', ''));
      if (!p.url().includes('/finance')) {
        show(`${name} main`, await text(p, 'main', 200));
        await context.close();
        return;
      }
      for (const tab of TABS) {
        await step(`${name} ${tab}`, async () => {
          await go(p, `/finance?tab=${tab}`);
          const s = await state(p);
          show(`${name} ${tab}`, { ...s, callouts: s?.callouts.filter((c) => /rolunuz|baxış|Bütün bağlar/i.test(c)) });
        });
      }
      for (const card of [/^Verəcək — kənar/, /^Alacaq — kənar/]) {
        await step(`${name} ${card.source}`, async () => {
          await go(p, '/finance?tab=cash');
          await p.locator('main button[aria-pressed]').filter({ hasText: card }).first().click();
          await wait(p, 1000);
          const s = await state(p);
          show(`${name} cash ${card.source.slice(1, 8)}`, s?.writes);
        });
      }
      // Lock chip: who gets the date / «Saxla».
      await step(`${name} lock`, async () => {
        await go(p, '/finance?tab=income');
        const chip = p.locator('main nav button.ms-auto').first();
        if (!(await chip.count())) return show(`${name} lock`, 'no chip');
        await chip.click();
        await wait(p, 800);
        show(`${name} lock dialog`, await p.evaluate(() => {
          const x = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).at(-1);
          return x ? { dates: x.querySelectorAll('input[type=date]:not([disabled])').length, buttons: [...x.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => `${b.innerText.trim()}${b.disabled ? '(d)' : ''}`).filter(Boolean) } : null;
        }));
        await closeAll(p);
      });
      flush(name, log);
      await context.close();
    });
  }
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
