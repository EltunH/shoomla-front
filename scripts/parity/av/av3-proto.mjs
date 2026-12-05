// AV3, prototype side (owner data, Sahib): M-15 every nisyə / partly collected sale's detail lines; M-14 the record
// detail head geometry (MS-095, QA-SEZON). Read only.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/av/av3-proto.mjs <width> [sale,rec]
import { openFin, launch, show, wait, step, card } from './b-lib.mjs';
import { seasonParts } from './av3-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'sale,rec';
const on = (x) => part.split(',').includes(x);
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re });
const run = (tag, opts, fn) =>
  step(tag, async () => {
    const p = await openFin(browser, width, opts);
    try {
      await fn(p);
    } finally {
      await p.context().close();
    }
  });

/** Geometry of the top card's head: the card, the head strip, each child, the first line under it. */
const head = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getBoundingClientRect().width > 0;
    const c = [...document.querySelectorAll('.agri-modal-card')].filter(vis).at(-1);
    if (!c) return null;
    const r = (e) => {
      const b = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return `${e.tagName} «${(e.innerText || '').trim().slice(0, 30)}» ${Math.round(b.x * 10) / 10},${Math.round(b.y * 10) / 10} ${Math.round(b.width * 10) / 10}x${Math.round(b.height * 10) / 10} pad ${s.padding} bb ${s.borderBottomWidth} mb ${s.marginBottom}`;
    };
    const h = c.firstElementChild;
    return { card: r(c), head: r(h), kids: [...h.children].map(r), next: h.nextElementSibling ? r(h.nextElementSibling) : null };
  });

const browser = await launch();
try {
  if (on('sale')) await run('SALE', { tab: 'Gəlir' }, async (p) => {
    const rows = p.locator('tbody tr:visible, .agri-row:visible').filter({ hasText: /alınacaq|qismən|nisyə/i });
    const n = await rows.count();
    show('SALE rows', n);
    for (let i = 0; i < n; i += 1) {
      const row = rows.nth(i);
      const rowText = (await row.innerText()).replace(/\s+/g, ' ').slice(0, 160);
      const eye = row.locator('button[title*="Detal"], button[title*="Bax"], button[title*="bax"]');
      if (await eye.count()) await eye.first().click();
      else await row.click();
      await wait(p, 800);
      const c = await card(p);
      const t = c?.text ?? [];
      const at = (k) => (t.indexOf(k) >= 0 ? t[t.indexOf(k) + 1] : null);
      show(`SALE ${i}`, { row: rowText, title: t[0], box: c?.box, status: at('Status'), paid: at('Ödənilib'), qaliq: at('QALIQ'), fifo: t.some((x) => /KÖHNƏDƏN YENİYƏ/.test(x)), payBox: t.includes('BU QEYDİN ÖDƏNİŞLƏRİ'), lines: t.slice(0, 30) });
      await btn(p, /^Bağla$/).last().click();
      await wait(p, 600);
    }
  });

  if (on('maya')) await run('MAYA', { tab: 'Maya' }, async (p) => {
    show('MAYA seasons parts', await p.evaluate(seasonParts));
  });

  if (on('rec')) await run('REC', { farm: 'QA-SEZON', tab: 'Məsrəf' }, async (p) => {
    await p.getByText(/· MS-095$/).first().click();
    await wait(p, 800);
    show('REC head', await head(p));
    show('REC lines', (await card(p))?.text?.slice(0, 14));
  });
} finally {
  await browser.close();
}
