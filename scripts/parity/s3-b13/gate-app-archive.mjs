// Gate S3 B13a round 1 (B-10, B-20, I-17, I-19): archive one parcel of each of two orchards in the app (the MSW mock
// DB lives in the page, so nothing outside this browser changes), then «Bütün bağlar»: KPI row, sections, archive head
// and rows (closed / open), restore buttons, styles; then back to one orchard (its archive has «Geri qaytar»).
// Usage: node scripts/parity/s3-b13/gate-app-archive.mjs [width] [login] [parcel ...]
//   defaults: 1280 sahib@shoomla.az f1k4 f2k1 (Quba Şaftalı «1-ci kvartal», Şamaxı Üzüm «1-ci parsel»); every
//   Şamaxı parcel (f2k1 f2k2 f2k3 f2k4) empties that orchard (B-4)
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib@shoomla.az';
const ids = process.argv.length > 4 ? process.argv.slice(4) : ['f1k4', 'f2k1'];
const browser = await chromium.launch();
const go = (p, path) => p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, path);
const pick = async (p, name) => {
  await p.locator('header button[aria-label*=":"]').first().click();
  await p.waitForTimeout(300);
  await p.locator('[role=menuitemradio]').filter({ hasText: name }).first().click();
  await p.waitForTimeout(1500);
};
const snap = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const vis = (e) => e.offsetParent !== null;
  const t = (e) => e.innerText.replace(/\s+/g, ' ').trim();
  const kpi = [...main.querySelectorAll('div')].find((e) => vis(e) && getComputedStyle(e).display === 'grid' && /Ümumi sahə/.test(t(e)) && e.children.length === 5);
  const sum = [...main.querySelectorAll('summary')].find(vis);
  const det = sum?.parentElement;
  const card = det?.parentElement;
  const st = (e) => { if (!e) return null; const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.fontWeight} ${s.color} bg ${s.backgroundColor} pad ${s.padding} mt ${s.marginTop}`; };
  return {
    kpi: kpi ? t(kpi) : null,
    heads: [...main.querySelectorAll('[role=table] [role=row]')].filter((r) => vis(r) && !r.className.includes('grid')).map(t).slice(1),
    archive: sum ? { summary: t(sum), summaryStyle: st(sum), card: st(card), open: det.open, rows: [...det.querySelectorAll('li')].filter(vis).map((li) => `${t(li)} | ${st(li)}`), restore: [...det.querySelectorAll('button')].filter(vis).map(t), title: st(det.querySelector('li > span')) } : null,
  };
});

try {
  const p = await openApp(browser, '/orchards', width, 900, login);
  await p.waitForTimeout(1200);
  for (const id of ids) {
    await pick(p, id.startsWith('f1') ? 'Quba Bağı' : id.startsWith('f2') ? 'Şamaxı Bağı' : id.startsWith('f4') ? 'Sezon Bağı' : 'Böyük Bağ');
    await go(p, `/orchards/${id}`);
    await p.waitForTimeout(1500);
    await p.locator('main button').filter({ hasText: /^Sil$/ }).first().click();
    await p.waitForTimeout(500);
    await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
    await p.waitForTimeout(1500);
    console.log(`archived ${id}: url ${new URL(p.url()).pathname}`);
  }
  await go(p, '/orchards');
  await p.waitForTimeout(800);
  await pick(p, 'Bütün bağlar');
  console.log('all, closed', JSON.stringify(await snap(p), null, 1));
  await p.locator('main summary').first().click();
  await p.waitForTimeout(400);
  console.log('all, open', JSON.stringify(await snap(p), null, 1));
  await pick(p, ids[0].startsWith('f1') ? 'Quba Bağı' : 'Sezon Bağı');
  const s = await snap(p);
  console.log('one orchard', JSON.stringify(s, null, 1));
} finally {
  await browser.close();
}
