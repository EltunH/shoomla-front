// Gate BG6 checker A: FC1 D-16 / B-21 with teskilat@ (Owner, «Bütün bağlar» over Sezon Bağı + Böyük Bağ): the record
// detail has no «TARİXİ DÜZƏLT» box; the same records with one farm picked show it.
// Usage: node scripts/parity/gates/bg6/A/fc1-app-teskilat.mjs > <scratch>/A-fc1-app-teskilat-1280.txt
import { dialog, flush, go, open, pickFarm, show, switcher, wait } from '../lib.mjs';
import { launch } from '../lock.mjs';
import { dateBoxStyles } from './h.mjs';

const brief = (b) => (b.box ? { box: b.box, input: b.input?.match(/value=\S+ disabled=\S+/)?.[0] } : { box: null, noEdit: b.noEdit?.text?.slice(0, 40) ?? null });
const browser = await launch();
try {
  const { page: p, log } = await open(browser, { email: 'teskilat@shoomla.az', path: '/finance?tab=opex' });
  await wait(p, 1500);
  await go(p, '/finance?tab=opex');
  await wait(p, 1500);
  show('url', p.url());
  show('switcher', await switcher(p).innerText().catch((e) => String(e).slice(0, 80)));
  show('body', (await p.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 600));
  show('inputs', await p.locator('input').evaluateAll((i) => i.map((x) => x.placeholder || x.type)));
  const opens = p.getByRole('button', { name: /^MS-\d+ — ətraflı bax/ });
  show('detail openers', await opens.count());
  if (await opens.count()) {
    const name = await opens.first().getAttribute('aria-label');
    await opens.first().click();
    await wait(p, 1200);
    show(`B-21 «Bütün bağlar» ${name}`, { title: (await dialog(p).innerText()).split('\n')[0], ...brief(await dateBoxStyles(p)) });
    await dialog(p).getByRole('button', { name: 'Bağla' }).last().click();
    await wait(p, 500);
    await pickFarm(p, 'Sezon Bağı');
    await go(p, '/finance?tab=opex');
    const again = p.getByRole('button', { name: /^MS-\d+ — ətraflı bax/ });
    show('Sezon Bağı openers', await again.count());
    if (await again.count()) {
      await again.first().click();
      await wait(p, 1200);
      show('Sezon Bağı first record', { title: (await dialog(p).innerText()).split('\n')[0], ...brief(await dateBoxStyles(p)) });
    }
  }
  flush('teskilat', log);
} finally {
  await browser.close();
}
