// Gate S3 B11c round 2 (G-5, G-6, Modal `sections`): box model of the two sectioned Tara cards on both sides, the
// location detail (P:6383-6426, first balance row) and «Tara qəbzi — {id}» (P:6427-6447, first journal row): card box,
// padding and borders (the `.agri-modal-card` rules P:37-38, P:56 included), header / body / footer, title x, first row
// x and width, key widths.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-journal-r2-cards.mjs [proto|app] [width]
import { chromium, openApp, openProto } from '../proto.mjs';
import { protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
const measure = (card) => {
  const box = (e) => {
    const r = e.getBoundingClientRect();
    const c = getComputedStyle(e);
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), pad: c.padding, bt: c.borderTopWidth, bb: c.borderBottomWidth };
  };
  const parts = [...card.children].filter((e) => e.getBoundingClientRect().height > 0);
  const title = [...card.querySelectorAll('h2, div, span')].find((e) => e.children.length === 0 && /\S/.test(e.innerText) && e.getBoundingClientRect().height > 0 && parseFloat(getComputedStyle(e).fontSize) === 16);
  const body = parts[1];
  const row = body && [...body.querySelectorAll('li, div')].find((e) => e.getBoundingClientRect().height > 20 && e.getBoundingClientRect().width > 200 && e.children.length >= 2);
  const btn = [...card.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Bağla');
  return {
    card: box(card),
    parts: parts.map(box),
    title: title && { text: title.innerText.slice(0, 40), x: Math.round(title.getBoundingClientRect().x) },
    firstRow: row && box(row),
    keys: body && [...body.querySelectorAll('li > span:first-child, div[style*="justify-content:space-between"] > span:first-child')].map((k) => `${k.innerText} ${Math.round(k.getBoundingClientRect().width)}x${Math.round(k.getBoundingClientRect().height)}`).slice(0, 14),
    btn: btn && box(btn),
  };
};
try {
  if (side === 'proto') {
    const p = await openProto(browser, width);
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await p.waitForTimeout(700);
    await p.locator('div[title="Klik — ətraflı"]').first().click();
    await p.waitForTimeout(500);
    show(`P ${width} location`, await p.locator('.agri-modal-card').last().evaluate(measure));
    await p.locator('div.agri-modal-card button', { hasText: /^Bağla$/ }).last().click();
    await p.waitForTimeout(300);
    await p.locator('tr.agri-row').first().click();
    await p.waitForTimeout(500);
    show(`P ${width} receipt`, await p.locator('.agri-modal-card').last().evaluate(measure));
  } else {
    const p = await openApp(browser, '/materials', width, 900, 'sahib@shoomla.az');
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await p.waitForTimeout(1200);
    await p.locator('section', { has: p.getByRole('heading', { name: 'Balans — kimdə nə var' }) }).locator('li > button').first().click();
    await p.waitForTimeout(700);
    show(`A ${width} location`, await p.getByRole('dialog').evaluate(measure));
    await p.getByRole('dialog').getByRole('button', { name: 'Bağla' }).click();
    await p.waitForTimeout(300);
    await p.locator('section:has(h2:text-is("Qəbz jurnalı")) tbody tr').first().click();
    await p.getByRole('dialog').getByText('Nə vaxt').waitFor();
    await p.waitForTimeout(300);
    show(`A ${width} receipt`, await p.getByRole('dialog').evaluate(measure));
  }
} finally {
  await browser.close();
}
