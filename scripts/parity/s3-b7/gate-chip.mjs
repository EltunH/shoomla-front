// S3 B7 gate round 1: the archive chip, its parts and the summary chip measured on both sides (computed styles and
// boxes), plus a double click on «Cari sezona qayıt».
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b7/gate-chip.mjs [width] [proto|app|both]
import { openFin, show } from '../fin-a/lib.mjs';
import { chromium, login } from '../s3-b4/gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const side = process.argv[3] ?? 'both';
const browser = await chromium.launch();

const measure = (p) =>
  p.evaluate(() => {
    const chip = [...document.querySelectorAll('div')].find((e) => e.offsetParent && /ARXİV/.test(e.innerText) && e.innerText.length < 160 && getComputedStyle(e).backgroundColor === 'rgb(255, 251, 235)' && [...e.children].some((c) => c.tagName === 'BUTTON'));
    if (!chip) return null;
    const box = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return `${e.tagName.toLowerCase()} «${e.innerText.trim()}» x${Math.round(r.x)} y${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} ${c.fontSize}/${c.fontWeight} ${c.color} bg ${c.backgroundColor} pad ${c.padding} r ${c.borderRadius} b ${c.borderTopWidth} ${c.borderTopColor} ${c.cursor}`; };
    const c = getComputedStyle(chip);
    const sum = [...document.querySelectorAll('span')].find((e) => e.offsetParent && /^(Bütün sezonlar cari|qalan \d+ sezon cari)/.test(e.innerText.trim()));
    const row = chip.parentElement.getBoundingClientRect();
    return {
      chip: box(chip), gap: c.gap, wrap: c.flexWrap,
      parts: [...chip.querySelectorAll(':scope > *, :scope > * > *')].filter((e) => e.offsetParent).map(box),
      summary: sum ? box(sum) : null,
      row: `${Math.round(row.x)},${Math.round(row.y)} ${Math.round(row.width)}x${Math.round(row.height)}`,
      scroll: `${document.documentElement.scrollWidth}/${innerWidth}`,
    };
  });

async function protoRun() {
  const p = await openFin(browser, width, { tab: 'Maya', farm: 'QA-SEZON' });
  if (width < 960) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Əkmələr' }).first().click();
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: 'İdarə et ›' }).first().click();
  await p.waitForTimeout(500);
  await p.getByRole('button', { name: /Arxiv: 1 bağlı sezon/ }).first().click();
  await p.waitForTimeout(300);
  const v = p.getByRole('button', { name: 'Mayaya bax' }).first();
  show('PR view button', await v.evaluate((b) => { const r = b.getBoundingClientRect(); const c = getComputedStyle(b); return `${Math.round(r.width)}x${Math.round(r.height)} ${c.fontSize}/${c.fontWeight} ${c.color} ${c.borderTopColor} r${c.borderRadius} pad ${c.padding}`; }));
  await v.click();
  await p.waitForTimeout(1000);
  show(`PR chip ${width}`, await measure(p));
  await p.context().close();
}
async function appRun() {
  const p = await login(browser, { width, path: '/finance?tab=cost-price' });
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.getByRole('link', { name: 'Sezonları idarə et' }).click();
  await p.waitForTimeout(900);
  await p.getByRole('button', { name: 'İdarə et ›' }).first().click();
  await p.waitForTimeout(600);
  await p.getByRole('button', { name: /Arxiv: 1 bağlı sezon/ }).first().click();
  const v = p.getByRole('link', { name: 'Mayaya bax' }).first();
  show('AP view link', await v.evaluate((b) => { const r = b.getBoundingClientRect(); const c = getComputedStyle(b); return `${Math.round(r.width)}x${Math.round(r.height)} ${c.fontSize}/${c.fontWeight} ${c.color} ${c.borderTopColor} r${c.borderRadius} pad ${c.padding}`; }));
  await v.click();
  await p.getByRole('heading', { name: /Maya dəyəri/ }).waitFor();
  await p.waitForTimeout(1000);
  show(`AP chip ${width}`, await measure(p));
  await p.getByRole('button', { name: 'Cari sezona qayıt' }).dblclick();
  await p.waitForTimeout(800);
  show('AP after dblclick back', await p.evaluate(() => {
    const h = [...document.querySelectorAll('button')].find((b) => /Maya hesabında diqqət/.test(b.innerText));
    return { attention: h?.getAttribute('aria-expanded'), chips: [...document.querySelectorAll('[role="group"]')].filter((e) => /ARXİV/.test(e.innerText)).length, focus: document.activeElement?.tagName + ' ' + (document.activeElement?.innerText ?? '').slice(0, 40) };
  }));
  await p.context().close();
}

try {
  if (side !== 'app') await protoRun();
  if (side !== 'proto') await appRun();
} finally {
  await browser.close();
}
