// Gate Y-4 round 2: the Maya explain filter opened from a kvartal sort row (P:12178 `open` → myKv, mySort, tip and
// search cleared; P:12613 filter), and that a pool-only kvartal (no sort table) offers no explain path.
// For each kvartal: open it, click every sort row in turn, read the explain filters and the count line, close it.
// Usage: SHOOMLA_OWNER_DATA=<file> node --import ./scripts/parity/a3-fw/gate-att/r2/nohmr.mjs \
//          scripts/parity/fin-m/gate-y4/r2/explain.mjs <proto|app> [width]
import { chromium, openProto, openApp, protoNav } from '../../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();
try {
  let p;
  if (side === 'proto') {
    p = await openProto(browser, width);
    p.on('dialog', (d) => d.dismiss());
    await protoNav(p, width, 'Maliyyə');
    await p.getByText('Maya', { exact: true }).last().click();
    await p.waitForTimeout(1000);
  } else {
    p = await openApp(browser, '/finance?tab=cost-price', width);
    await p.waitForTimeout(1500);
  }
  const filters = () =>
    p.evaluate((side) => {
      if (side === 'proto') {
        const sel = [...document.querySelectorAll('select')].find((s) => [...s.options].some((o) => o.text === 'Bütün kvartallar'));
        const sortIn = document.querySelector('input[placeholder^="sort axtar"]');
        const tip = sel && [...sel.parentElement.querySelectorAll('select')].filter((s) => s !== sel)[0];
        const q = sel?.parentElement.querySelector('input[type="text"]:not([data-selbox] input), input:not([data-selbox] input)');
        const count = [...document.querySelectorAll('span, div')].filter((e) => e.offsetParent && /qeyd · \d+ sətir|qeyd ·/.test(e.innerText) && e.children.length === 0).map((e) => e.innerText.trim()).slice(0, 2);
        return { kv: sel?.selectedOptions[0]?.text, sort: sortIn?.value, tip: tip?.selectedOptions[0]?.text, q: q?.value, count };
      }
      const kv = document.querySelector('select[aria-label="Bütün kvartallar"]');
      const sort = document.querySelector('input[aria-label="Bütün sortlar"], [aria-label="Bütün sortlar"] input');
      const box = kv?.parentElement;
      const tip = box && [...box.querySelectorAll('select')].filter((s) => s !== kv)[0];
      const q = box?.querySelector('input[type="search"], input:not([aria-label="Bütün sortlar"])');
      const count = [...document.querySelectorAll('span')].filter((e) => e.offsetParent && /qeyd ·/.test(e.innerText) && e.children.length === 0).map((e) => e.innerText.trim()).slice(0, 2);
      return { kv: kv?.selectedOptions[0]?.text, sort: sort?.value, tip: tip?.selectedOptions[0]?.text, q: q?.value, count };
    }, side);
  // Prototype: show every kvartal first.
  if (side === 'proto') {
    for (let i = 0; i < 4; i++) {
      const more = p.locator('button', { hasText: /kvartal göstər/ });
      if (!(await more.count())) break;
      await more.click();
      await p.waitForTimeout(400);
    }
  }
  const names =
    side === 'proto'
      ? await p.locator('.agri-row').filter({ hasText: /kvartal/ }).filter({ hasText: /[▼▲]/ }).evaluateAll((rs) => rs.filter((r) => getComputedStyle(r).display === 'grid').map((r) => r.firstElementChild.innerText.trim()))
      : await p.evaluate(() => [...document.querySelectorAll('button[aria-expanded]')].map((b) => b.getAttribute('aria-label')).filter((n) => /kvartal/i.test(n ?? '')));
  show('start filters', await filters());
  for (const name of names) {
    const row =
      side === 'proto'
        ? p.locator('.agri-row').filter({ has: p.locator(`span[title="${name}"]`) }).first()
        : p.getByRole('button', { name, exact: true }).first();
    await row.click();
    await p.waitForTimeout(400);
    const detail = side === 'proto' ? row.locator('xpath=following-sibling::*[1]') : row.locator('xpath=../following-sibling::*[1]');
    const sortRows = detail.locator('tbody tr');
    const n = await sortRows.count();
    const out = { name, sortRows: n, picks: [] };
    for (let i = 0; i < n; i++) {
      const label = (await sortRows.nth(i).innerText()).split('\t')[0].trim();
      await sortRows.nth(i).click();
      await p.waitForTimeout(700);
      out.picks.push({ sort: label, filters: await filters() });
    }
    out.notes = await detail.evaluate((d) => [...d.querySelectorAll('div, p')].filter((e) => /^(Xərc yığılır|Diqqət: )/.test(e.innerText.trim()) && !e.querySelector('div, p')).map((e) => e.innerText.trim().slice(0, 30))).catch(() => null);
    show('kv', out);
    // Close it again (still open after the sort-row clicks?).
    const open = await (side === 'proto' ? row.evaluate((r) => /▲/.test(r.innerText)) : row.getAttribute('aria-expanded').then((v) => v === 'true'));
    if (open) {
      await row.click();
      await p.waitForTimeout(300);
    }
  }
} finally {
  await browser.close();
}
