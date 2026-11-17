// S3 IM1a own live run: the import modal frame measured element by element on the prototype (owner data, Sahib, Quba
// Bağı, Müştərilər) and on the app (sahib@, Quba Bağı, Müştərilər), empty and with the seven-line «;» sample (P1 of
// reg-import-proto.mjs). Writes out/im1a-geom-{side}-{width}.json; compare with im1a-compare.mjs.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-im/im1a-geom.mjs <proto|app> [width]
import { writeFileSync } from 'node:fs';
import { openFin, finFarm } from '../fin-a/lib.mjs';
import { chromium, openApp } from '../proto.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const phone = width < 820;
const OUT = `scripts/parity/s3-im/out/im1a-geom-${side}-${width}.json`;
const SAMPLE =
  'Ad;Növ;Telefon\nYeni Alıcı MMC;Hüquqi;+994 50 111 22 33\nBakı Marketləri ASC;;+994 1\nX;;\nYeni Alıcı MMC;Fiziki;\nTest Fiziki;Şirkət;\nNömrəsiz;;abc12';

const browser = await chromium.launch();
let p;
if (side === 'proto') {
  p = await openFin(browser, width, { noNav: true });
  await finFarm(p, 'Quba Bağı');
  if (phone) { await p.locator('button:visible').first().click(); await p.waitForTimeout(500); }
  await p.locator('.agri-nav', { hasText: 'Reyestr' }).click();
  await p.waitForTimeout(800);
  if (phone) { await p.mouse.click(380, 600).catch(() => {}); await p.waitForTimeout(400); }
} else {
  p = await openApp(browser, '/registry/customers', width, 900, 'sahib@shoomla.az');
  await p.locator('main h1').first().waitFor();
}

/** Leaf-text and control geometry inside the import card; the same queries on both sides. */
const measure = () =>
  p.evaluate((side) => {
    const overlay =
      side === 'proto'
        ? [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).position === 'fixed' && /rgba\(15, 23, 42, 0\.42\)/.test(getComputedStyle(d).backgroundColor)).at(-1)
        : document.querySelector('[role="dialog"]')?.parentElement;
    if (!overlay) return null;
    const card = side === 'proto' ? overlay.firstElementChild : overlay.querySelector('[role="dialog"]');
    const box = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
    const sty = (e, ks) => { if (!e) return null; const c = getComputedStyle(e); return Object.fromEntries(ks.map((k) => [k, c[k]])); };
    const TEXT = ['fontSize', 'fontWeight', 'color', 'lineHeight'];
    const leaf = (re) => [...card.querySelectorAll('*')].find((e) => re.test(e.innerText?.trim() ?? '') && ![...e.children].some((c) => re.test(c.innerText?.trim() ?? '')));
    const el = (e, ks = TEXT) => (e ? { box: box(e), ...sty(e, ks) } : null);
    const btn = (re) => [...card.querySelectorAll('button')].find((b) => re.test(b.innerText.trim()));
    const svg = card.querySelector('svg, i');
    const title = leaf(/^İmport — /);
    const sw = side === 'proto' ? btn(/İlk sətir başlıqdır/)?.firstElementChild : card.querySelector('[role="switch"]');
    const caption = leaf(/^SÜTUN UYĞUNLAŞDIRMA/);
    const selects = [...card.querySelectorAll('select')];
    return {
      overlay: sty(overlay, ['backgroundColor', 'padding']),
      card: { box: box(card), scrollH: card.scrollHeight, ...sty(card, ['borderRadius', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'maxHeight', 'boxShadow']) },
      iconTile: el(svg?.parentElement, ['backgroundColor', 'borderRadius']),
      icon: el(svg, ['color', 'width']),
      title: el(title),
      sub: el(leaf(/^CSV faylı seçin/)),
      tpl: el(btn(/^Nümunə şablon/), [...TEXT, 'padding', 'borderRadius', 'borderTopColor', 'backgroundColor']),
      textarea: el(card.querySelector('textarea'), [...TEXT, 'padding', 'borderRadius', 'borderTopColor', 'minHeight']),
      file: el(card.querySelector('input[type=file]'), ['fontSize', 'color']),
      switchTrack: el(sw, ['backgroundColor', 'borderRadius']),
      switchLabel: el(leaf(/^İlk sətir başlıqdır$/)),
      empty: el(leaf(/^Hələ data yoxdur/), [...TEXT, 'padding', 'backgroundColor', 'borderTopColor', 'borderRadius']),
      caption: el(caption),
      mapBox: el(caption?.parentElement, ['padding', 'backgroundColor', 'borderTopColor', 'borderRadius', 'marginTop']),
      grid: selects[0] ? { box: box(selects[0].parentElement.parentElement), cols: getComputedStyle(selects[0].parentElement.parentElement).gridTemplateColumns, rowGap: getComputedStyle(selects[0].parentElement.parentElement).rowGap } : null,
      label1: el(selects[0]?.previousElementSibling),
      select1: el(selects[0], ['fontSize', 'padding', 'borderRadius', 'color']),
      select6: el(selects.at(-1), ['fontSize']),
      close: el(btn(/^Bağla$/), [...TEXT, 'padding', 'borderRadius', 'backgroundColor']),
      save: el(btn(/^Yaz — /), [...TEXT, 'padding', 'borderRadius', 'backgroundColor', 'cursor']),
    };
  }, side);

const result = {};
try {
  const open = side === 'proto' ? p.locator('main button', { hasText: /^İmport$/ }).first() : p.getByRole('button', { name: 'İmport' });
  await open.click();
  await p.waitForTimeout(600);
  result.empty = await measure();
  await p.locator('textarea').last().fill(SAMPLE);
  await p.waitForTimeout(500);
  result.rows = await measure();
} catch (e) {
  result.error = e.message.slice(0, 400);
}
writeFileSync(OUT, `${JSON.stringify(result, null, 1)}\n`);
console.log(`wrote ${OUT}${result.error ? ` ERROR ${result.error}` : ''}`);
await browser.close();
