// Gate S3 B10b round 2 on the prototype, owner data: what the Anbar view keeps (`matCat`, `matFilter`, `matQ`,
// `expandedMat`) across a farm switch («Bütün bağlar» too), a module round trip, a reload and a sign-out + sign-in as
// another user (P:8652, P:16719-16735, map `Materials Stock Logic.md` §2). Counterpart of gate-mirror-r2-app.mjs.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b10/gate-mirror-r2-proto.mjs [farm|trip|signout]
import { chromium, openFin, show, LOGINS, finFarm } from '../fin-a/lib.mjs';

const mode = process.argv[2] ?? 'farm';
const browser = await chromium.launch();
const p = await openFin(browser, 1280, { email: LOGINS.sahib, noNav: true });
await finFarm(p, 'Quba Bağı');
const toMaterials = async () => { await p.locator('.agri-nav', { hasText: 'Materiallar' }).click(); await p.waitForTimeout(900); };
await toMaterials();

const card = async (label) => {
  await p.evaluate((label) => {
    for (const d of document.querySelectorAll('.agri-view div')) d.removeAttribute('data-card');
    for (const d of document.querySelectorAll('.agri-view div')) {
      if (getComputedStyle(d).borderLeftWidth === '5px' && d.innerText.split(String.fromCharCode(10))[0].trim() === label) d.setAttribute('data-card', label);
    }
  }, label);
  return p.locator('[data-card="' + label + '"]').first();
};
const click = async (label) => { await (await card(label)).click(); await p.waitForTimeout(450); };
const input = () => p.locator('.agri-view input[placeholder*="axtar"]').first();
const snap = () => p.evaluate(() => {
  const v = document.querySelector('.agri-view');
  if (!v) return null;
  const txt = v.innerText;
  const active = [...v.querySelectorAll('div')].filter((d) => getComputedStyle(d).borderLeftWidth === '5px' && getComputedStyle(d).backgroundColor !== 'rgb(255, 255, 255)').map((d) => d.innerText.split('\n')[0].trim());
  const search = v.querySelector('input[placeholder*="axtar"]');
  const buttons = [...v.querySelectorAll('button, span, div')].filter((b) => b.children.length <= 1).map((b) => b.innerText.trim());
  const groupHeads = [...v.querySelectorAll('div')].filter((d) => getComputedStyle(d).padding === '14px 20px').map((d) => d.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' | '));
  return {
    active,
    search: search ? search.value : null,
    clear: buttons.filter((b) => /Təmizlə$/.test(b)).length > 0,
    chip: (txt.match(/^\d+ qeyd$/m) ?? [null])[0],
    groupHeads,
    banner: (txt.match(/\d+ material qeydinin alış qiyməti yoxdur/) ?? [null])[0],
    bulk: /Toplu qiymət ver/.test(txt),
    transfer: (txt.match(/Transfer/g) ?? []).length,
    count: (txt.match(/Sayım/g) ?? []).length,
    mirror: /Reyestrə güzgü/.test(txt),
    open: [...v.querySelectorAll('.agri-row svg')].filter((s) => /rotate\(90/.test(s.style.transform || '') || /90deg/.test(getComputedStyle(s).transform) || getComputedStyle(s).transform === 'matrix(0, 1, -1, 0, 0, 0)').length,
  };
});

if (mode === 'farm') {
  show('P0 Quba default', await snap());
  await click('İnventar');
  await click('Yararsız');
  await input().fill('a'); await input().press('Tab'); await p.waitForTimeout(400);
  show('P1 Quba İnventar + Yararsız + «a»', await snap());
  await finFarm(p, 'Şamaxı Bağı');
  show('P2 → Şamaxı', await snap());
  await finFarm(p, 'Bütün bağlar');
  show('P3 → Bütün bağlar', await snap());
  await finFarm(p, 'Quba Bağı');
  show('P4 → Quba', await snap());
  await input().fill('   '); await input().press('Tab'); await p.waitForTimeout(400);
  show('P5 spaces', await snap());
  await input().fill(''); await input().press('Tab'); await p.waitForTimeout(300);
  await click('Yararsız');
  // expanded row across a switch (`expandedMat`, key «{state}|{name}»)
  const row = p.locator('.agri-view .agri-row').first();
  const rowName = await row.innerText().catch(() => null);
  await row.click(); await p.waitForTimeout(400);
  show('P6 a row expanded on Quba', [rowName?.split('\n')[0], (await snap()).open]);
  await finFarm(p, 'Bütün bağlar');
  show('P7 → Bütün bağlar, expanded rows', (await snap()).open);
  await finFarm(p, 'Quba Bağı');
  show('P8 → Quba, expanded rows', (await snap()).open);
  await p.locator('.agri-nav', { hasText: 'Sahə işləri' }).first().click(); await p.waitForTimeout(500);
  await toMaterials();
  show('P9 after a module round trip, expanded rows', (await snap()).open);
}

if (mode === 'trip') {
  await click('Gübrə-dərman');
  await click('Anbarda');
  await input().fill('b'); await input().press('Tab'); await p.waitForTimeout(300);
  show('T0 set', await snap());
  await p.locator('.agri-nav', { hasText: 'Sahə işləri' }).first().click(); await p.waitForTimeout(500);
  await finFarm(p, 'Şamaxı Bağı');
  await toMaterials();
  show('T1 after a trip with a farm switch outside', await snap());
  await p.reload(); await p.waitForTimeout(1500);
  const login = p.getByRole('button', { name: 'Daxil ol' });
  show('T2 reload shows login', await login.count());
  if (await login.count()) { await p.locator('input').first().fill(LOGINS.sahib); await login.click(); await p.waitForTimeout(1500); }
  await toMaterials();
  show('T2 after reload', await snap());
}

if (mode === 'signout') {
  await click('İnventar');
  await click('Yararsız');
  await input().fill('a'); await input().press('Tab'); await p.waitForTimeout(300);
  show('S0 sahib set', await snap());
  await p.locator('.agri-nav', { hasText: 'Çıxış' }).first().click(); await p.waitForTimeout(800);
  await p.locator('input').first().fill(LOGINS.baxis);
  await p.getByRole('button', { name: 'Daxil ol' }).click(); await p.waitForTimeout(1500);
  const nav = p.locator('.agri-nav', { hasText: 'Materiallar' });
  show('S1 baxis nav Materiallar', await nav.count());
  if (await nav.count()) { await nav.click(); await p.waitForTimeout(900); }
  show('S2 baxis Anbar', await snap());
}

await browser.close();
