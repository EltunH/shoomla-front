// Gate journal range round 2: the prototype search box value across a module round trip.
import { chromium, openProto, show } from '../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../a3-pl/gate/h.mjs';
const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
try {
  const p = await openProto(browser, width, { noNav: true });
  await protoNav(p, width, 'Sahə işləri');
  const s = p.getByPlaceholder('axtar: sənəd №, iş, kvartal, briqada…');
  show('count', await s.count());
  await s.fill('Sİ-07');
  await p.waitForTimeout(400);
  const read = () => p.evaluate(() => ({ v: document.querySelector('input[placeholder^="axtar: sənəd"]')?.value, chip: [...document.querySelectorAll('span')].find((x) => / qeyd$/.test(x.innerText.trim()))?.innerText.trim() }));
  show('S1 after fill', await read());
  await protoNav(p, width, 'Əkmələr & Mövsümlər');
  await protoNav(p, width, 'Sahə işləri');
  await p.waitForTimeout(400);
  show('S2 after module round trip', await read());
} finally { await browser.close(); }
