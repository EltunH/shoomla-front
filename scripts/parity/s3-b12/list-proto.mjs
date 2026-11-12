// S3 B12 land list (LND-08 paging, LND-09 group totals, LND-10 «Meyvə · Sort» + band, LND-12 KPI «Bağ» + tenure
// split) on the prototype, per orchard, at one width. Map: wiki/prototype/Land Orchards Logic.md §5, §6.
// Reads: KPI cards (label, value, style), the split bar (widths, colours, label), the ledger column header, every
// orchard header (name, fruits, summary), every fruit group (label, summary, rows shown, more-button text and style),
// the first rows (label, «product · sorts», band segments), then the paging clicks on QA-SEZON and «Bütün bağlar».
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/s3-b12/list-proto.mjs [width] [farm ...]
//   default farms: «Quba Bağı» «QA-SEZON» «Test» «Bütün bağlar» plus every other farm of the switcher
import { chromium, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const only = process.argv.slice(3);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

const pickFarm = async (p, name) => {
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  await p.locator('header .agri-row').getByText(name, { exact: true }).first().click();
  await p.waitForTimeout(900);
};
const farmNames = async (p) => {
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(400);
  const names = await p.evaluate(() => [...document.querySelectorAll('header .agri-row')].map((e) => e.innerText.split('\n')[0].trim()));
  await p.keyboard.press('Escape');
  await p.locator('header button').nth(1).click();
  await p.waitForTimeout(300);
  return names.filter((n) => n && !/Yeni bağ yarat|Lisenziya/.test(n));
};

const kpis = (p) => p.evaluate(() => {
  const grid = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && getComputedStyle(d).display === 'grid' && /Ümumi sahə/.test(d.innerText));
  if (!grid) return null;
  const g = getComputedStyle(grid);
  const cards = [...grid.children].map((c) => {
    const r = c.getBoundingClientRect();
    const lines = c.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
    const bar = [...c.querySelectorAll('div')].find((d) => getComputedStyle(d).height === '9px');
    const val = [...c.querySelectorAll('div')].find((d) => getComputedStyle(d).fontSize === '20px');
    const vs = val && getComputedStyle(val);
    return {
      lines, box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      value: vs ? `${vs.fontSize}/${vs.fontWeight} ${vs.color}` : null,
      bar: bar ? [...bar.children].map((x) => `${x.style.width} ${getComputedStyle(x).backgroundColor} ${Math.round(x.getBoundingClientRect().width)}px`) : null,
    };
  });
  return { cols: g.gridTemplateColumns, gap: g.gap, cards };
});

/** Ledger walk: orchard headers, fruit groups with their rows, more buttons. Desktop and phone. */
const ledger = (p, rowsPerGroup = 2) => p.evaluate((rowsPerGroup) => {
  const out = []; let sec = null; let grp = null;
  const isKv = (t) => /^\d+-(ci|cı|cu|cü) (kvartal|parsel)$/.test(t);
  for (const e of document.querySelectorAll('main span, main button, main div')) {
    if (!e.offsetParent) continue;
    if (e.tagName === 'SPAN' && e.children.length) continue; // leaf spans only (the template wraps text twice)
    const t = (e.innerText || '').trim();
    const cs = getComputedStyle(e);
    if (e.tagName === 'SPAN' && cs.fontWeight === '800' && cs.color === 'rgb(21, 128, 61)') {
      const sib = [...e.closest('div').querySelectorAll('span')].filter((x) => !x.children.length && x.innerText.trim() !== t).map((x) => x.innerText.trim());
      sec = { orchard: t, rest: sib, groups: [] }; out.push(sec); grp = null;
    } else if (sec && e.tagName === 'SPAN' && / BAĞI$/.test(t) && cs.textTransform === 'uppercase') {
      const sum = [...e.closest('div').querySelectorAll('span')].filter((x) => !x.children.length).at(-1);
      grp = { group: t, summary: sum?.innerText.trim(), sumStyle: sum ? `${getComputedStyle(sum).fontSize}/${getComputedStyle(sum).fontWeight} ${getComputedStyle(sum).color}` : null, shown: 0, rows: [], more: null };
      sec.groups.push(grp);
    } else if (grp && e.tagName === 'SPAN' && isKv(t) && cs.fontWeight === '700') {
      grp.shown++;
      if (grp.rows.length < rowsPerGroup) {
        const row = e.closest('div[style*="cursor:pointer"]') || e.closest('div[style*="cursor: pointer"]');
        const band = row && [...row.querySelectorAll('div')].find((d) => /^[78]px$/.test(getComputedStyle(d).height) && getComputedStyle(d).display === 'flex');
        grp.rows.push({
          lines: row ? row.innerText.split('\n').map((x) => x.trim()).filter(Boolean) : [t],
          band: band ? [...band.children].map((x) => `${x.style.flex}|${getComputedStyle(x).backgroundColor}`) : null,
          bandBox: band ? `${Math.round(band.getBoundingClientRect().width)}x${Math.round(band.getBoundingClientRect().height)}` : null,
        });
      }
    } else if (grp && e.tagName === 'BUTTON' && /kvartal göstər|Göstər — /.test(t)) {
      const r = e.getBoundingClientRect();
      grp.more = `${t} | ${Math.round(r.width)}x${Math.round(r.height)} ${cs.fontSize}/${cs.fontWeight} ${cs.color} r${cs.borderRadius} ${cs.borderTopColor}`;
    }
  }
  return out;
}, rowsPerGroup);

const header = (p) => p.evaluate(() => {
  const h = [...document.querySelectorAll('main div')].find((d) => d.offsetParent && /^KVARTAL/.test(d.innerText.trim()) && getComputedStyle(d).display === 'grid');
  return h ? [...h.children].map((c) => c.innerText.trim()) : null;
});
const moreBtn = (p) => p.locator('main button', { hasText: /kvartal göstər|Göstər — / });
const brief = (L) => L.map((s) => `${s.orchard} [${s.rest.join(' / ')}] :: ` + s.groups.map((g) => `${g.group} {${g.summary}} shown ${g.shown}${g.more ? ` + «${g.more.split(' | ')[0]}»` : ''}`).join(' ; '));

try {
  const p = await openProto(browser, width);
  await protoNav(p, width, 'Bağlar & Torpaq');
  const farms = only.length ? only : await farmNames(p);
  show('farms', farms);
  show('ledger header', await header(p));
  for (const farm of farms) {
    await pickFarm(p, farm);
    show(`${farm} KPI`, await kpis(p));
    const L = await ledger(p);
    show(`${farm} ledger`, brief(L));
    show(`${farm} rows`, L.flatMap((s) => s.groups.flatMap((g) => g.rows.map((r) => `${g.group}: ${r.lines.join(' | ')} || band ${r.bandBox} ${JSON.stringify(r.band)}`))).slice(0, 12));
    show(`${farm} group sum style`, L[0]?.groups[0]?.sumStyle ?? null);
    const firstMore = L.flatMap((s) => s.groups).find((g) => g.more);
    if (firstMore) show(`${farm} more style`, firstMore.more);
    show(`${farm} empty card`, (await p.evaluate(() => document.querySelector('main').innerText)).includes('Bu bağda hələ kvartal yoxdur'));
  }

  // Paging clicks: QA-SEZON, then «Bütün bağlar» (global budget), then back to QA-SEZON (lgOver kept?).
  if (!only.length) {
    await pickFarm(p, 'QA-SEZON');
    for (let i = 1; i <= 3 && (await moreBtn(p).count()); i++) {
      const label = (await moreBtn(p).first().innerText()).trim();
      await moreBtn(p).first().click(); await p.waitForTimeout(500);
      show(`QA-SEZON click ${i} «${label}»`, brief(await ledger(p, 0)));
    }
    await pickFarm(p, 'Bütün bağlar');
    show('Bütün bağlar after QA-SEZON clicks', brief(await ledger(p, 0)));
    const daha = p.locator('main button', { hasText: /^Daha \d+ kvartal göstər/ });
    if (await daha.count()) {
      const label = (await daha.first().innerText()).trim();
      await daha.first().click(); await p.waitForTimeout(500);
      show(`Bütün bağlar click «${label}»`, brief(await ledger(p, 0)));
    }
    await pickFarm(p, 'Quba Bağı');
    await pickFarm(p, 'QA-SEZON');
    show('QA-SEZON after switching away and back', brief(await ledger(p, 0)));
  }
} finally {
  await browser.close();
}
