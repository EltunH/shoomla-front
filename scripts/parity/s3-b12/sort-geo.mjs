// S3 B12b geometry, prototype or app, one width: the ledger header cell «Meyvə · Sort», every shown row's
// «product · sorts» cell (text, each text part's font and colour, overflow), its variety band (box, offset from the
// text, border, radius, every segment's flex and colour), the paging buttons (text, box, font, radius, border, padding,
// the wrapper row) and the group rows shown per group. Optional clicks on paging buttons by their text.
// Usage: [SHOOMLA_OWNER_DATA=<file>] node scripts/parity/s3-b12/sort-geo.mjs proto|app [width] [login] [farm ...] [--click=<text>,<text>]
//   proto: login is ignored (owner); default farms «Quba Bağı» «QA-SEZON»
//   app: login sahib|menecer|muhasib|aqronom|baxis|yeni|sezon; default farms «Quba Bağı» «Şamaxı Bağı» (sezon: «Sezon Bağı»)
//   --click: after measuring each farm, click the first visible button whose text starts with each given text, in
//   order, and measure again after every click.
import { chromium, openProto, openApp } from '../a3-pl/gate/h.mjs';

const side = process.argv[2];
const width = Number(process.argv[3] ?? 1280);
const rest = process.argv.slice(4).filter((a) => !a.startsWith('--'));
const clicks = (process.argv.find((a) => a.startsWith('--click=')) ?? '--click=').slice(8).split(',').filter(Boolean);
const login = rest[0] ?? 'sahib';
const given = rest.slice(1);
if (!['proto', 'app'].includes(side)) throw new Error('first argument: proto or app');
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

async function pickProto(p, name) {
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText(name, { exact: true }).first().click();
  await p.waitForTimeout(900);
}
async function pickApp(p, name) {
  await p.getByRole('button', { name: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Test Bağı|Sezon Bağı/ }).first().click();
  await p.waitForTimeout(300);
  await p.getByText(name, { exact: true }).last().click();
  await p.waitForTimeout(1500);
}

const measure = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.offsetParent !== null;
    const box = (e, o) => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.x - (o?.x ?? 0))},${Math.round(r.y - (o?.y ?? 0))} ${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    const font = (e) => {
      const c = getComputedStyle(e);
      return `${c.fontSize}/${c.fontWeight} lh:${c.lineHeight} ${c.color}`;
    };
    const main = document.querySelector('main') ?? document.body;
    const all = [...main.querySelectorAll('*')].filter(vis);
    const head = all.find((e) => e.children.length === 0 && /^meyvə · sort$/i.test(e.textContent.trim()));
    const out = {};
    if (head) {
      const c = getComputedStyle(head);
      out.head = `${head.innerText} | ${box(head)} ${font(head)} ls:${c.letterSpacing} tt:${c.textTransform}`;
      // Every header cell: text start x (after its padding) and content width.
      out.cols = [...head.parentElement.children].map((cell) => {
        const r = cell.getBoundingClientRect();
        const cs = getComputedStyle(cell);
        const x = r.x + parseFloat(cs.paddingLeft);
        return `${cell.innerText.trim() || '-'}@${Math.round(x)}+${Math.round(r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))}`;
      });
    }
    const bands = all.filter((e) => {
      const c = getComputedStyle(e);
      return (c.height === '7px' || c.height === '8px') && c.display === 'flex' && c.overflow === 'hidden' && c.borderTopWidth === '1px';
    });
    out.rows = bands.map((band) => {
      const cell = band.parentElement;
      const cr = cell.getBoundingClientRect();
      const bs = getComputedStyle(band);
      const text = band.previousElementSibling;
      const parts = text
        ? [text, ...text.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
        : [];
      const ts = text ? getComputedStyle(text) : null;
      // The card or row that holds this cell: label is its first bold leaf.
      let row = cell;
      while (row && !/kvartal|parsel/i.test(row.innerText.split('\n')[0])) row = row.parentElement;
      return {
        label: row ? row.innerText.split('\n')[0].trim() : '?',
        text: text ? text.innerText.trim() : null,
        textBox: text ? box(text, cr) : null,
        textCss: ts ? `${ts.whiteSpace} ${ts.overflow} ${ts.textOverflow}` : null,
        parts: parts.map((e) => `[${[...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('')}] ${font(e)}`),
        band: `${box(band, cr)} r:${bs.borderRadius} b:${bs.borderTopWidth} ${bs.borderTopColor} mt:${bs.marginTop} mb:${bs.marginBottom} bg:${bs.backgroundColor}`,
        cell: `${Math.round(cr.width)}x${Math.round(cr.height)}`,
        // The card (phone) or row (desktop) box and the chips row under the band (phone).
        holder: (() => {
          let h = band.parentElement;
          while (h && !['TR', 'A', 'DIV'].includes(h.tagName)) h = h.parentElement;
          return h ? box(h) : null;
        })(),
        after: band.nextElementSibling ? box(band.nextElementSibling, cr) : null,
        segs: [...band.children].map((s) => `${getComputedStyle(s).flex}|${getComputedStyle(s).backgroundColor}|${Math.round(s.getBoundingClientRect().width)}`),
      };
    });
    out.buttons = all
      .filter((e) => e.tagName === 'BUTTON' && /^(Göstər — |Daha \d+ )/.test(e.innerText.trim()))
      .map((b) => {
        const c = getComputedStyle(b);
        const w = b.parentElement;
        const wc = getComputedStyle(w);
        return `${b.innerText.trim()} | ${box(b)} ${font(b)} r:${c.borderRadius} b:${c.borderTopWidth} ${c.borderTopColor} bg:${c.backgroundColor} pad:${c.padding} mb:${c.marginBottom} cur:${c.cursor} || wrap ${w.tagName} ${box(w)} pad:${wc.padding} bb:${wc.borderBottomWidth} ${wc.borderBottomColor} bt:${wc.borderTopWidth} jc:${wc.justifyContent}`;
      });
    return out;
  });

try {
  let p;
  let farms;
  if (side === 'proto') {
    p = await openProto(browser, width);
    if (width < 960) {
      await p.locator('button:visible').first().click();
      await p.waitForTimeout(500);
    }
    await p.locator('.agri-nav', { hasText: 'Bağlar & Torpaq' }).click();
    await p.waitForTimeout(800);
    farms = given.length ? given : ['Quba Bağı', 'QA-SEZON'];
  } else {
    p = await openApp(browser, '/orchards', width, 900, `${login}@shoomla.az`);
    await p.waitForTimeout(1500);
    farms = given.length ? given : login.startsWith('sezon') ? ['Sezon Bağı'] : ['Quba Bağı', 'Şamaxı Bağı'];
  }
  for (const [i, farm] of farms.entries()) {
    if (side === 'proto') await pickProto(p, farm);
    else if (i > 0) await pickApp(p, farm);
    show(`${side} ${width} ${side === 'app' ? login + ' ' : ''}${farm}`, await measure(p));
    for (const text of clicks) {
      const button = p.locator('main button:visible', { hasText: text }).first();
      if ((await button.count()) === 0) {
        show(`click «${text}»`, 'no such button');
        continue;
      }
      await button.click();
      await p.waitForTimeout(500);
      show(`after click «${text}»`, await measure(p));
    }
  }
} finally {
  await browser.close();
}
