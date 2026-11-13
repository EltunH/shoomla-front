// Gate S3 B13a round 1: the app's land list under «Bütün bağlar» for one login at one width. Read-only (the switcher
// only). Prints callouts, header buttons, KPI cards, every ledger row (desktop: role=row text, height, top / bottom
// border) or phone orchard / group headings (box, margins), paging buttons, archive head, lakes text, scroll width,
// console errors and the requests the page made under «Bütün bağlar».
// Usage: node scripts/parity/s3-b13/gate-app-dump.mjs [width] [login] [scope]
//   scope: «all» (default) = «Bütün bağlar», else an orchard name to pick in the switcher
import { chromium, openApp } from '../a3-pl/gate/h.mjs';

const width = Number(process.argv[2] ?? 1280);
const login = process.argv[3] ?? 'sahib@shoomla.az';
const scope = process.argv[4] ?? 'all';
const browser = await chromium.launch();
const out = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v, null, 1)}`);

try {
  const p = await openApp(browser, '/orchards', width, 900, login);
  const errors = [];
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text().slice(0, 160)}`); });
  p.on('pageerror', (e) => errors.push(`pageerror: ${e.message.slice(0, 160)}`));
  await p.waitForTimeout(1200);
  const trigger = p.locator('header button[aria-label*=":"]').first();
  out('switcher before', await trigger.getAttribute('aria-label'));
  await trigger.click();
  await p.waitForTimeout(400);
  out('switcher options', await p.locator('[role=menuitemradio]').allInnerTexts());
  const reqs = [];
  p.on('request', (r) => { if (r.url().includes('/v1/')) reqs.push(r.url().replace(/^.*\/v1/, '')); });
  const target = scope === 'all' ? 'Bütün bağlar' : scope;
  const opt = p.locator('[role=menuitemradio]').filter({ hasText: target });
  if (await opt.count()) await opt.first().click();
  else { out('NO OPTION', target); await p.keyboard.press('Escape'); }
  await p.waitForTimeout(1800);
  out('switcher after', await trigger.getAttribute('aria-label'));
  out('url', p.url().replace(/^https?:\/\/[^/]+/, ''));
  const data = await p.evaluate(() => {
    const vis = (e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
    const box = (e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`; };
    const txt = (e) => (e.innerText ?? '').trim().replace(/\s+/g, ' ');
    const main = document.querySelector('main');
    const o = {};
    o.title = [...main.querySelectorAll('h1')].map(txt);
    o.callouts = [...main.querySelectorAll('[role=status], [role=note], [role=alert], .callout, [data-callout]')].filter(vis).map((e) => `${box(e)} ${txt(e)}`);
    // Callouts without a role: any block whose text starts with the known notices.
    o.notices = [...main.querySelectorAll('div,p')].filter((e) => vis(e) && /^(Bütün bağlar seçilib|Bu modulda rolunuz)/.test(txt(e)) && ![...e.children].some((c) => /^(Bütün bağlar seçilib|Bu modulda rolunuz)/.test(txt(c)))).map((e) => `${box(e)} ${txt(e)}`);
    o.buttons = [...main.querySelectorAll('button, a')].filter(vis).filter((e) => e.getBoundingClientRect().y < 260).map((e) => `${txt(e) || e.getAttribute('aria-label')} ${box(e)} disabled=${e.disabled === true}`);
    o.kpis = [...main.querySelectorAll('div')].filter((e) => vis(e) && getComputedStyle(e).display === 'grid' && /Bağ/.test(txt(e)) && /Ümumi sahə/.test(txt(e)) && e.children.length === 5).map((g) => [box(g), getComputedStyle(g).gridTemplateColumns, ...[...g.children].map((c) => `${box(c)} ${txt(c)}`)]);
    o.bars = [...main.querySelectorAll('[data-testid^=tenure-]')].map((e) => `${e.dataset.testid} ${Math.round(e.getBoundingClientRect().width)} of ${Math.round(e.parentElement.getBoundingClientRect().width)} ${getComputedStyle(e).backgroundColor}`);
    const table = main.querySelector('[role=table]');
    o.tableVisible = !!(table && table.offsetParent);
    if (table && table.offsetParent) {
      o.rows = [...table.querySelectorAll('[role=row]')].map((r) => {
        const s = getComputedStyle(r);
        return `${Math.round(r.getBoundingClientRect().y)} h${Math.round(r.getBoundingClientRect().height)} bt${s.borderTopWidth} ${s.borderTopColor} bb${s.borderBottomWidth} bg ${s.backgroundColor} | ${txt(r).slice(0, 110)}`;
      });
    } else {
      o.phoneHeads = [...main.querySelectorAll('div, h3')].filter((e) => vis(e) && (e.tagName === 'H3' || (getComputedStyle(e).backgroundColor === 'rgb(240, 253, 244)' && getComputedStyle(e).borderRadius === '11px'))).map((e) => { const s = getComputedStyle(e); return `${e.tagName} ${box(e)} m ${s.margin} r ${s.borderRadius} bg ${s.backgroundColor} | ${txt(e)}`; });
      o.cards = [...main.querySelectorAll('li > a, li > div')].filter(vis).length;
      o.firstCards = [...main.querySelectorAll('li > a, li > div')].filter(vis).slice(0, 3).map((e) => `${box(e)} ${e.tagName} ${txt(e)}`);
    }
    o.more = [...main.querySelectorAll('button')].filter((e) => vis(e) && /Göstər|göstər/.test(txt(e))).map((e) => `${txt(e)} ${box(e)}`);
    o.links = [...main.querySelectorAll('a[href*="/orchards/"]')].filter(vis).length;
    o.archive = [...main.querySelectorAll('summary')].filter(vis).map((e) => `${box(e)} ${txt(e)}`);
    o.lakes = [...main.querySelectorAll('h2')].filter((e) => /Göllər/.test(txt(e))).map((h) => { let c = h; while (c && getComputedStyle(c).borderTopWidth === '0px') c = c.parentElement; return `${box(c)} ${txt(c)}`; });
    o.skeletons = [...main.querySelectorAll('.animate-pulse, [aria-busy=true]')].filter(vis).length;
    o.errors = [...main.querySelectorAll('[role=alert]')].filter(vis).map(txt);
    o.scroll = `${document.documentElement.scrollWidth} / ${innerWidth}`;
    return o;
  });
  for (const [k, v] of Object.entries(data)) out(k, v);
  out('requests', [...new Set(reqs)]);
  out('console', errors);
} finally {
  await browser.close();
}
