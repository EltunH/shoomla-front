// Gate LND-04 round 2: the expiry notice icon against the box and the first text line, unrounded, on both sides
// (prototype Nar bağı · 1-ci kvartal changed to an expiring «İcarə (pai)»; app f1k3 from the MSW seed).
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/land/gate-lease/r2/icon.mjs proto|app [width]
import { chromium, openApp, openProto } from '../../../a3-sz/gate-s1/lib.mjs';
import { protoNav } from '../../../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

const probe = (p) =>
  p.evaluate(() => {
    const span = [...document.querySelectorAll('main span')].find((e) => /^İcarə müqavil/.test(e.innerText.trim()) && e.getClientRects().length);
    if (!span) return null;
    const box = span.parentElement;
    const icon = box.querySelector('svg');
    const b = box.getBoundingClientRect();
    const s = span.getBoundingClientRect();
    const i = icon.getBoundingClientRect();
    const rg = document.createRange();
    rg.setStart(span.firstChild, 0); rg.setEnd(span.firstChild, 1);
    const g = rg.getBoundingClientRect();
    const cs = getComputedStyle(span);
    const ci = getComputedStyle(icon);
    return {
      text: span.innerText, box: [b.top, b.height], spanTop: s.top - b.top, firstGlyph: [g.top - b.top, g.height], icon: [i.top - b.top, i.height],
      iconCenterVsLineCenter: (i.top + i.height / 2) - (s.top + 9),
      span: `${cs.display} m ${cs.margin} va ${cs.verticalAlign} font ${cs.fontFamily.slice(0, 40)}`,
      iconCss: `m ${ci.margin} display ${ci.display} va ${ci.verticalAlign}`,
      boxCss: `${getComputedStyle(box).display} border ${getComputedStyle(box).borderTopWidth} pad ${getComputedStyle(box).paddingTop}`,
    };
  });

try {
  if (side === 'proto') {
    const p = await openProto(browser, width, {
      noNav: true,
      mutate: (u) => Object.assign(u.userKvartals.u1790852415449, { tenure: 'İcarə (pai)', leaseStart: '2024-01-09', leaseEnd: process.env.LEASE_END ?? '2027-02-03' }),
    });
    await protoNav(p, width, 'Bağlar & Torpaq');
    if (await p.locator('header input').first().isVisible()) {
      await p.locator('header input').first().fill('Nar bağı · 1-ci kvartal');
      await p.waitForTimeout(500);
      await p.locator('header .agri-row').filter({ hasText: 'Nar bağı · 1-ci kvartal' }).filter({ hasText: 'Quba Bağı · kvartal' }).first().click();
    } else {
      await p.locator('header button').nth(1).click(); await p.waitForTimeout(300);
      await p.locator('header .agri-row').getByText('Quba Bağı', { exact: true }).first().click(); await p.waitForTimeout(800);
      const card = await p.evaluateHandle(() => [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).borderRadius === '12px' && getComputedStyle(d).cursor === 'pointer' && d.innerText.split('\n')[0].trim() === '1-ci kvartal' && d.innerText.includes('Nar ·')));
      await card.asElement().click();
    }
    await p.waitForTimeout(900);
    console.log(`P ${width}: ${JSON.stringify(await probe(p))}`);
  } else {
    const p = await openApp(browser, width, 'sahib@shoomla.az', '/orchards/f1k3');
    await p.waitForTimeout(1500);
    console.log(`A ${width}: ${JSON.stringify(await probe(p))}`);
  }
} finally {
  await browser.close();
}
