// Gate S3 B13a round 1 (B-6, B-7, B-8, B-19, reload, double click): the app's paging under «Bütün bağlar» for one
// login. Steps: (1) all: groups as shown; (2) click «Göstər — 5 kvartal» (first); (3) double click the first paging
// button left; (4) switch to the first orchard, open its first closed group, switch to all (does it stay open?);
// (5) all → first orchard → all: stale rows?; (6) reload under all. Prints per step: url, switcher label, every group
// header with shown / hidden count and its paging button. The mock DB is in the page; nothing is written.
// Usage: node scripts/parity/s3-b13/gate-app-paging.mjs [width] [login]
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'teskilat@shoomla.az';
const browser = await chromium.launch();
const groups = (p) => p.evaluate(() => {
  const main = document.querySelector('main');
  const desk = main.querySelector('[role=table]')?.offsetParent;
  const out = [];
  if (desk) {
    for (const rg of main.querySelectorAll('[role=table] [role=rowgroup]')) {
      const rows = [...rg.querySelectorAll(':scope > [role=row]')];
      const head = rows[0]?.innerText.replace(/\s+/g, ' ') ?? '';
      const parcels = rows.filter((r) => r.className.includes('grid')).length;
      const btn = rg.querySelector('button')?.innerText.trim() ?? '';
      if (!/BAĞI/.test(head)) { out.push(`# ${head}`); continue; }
      out.push(`  ${head.split(' ')[0]} ${head.split(' ')[1]} shown ${parcels}${btn ? ` [${btn}]` : ''}`);
    }
  } else {
    for (const sec of [...main.querySelectorAll('section')].filter((e) => e.offsetParent && e.querySelector(':scope > h3'))) {
      const head = sec.querySelector('h3')?.innerText.replace(/\s+/g, ' ') ?? '';
      out.push(`  ${head.split(' ').slice(0, 2).join(' ')} shown ${sec.querySelectorAll('li').length}${sec.querySelector(':scope > button') ? ` [${sec.querySelector(':scope > button').innerText.trim()}]` : ''}`);
    }
  }
  return out;
});
const label = (p) => p.locator('header button[aria-label*=":"]').first().getAttribute('aria-label');
const pick = async (p, name) => {
  await p.locator('header button[aria-label*=":"]').first().click();
  await p.waitForTimeout(300);
  await p.locator('[role=menuitemradio]').filter({ hasText: name }).first().click();
  await p.waitForTimeout(1500);
};
const show = async (p, step) => console.log(`== ${step} | ${new URL(p.url()).pathname} | ${await label(p)}\n${(await groups(p)).join('\n')}`);

try {
  const p = await openApp(browser, '/orchards', width, 900, login);
  await p.waitForTimeout(1200);
  const first = (await label(p)).split(': ')[1];
  await pick(p, 'Bütün bağlar');
  await show(p, '1 all');
  const btn = () => p.locator('main button:visible').filter({ hasText: /^(Göstər|Daha)/ });
  await btn().first().click();
  await p.waitForTimeout(600);
  await show(p, '2 after one click on the first paging button');
  // Double click: where the second click lands (a row link would navigate).
  const b = btn().first();
  const before = await b.innerText();
  await b.scrollIntoViewIfNeeded();
  const box = await b.boundingBox();
  await p.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await p.waitForTimeout(900);
  console.log(`double click on «${before}» at y ${Math.round(box.y)}`);
  await show(p, '3 after double click');
  if (new URL(p.url()).pathname !== '/orchards') { await p.goBack(); await p.waitForTimeout(1200); await show(p, '3b back'); }
  await pick(p, first);
  await show(p, `4a one orchard ${first}`);
  const closed = btn().first();
  if (await closed.count()) {
    console.log(`open under ${first}: «${await closed.innerText()}»`);
    await closed.click();
    await p.waitForTimeout(600);
    await show(p, `4b ${first} after opening`);
  }
  await pick(p, 'Bütün bağlar');
  await show(p, '4c all after opening under one orchard');
  await pick(p, first);
  await pick(p, 'Bütün bağlar');
  await show(p, '5 all → one → all');
  await p.reload();
  await p.waitForTimeout(2500);
  await show(p, '6 after reload');
} finally {
  await browser.close();
}
