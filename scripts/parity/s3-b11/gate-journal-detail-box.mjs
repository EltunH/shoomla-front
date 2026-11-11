// Gate S3 B11c (round 1): «Tara qəbzi — {id}» box model on both sides (P:6427-6447, P:36-59): card, header, body,
// footer heights and paddings, first row box, key / value widths. Usage:
// SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-journal-detail-box.mjs [proto|app] [width]
import { chromium, openProto, openApp, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const measure = (p) => p.evaluate(() => {
  const card = document.querySelector('[role="dialog"]') ?? [...document.querySelectorAll('.agri-modal-card')].find((e) => /Tara qəbzi — /.test(e.innerText));
  const parts = [...card.children].filter((e) => e.getBoundingClientRect().height > 0);
  const box = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return { tag: e.tagName, y: Math.round(r.y), h: Math.round(r.height), w: Math.round(r.width), pad: c.padding, border: `${c.borderTopWidth} ${c.borderTopColor} / ${c.borderBottomWidth} ${c.borderBottomColor}` }; };
  const row = [...card.querySelectorAll('li, div')].find((d) => d.children.length === 2 && /^Sənəd №$/.test(d.children[0].innerText));
  return { card: box(card), parts: parts.map(box), firstRow: row && { ...box(row), x: Math.round(row.getBoundingClientRect().x), cardX: Math.round(card.getBoundingClientRect().x) } };
});
try {
  if (side === 'proto') {
    const p = await openProto(browser, width);
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await p.waitForTimeout(700);
    await p.locator('tr.agri-row').first().click();
    await p.waitForTimeout(500);
    show(`P ${width}`, await measure(p));
  } else {
    const p = await openApp(browser, '/materials', width, 900);
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    const sec = p.locator('section:has(h2:text-is("Qəbz jurnalı"))');
    await sec.locator('tbody tr').first().click();
    await p.getByRole('dialog').getByText('Nə vaxt').waitFor();
    await p.waitForTimeout(300);
    show(`A ${width}`, await measure(p));
  }
} finally {
  await browser.close();
}
