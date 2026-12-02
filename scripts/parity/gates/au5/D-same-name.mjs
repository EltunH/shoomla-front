// Gate AU5 round 1, app side (Q619 a): under «Bütün bağlar» a material that both Quba and Şamaxı hold («Topaz 100 EC»,
// seed `mat-f1-topaz` / `mat-f2-topaz`) and Şamaxı's «Anker» (0 in stock): the hit rows and the Anbar row each click
// opens (its farm). Usage: node scripts/parity/gates/au5/D-same-name.mjs [width] > <scratch>/D-same-name-<width>.txt
import { open, pickFarm, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await launch();
const input = (p) => p.locator('header input[role="combobox"]');
const rows = (p) => p.evaluate(() => [...document.querySelectorAll('header [role="option"]')].map((o) => o.innerText.replace(/\s+/g, ' ')));
const openRows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('main [aria-expanded="true"]')].map((b) =>
      (b.getAttribute('aria-labelledby') ?? '').split(' ').filter(Boolean).map((id) => document.getElementById(id)?.textContent ?? '').join(' | '),
    ),
  );
try {
  const { page: p } = await open(browser, { email: 'sahib@shoomla.az', width });
  await pickFarm(p, 'Bütün bağlar');
  for (const q of ['Topaz', 'Anker']) {
    await input(p).fill(q);
    await wait(p, 900);
    const list = await rows(p);
    show(`«${q}» rows`, list);
    for (let i = 0; i < list.length; i += 1) {
      if (!/Anbarda|Yararsız|Sahədə/.test(list[i])) continue;
      await input(p).fill(q);
      await wait(p, 900);
      await p.locator('header [role="option"]').nth(i).click();
      await wait(p, 1500);
      show(`«${q}» row ${i} opens`, await openRows(p));
    }
  }
  await pickFarm(p, 'Şamaxı Bağı');
  await input(p).fill('Topaz');
  await wait(p, 900);
  show('Şamaxı «Topaz» rows', await rows(p));
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
