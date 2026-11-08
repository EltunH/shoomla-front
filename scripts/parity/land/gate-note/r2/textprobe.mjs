// Gate land-material-note round 2 probe: in the prototype note box, every visible element with a direct text node and its
// top offset to the box, to explain the «text+11» of rows.mjs against round 1's span at box+10.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/land/gate-note/r2/textprobe.mjs [width]
import { chromium, openProto } from '../../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const mutate = (u) => {
  u.userKvartals.f1k1.matNote = 'Damcı xətti 2-ci cərgədə dəyişilib';
};
try {
  const p = await openProto(browser, width, { mutate, noNav: true });
  await protoNav(p, width, 'Bağlar & Torpaq');
  await p.locator('header input').first().fill('Alma bağı · 1-ci kvartal');
  await p.waitForTimeout(500);
  await p.locator('header .agri-row').filter({ hasText: 'Alma bağı · 1-ci kvartal' }).filter({ hasText: 'Quba Bağı · kvartal' }).first().click();
  await p.waitForTimeout(900);
  console.log(
    await p.evaluate(() => {
      const span = [...document.querySelectorAll('main span')].find((e) => (e.innerText || '').trim().startsWith('Damcı xətti'));
      const box = span.parentElement;
      const r = box.getBoundingClientRect();
      return [box, ...box.querySelectorAll('*')]
        .map((e) => {
          const nodes = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => JSON.stringify(n.textContent));
          return `${e.tagName} top+${(e.getBoundingClientRect().top - r.top).toFixed(2)} textNodes ${nodes.join(',')}`;
        })
        .join('\n');
    }),
  );
} finally {
  await browser.close();
}
