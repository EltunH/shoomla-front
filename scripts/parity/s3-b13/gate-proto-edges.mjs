// Gate S3 B13a round 1: prototype edges under «Bütün bağlar» (Sahib, owner data), one width. Steps: (1) groups as
// shown; (2) double click on the first paging button (where the second click lands); (3) all → QA-SEZON → all;
// (4) reload: switcher label and screen; (5) the archive head click and «Kvartal əlavə et» under all (what opens).
// Writes nothing (the wizard is closed with Escape, never saved).
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b13/gate-proto-edges.mjs [width]
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const pickFarm = async (p, name) => {
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText(name, { exact: true }).first().click();
  await p.waitForTimeout(900);
};
const groups = (p) => p.evaluate(() => {
  const out = [];
  let cur = null;
  for (const e of document.querySelectorAll('main span, main button')) {
    if (!e.offsetParent || (e.tagName === 'SPAN' && e.children.length)) continue;
    const t = (e.innerText || '').trim();
    const cs = getComputedStyle(e);
    if (e.tagName === 'SPAN' && cs.fontWeight === '800' && cs.color === 'rgb(21, 128, 61)') out.push(`# ${t}`);
    else if (e.tagName === 'SPAN' && / BAĞI$/.test(t) && cs.textTransform === 'uppercase') { cur = { g: t, n: 0, b: '' }; out.push(cur); }
    else if (cur && e.tagName === 'SPAN' && /^\d+-(ci|cı|cu|cü) kvartal$/.test(t) && cs.fontWeight === '700') cur.n++;
    else if (cur && e.tagName === 'BUTTON' && /kvartal göstər|Göstər — /.test(t)) cur.b = t;
  }
  return out.map((x) => (typeof x === 'string' ? x : `  ${x.g} shown ${x.n}${x.b ? ` [${x.b}]` : ''}`));
});
const where = (p) => p.evaluate(() => (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14).join(' | '));
const farmLabel = (p) => p.locator('header button').nth(1).innerText().then((t) => t.replace(/\s+/g, ' ').trim()).catch(() => '(no header)');

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Bağlar & Torpaq');
  await pickFarm(p, 'Bütün bağlar');
  console.log(`== 1 all | ${await farmLabel(p)}\n${(await groups(p)).join('\n')}`);
  const more = p.locator('main button', { hasText: /kvartal göstər|Göstər — / });
  const b = more.first();
  const label = (await b.innerText()).trim();
  await b.scrollIntoViewIfNeeded();
  const box = await b.boundingBox();
  await p.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await p.waitForTimeout(900);
  console.log(`== 2 double click «${label}» at y ${Math.round(box.y)} → ${await where(p)}`);
  console.log((await groups(p)).join('\n'));
  // Back to the list if a detail opened: the breadcrumb root.
  if (/›/.test(await where(p))) { await pickFarm(p, 'Bütün bağlar'); }
  await pickFarm(p, 'QA-SEZON');
  console.log(`== 3a QA-SEZON\n${(await groups(p)).join('\n')}`);
  await pickFarm(p, 'Bütün bağlar');
  console.log(`== 3b all again\n${(await groups(p)).join('\n')}`);
  await p.reload();
  await p.waitForTimeout(2000);
  const login = p.getByRole('button', { name: 'Daxil ol' });
  if (await login.count()) { console.log('== 4 reload: login screen'); await login.click(); await p.waitForTimeout(1500); }
  console.log(`== 4 after reload | ${await farmLabel(p)} | ${await where(p)}`);
  console.log((await groups(p)).join('\n'));
  // 5: under all, «Kvartal əlavə et».
  if (!(await where(p)).startsWith('Bağlar & Torpaq')) await protoNav(p, width, 'Bağlar & Torpaq');
  if (!/Bütün bağlar/.test(await farmLabel(p))) await pickFarm(p, 'Bütün bağlar');
  const add = p.locator('main button', { hasText: /^Kvartal əlavə et$/ });
  if (await add.count()) {
    await add.first().click();
    await p.waitForTimeout(800);
    const drawer = await p.evaluate(() => [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && d.innerText.length > 40).map((d) => d.innerText.replace(/\s+/g, ' ').slice(0, 300))[0] ?? null);
    console.log(`== 5 «Kvartal əlavə et» under all → ${drawer}`);
  }
} finally {
  await browser.close();
}
