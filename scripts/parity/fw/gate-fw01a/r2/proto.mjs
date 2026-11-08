// Gate FW-01a round 2, prototype side (owner data): search / dates / kvartal across farm switches, a name present in
// both views, and the filters after a reload. Same probe as round 1 is not needed.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fw/gate-fw01a/r2/proto.mjs [width]
import { chromium, openProto, show } from '../../../a3-sz/gate-s1/lib.mjs';
import { protoFarm, protoNav } from '../../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const card = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('div')].find((d) => d.firstElementChild && /Sahə işləri jurnalı/.test(d.firstElementChild.innerText || '') && d.querySelector('table'));
    if (!c) return null;
    const hdr = c.firstElementChild;
    const sels = [...hdr.querySelectorAll('select')];
    return {
      search: hdr.querySelector('input[placeholder^="axtar"]')?.value,
      dates: [...hdr.querySelectorAll('input[type=date]')].map((i) => i.value),
      selects: sels.map((s) => s.value),
      kvShown: sels[0]?.options[sels[0].selectedIndex]?.text ?? null,
      kvOpts: sels[0]?.options.length,
      chip: [...hdr.querySelectorAll('span')].map((s) => s.innerText.trim()).find((t) => / qeyd$/.test(t)) ?? null,
      rows: c.querySelectorAll('tbody tr').length,
      empty: /Seçilmiş aralıqda qeyd yoxdur/.test(c.innerText),
    };
  });
const sel = (p, n) => p.locator('select').filter({ has: p.locator('option', { hasText: /Bütün (kvartallar|statuslar|iş qrupları)/ }) }).nth(n);
const search = (p) => p.getByPlaceholder('axtar: sənəd №, iş, kvartal, briqada…');

const browser = await chromium.launch();
try {
  const p = await openProto(browser, width, { noNav: true });
  p.on('dialog', (d) => d.dismiss());
  await protoNav(p, width, 'Sahə işləri');
  await protoFarm(p, 'Bütün bağlar');
  await search(p).fill('Elçin');
  await p.locator('input[type=date]').first().fill('2026-09-01');
  await p.waitForTimeout(400);
  show('Q1 all + search «Elçin» + from 01.09', await card(p));
  await protoFarm(p, 'Quba Bağı');
  show('Q2 → Quba', await card(p));
  await protoFarm(p, 'Bütün bağlar');
  await p.getByRole('button', { name: 'Təmizlə', exact: true }).click();
  await p.waitForTimeout(300);
  // a name both Quba and another orchard have: merged on «Bütün bağlar», one orchard's rows on Quba
  await sel(p, 0).selectOption('Alma bağı · 1-ci kvartal');
  await p.waitForTimeout(300);
  show('Q3 all + «Alma bağı · 1-ci kvartal»', await card(p));
  await protoFarm(p, 'Quba Bağı');
  show('Q4 → Quba (name present)', await card(p));
  // status kept, then reload
  await sel(p, 1).selectOption('tamamlandı');
  await p.waitForTimeout(300);
  show('Q5 Quba + tamamlandı', await card(p));
  await p.reload();
  await p.waitForTimeout(2500);
  const reloaded = await card(p);
  show('Q6 after reload (same tab)', reloaded ?? (await p.evaluate(() => document.body.innerText.slice(0, 200))));
} finally {
  await browser.close();
}
