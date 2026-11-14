// S3 B15b: the app's «Sahədəki materiallar» block after the slice: head, hint, rows, buttons (box, fonts, colours),
// the return dialog (box, texts, red line), one return of 5 on «Məftil» (toast, row, count), the next kvartal with the
// flag kept, the roles' read-only list, «Bütün bağlar», scroll width. Writes to the mock only (reset on reload).
// Usage: node cells-app-b15b.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const settle = (p, ms = 1500) => p.waitForTimeout(ms);
const measure = (p) =>
  p.evaluate(() => {
    const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; };
    const sty = (e) => { const c = getComputedStyle(e); return `${c.fontSize}/${c.fontWeight} ${c.color}`; };
    const block = document.querySelector('[data-field-materials]');
    if (!block) return { block: null, scroll: `${document.documentElement.scrollWidth} / ${innerWidth}` };
    const b = getComputedStyle(block);
    const head = block.querySelector('button');
    const h = getComputedStyle(head);
    const caret = head.querySelector('svg:last-child');
    const hint = block.querySelector('p');
    const out = {
      block: `mt ${b.marginTop} pt ${b.paddingTop} border ${b.borderTopWidth} ${b.borderTopColor}`,
      head: `«${head.innerText}» ${box(head)} min-h ${h.minHeight} bg ${h.backgroundColor} cursor ${h.cursor} gap ${h.columnGap} expanded ${head.getAttribute('aria-expanded')} | text ${sty(head.querySelector('span'))} | caret rotate ${getComputedStyle(caret).rotate} ${getComputedStyle(caret).transitionDuration}`,
      hint: hint ? `${sty(hint)} line ${getComputedStyle(hint).lineHeight} m ${getComputedStyle(hint).margin}` : null,
      rows: [...block.querySelectorAll('li')].map((li) => {
        const [name, sub] = li.querySelectorAll('div > div');
        const buttons = [...li.querySelectorAll('button')].map((x) => { const c = getComputedStyle(x); return `${x.innerText} ${box(x)} r ${c.borderRadius} pad ${c.padding} ${c.fontSize}/${c.fontWeight} ${c.backgroundColor} ${c.color} ${c.borderTopColor} cursor ${c.cursor}`; });
        return `${box(li)} pad ${getComputedStyle(li).padding} | ${name.innerText} ${sty(name)} | ${sub.innerText} ${sty(sub)} | ${buttons.join(' ; ')}`;
      }),
      scroll: `${document.documentElement.scrollWidth} / ${innerWidth}`,
    };
    return out;
  });
const dialog = (p) =>
  p.evaluate(() => {
    const d = document.querySelector('[role=dialog]');
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const buttons = [...d.querySelectorAll('button')].map((x) => { const c = getComputedStyle(x); return `${x.innerText} ${c.backgroundColor} ${c.color} ${c.cursor}`; });
    return `${Math.round(r.width)}x${Math.round(r.height)} | ${d.innerText.replace(/\n+/g, ' | ')} | ${buttons.join(' ; ')}`;
  });

try {
  let p = await openApp(browser, '/orchards/f1k1', width, 900, 'sahib@shoomla.az');
  await settle(p, 4000);
  show('S f1k1 closed', await measure(p));
  const head = p.locator('[data-field-materials] > button');
  await head.click(); await settle(p, 400);
  show('S f1k1 open', await measure(p));
  await head.dblclick(); await settle(p, 400);
  show('S f1k1 dblclick expanded', await head.getAttribute('aria-expanded'));
  const row = p.locator('[data-field-materials] li').filter({ hasText: 'Məftil' });
  await row.getByRole('button', { name: 'Anbara qaytar' }).click(); await settle(p, 500);
  show('S return dialog', await dialog(p));
  const qty = p.locator('[role=dialog] input');
  for (const value of ['', '0', '99999', '8400.004', '8400.01', '2.5']) {
    await qty.fill(value); await settle(p, 150);
    show(`S qty «${value}»`, await dialog(p));
  }
  await p.keyboard.press('Escape'); await settle(p, 300);
  show('S after Escape', (await dialog(p)) !== null);
  await p.getByRole('button', { name: 'İmtina' }).click(); await settle(p, 300);
  show('S after İmtina', (await dialog(p)) !== null);
  await row.getByRole('button', { name: 'Anbara qaytar' }).click(); await settle(p, 300);
  show('S reopen qty', await qty.inputValue());
  await qty.fill('5');
  await p.locator('[role=dialog] button[type=submit]').click(); await settle(p, 1200);
  show('S toast', await p.evaluate(() => [...document.querySelectorAll('[role=status]')].map((e) => e.innerText).filter(Boolean)));
  show('S after return', await measure(p));
  // The next kvartal (f1k3 has no records in the seed): the list page and back, flag kept.
  await p.goto('http://localhost:5173/orchards/f1k2'); await settle(p);
  show('S f1k2', await measure(p));
  await p.context().close();
  for (const email of ['baxis@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az']) {
    p = await openApp(browser, '/orchards/f1k1', width, 900, email);
    await settle(p, 4000);
    await p.locator('[data-field-materials] > button').click(); await settle(p, 400);
    show(`${email.split('@')[0]} f1k1`, await measure(p));
    await p.context().close();
  }
} finally {
  await browser.close();
}
