// Gate S3 B13a round 2 (G-1: I-22, I-23, B-12, B-27): what a kvartal URL shows under «Bütün bağlar» for one login at
// one width: row / card click, Back, typed URL in the app (pushState) and as a full page load, an unknown id, an
// archived id (writers only: archived first through the app, the MSW DB lives in the page), and the switch to the
// parcel's own orchard / another orchard from the notice. Prints the main text, the notice box and its style.
// Usage: node scripts/parity/s3-b13/gate2-detail.mjs [width] [login] [row text] [parcel id] [archive id|-]
//   defaults: 1280 sahib@shoomla.az «1-ci parsel» f2k1 f1k4 (Quba Şaftalı «1-ci kvartal»); «-» skips the archive step
import { chromium, openApp, APP_URL } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib@shoomla.az';
const rowText = process.argv[4] ?? '1-ci parsel';
const parcelId = process.argv[5] ?? 'f2k1';
const archiveId = process.argv[6] ?? 'f1k4';
const farmOf = (id) => (id.startsWith('f1') ? 'Quba Bağı' : id.startsWith('f2') ? 'Şamaxı Bağı' : id.startsWith('f4') ? 'Sezon Bağı' : 'Böyük Bağ');
const otherFarm = (id) => (id.startsWith('f1') ? 'Şamaxı Bağı' : id.startsWith('f2') ? 'Quba Bağı' : id.startsWith('f4') ? 'Böyük Bağ' : 'Sezon Bağı');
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
const snap = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  if (!main) return { main: null };
  const vis = (e) => e.offsetParent !== null;
  const text = main.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
  const notes = [...main.querySelectorAll('div, p')].filter((e) => vis(e) && /^Bütün bağlar seçilib/.test(e.innerText.trim()) && ![...e.children].some((c) => /^Bütün bağlar seçilib/.test((c.textContent ?? '').trim())));
  const box = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${s.fontSize}/${s.lineHeight}/${s.fontWeight} ${s.color}`; };
  return {
    path: location.pathname,
    head: text.slice(0, 12).join(' | '),
    notes: notes.map((e) => `«${e.innerText.trim()}» ${box(e)}`),
    rows: main.querySelectorAll('[role=table] [role=row]').length,
    links: [...main.querySelectorAll('a[href^="/orchards/"]')].filter(vis).length,
    buttons: [...main.querySelectorAll('button')].filter(vis).map((b) => b.innerText.trim()).filter(Boolean).slice(0, 10),
    scrollW: document.documentElement.scrollWidth,
  };
});
const log = async (p, label) => console.log(label, JSON.stringify(await snap(p)));

try {
  const p = await openApp(browser, '/orchards', width, 900, login);
  await p.waitForTimeout(1200);
  await pick(p, 'Bütün bağlar');
  // 1. Row / card click (open the first paging group first when the row is behind it).
  const link = p.locator('main a:visible').filter({ hasText: rowText }).first();
  if (!(await link.count())) {
    const more = p.locator('main button:visible').filter({ hasText: /^(Göstər|Daha)/ });
    if (await more.count()) { await more.first().click(); await p.waitForTimeout(500); }
  }
  if (await link.count()) {
    console.log(`click «${rowText}» href ${await link.getAttribute('href')}`);
    await link.click();
    await p.waitForTimeout(1500);
    await log(p, '1 row click →');
    await p.goBack();
    await p.waitForTimeout(1500);
    await log(p, '1b Back →');
  } else {
    console.log(`1 no link «${rowText}» (links: ${await p.locator('main a:visible').count()})`);
  }
  // 2. Typed URL inside the app.
  await go(p, `/orchards/${parcelId}`);
  await p.waitForTimeout(1500);
  await log(p, `2 pushState /orchards/${parcelId} →`);
  // 3. Unknown id.
  await go(p, '/orchards/zz-unknown');
  await p.waitForTimeout(1500);
  await log(p, '3 pushState /orchards/zz-unknown →');
  // 4. From the notice: choose another orchard, then the parcel's own.
  await go(p, `/orchards/${parcelId}`);
  await p.waitForTimeout(1000);
  await pick(p, otherFarm(parcelId));
  await log(p, `4a notice → «${otherFarm(parcelId)}» →`);
  await pick(p, 'Bütün bağlar');
  await go(p, `/orchards/${parcelId}`);
  await p.waitForTimeout(1000);
  await pick(p, farmOf(parcelId));
  await log(p, `4b notice → «${farmOf(parcelId)}» →`);
  // 5. Full page load of the URL under «Bütün bağlar» (the scope persists, ADR 0004 session).
  await pick(p, 'Bütün bağlar');
  await p.goto(`${APP_URL}/orchards/${parcelId}`);
  await p.waitForLoadState('networkidle');
  await p.waitForSelector('main', { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(1500);
  console.log(`5 url after load ${new URL(p.url()).pathname}`);
  await log(p, `5 page load /orchards/${parcelId} →`);
  // 6. An archived id (writers only).
  if (archiveId !== '-') {
    await pick(p, farmOf(archiveId));
    await go(p, `/orchards/${archiveId}`);
    await p.waitForTimeout(1500);
    const del = p.locator('main button').filter({ hasText: /^Sil$/ });
    if (await del.count()) {
      await del.first().click();
      await p.waitForTimeout(500);
      await p.getByRole('dialog').getByRole('button', { name: 'Arxivə göndər' }).click();
      await p.waitForTimeout(1500);
      console.log(`archived ${archiveId}: url ${new URL(p.url()).pathname}`);
      await pick(p, 'Bütün bağlar');
      await go(p, `/orchards/${archiveId}`);
      await p.waitForTimeout(1500);
      await log(p, `6a all, archived /orchards/${archiveId} →`);
      await pick(p, farmOf(archiveId));
      await log(p, `6b → «${farmOf(archiveId)}» →`);
    } else {
      console.log(`6 no «Sil» on /orchards/${archiveId} for ${login}`);
    }
  }
} finally {
  await browser.close();
}
