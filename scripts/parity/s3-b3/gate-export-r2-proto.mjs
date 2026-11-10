// S3 B3 part 2 gate round 2 (prototype, owner data): the Maliyyə header «İxrac» (P:274-276, P:17127-17129) on every
// Maliyyə tab — style / box, the type it opens on, the hint or note — and on Ziyan with each journal filter (chip,
// search, dates) compared with the «CSV» drawer; roles that see the header.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b3/gate-export-r2-proto.mjs [width] [part: all|tabs|ziyan|roles]
import { chromium, openFin, finTab, show, LOGINS } from '../fin-a/lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();
const hdr = (p) => p.locator('button[title="Bu tabın hesabatını CSV kimi çıxar"]').first();
const sel = (p) => p.locator('select').filter({ has: p.locator('option[value="ziyan"]') }).first();
const hint = (p) =>
  p.evaluate(() => [...document.querySelectorAll('div')].filter((x) => x.offsetParent && /sətir\. «İxrac et» faylı yükləyir\.$/.test(x.innerText.trim())).at(-1)?.innerText.trim() ?? null);
const cancel = (p) => p.getByRole('button', { name: /^Ləğv et$/ }).last();
const hdrStyle = (p) =>
  hdr(p).evaluate((b) => {
    const c = getComputedStyle(b); const r = b.getBoundingClientRect();
    return `${b.innerText.trim()} visible=${!!b.offsetParent} ${Math.round(r.width)}x${Math.round(r.height)} ${c.fontSize}/${c.fontWeight} ${c.color} pad ${c.padding} r ${c.borderRadius} border ${c.borderTopColor} bg ${c.backgroundColor} gap ${c.gap} cursor ${c.cursor}`;
  }).catch(() => null);

if (part === 'all' || part === 'tabs') {
  const p = await openFin(browser, width, { farm: 'Quba Bağı' });
  for (const tab of ['Gəlir', 'Məsrəf', 'Kassa', 'Maya', 'Sərmayə', 'Göndərmələr', 'Saxlama lotları', 'Ziyan']) {
    await finTab(p, tab);
    const style = await hdrStyle(p);
    await hdr(p).click({ force: true }).catch(() => {});
    await p.waitForTimeout(500);
    const type = await sel(p).inputValue().catch(() => null);
    const h = await hint(p);
    show(`T ${tab}`, { style, type, hint: h });
    await cancel(p).click().catch(() => {});
    await p.waitForTimeout(300);
  }
  await p.context().close();
}

if (part === 'all' || part === 'ziyan') {
  const p = await openFin(browser, width, { tab: 'Ziyan', farm: 'Quba Bağı' });
  const both = async (tag) => {
    await p.waitForTimeout(400);
    await hdr(p).click({ force: true });
    await p.waitForTimeout(400);
    const viaHdr = [await sel(p).inputValue().catch(() => null), await hint(p)];
    await cancel(p).click();
    await p.waitForTimeout(300);
    await p.locator('button[title^="Ziyan jurnalını CSV"]').first().click();
    await p.waitForTimeout(400);
    const viaCsv = await hint(p);
    await cancel(p).click();
    await p.waitForTimeout(300);
    show(tag, { header: viaHdr, csv: viaCsv, equal: viaHdr[1] === viaCsv });
  };
  await both('Z0 no filter');
  await p.getByRole('button', { name: /^Material · / }).first().click();
  await both('Z1 chip Material');
  await p.getByRole('button', { name: /^Material · / }).first().click();
  await p.locator('input[placeholder="axtar: obyekt, səbəb, kim…"]').fill('test');
  await both('Z2 search test');
  await p.locator('input[placeholder="axtar: obyekt, səbəb, kim…"]').fill('');
  await p.locator('input[title="Başlanğıc tarix"]').fill('2026-08-04');
  await p.locator('input[title="Son tarix"]').fill('2026-08-04');
  await both('Z3 dates 04.08');
  await p.context().close();
}

if (part === 'all' || part === 'roles') {
  for (const [who, email] of Object.entries(LOGINS)) {
    const p = await openFin(browser, width, { email, tab: 'Ziyan' });
    const nav = await p.locator('.agri-nav', { hasText: 'Maliyyə' }).count();
    const style = await hdrStyle(p);
    let type = null;
    if (style) {
      await hdr(p).click({ force: true }).catch(() => {});
      await p.waitForTimeout(500);
      type = await sel(p).inputValue().catch(() => null);
    }
    show(`R ${who}`, { nav, header: style, type, hint: await hint(p) });
    await p.context().close();
  }
}
await browser.close();
