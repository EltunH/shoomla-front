// A3-PLL gate: computed styles of the «Kvartallar» card parts the draft inventory has no row for (card header, title,
// search field, group header, row frame, selected row, «+ Əkmə», chevron, empty text) and the KPI cards, both sides.
// Usage: node scripts/parity/a3-pl-list/gate/styles.mjs [proto|app] [width]
// Proto opens QA-SEZON (has empty parcels); app opens Şamaxı Bağı (f2k4 empty).
import { chromium, openApp, openProto, protoFarm, protoNav, PLIST } from '../../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'app';
const W = Number(process.argv[3] ?? 1280);
const PROPS = ['fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'color', 'backgroundColor', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderTopColor', 'borderBottomColor', 'borderRadius', 'rowGap', 'columnGap', 'boxShadow', 'cursor', 'minHeight', 'textTransform', 'flexBasis', 'maxWidth', 'flexWrap'];

const browser = await chromium.launch();
try {
  let page;
  if (side === 'proto') {
    page = await openProto(browser, W);
    await protoNav(page, W);
    await protoFarm(page, 'QA-SEZON');
  } else {
    page = await openApp(browser, '/plantings', W);
    await page.getByRole('button', { name: /Quba Bağı/ }).first().click();
    await page.waitForTimeout(300);
    await page.getByText('Şamaxı Bağı', { exact: true }).last().click();
    await page.waitForTimeout(1200);
  }
  const listSel = side === 'proto' ? PLIST : 'main [class*="flex-[1_1_440px]"]';
  const measure = () =>
    page.evaluate(
      ({ props, side, listSel }) => {
        const pick = (el) => {
          if (!el) return null;
          const c = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          const o = { text: (el.innerText || el.getAttribute('placeholder') || '').replace(/\n+/g, ' / ').slice(0, 30), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
          for (const p of props) o[p] = c[p];
          return o;
        };
        const list = document.querySelector(listSel);
        const header = list.firstElementChild;
        const title = side === 'proto' ? header.querySelector('span') : header.querySelector('h2');
        const icon = header.querySelector('svg');
        const input = header.querySelector('input');
        const inputWrap = input.parentElement;
        const searchIcon = inputWrap.querySelector('svg');
        const group = side === 'proto' ? list.querySelector('div[style*="letter-spacing"]') : list.querySelector('h3');
        const rows = side === 'proto' ? [...list.querySelectorAll('.agri-row')] : [...list.querySelectorAll('li')];
        const add = [...list.querySelectorAll('button')].find((b) => b.innerText.trim() === '+ Əkmə');
        const addRow = add?.closest(side === 'proto' ? '.agri-row' : 'li');
        const chev = rows[0]?.querySelector('svg:last-of-type, i:last-of-type');
        const emptyChip = addRow ? [...addRow.querySelectorAll('span')].find((s) => s.innerText.trim() === '—' && s.children.length === 0 && getComputedStyle(s).borderRadius !== '0px') : null;
        return {
          header: pick(header),
          titleIcon: pick(icon),
          title: pick(title),
          inputWrap: pick(inputWrap),
          input: pick(input),
          searchIcon: pick(searchIcon),
          group: pick(group),
          row0: pick(rows[0]),
          add: pick(add),
          addRow: pick(addRow),
          emptyChip: pick(emptyChip),
          chevron: chev ? { ...pick(chev), stroke: getComputedStyle(chev).stroke } : null,
          rows: rows.length,
        };
      },
      { props: PROPS, side, listSel },
    );
  const out = await measure();
  for (const [key, value] of Object.entries(out)) console.log(key.padEnd(11), JSON.stringify(value));

  // Selected row (click the first row's name) and hover on «+ Əkmə».
  if (W >= 960) {
    const first = side === 'proto' ? page.locator(`${PLIST} .agri-row`).first() : page.locator('main li').first();
    if (side === 'proto') await first.click({ position: { x: 20, y: 10 } });
    else await first.getByRole('button').first().click();
    await page.waitForTimeout(500);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(200);
    const sel = await first.evaluate((e) => {
      const c = getComputedStyle(e);
      return { bg: c.backgroundColor, shadow: c.boxShadow };
    });
    console.log('selected   ', JSON.stringify(sel));
  }
  const add = page.getByRole('button', { name: '+ Əkmə', exact: true }).first();
  if (await add.count()) {
    const before = await add.evaluate((e) => getComputedStyle(e).backgroundColor);
    await add.hover();
    await page.waitForTimeout(250);
    const after = await add.evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, cursor: getComputedStyle(e).cursor, rowBg: getComputedStyle(e.closest('.agri-row, li')).backgroundColor }));
    console.log('add hover  ', before, '->', JSON.stringify(after));
  }
} finally {
  await browser.close();
}
