// Group DS step DS0: the İdarə paneli (dashboard) screen of the prototype, live, for the map
// `wiki/prototype/Dashboard Logic.md` (markup P:290-444, logic P:8689-8813, P:10973-10980, P:14345-14387, bindings
// P:16950-16962, page head P:262-283). Reads: the page head and its «İxrac» button, the hero cards, the signal strip
// (amber cards and grey chips), «Borclar», «Gəlir–xərc · Sərmayə · Ziyan», the «Gəlir və xərc» chart (ticks, lines,
// month bars and labels, tooltips), «Bu mövsüm yığım — fakt», «Son əməliyyatlar», every click target, each orchard,
// «Bütün bağlar», each role, and the layout widths. Writes stay in the throw-away browser context.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/ds/ds0-dashboard-proto.mjs [width] [part]
//   part: all (default: Sahib read, clicks at >= 820, farms, roles) | sahib (the Sahib read only) | clicks | farms | roles
import { chromium, LOGINS, openAs, show, wait, step, mainLines, toasts } from '../s3-au/au-lib.mjs';
import { nav } from '../s3-lf/lf-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const browser = await chromium.launch();

const read = (p) =>
  p.evaluate(() => {
    const st = (el) => { if (!el) return null; const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), bg: c.backgroundColor, border: `${c.borderTopWidth} ${c.borderTopColor}`, color: c.color, fs: c.fontSize, fw: c.fontWeight, radius: c.borderTopLeftRadius, pad: c.padding }; };
    const lines = (el) => (el ? el.innerText.split('\n').map((t) => t.trim()).filter(Boolean) : []);
    const main = document.querySelector('main');
    const view = main?.querySelector('div.agri-view');
    if (!view) return { onDashboard: false, title: lines(main).slice(0, 2) };
    const head = main.firstElementChild;
    const [money, strip, blocks, dash, recent] = view.children;
    const hero = [...money.children].map((c) => ({ text: lines(c), card: st(c), num: st(c.children[1]) }));
    const sig = [...strip.children].map((c) => ({ text: lines(c), box: st(c), icon: c.querySelector('[data-lucide], svg')?.getAttribute('data-lucide') ?? c.querySelector('svg')?.getAttribute('class'), val: st(c.querySelector('.tnum')) }));
    const [borcCol, ilCol] = blocks.children;
    const borc = [...borcCol.children[1].children].map((c) => ({ text: lines(c), card: st(c), value: st(c.children[1]), segs: [...c.children[2].children].map((s) => s.style.width + ' ' + getComputedStyle(s).backgroundColor) }));
    const il = [...ilCol.children[1].children].map((c) => ({ text: lines(c), card: st(c), value: st(c.children[1]) }));
    const [chart, yieldCard] = dash.children;
    const plot = chart.querySelector('div[style*="height:150px"], div[style*="height: 150px"]');
    const polys = [...chart.querySelectorAll('polyline')].map((pl) => ({ stroke: pl.getAttribute('stroke'), pts: (pl.getAttribute('points') || '').trim().split(/\s+/).filter(Boolean) }));
    const grid = chart.children[1];
    const bars = grid.children[3];
    const months = [...bars.children].map((m) => ({ tip: m.getAttribute('title'), k: m.children[0]?.innerText.trim(), barH: m.children[1] ? Math.round(m.children[1].getBoundingClientRect().height) : null, barW: m.children[1] ? Math.round(m.children[1].getBoundingClientRect().width) : null, barBg: m.children[1] ? getComputedStyle(m.children[1]).backgroundColor : null }));
    const labels = [...grid.children[5].children].map((l) => `${l.innerText.trim()}|${getComputedStyle(l).color}|${getComputedStyle(l).fontWeight}|${getComputedStyle(l).fontSize}`);
    const ticks = plot ? [...plot.querySelectorAll('.tnum')].map((t) => t.innerText.trim()) : [];
    const cross = plot ? [...plot.children].filter((d) => d.tagName === 'DIV' && /dashed/.test(d.getAttribute('style') || '')).map((d) => d.getAttribute('style')) : [];
    const crossTxt = plot ? [...plot.children].filter((d) => d.tagName === 'DIV' && /keçdi/.test(d.innerText)).map((d) => d.innerText.trim()) : [];
    const yRows = [...yieldCard.children].slice(2).map((r) => ({ text: lines(r), bar: r.querySelector('div[style*="height:9px"] > div, div[style*="height: 9px"] > div')?.style.width }));
    const ops = [...recent.querySelectorAll('tbody tr')].map((tr) => ({ cells: [...tr.children].map((td) => td.innerText.trim()), badge: st(tr.lastElementChild.querySelector('span')) }));
    return {
      onDashboard: true,
      head: { text: lines(head), buttons: [...head.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => `${b.innerText.trim()}|${getComputedStyle(b).backgroundColor}`) },
      layout: { money: getComputedStyle(money).gridTemplateColumns, blocks: getComputedStyle(blocks).gridTemplateColumns, borcGrid: getComputedStyle(borcCol.children[1]).gridTemplateColumns, ilGrid: getComputedStyle(ilCol.children[1]).gridTemplateColumns, dash: getComputedStyle(dash).gridTemplateColumns, overflow: `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`, domCount: document.querySelectorAll('*').length },
      hero, sig, borcHead: lines(borcCol.children[0]), borc, ilHead: lines(ilCol.children[0]), il,
      chart: { head: lines(chart.children[0]), net: st(chart.children[0].querySelector('span[style*="font-weight"]')), ticks, polys: polys.map((x) => `${x.stroke} n=${x.pts.length} ${x.pts.join(' ')}`), cross, crossTxt, side: lines(grid.children[2]), months, labels, box: st(chart) },
      yield: { head: lines(yieldCard.children[0]), sub: lines(yieldCard.children[1]), rows: yRows, box: st(yieldCard) },
      recent: { head: lines(recent.firstElementChild.firstElementChild), ths: [...recent.querySelectorAll('th')].map((t) => t.innerText.trim()), ops, tableW: Math.round(recent.querySelector('table').getBoundingClientRect().width), cardW: Math.round(recent.firstElementChild.getBoundingClientRect().width) },
    };
  });

const print = (tag, d) => {
  if (!d.onDashboard) { show(`${tag} NOT dashboard`, d.title); return; }
  show(`${tag} head`, d.head);
  show(`${tag} layout`, d.layout);
  d.hero.forEach((h, i) => show(`${tag} hero ${i + 1}`, h));
  d.sig.forEach((h, i) => show(`${tag} sig ${i + 1}`, h));
  show(`${tag} borcHead`, d.borcHead);
  d.borc.forEach((h, i) => show(`${tag} borc ${i + 1}`, h));
  show(`${tag} ilHead`, d.ilHead);
  d.il.forEach((h, i) => show(`${tag} il ${i + 1}`, h));
  const { months, ...rest } = d.chart;
  show(`${tag} chart`, rest);
  months.forEach((m, i) => show(`${tag} chart month ${i + 1}`, m));
  show(`${tag} yield`, d.yield);
  show(`${tag} recent`, d.recent);
};

const goDash = async (p) => { await nav(p, width, 'İdarə paneli'); };

// The owner data's orchards as the header menu lists them (measured 2026-12-03); «Yeni bağ yarat» / «Lisenziya» left out.
const FARMS = ['Bütün bağlar', 'Quba Bağı', 'Şamaxı Bağı', 'Test', 'QA-Bağ', 'qa-bağ', 'QA-SEZON', 'QA-SEZON-2'];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pickFarm = async (p, label) => {
  await p.locator('header button').nth(1).click(); await wait(p, 500);
  const row = p.locator('div.agri-row:visible').filter({ has: p.locator('span', { hasText: new RegExp(`^${esc(label)}$`) }) });
  await row.first().click({ timeout: 5000 }); await wait(p, 900);
};

try {
  if (part !== 'roles') {
    const p = await openAs(browser, width, LOGINS.sahib);
    show('S landing', await mainLines(p, 2));
    show('S farm button', await p.locator('header button').nth(1).innerText().catch(() => ''));
    print('S', await read(p));

    if (part === 'clicks' || (part === 'all' && width >= 820)) {
      await step('K clicks', async () => {
        const targets = [
          ['hero 1', 'main div.agri-view > div:nth-child(1) > div:nth-child(1)'],
          ['hero 2', 'main div.agri-view > div:nth-child(1) > div:nth-child(2)'],
          ['hero 3', 'main div.agri-view > div:nth-child(1) > div:nth-child(3)'],
        ];
        const nSig = await p.locator('main div.agri-view > div:nth-child(2) > div').count();
        for (let i = 1; i <= nSig; i++) targets.push([`sig ${i}`, `main div.agri-view > div:nth-child(2) > div:nth-child(${i})`]);
        targets.push(['borc 1', 'main div.agri-view > div:nth-child(3) > div:nth-child(1) > div:nth-child(2) > div:nth-child(1)']);
        targets.push(['borc 2', 'main div.agri-view > div:nth-child(3) > div:nth-child(1) > div:nth-child(2) > div:nth-child(2)']);
        for (let i = 1; i <= 4; i++) targets.push([`il ${i}`, `main div.agri-view > div:nth-child(3) > div:nth-child(2) > div:nth-child(2) > div:nth-child(${i})`]);
        targets.push(['recent row 1', 'main div.agri-view > div:nth-child(5) tbody tr:nth-child(1)']);
        targets.push(['yield row 1', 'main div.agri-view > div:nth-child(4) > div:nth-child(2) > div:nth-child(3)']);
        targets.push(['chart month 1', 'main div.agri-view > div:nth-child(4) > div:nth-child(1)']);
        for (const [tag, sel] of targets) {
          const el = p.locator(sel).first();
          if (!(await el.count())) { show(`K ${tag}`, 'absent'); continue; }
          const label = (await el.innerText()).split('\n')[0];
          const cursor = await el.evaluate((e) => getComputedStyle(e).cursor);
          await el.click(); await wait(p, 800);
          const ml = await mainLines(p, 40);
          const active = await p.evaluate(() => [...document.querySelectorAll('main button, main div')].filter((b) => { const c = getComputedStyle(b); return c.backgroundColor === 'rgb(22, 163, 74)' && b.innerText.trim().length < 30 && b.offsetParent; }).map((b) => b.innerText.trim()).slice(0, 6));
          show(`K ${tag}`, { label, cursor, after: ml.slice(0, 3), greenActive: active, openSection: ml.filter((t) => /^(Bu gün|Alacaq|Verəcək|Davamiyyət|Norma altı)/.test(t)).slice(0, 4) });
          if (!(await p.locator('main div.agri-view > div:nth-child(1) > div').first().isVisible().catch(() => false)) || !(await mainLines(p, 1))[0].startsWith('İdarə paneli')) await goDash(p);
        }
      });

      await step('X İxrac', async () => {
        await p.locator('main button', { hasText: 'İxrac' }).first().click(); await wait(p, 700);
        const d = await p.evaluate(() => {
          const sel = [...document.querySelectorAll('select')].find((s) => s.offsetParent && [...s.options].some((o) => o.value === 'fin'));
          const drawer = sel?.closest('div[style*="position:fixed"], div[style*="position: fixed"]') ?? sel?.parentElement?.parentElement?.parentElement;
          return { value: sel?.value, options: sel ? [...sel.options].map((o) => `${o.value}=${o.text}`) : null, text: drawer ? drawer.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 14) : null };
        });
        show('X drawer', d);
        await p.keyboard.press('Escape'); await wait(p, 300);
        await p.locator('button:visible', { hasText: /^(Ləğv et|İmtina|Bağla)$/ }).last().click().catch(() => {});
        await wait(p, 300);
      });
    }

    if (part === 'all' || part === 'farms') {
      await step('F farms', async () => {
        for (const n of FARMS) {
          try { await pickFarm(p, n); } catch (e) { show(`F ${n} pick FAILED`, String(e).split('\n')[0]); await p.keyboard.press('Escape'); continue; }
          show(`F ${n} header farm`, await p.locator('header button').nth(1).innerText().catch(() => ''));
          if (!(await mainLines(p, 1))[0]?.startsWith('İdarə paneli')) await goDash(p);
          const d = await read(p);
          if (!d.onDashboard) { show(`F ${n}`, d); continue; }
          show(`F ${n} hero`, d.hero.map((h) => h.text));
          show(`F ${n} sig`, d.sig.map((h) => h.text.join(' / ')));
          show(`F ${n} borc`, d.borc.map((h) => [h.text, h.segs]));
          show(`F ${n} il`, d.il.map((h) => h.text));
          show(`F ${n} chart`, { head: d.chart.head, ticks: d.chart.ticks, polys: d.chart.polys, cross: d.chart.crossTxt, k: d.chart.months.map((m) => m.k), barH: d.chart.months.map((m) => m.barH), tips: d.chart.months.map((m) => m.tip) });
          show(`F ${n} yield`, d.yield);
          show(`F ${n} recent`, d.recent.ops.map((o) => o.cells.join(' | ')));
        }
      });
    }
    await p.context().close();
  }

  if (part === 'all' || part === 'roles') {
    for (const [who, email] of [['Operator kamran', LOGINS.operator], ['Mühasib test', LOGINS.muhasib], ['qa-aqronom', LOGINS.qaAqronom], ['qa-baxis', LOGINS.qaBaxis], ['qa-muhasib', LOGINS.qaMuhasib], ['qa-operator', LOGINS.qaOperator]]) {
      await step(`R ${who}`, async () => {
        const q = await openAs(browser, width, email);
        show(`R ${who} landing`, await mainLines(q, 2));
        show(`R ${who} farm`, await q.locator('header button').nth(1).innerText().catch(() => ''));
        const navTxt = await q.locator('.agri-nav').allInnerTexts();
        show(`R ${who} nav`, navTxt.map((t) => t.trim()).filter(Boolean));
        const d = await read(q);
        if (d.onDashboard) {
          show(`R ${who} head`, d.head);
          show(`R ${who} hero`, d.hero.map((h) => h.text));
          show(`R ${who} sig`, d.sig.map((h) => h.text.join(' / ')));
          show(`R ${who} borc`, d.borc.map((h) => h.text));
          show(`R ${who} il`, d.il.map((h) => h.text));
          show(`R ${who} chart`, { head: d.chart.head, k: d.chart.months.map((m) => m.k) });
          show(`R ${who} yield`, d.yield.rows.length);
          show(`R ${who} recent`, d.recent.ops.length);
          await step(`R ${who} İxrac`, async () => {
            await q.locator('main button', { hasText: 'İxrac' }).first().click(); await wait(q, 600);
            const o = await q.evaluate(() => { const sel = [...document.querySelectorAll('select')].find((s) => s.offsetParent && s.options.length > 3); return sel ? { value: sel.value, options: [...sel.options].map((x) => x.value) } : null; });
            show(`R ${who} export`, { options: o, toasts: await toasts(q) });
          });
          await step(`R ${who} hero 1 click`, async () => {
            await q.keyboard.press('Escape'); await wait(q, 300);
            await q.locator('button:visible', { hasText: /^(Ləğv et|İmtina|Bağla)$/ }).last().click().catch(() => {});
            await q.locator('main div.agri-view > div:nth-child(1) > div:nth-child(1)').click(); await wait(q, 800);
            show(`R ${who} after hero 1`, { main: await mainLines(q, 2), toasts: await toasts(q) });
          });
        } else {
          const dn = q.locator('.agri-nav', { hasText: 'İdarə paneli' });
          show(`R ${who} dashboard nav`, (await dn.count()) ? 'present' : 'absent');
        }
        await q.context().close();
      });
    }
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
