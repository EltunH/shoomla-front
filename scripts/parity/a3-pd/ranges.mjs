// A3-PD slice D3: row ranges (from / to / trees per row, reverse warning, add / remove), «sort/tarix fərqləndir»,
// help text, row strip and axis, both sides. Map: wiki/prototype/Planting Drawer Logic.md §3, §6.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-pd/ranges.mjs [proto|app] [width]
import { chromium, drawerOf, openHeaderCreate, openPlantings, pick, pickerItems, show } from './h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const browser = await chromium.launch();

/** Label, every range line (inputs, styles, warning, diff line), add button, help, strip and axis. */
const rangesState = (p) =>
  drawerOf(p, side).evaluate((root) => {
    const vis = (e) => e && e.offsetParent !== null;
    const css = (e, ...k) => {
      const c = getComputedStyle(e);
      return k.map((x) => c[x]).join(' ');
    };
    const froms = [...root.querySelectorAll('input')].filter((i) => vis(i) && i.placeholder === 'başlanğıc');
    const label = [...root.querySelectorAll('label, legend')].find((l) => vis(l) && l.innerText.trim().startsWith('Cərgələr'));
    const lines = froms.map((from) => {
      const line = from.parentElement;
      const block = line.parentElement;
      const ins = [...line.querySelectorAll('input')];
      const [, to, tpr] = ins;
      const warn = [...block.querySelectorAll('span, p')].find((s) => vis(s) && /Son cərgə başlanğıcdan/.test(s.innerText));
      const toggle = [...block.querySelectorAll('button')].find((b) => vis(b) && /fərqləndir/.test(b.innerText));
      const diffInputs = [...block.querySelectorAll('input')].filter((i) => vis(i) && !ins.includes(i));
      return {
        from: from.value,
        to: `${to?.value} min=${to?.min} [${css(to, 'borderTopColor', 'backgroundColor')}]`,
        tpr: `${tpr?.value} ph="${tpr?.placeholder}" [${css(tpr, 'borderTopWidth', 'borderTopColor', 'backgroundColor')}]`,
        remove: [...line.querySelectorAll('button')].filter(vis).length,
        warn: warn ? `${warn.innerText.trim()} [${css(warn, 'fontSize', 'fontWeight', 'color')}]` : null,
        toggle: toggle ? `${toggle.innerText.trim()} [${css(toggle, 'fontSize', 'fontWeight', 'color')}]` : null,
        diff: diffInputs.map((i) => `${i.type}:${i.placeholder || i.title}=${i.value}`),
      };
    });
    const add = [...root.querySelectorAll('button')].find((b) => vis(b) && /İnterval əlavə et/.test(b.innerText));
    const help = [...root.querySelectorAll('div, p')].find((d) => vis(d) && d.innerText.trim().startsWith('Yaşıl xana'));
    // The deepest element whose text is exactly the axis (an ancestor holding only the bar and the axis matches too).
    const axis = [...root.querySelectorAll('div, p')].findLast((d) => vis(d) && /^cərgə 1\s*cərgə \d+$/.test(d.innerText.trim()));
    const bar = axis?.previousElementSibling;
    const segs = bar
      ? [...bar.children].map((s) => `${s.title || s.getAttribute('aria-label')} ${getComputedStyle(s).backgroundColor} grow=${getComputedStyle(s).flexGrow}`)
      : null;
    return {
      label: label?.innerText.replace(/\s+/g, ' ').trim(),
      lines,
      add: add ? `${add.innerText.trim()} [${css(add, 'borderTopStyle', 'borderTopColor', 'color', 'fontSize')}]` : null,
      help: help?.innerHTML.replace(/\s+/g, ' ').replace(/ style="[^"]*"/g, '').replace(/ class="[^"]*"/g, ''),
      bar: bar ? `${css(bar, 'height', 'borderTopLeftRadius', 'borderTopColor')}` : null,
      segs,
      axis: axis?.innerText.replace(/\s+/g, ' | '),
      axisCss: axis ? css(axis, 'fontSize', 'color', 'marginTop') : null,
    };
  });

const d = (p) => drawerOf(p, side);
const fillRange = async (p, i, from, to, tpr) => {
  if (from !== undefined) await d(p).getByPlaceholder('başlanğıc').nth(i).fill(from);
  if (to !== undefined) await d(p).getByPlaceholder('son').nth(i).fill(to);
  if (tpr !== undefined) await d(p).locator('[title^="Hər cərgədə ağac sayı"]').nth(i).fill(tpr);
  await p.waitForTimeout(700);
};
const click = async (p, re, nth = 0) => {
  await d(p).getByRole('button', { name: re }).nth(nth).click();
  await p.waitForTimeout(400);
};

try {
  const p = await openPlantings(browser, side, width);
  await openHeaderCreate(p, side);
  show('1 open', await rangesState(p));
  await pick(p, side, 'sort axtar…', 'Golden');
  await fillRange(p, 0, '1', '5');
  show('2 rows 1-5', await rangesState(p));
  await fillRange(p, 0, '9', '3');
  show('3 reversed 9-3', await rangesState(p));
  await fillRange(p, 0, '0', '5');
  show('4 rows 0-5', await rangesState(p));
  await fillRange(p, 0, '80', '99');
  show('5 rows 80-99', await rangesState(p));
  await fillRange(p, 0, '5', '');
  show('6 from only 5', await rangesState(p));
  await fillRange(p, 0, '1', '5', '3');
  show('7 rows 1-5, 3 a row', await rangesState(p));
  await click(p, /İnterval əlavə et/);
  show('8 added a range', await rangesState(p));
  await fillRange(p, 1, '6', '9');
  show('9 second range 6-9', await rangesState(p));
  await click(p, /sort\/tarix fərqləndir/, 1);
  show('10 diff on, range 2', await rangesState(p));
  // The range sort picker: the second «sort axtar…» input of the drawer.
  await d(p).getByPlaceholder('sort axtar…').nth(1).click();
  await p.waitForTimeout(300);
  show('11 range picker items', await pickerItems(p, side));
  const opt =
    side === 'app'
      ? p.getByRole('option', { name: 'Gala', exact: true })
      : p.locator('[data-selbox] > div > div').filter({ hasText: /^Gala$/ });
  await opt.first().click();
  await p.waitForTimeout(500);
  show('12 range 2 sort Gala', await rangesState(p));
  await click(p, /fərqləndirməni ləğv et/);
  show('13 diff off', await rangesState(p));
  await click(p, /sort\/tarix fərqləndir/, 1);
  show('14 diff on again (cleared?)', await rangesState(p));
  await d(p).locator('button').filter({ has: p.locator('svg.lucide-trash-2, [data-lucide="trash-2"]') }).first().click().catch(async () => {
    await d(p).getByRole('button', { name: /sil|Sil|remove/i }).first().click();
  });
  await p.waitForTimeout(400);
  show('15 removed range 1', await rangesState(p));
} finally {
  await browser.close();
}
