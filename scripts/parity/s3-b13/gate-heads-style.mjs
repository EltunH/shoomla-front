// Gate S3 B13a round 1 (I-9, I-10, I-11, I-12): computed styles of the first two orchard headers and the first two
// fruit-group headers under «Bütün bağlar», prototype or app, one width: the header box, then every leaf child (svg size
// and colour, text, font-size / weight / colour, margin-start). Read-only besides the orchard switcher.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b13/gate-heads-style.mjs proto|app [width] [login]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const login = process.argv[4] ?? 'sahib@shoomla.az';
const browser = await chromium.launch();
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Bağlar & Torpaq');
    await p.locator('header button').nth(1).click();
    await p.waitForTimeout(400);
    await p.locator('header .agri-row').getByText('Bütün bağlar', { exact: true }).first().click();
    await p.waitForTimeout(900);
  } else {
    p = await openApp(browser, '/orchards', width, 900, login);
    await p.waitForTimeout(1200);
    await p.locator('header button[aria-label*=":"]').first().click();
    await p.waitForTimeout(300);
    await p.locator('[role=menuitemradio]').filter({ hasText: 'Bütün bağlar' }).click();
    await p.waitForTimeout(1500);
  }
  const out = await p.evaluate(() => {
    const vis = (e) => e.offsetParent !== null || e.tagName === 'svg';
    const leafInfo = (box) => [...box.querySelectorAll('*')].filter((e) => (e.tagName === 'svg' || (!e.closest('svg') && vis(e) && e.children.length === 0 && (e.innerText ?? '').trim()))).map((e) => {
      const s = getComputedStyle(e); const r = e.getBoundingClientRect();
      return e.tagName === 'svg' ? `svg ${Math.round(r.width)}x${Math.round(r.height)} ${s.color} x${Math.round(r.x)}` : `«${e.innerText.trim()}» ${s.fontSize}/${s.fontWeight} ${s.color} ls ${s.letterSpacing} tt ${s.textTransform} x${Math.round(r.x)} r${Math.round(r.right)}`;
    });
    const boxOf = (e) => { let b = e; while (b && getComputedStyle(b).backgroundColor === 'rgba(0, 0, 0, 0)') b = b.parentElement; return b; };
    const names = [...document.querySelectorAll('main span')].filter((e) => vis(e) && !e.children.length && getComputedStyle(e).fontWeight === '800' && getComputedStyle(e).color === 'rgb(21, 128, 61)').slice(0, 2);
    const groups = [...document.querySelectorAll('main span, main h3')].filter((e) => vis(e) && / BAĞI/.test(e.innerText) && getComputedStyle(e).textTransform === 'uppercase' && e.innerText.trim().length < 40).slice(0, 3);
    const desc = (b) => { const s = getComputedStyle(b); const r = b.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} bg ${s.backgroundColor} pad ${s.padding} gap ${s.gap} bt ${s.borderTopWidth} ${s.borderTopColor} bb ${s.borderBottomWidth} ${s.borderBottomColor} r ${s.borderRadius} m ${s.margin}`; };
    return {
      orchards: names.map((n) => { const b = boxOf(n); return [desc(b), ...leafInfo(b)]; }),
      groups: groups.map((g) => { const b = boxOf(g); return [desc(b), ...leafInfo(b)]; }),
    };
  });
  console.log(JSON.stringify(out, null, 1));
} finally {
  await browser.close();
}
