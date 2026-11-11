// Gate S3 B11c round 2 (G-1, I-22): journal row box on both sides: the first 5 rows' heights, the sum of the first 20,
// each cell's height and padding, the chip's box, display and vertical position inside its row.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b11/gate-journal-r2-rows.mjs [proto|app] [width]
import { chromium, openApp, openProto } from '../proto.mjs';
import { protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();
const measure = (table) => {
  const trs = [...table.querySelectorAll('tbody tr')];
  const tr = trs[0];
  const chip = tr.children[2].querySelector('span');
  const cr = chip.getBoundingClientRect();
  const tr0 = tr.getBoundingClientRect();
  return {
    rows: trs.slice(0, 5).map((e) => +e.getBoundingClientRect().height.toFixed(2)),
    first20: +(trs.slice(0, 20).reduce((s, e) => s + e.getBoundingClientRect().height, 0)).toFixed(1),
    n: trs.length,
    trBorderTop: getComputedStyle(tr).borderTopWidth,
    cells: [...tr.children].map((td) => `${+td.getBoundingClientRect().height.toFixed(2)} ${getComputedStyle(td).padding} lh ${getComputedStyle(td).lineHeight} fs ${getComputedStyle(td).fontSize}`),
    chip: { text: chip.innerText, display: getComputedStyle(chip).display, h: +cr.height.toFixed(2), top: +(cr.top - tr0.top).toFixed(2), bottom: +(tr0.bottom - cr.bottom).toFixed(2), lh: getComputedStyle(chip).lineHeight, va: getComputedStyle(chip).verticalAlign },
  };
};
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    await protoNav(p, width, 'Materiallar & Anbar');
    await p.getByRole('button', { name: /^Tara$/ }).first().click();
    await p.waitForTimeout(800);
    console.log(`P ${width}: ${JSON.stringify(await p.locator('table:has(th:text-is("SƏNƏD"))').evaluate(measure))}`);
  } else {
    p = await openApp(browser, '/materials', width, 900, 'sahib@shoomla.az');
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await p.locator('section:has(h2:text-is("Qəbz jurnalı")) tbody tr').first().waitFor();
    await p.waitForTimeout(400);
    console.log(`A ${width}: ${JSON.stringify(await p.locator('section:has(h2:text-is("Qəbz jurnalı")) table').evaluate(measure))}`);
  }
} finally {
  await browser.close();
}
