// DS group gate round 1, checker A: the prototype side (owner data), read only. Hero, strip, blocks on Quba and
// «Bütün bağlar», geometry and the S1 click's list.
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/gates/ds/A-proto.mjs <width>
import { launch } from '../bg5/lock.mjs';
import { LOGINS, openAs } from '../../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await launch();

const dump = (p) =>
  p.evaluate(() => {
    const view = document.querySelector('main div.agri-view');
    if (!view) return null;
    const cs = (el) => getComputedStyle(el);
    const box = (el) => { const c = cs(el); const r = el.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} bd ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding}`; };
    const txt = (el) => el.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' | ');
    const [hero, strip, blocks] = view.children;
    return {
      hero: [...hero.children].map((c) => `${txt(c)} {${box(c)}; val ${cs(c.children[1]).fontSize} ${cs(c.children[1]).color}}`),
      heroGrid: `${cs(hero).gridTemplateColumns} gap ${cs(hero).gap} mb ${cs(hero).marginBottom}`,
      strip: [...strip.children].filter((c) => c.getBoundingClientRect().width > 0).map((c) => `${txt(c)} {${box(c)}}`),
      borc: [...blocks.children[0].children[1].children].map((c) => `${txt(c)} {${box(c)}} segs ${[...c.children[2].children].map((s) => s.style.width).join('/')}`),
      il: [...blocks.children[1].children[1].children].map((c) => `${txt(c)} {${box(c)}}`),
      grids: `${cs(blocks).gridTemplateColumns} gap ${cs(blocks).gap}; borc ${cs(blocks.children[0].children[1]).gridTemplateColumns}; il ${cs(blocks.children[1].children[1]).gridTemplateColumns} gap ${cs(blocks.children[1].children[1]).gap}`,
      overflow: `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`,
    };
  });
const pickFarm = async (p, label) => {
  await p.locator('header button').nth(1).click(); await wait(p, 500);
  const row = p.locator('div.agri-row:visible').filter({ has: p.locator('span', { hasText: new RegExp(`^${label}$`) }) });
  await row.first().click({ timeout: 5000 }); await wait(p, 900);
  if (width < 820) await p.keyboard.press('Escape');
};

try {
  const p = await openAs(browser, width, LOGINS.sahib);
  await wait(p, 1200);
  show('P Quba', await dump(p));
  if (width >= 820) {
    // S1 click: the Verəcək list with the «İşçi / briqada» type, every row type and amount.
    const s1 = p.locator('main div.agri-view > div').nth(1).locator('> div').filter({ hasText: 'İşçilərə borc' }).first();
    await s1.click(); await wait(p, 1200);
    show('P S1 click page', await p.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean).filter((t) => /İşçi|₼|Hamısı|Verəcək/.test(t)).slice(0, 40)));
    await p.locator('.agri-nav', { hasText: 'İdarə paneli' }).click(); await wait(p, 900);
    await pickFarm(p, 'Bütün bağlar');
    show('P Bütün bağlar', await dump(p));
  }
} catch (e) {
  show('ERR', String(e).slice(0, 500));
} finally {
  await browser.close();
}
