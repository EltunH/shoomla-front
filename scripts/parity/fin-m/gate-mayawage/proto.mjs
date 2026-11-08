// Gate finance-maya-wage-records on the prototype (owner data, Sahib, Quba Bağı): Maliyyə › Maya › Xərc-izahat rows of
// the automatic wage records «Əmək (avto — iş haqqı)» (P:12563-12575): search «avto» and a crew name, the rows with their
// tip / party / tapsOd, a wage row's line-detail modal (Tərəf / briqada, KİMƏ NƏ QƏDƏR, Verən / ödəyən) and «Tam qeydə
// bax»; which owner wage docs (cancelled MS-103 / MS-105, yarımçıq-source MS-040, targeted MS-042, driver MS-078 / MS-072,
// piece MS-079) appear.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/fin-m/gate-mayawage/proto.mjs [width]
import { chromium, protoNav } from '../../a3-pl/gate/h.mjs';
import { readFileSync } from 'node:fs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const seed = Object.fromEntries(
  Object.entries(JSON.parse(readFileSync(process.env.SHOOMLA_OWNER_DATA, 'utf8')))
    .filter(([k]) => k !== '_export')
    .map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]),
);
const card2 = (p) =>
  p.evaluate(() => {
    const c = [...document.querySelectorAll('.agri-view > div')].find((e) => e.offsetParent && /Xərc-izahat — qeyd-qeyd/.test(e.innerText));
    return c ? c.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null;
  });
const rowsOf = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('.agri-view .agri-row')]
      .filter((e) => e.offsetParent && /^Ətraflı bax — ümumi|^Bölgünü aç/.test(e.title))
      .map((e) => e.innerText.replace(/\n/g, ' | ')),
  );
const modal = (p) =>
  p.evaluate(() => {
    const ovs = [...document.querySelectorAll('div')].filter((e) => getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42, 0\.4/.test(getComputedStyle(e).backgroundColor) && e.getClientRects().length);
    const ov = ovs.sort((a, b) => +getComputedStyle(b).zIndex - +getComputedStyle(a).zIndex)[0];
    return ov ? ov.firstElementChild.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : null;
  });
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript((seed) => {
    if (location.port !== '8090' || sessionStorage.getItem('__seeded')) return;
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  const p = await context.newPage();
  p.on('dialog', (d) => d.dismiss());
  await p.goto('http://127.0.0.1:8090/agri%20FMS.dc.html');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForTimeout(1500);
  await protoNav(p, width, 'Maliyyə');
  await p.getByText('Maya', { exact: true }).last().click();
  await p.waitForTimeout(1500);
  show('W0 head', (await card2(p))?.slice(0, 3));
  const all = await rowsOf(p);
  show('W0 rows total shown', all.length);
  show('W0 wage rows (all, no filter)', all.filter((r) => /avto — iş haqqı/.test(r)));
  const docs = (rows) => rows.map((r) => (r.match(/· ((?:MS|SR)-\d+)/) ?? [])[1]).filter(Boolean);
  show('W0 docs present', docs(all));
  for (const d of ['MS-103', 'MS-105', 'MS-102', 'MS-104', 'MS-040', 'MS-042', 'MS-043', 'MS-078', 'MS-072', 'MS-079', 'MS-048', 'MS-118']) {
    show(`W0 ${d} present`, docs(all).includes(d));
  }
  const q = p.locator('.agri-view input[placeholder="axtar: tərəf, sənəd №, təsvir"]');
  for (const term of ['avto', 'iş haqqı', 'Həmyəlidən', 'MS-079']) {
    await q.fill(term);
    await p.waitForTimeout(600);
    const c = await card2(p);
    show(`W1 search «${term}» count`, c?.find((t) => /qeyd · .* bölgü sətri/.test(t)));
    show(`W1 search «${term}» first rows`, (await rowsOf(p)).slice(0, 4));
  }
  await q.fill('MS-079');
  await p.waitForTimeout(500);
  const one = p.locator('.agri-view .agri-row[title^="Ətraflı bax — ümumi"]').first();
  const grp = p.locator('.agri-view .agri-row[title^="Bölgünü aç"]').first();
  if (await one.count()) {
    await one.click();
  } else if (await grp.count()) {
    await grp.click();
    await p.waitForTimeout(300);
    await p.locator('.agri-row[title="Ətraflı bax — bu hissənin bölgü qaydası"]').first().click();
  }
  await p.waitForTimeout(500);
  show('W2 MS-079 modal', await modal(p));
  await p.getByRole('button', { name: 'Tam qeydə bax' }).click().catch(() => {});
  await p.waitForTimeout(700);
  show('W3 after Tam qeydə bax (record detail)', (await modal(p))?.slice(0, 30));
  // Category bar: the share of «Əmək»
  await q.fill('');
  await p.waitForTimeout(500);
  show('W4 category bar', await p.evaluate(() => [...document.querySelectorAll('.agri-row[title="Bu kateqoriyanın qeydlərini aç"]')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\n/g, ' | '))));
  // Tip «Hədəfli»: MS-042 Gala targeted?
  const tipSel = p.locator('.agri-view select').filter({ has: p.locator('option', { hasText: 'Bütün tiplər' }) });
  await tipSel.selectOption('hədəfli');
  await p.waitForTimeout(500);
  show('W5 tip hədəfli wage rows', (await rowsOf(p)).filter((r) => /avto/.test(r)));
  await context.close();
} finally {
  await browser.close();
}
