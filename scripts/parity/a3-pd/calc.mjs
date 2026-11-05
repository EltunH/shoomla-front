// A3-PD slice D2: mode cards, «Canlı hesablama» (rows, trees, area), NEW mode sapling stock and status, both sides.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/calc.mjs [proto|app] [width]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, show } from './h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

const cardState = (p) =>
  drawerOf(p, side).evaluate((root) => {
    const cards = [...root.querySelectorAll('button')].filter(
      (b) => b.offsetParent && /Mövcud əkinin qeydi|Yeni əkin/.test(b.innerText) && !/Yeni əkmə/.test(b.innerText),
    );
    return cards.map((b) => {
      const c = getComputedStyle(b);
      const r = b.getBoundingClientRect();
      const svg = b.querySelector('svg');
      const spans = [...b.querySelectorAll('span, div, p')].filter((e) => e.children.length === 0 && e.innerText.trim());
      const title = spans[0];
      const desc = spans[spans.length - 1];
      const st = (e) => (e ? `${getComputedStyle(e).fontSize}/${getComputedStyle(e).fontWeight} ${getComputedStyle(e).color}` : null);
      return {
        text: b.innerText.replace(/\n+/g, ' | '),
        box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
        border: `${c.borderTopWidth} ${c.borderTopColor}`,
        bg: c.backgroundColor,
        radius: c.borderTopLeftRadius,
        pad: `${c.paddingTop} ${c.paddingLeft}`,
        icon: svg ? `${Math.round(svg.getBoundingClientRect().width)} ${getComputedStyle(svg).color}` : null,
        title: st(title),
        desc: st(desc),
        cursor: c.cursor,
      };
    });
  });

const calcState = (p) =>
  drawerOf(p, side).evaluate((root) => {
    const heads = [...root.querySelectorAll('div, p, h3')].filter((e) => e.innerText?.trim().startsWith('Canlı hesablama'));
    const head = heads.find((e) => e.querySelector(':scope > svg')) ?? heads.at(-1);
    if (!head) return null;
    const box = head.parentElement;
    const c = getComputedStyle(box);
    const cells = [...box.querySelectorAll('div, dt')]
      .filter((e) => /^(Seçilən cərgə|Ağac|Sahə)$/.test(e.innerText?.trim()))
      .map((label) => {
        const value = label.nextElementSibling;
        return `${label.innerText.trim()}=${value?.innerText.trim()} (${value ? getComputedStyle(value).fontSize + '/' + getComputedStyle(value).fontWeight : ''})`;
      });
    const stockLabel = [...box.querySelectorAll('span, p, div')].filter((e) => /^Anbarda ting/.test(e.innerText?.trim()) && !e.innerText.trim().includes(String.fromCharCode(10)));
    const stock = stockLabel.at(-1)?.closest('span, p') ?? stockLabel.at(-1);
    const stockValue = stock?.nextElementSibling;
    const status = [...box.querySelectorAll('span, p, div')].filter((e) => e.children.length === 0 && /Anbardan çıxış yoxdur|Anbarda kifayət edir|Çatmır/.test(e.innerText));
    let s = status[0];
    while (s && s !== box && getComputedStyle(s).backgroundColor === 'rgba(0, 0, 0, 0)') s = s.parentElement;
    const sc = s ? getComputedStyle(s) : null;
    return {
      head: head.innerText.replace(/\n+/g, ' '),
      box: `${c.backgroundColor} ${c.borderTopColor} r${c.borderTopLeftRadius} p${c.paddingTop}`,
      cells,
      stock: stock ? `${stock.innerText.trim()} = ${stockValue?.innerText.trim()} (${stockValue ? getComputedStyle(stockValue).fontSize + ' ' + getComputedStyle(stockValue).color : ''})` : null,
      status: s ? `${s.innerText.trim()} [${sc.backgroundColor} ${sc.color} ${sc.fontSize}/${sc.fontWeight} p${sc.paddingTop} ${sc.paddingLeft} r${sc.borderTopLeftRadius}]` : null,
    };
  });

const typeRange = async (p, from, to, tpr) => {
  const d = drawerOf(p, side);
  await d.getByPlaceholder('başlanğıc').first().fill(from);
  await d.getByPlaceholder('son').first().fill(to);
  if (tpr !== undefined) await d.locator('[title^="Hər cərgədə ağac sayı"]').first().fill(tpr);
  await p.waitForTimeout(700);
};
const clickCard = async (p, name) => {
  await drawerOf(p, side).getByRole('button', { name: new RegExp(name) }).first().click();
  await p.waitForTimeout(500);
};

try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  show('1 cards on open', await cardState(p));
  show('1 calc on open', await calcState(p));
  await clickCard(p, 'Yeni əkin');
  show('2 cards after Yeni əkin', await cardState(p));
  show('2 calc NEW, no rows', await calcState(p));
  await pick(p, side, 'sort axtar…', 'Golden');
  await typeRange(p, '1', '2');
  show('3 calc NEW rows 1-2', await calcState(p));
  await typeRange(p, '1', '84');
  show('4 calc NEW rows 1-84', await calcState(p));
  await typeRange(p, '1', '84', '1');
  show('4b calc NEW rows 1-84, 1 per row', await calcState(p));
  await typeRange(p, '5', '', '');
  show('5 from only', await calcState(p));
  await typeRange(p, '', '7', '');
  show('5b to only', await calcState(p));
  await typeRange(p, '9', '3', '');
  show('6 reversed', await calcState(p));
  await typeRange(p, '0', '3', '');
  show('6b from 0', await calcState(p));
  await typeRange(p, '80', '99', '');
  show('6c beyond rows', await calcState(p));
  await typeRange(p, '1.5', '3', '');
  show('6d decimal', await calcState(p));
  await drawerOf(p, side).locator('select').nth(1).selectOption({ index: 1 });
  await typeRange(p, '1', '2', '');
  show('7 section 1 rows 1-2', await calcState(p));
  await pick(p, side, 'məhsul axtar…', 'Şaftalı');
  show('8 product Şaftalı (no sapling)', await calcState(p));
  await clickCard(p, 'Mövcud əkinin qeydi');
  show('9 back to retro', { cards: await cardState(p), calc: await calcState(p) });
} finally {
  await browser.close();
}
