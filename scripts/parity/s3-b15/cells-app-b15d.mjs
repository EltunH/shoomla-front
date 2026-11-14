// S3 B15d: the app's merged «Tarixçə» after the slice: head (closed / open, caret), chips (box, colours), rows (box,
// fonts, dot colours), «Daha çox göstər», each filter, the empty filter (f2k3), head double click, the next kvartal
// without a reload (flag and filter kept, Q116 a), the roles, «Bütün bağlar», scroll width. Read only.
// Usage: node cells-app-b15d.mjs [width]
import { chromium, openApp } from 'file:///C:/Users/user/Desktop/Shoomla%20Front/scripts/parity/a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const browser = await chromium.launch();
const settle = (p, ms = 1500) => p.waitForTimeout(ms);
const measure = (p) =>
  p.evaluate(() => {
    const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; };
    const sty = (e) => { const c = getComputedStyle(e); return `${c.fontSize}/${c.fontWeight} ${c.color}`; };
    const block = document.querySelector('[data-timeline]');
    if (!block) return { block: null, scroll: `${document.documentElement.scrollWidth} / ${innerWidth}` };
    const b = getComputedStyle(block);
    const head = block.querySelector('button[aria-expanded]');
    const [title, count] = head.querySelectorAll('span');
    const caret = head.querySelector('svg');
    const chips = [...block.querySelectorAll('button[aria-pressed]')].map((x) => {
      const c = getComputedStyle(x); const r = x.getBoundingClientRect();
      return `${x.innerText} ${box(x)} y${Math.round(r.top)} ${x.getAttribute('aria-pressed')} r ${c.borderRadius} pad ${c.padding} ${c.fontSize}/${c.fontWeight} ${c.backgroundColor} ${c.color} ${c.borderTopColor}`;
    });
    const rows = [...block.querySelectorAll('li')].map((li) => {
      const parts = [...li.querySelectorAll('[data-part]')];
      const dot = li.querySelector('[data-dot]');
      return `${box(li)} pad ${getComputedStyle(li).padding} bt ${getComputedStyle(li).borderTopColor} | dot ${box(dot)} ${getComputedStyle(dot).backgroundColor} | ${parts.map((x) => `${x.innerText} [${sty(x)}]`).join(' | ')}`;
    });
    const more = [...block.querySelectorAll('button')].find((x) => x.innerText.startsWith('Daha çox') || x.innerText.startsWith('Show more'));
    const empty = block.querySelector('p');
    return {
      block: `mt ${b.marginTop} pt ${b.paddingTop} border ${b.borderTopWidth} ${b.borderTopColor}`,
      head: `«${head.innerText}» ${box(head)} cursor ${getComputedStyle(head).cursor} gap ${getComputedStyle(head).columnGap} expanded ${head.getAttribute('aria-expanded')} | title ${sty(title)} | count ${sty(count)} | caret ${box(caret)} rotate ${getComputedStyle(caret).rotate} ${getComputedStyle(caret).transform} ${getComputedStyle(caret).transitionDuration}`,
      chips,
      rows: rows.length,
      firstRows: rows.slice(0, 3),
      lossRow: rows.find((r) => r.includes('İtki')) ?? null,
      lastRow: rows[rows.length - 1] ?? null,
      more: more ? `«${more.innerText}» ${box(more)} ${getComputedStyle(more).borderTopStyle} ${getComputedStyle(more).borderTopColor} r ${getComputedStyle(more).borderRadius} ${sty(more)} mt ${getComputedStyle(more).marginTop}` : null,
      empty: empty ? `«${empty.innerText}» ${box(empty)} ${sty(empty)} pad ${getComputedStyle(empty).padding}` : null,
      scroll: `${document.documentElement.scrollWidth} / ${innerWidth}`,
    };
  });
// Client-side navigation (no reload), so the session store stays.
const go = async (p, path) => {
  await p.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await settle(p, 2500);
};
const chip = (p, name) => p.locator('[data-timeline] button[aria-pressed]').filter({ hasText: name });

try {
  let p = await openApp(browser, '/orchards/f1k1', width, 900, 'sahib@shoomla.az');
  await settle(p, 5000);
  show('S f1k1 closed', await measure(p));
  const head = p.locator('[data-timeline] button[aria-expanded]');
  await head.click(); await settle(p, 500);
  show('S f1k1 open', await measure(p));
  await p.locator('[data-timeline] button', { hasText: 'Daha çox' }).click(); await settle(p, 1200);
  show('S f1k1 more', await measure(p));
  for (const name of ['Sahə işləri', 'Əkmə & itki', 'Struktur']) {
    await chip(p, name).click(); await settle(p, 1000);
    show(`S chip ${name}`, await measure(p));
  }
  await chip(p, 'Struktur').dblclick(); await settle(p, 600);
  show('S chip Struktur dblclick', await measure(p));
  await chip(p, 'Əkmə & itki').click(); await settle(p, 1000);
  await go(p, '/orchards/f1k3');
  show('S f1k3 no reload (open, Əkmə & itki kept)', await measure(p));
  // f2k3 (no field work) is in «Şamaxı Bağı»: the header farm switcher, then the kvartal, still without a reload.
  await p.getByRole('button', { name: /Bağ seçimi|Farm/ }).first().click(); await settle(p, 400);
  await p.getByRole('menuitemradio', { name: /Şamaxı Bağı/ }).click(); await settle(p, 1500);
  await go(p, '/orchards/f2k3');
  show('S f2k3 no reload', await measure(p));
  await chip(p, 'Sahə işləri').click(); await settle(p, 1000);
  show('S f2k3 Sahə işləri', await measure(p));
  await head.dblclick(); await settle(p, 600);
  show('S head dblclick', (await measure(p)).head);
  await head.click(); await settle(p, 400);
  show('S head click', (await measure(p)).head);
  await p.context().close();
  for (const email of ['baxis@shoomla.az', 'muhasib@shoomla.az', 'aqronom@shoomla.az']) {
    p = await openApp(browser, '/orchards/f1k1', width, 900, email);
    await settle(p, 5000);
    await p.locator('[data-timeline] button[aria-expanded]').click(); await settle(p, 600);
    const m = await measure(p);
    show(`${email.split('@')[0]} f1k1`, { head: m.head, chips: m.chips.map((c) => c.split(' ').slice(0, 4).join(' ')), rows: m.rows, more: m.more });
    await p.context().close();
  }
  p = await openApp(browser, '/orchards/f4k1', width, 900, 'teskilat@shoomla.az');
  await settle(p, 5000);
  show('teskilat f4k1 closed', await measure(p));
  await p.context().close();
} finally {
  await browser.close();
}
