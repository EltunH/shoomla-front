// Gate S3 B11d1 (round 1): «Tara qəbzi» geometry on both sides at one width: header title / sub, every row's top and
// height, the date row, the card per kind (gonder, satis 1, qayit, itki, alis), the phone layout.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-receipt-geo.mjs [width]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const wait = (p, ms = 450) => p.waitForTimeout(ms);

const geo = (p, cardSel) =>
  p.evaluate((cardSel) => {
    const c = [...document.querySelectorAll(cardSel)].at(-1);
    if (!c) return null;
    const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
    const st = (e) => { if (!e) return null; const s = getComputedStyle(e); return `${r(e)} ${s.fontSize}/${s.fontWeight} lh ${s.lineHeight} c ${s.color}`; };
    const leaf = (re) => [...c.querySelectorAll('div, span, p, h2')].find((e) => re.test(e.innerText?.trim() ?? '') && ![...e.children].some((k) => re.test(k.innerText?.trim() ?? '')));
    const cb = c.getBoundingClientRect();
    return {
      card: r(c), vw: innerWidth, docScrollW: document.documentElement.scrollWidth,
      title: st(leaf(/^Tara qəbzi$/)), sub: st(leaf(/^hərəkət yalnız qəbzlə/)),
      rows: [...c.querySelectorAll('label, input, select, [data-testid], button')].filter((e) => e.offsetParent).map((e) => `${(e.innerText || e.value || e.tagName).trim().slice(0, 18)} ${Math.round(e.getBoundingClientRect().y - cb.y)}+${Math.round(e.getBoundingClientRect().height)} x${Math.round(e.getBoundingClientRect().x - cb.x)} w${Math.round(e.getBoundingClientRect().width)}`),
    };
  }, cardSel);

async function run(side) {
  const isProto = side === 'proto';
  const p = isProto ? await openProto(browser, width) : await openApp(browser, '/materials', width);
  const cardSel = isProto ? 'div.agri-modal-card' : '[role=dialog]';
  if (isProto) { await protoNav(p, width, 'Materiallar & Anbar'); await p.getByRole('button', { name: /^Tara$/ }).first().click(); }
  else { await p.getByText('Anbarda', { exact: true }).first().waitFor(); await p.getByRole('button', { name: 'Tara', exact: true }).click(); }
  await wait(p, 900);
  await p.getByRole('button', { name: /Yeni tara qəbzi/ }).click();
  await wait(p, 900);
  show(`${side} gonder`, await geo(p, cardSel));
  const sel = (i) => p.locator(cardSel).last().locator('select').nth(i);
  const qty = p.locator(cardSel).last().locator('input[type=number]').first();
  await qty.fill('1'); await qty.dispatchEvent('change'); await wait(p);
  for (const k of ['satis', 'qayit', 'itki', 'alis', 'qaldi', 'kocur']) {
    await sel(0).selectOption(k);
    await wait(p, 600);
    const g = await geo(p, cardSel);
    show(`${side} ${k}`, { card: g.card, docScrollW: g.docScrollW, rows: k === 'satis' ? g.rows : undefined });
  }
  await p.close();
}

try {
  await run('proto');
  await run('app');
} finally {
  await browser.close();
}
