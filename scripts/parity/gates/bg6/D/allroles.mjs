// Gate BG6 checker D: Mühasib, Menecer and Baxış in Maliyyə on Quba, then under «Bütün bağlar» (BW7 A-18 .. A-20):
// write controls, × count and the notice per tab and per Kassa section. Usage:
// node …/D/allroles.mjs <width> [emails] > <scratch>/D-allroles-<width>.txt
import { launch } from '../lock.mjs';
import { flush, go, open, pickFarm, show, state, step, TABS, wait } from './dlib.mjs';

const width = Number(process.argv[2] ?? 1280);
const emails = (process.argv[3] ?? 'muhasib,menecer,baxis').split(',');
const t0 = Date.now();
const browser = await launch();
const brief = (s) => s && `${JSON.stringify(s.writes)} x${s.dangerX} notice:${s.callouts.some((c) => /^Bütün bağlar seçilib/.test(c)) ? 'yes' : 'no'} roleBanner:${s.callouts.some((c) => /rolunuz yalnız baxış/i.test(c)) ? 'yes' : 'no'} overflow:${s.overflow}`;
try {
  for (const name of emails) {
    await step(name, async () => {
      const { context, page: p, log } = await open(browser, { email: `${name}@shoomla.az`, path: '/finance', width });
      for (const scope of ['one', 'all']) {
        if (scope === 'all') await pickFarm(p, 'Bütün bağlar');
        for (const tab of TABS) {
          await step(`${name} ${scope} ${tab}`, async () => {
            await go(p, `/finance?tab=${tab}`);
            show(`${name} ${scope} ${tab}`, brief(await state(p)));
          });
        }
        for (const card of [/^Verəcək — kənar/, /^Alacaq — kənar/]) {
          await step(`${name} ${scope} ${card.source}`, async () => {
            await go(p, '/finance?tab=cash');
            await p.locator('main button[aria-pressed]').filter({ hasText: card }).first().click();
            await wait(p, 900);
            show(`${name} ${scope} cash ${card.source.slice(1, 8)}`, brief(await state(p)));
          });
        }
      }
      flush(name, log);
      await context.close();
    });
  }
} finally {
  await browser.close();
  show('script seconds', Math.round((Date.now() - t0) / 1000));
}
