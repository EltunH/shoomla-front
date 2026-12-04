// Group TX slice TX3 (inventory): the «İş tarixçəsi» tab of an opened machine card in the prototype, live: sum line,
// period chips, the 1280 table and the phone rows, «gözləyir» and «ləğv» entries, the aqreqat side («traktor: …»), the
// «Daha N göstər» paging. The owner data has at most two entries per machine, so H0 adds work entries to the
// throw-away context's localStorage (clones of the Belarus MTZ-82 entry Sİ-069: 24 more, one «gözləyir», one «ləğv»,
// recent dates for «Son 30 gün», one with the aqreqat «Test aqreqati») and reloads. Map: Machinery Logic §6 «İş tarixçəsi».
// Usage: SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/tx/tx3-machinery-history-proto.mjs [width]
import { LOGINS, openAs, nav, show, wait, PROTO_URL } from '../s3-lf/lf-lib.mjs';
import { launch } from '../gates/bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const step = async (tag, fn) => { try { await fn(); } catch (e) { show(`${tag} FAILED`, String(e).split('\n')[0]); } };
const BELARUS = 'mx1783427371419';
const AQR = 'mx1784296898439';

const hist = (p) =>
  p.evaluate(() => {
    const h = [...document.querySelectorAll('main div')].find((d) => d.style.padding === '12px 16px' && d.nextElementSibling && d.nextElementSibling.style.padding === '0px 16px 16px');
    if (!h) return null;
    const pn = h.nextElementSibling;
    const cs = (e, k) => (e ? k.map((x) => `${x} ${getComputedStyle(e)[x]}`).join('; ') : null);
    const bx = (e) => (e ? `${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}` : null);
    const sum = [...pn.querySelectorAll('div, span')].find((d) => /^\d+ iş · /.test(d.innerText.trim()) && d.children.length === 0);
    const chips = [...pn.querySelectorAll('button')].filter((b) => /^(Son 30 gün|Bu il|Hamısı)$/.test(b.innerText.trim()));
    const headRow = [...pn.querySelectorAll('div')].find((d) => getComputedStyle(d).display === 'grid' && /^TARIX/i.test(d.innerText.trim()));
    const gridRows = headRow ? [...headRow.parentElement.children].filter((d) => d !== headRow && getComputedStyle(d).display === 'grid') : [];
    const more = [...pn.querySelectorAll('button')].find((b) => /^Daha \d+ göstər/.test(b.innerText.trim()));
    const empty = [...pn.querySelectorAll('div')].find((d) => /^Bu dövrdə bu texnika ilə iş qeydi yoxdur/.test(d.innerText.trim()) && d.children.length === 0);
    const all = pn.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
    const from = all.findIndex((t) => /^\d+ iş · /.test(t));
    return {
      sum: sum ? `${sum.innerText.trim()}|${cs(sum, ['fontSize', 'fontWeight', 'color'])}` : null,
      chips: chips.map((b) => `${b.innerText.trim()}|${bx(b)}|${cs(b, ['fontSize', 'fontWeight', 'color', 'backgroundColor', 'minHeight', 'padding'])}`),
      chipGroup: chips[0] ? cs(chips[0].parentElement, ['border', 'borderRadius', 'overflow', 'display']) : null,
      head: headRow ? `${cs(headRow, ['gridTemplateColumns', 'fontSize', 'fontWeight', 'color', 'backgroundColor', 'textTransform', 'padding'])}` : null,
      rows: gridRows.length,
      row0: gridRows[0] ? [...gridRows[0].children].map((k) => `${k.innerText.replace(/\n/g, ' / ')}:${cs(k, ['fontSize', 'fontWeight', 'color'])}`) : null,
      more: more ? `${more.innerText.trim()}|${bx(more)}|${cs(more, ['minHeight', 'fontSize', 'fontWeight', 'color', 'backgroundColor', 'border'])}` : null,
      empty: empty ? `${cs(empty, ['border', 'padding', 'fontSize', 'color', 'textAlign'])}` : null,
      lines: from >= 0 ? all.slice(from, from + 40) : all.slice(0, 40),
    };
  });
const rowClick = async (p, name) => {
  await p.evaluate((name) => { const h = [...document.querySelectorAll('main div')].filter((d) => d.style.padding === '12px 16px' && d.style.cursor === 'pointer' && d.offsetParent); h.forEach((d) => d.toggleAttribute('data-tx-head', d.innerText.split('\n')[0] === name)); }, name);
  await p.locator('[data-tx-head]').click(); await wait(p, 500);
};
const chip = async (p, t) => { await p.locator('main button', { hasText: new RegExp(`^${t}$`) }).first().click(); await wait(p, 400); };
const tab = async (p, re) => { await p.locator('main button', { hasText: re }).first().click(); await wait(p, 500); };

const browser = await launch();
try {
  const p = await openAs(browser, width, LOGINS.sahib);
  p.setDefaultTimeout(8000);
  await step('H0 seed', async () => {
    const info = await p.evaluate(({ BELARUS, AQR }) => {
      const d = JSON.parse(localStorage.getItem('agriUserData.v1') || '{}');
      const fw = d.fwList || [];
      const mine = fw.filter((w) => w.machineId === BELARUS);
      const base = mine.find((w) => w.docNo === 'Sİ-069') || mine[0];
      // The prototype's work entry dates are «dd.mm.yyyy» (Sİ-069 «06.10.2026»).
      const iso = (k) => new Date(Date.now() - k * 86400000).toISOString().slice(0, 10).split('-').reverse().join('.');
      const add = [];
      for (let i = 0; i < 24; i++) add.push({ ...base, id: `${base.id}-tx3-${i}`, docNo: `Sİ-9${String(i).padStart(2, '0')}`, date: i < 3 ? iso(i * 5 + 1) : `1${i % 9}.0${(i % 9) + 1}.2025`, machineHours: 1 + (i % 4) * 0.5 });
      add.push({ ...base, id: `${base.id}-tx3-pend`, docNo: 'Sİ-990', date: iso(2), status: 'gözləyir', machineHours: 0, fuelL: 0 });
      add.push({ ...base, id: `${base.id}-tx3-void`, docNo: 'Sİ-991', date: iso(3), status: 'ləğv', machineHours: 9 });
      add.push({ ...base, id: `${base.id}-tx3-aqr`, docNo: 'Sİ-992', date: iso(4), aqreqatId: AQR, machineHours: 2.5 });
      d.fwList = [...fw, ...add];
      localStorage.setItem('agriUserData.v1', JSON.stringify(d));
      return { keys: Object.keys(base), base: Object.fromEntries(Object.entries(base).filter(([, v]) => typeof v !== 'object' || v === null)), statuses: [...new Set(fw.map((w) => w.status))], added: add.length };
    }, { BELARUS, AQR });
    show('H0 seed', info);
    await p.goto(PROTO_URL); await wait(p, 1500);
    if (await p.locator('input[type=password]').count()) { await p.locator('input').first().fill(LOGINS.sahib); await p.getByRole('button', { name: 'Daxil ol' }).click(); await wait(p, 1500); }
  });
  await nav(p, width, 'Texnika');
  await step('H1 Belarus Hamısı', async () => { await rowClick(p, 'Belarus MTZ-82'); await chip(p, 'Hamısı'); show('H1', await hist(p)); });
  await step('H2 more', async () => {
    await p.locator('main button', { hasText: /^Daha \d+ göstər/ }).first().click(); await wait(p, 400);
    const h = await hist(p); show('H2 after more', { rows: h.rows, more: h.more, sum: h.sum });
  });
  await step('H3 chips', async () => {
    await chip(p, 'Son 30 gün'); const a = await hist(p); show('H3 Son 30 gün', { sum: a.sum, rows: a.rows, more: a.more, chips: a.chips, lines: width < 820 ? a.lines : undefined });
    await chip(p, 'Bu il'); const b = await hist(p); show('H3 Bu il', { sum: b.sum, rows: b.rows, more: b.more });
    await chip(p, 'Hamısı'); const c = await hist(p); show('H3 Hamısı again (page size reset?)', { rows: c.rows, more: c.more });
  });
  await step('H4 period kept across cards', async () => {
    await chip(p, 'Son 30 gün');
    await rowClick(p, 'dwadwwq');
    const h = await hist(p); show('H4 dwadwwq', { sum: h.sum, chips: h.chips.map((c) => c.split('|').slice(0, 1).concat(c.match(/backgroundColor [^;]*/)[0]).join(' ')), empty: h.empty, lines: h.lines });
    await chip(p, 'Hamısı');
  });
  await step('H5 aqreqat side', async () => {
    await tab(p, /^Aqreqat ·/); await rowClick(p, 'Test aqreqati');
    const h = await hist(p); show('H5 Test aqreqati', h);
  });
  await step('H6 docW', async () => show('H6 docW', await p.evaluate(() => document.documentElement.scrollWidth)));
  await p.context().close();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
} finally {
  await browser.close();
}
