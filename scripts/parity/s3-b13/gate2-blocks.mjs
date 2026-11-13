// Gate S3 B13a round 2 (regression of LandView.tsx / ParcelList.tsx): the blocks of the land page in order for one
// scope, login and width: every visible child of the page container (y, height, margins, first text), the archive
// section opened (rows: text, box, restore buttons), document scroll width. Read-only besides the switcher, the archive
// head and, with archive ids, archiving those parcels first through the app (the MSW DB lives in the page).
// Usage: node scripts/parity/s3-b13/gate2-blocks.mjs [width] [login] [scope] [archive id ...]
//   scope: «all» (default) = «Bütün bağlar», «-» = the login's default orchard, else an orchard name
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib@shoomla.az';
const scope = process.argv[4] ?? 'all';
const ids = process.argv.slice(5);
const farmOf = (id) => (id.startsWith('f1') ? 'Quba Bağı' : id.startsWith('f2') ? 'Şamaxı Bağı' : id.startsWith('f4') ? 'Sezon Bağı' : 'Böyük Bağ');
const browser = await chromium.launch();
const go = (p, path) => p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, path);
const pick = async (p, name) => {
  const item = p.locator('[role=menuitemradio]').filter({ hasText: name }).first();
  for (let i = 0; i < 4 && !(await item.isVisible()); i += 1) {
    await p.locator('header button[aria-label*=":"]').first().click();
    await p.waitForTimeout(600);
  }
  await item.click();
  await p.waitForTimeout(1500);
};
const blocks = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const vis = (e) => e.getBoundingClientRect().height > 0;
  // The page container: the first ancestor of the page title with at least three children.
  let box = main.querySelector('h1') ?? main;
  while (box !== main && box.children.length < 3) box = box.parentElement;
  const t = (e) => e.innerText.replace(/\s+/g, ' ').trim();
  return {
    blocks: [...box.children].filter(vis).map((e) => {
      const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
      return `y${Math.round(r.y + scrollY)} h${Math.round(r.height)} mt${s.marginTop} mb${s.marginBottom} «${t(e).slice(0, 60)}»`;
    }),
    scrollW: document.documentElement.scrollWidth,
  };
});
const archive = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const sum = [...main.querySelectorAll('summary')].find((e) => e.getBoundingClientRect().height > 0);
  if (!sum) return null;
  const det = sum.parentElement;
  const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
  const st = (e) => { const s = getComputedStyle(e); return `${s.fontSize}/${s.lineHeight}/${s.fontWeight} ${s.color}`; };
  return {
    summary: `${sum.innerText.replace(/\s+/g, ' ')} ${box(sum)}`,
    rows: [...det.querySelectorAll('li')].map((li) => {
      const spans = [...li.querySelectorAll(':scope > span > span')];
      return {
        li: `${box(li)} «${li.innerText.replace(/\n/g, ' / ')}»`,
        lines: spans.map((s) => `${box(s)} ${st(s)} «${s.innerText}» wraps:${s.getClientRects().length > 1 || s.getBoundingClientRect().height > parseFloat(getComputedStyle(s).lineHeight) * 1.5}`),
        buttons: [...li.querySelectorAll('button')].map((b) => `${b.innerText} ${box(b)}`),
      };
    }),
  };
});

try {
  const p = await openApp(browser, '/orchards', width, 900, login);
  await p.waitForTimeout(1500);
  for (const id of ids) {
    await pick(p, farmOf(id));
    await go(p, `/orchards/${id}`);
    await p.waitForTimeout(1500);
    await p.locator('main button').filter({ hasText: /^Sil$/ }).first().click();
    await p.waitForTimeout(500);
    await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
    await p.waitForTimeout(1500);
    console.log(`archived ${id}: url ${new URL(p.url()).pathname}`);
  }
  if (ids.length) { await go(p, '/orchards'); await p.waitForTimeout(800); }
  if (scope === 'all') await pick(p, 'Bütün bağlar');
  else if (scope !== '-') await pick(p, scope);
  await p.waitForTimeout(800);
  console.log(`${login} ${width} scope ${scope}`, JSON.stringify(await blocks(p), null, 1));
  const sum = p.locator('main summary:visible').first();
  if (await sum.count()) {
    await sum.click();
    await p.waitForTimeout(400);
    console.log('archive open', JSON.stringify(await archive(p), null, 1));
  } else console.log('archive: none');
} finally {
  await browser.close();
}
