// Group DS slice DS5: the builder's own live run on the app of the inventory docs/inventory/drafts/ds5-harvest-recent.md
// (DS5-1 .. DS5-34), measured as ds5-harvest-recent-proto.mjs measures the prototype so the lines compare. Read only.
// Records every `/dashboard/season-yield` and `/dashboard/recent-operations` answer (status, values) and any contract
// (Zod) console error.
// Usage: node scripts/parity/ds/ds5-harvest-recent-app.mjs [appUrl] [width] [part]
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend)
//   part: all (default: farms, roles, tab) | farms | roles | tab | backend
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const ROUTES = ['/v1/dashboard/season-yield', '/v1/dashboard/recent-operations'];

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { bad: [], contract: [], reads: [] };
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('contract')) log.contract.push(m.text().split('\n')[0].slice(0, 300));
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (ROUTES.includes(u.pathname)) {
      const j = await r.json().catch(() => null);
      log.reads.push(`${r.status()} ${u.pathname}${u.search} ${JSON.stringify(j?.data ?? j?.error ?? null).slice(0, 700)}`);
    }
    if (r.status() >= 400) {
      const j = await r.json().catch(() => null);
      log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname} ${j?.error?.code ?? ''}`.trim());
    }
  });
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  return { context, page, log };
}
const go = async (p, to) => {
  await p.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
};
async function pickFarm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name: new RegExp(name) }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
}

/** Both cards as the prototype script reads them (same keys), plus the name span's own style. */
const read = (p) =>
  p.evaluate(() => {
    const cs = (el) => { if (!el) return null; const c = getComputedStyle(el); return `${c.fontSize}/${c.fontWeight} ${c.color}`; };
    const box = (el) => { const r = el.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; };
    const lines = (el) => el.innerText.split('\n').map((t) => t.trim()).filter(Boolean);
    const y = document.querySelector('[data-testid="dashboard-yield"]');
    const recent = document.querySelector('[data-testid="dashboard-recent"]');
    const out = { overflow: `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}` };
    if (!y) out.yield = 'NO card';
    else if (y.querySelector('[role="alert"]')) out.yield = { error: lines(y) };
    else {
      const total = y.querySelector('[data-total]');
      const c = getComputedStyle(y);
      const rows = [...y.querySelectorAll('[data-yield-row]')].map((r) => {
        const fill = r.querySelector('[data-fill]');
        return { text: lines(r), line: cs(r.firstElementChild), name: cs(r.querySelector('[data-name]')), fill: `${fill.style.width} ${getComputedStyle(fill).backgroundColor} ${Math.round(fill.getBoundingClientRect().width)}px`, track: `${getComputedStyle(fill.parentElement).height} ${getComputedStyle(fill.parentElement).backgroundColor} r ${getComputedStyle(fill.parentElement).borderTopLeftRadius}`, mb: getComputedStyle(r).marginBottom, cursor: getComputedStyle(r).cursor };
      });
      const empty = y.querySelector('[data-empty]');
      out.yield = {
        box: `${box(y)} bg ${c.backgroundColor} bd ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding}`,
        head: lines(y.firstElementChild), title: cs(y.querySelector('h2')),
        total: total ? `${total.innerText.trim()} ${cs(total)}` : null,
        sub: `${lines(y.children[1]).join(' / ')} ${cs(y.children[1])} mb ${getComputedStyle(y.children[1]).marginBottom}`,
        rows, empty: empty ? `${lines(empty).join(' / ')} ${cs(empty)} pad ${getComputedStyle(empty).padding} lh ${getComputedStyle(empty).lineHeight} ${getComputedStyle(empty).textAlign}` : null,
      };
    }
    if (!recent) out.recent = 'NO card';
    else if (recent.querySelector('[role="alert"]')) out.recent = { error: lines(recent) };
    else {
      const c = getComputedStyle(recent);
      const h = recent.querySelector('h2');
      const ops = [...recent.querySelectorAll('tbody tr')].map((tr) => {
        const badge = tr.lastElementChild.querySelector('span');
        const b = badge ? getComputedStyle(badge) : null;
        return { cells: [...tr.children].map((td) => td.innerText.trim()), cellStyles: [...tr.children].slice(0, 3).map((td) => `${cs(td)} pad ${getComputedStyle(td).padding}`), badge: b ? `${badge.innerText.trim()} bg ${b.backgroundColor} fg ${b.color} ${b.fontSize}/${b.fontWeight} r ${b.borderTopLeftRadius} pad ${b.padding} ${box(badge)}` : null, border: `${getComputedStyle(tr).borderTopWidth} ${getComputedStyle(tr).borderTopColor}`, cursor: getComputedStyle(tr).cursor };
      });
      out.recent = {
        card: `${box(recent)} mt ${c.marginTop} bg ${c.backgroundColor} bd ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderTopLeftRadius} of ${c.overflow}`,
        table: box(recent.querySelector('table')),
        head: `${h.innerText.trim()} ${cs(h)} pad ${getComputedStyle(h).padding} bb ${getComputedStyle(h).borderBottomWidth} ${getComputedStyle(h).borderBottomColor}`,
        theadBg: getComputedStyle(recent.querySelector('thead')).backgroundColor,
        ths: [...recent.querySelectorAll('th')].map((t) => `${t.innerText.trim()} ${cs(t)} pad ${getComputedStyle(t).padding} ls ${getComputedStyle(t).letterSpacing}`),
        ops, emptyText: ops.length ? null : lines(recent).slice(1).join(' / '),
      };
    }
    out.focusables = ['dashboard-yield', 'dashboard-recent'].map((id) => document.querySelector(`[data-testid="${id}"]`)?.querySelectorAll('a, button, input, select, textarea, [tabindex]').length ?? null);
    return out;
  });
const showRead = (tag, d) => {
  show(`${tag} yield`, d.yield);
  show(`${tag} recent`, d.recent);
  show(`${tag} overflow`, d.overflow);
  show(`${tag} focusables`, d.focusables);
};

try {
  if (part === 'all' || part === 'farms') {
    for (const [email, farms] of [
      ['sahib@shoomla.az', ['Quba Bağı', 'Şamaxı Bağı', 'Bütün bağlar']],
      ['teskilat@shoomla.az', ['Bütün bağlar']],
      ['sezon@shoomla.az', ['Sezon Bağı', 'Böyük Bağ']],
      ['yeni@shoomla.az', [null]],
    ]) {
      const { context, page: p, log } = await openAs(email);
      for (const farm of farms) {
        if (farm) await pickFarm(p, farm);
        await go(p, '/');
        showRead(`F ${email} ${farm ?? 'own'}`, await read(p));
      }
      show(`F ${email} reads`, log.reads);
      show(`F ${email} bad`, log.bad);
      show(`F ${email} contract`, log.contract);
      await context.close();
    }
  }

  if (part === 'all' || part === 'roles') {
    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
      const { context, page: p, log } = await openAs(email);
      await go(p, '/');
      const d = await read(p);
      show(`R ${email}`, { yieldRows: d.yield?.rows?.map((r) => r.text.join(' ')), total: d.yield?.total, recent: d.recent?.ops?.map((o) => o.cells.join(' | ')) });
      show(`R ${email} bad`, log.bad);
      show(`R ${email} contract`, log.contract);
      await context.close();
    }
  }

  if (part === 'all' || part === 'tab') {
    const { context, page: p } = await openAs('sahib@shoomla.az');
    await go(p, '/');
    const hits = [];
    for (let i = 0; i < 80; i += 1) {
      await p.keyboard.press('Tab');
      const hit = await p.evaluate(() => {
        const a = document.activeElement;
        const y = document.querySelector('[data-testid="dashboard-yield"]');
        const r = document.querySelector('[data-testid="dashboard-recent"]');
        return a && y?.contains(a) ? `yield ${a.tagName}` : a && r?.contains(a) ? `recent ${a.tagName}` : null;
      });
      if (hit) hits.push(hit);
    }
    show('T focusables inside yield / recent', hits);
    await context.close();
  }

  if (part === 'rows') {
    // The row height parts: each cell's box, line height and the pill's place (a row of 45 in the prototype).
    const { context, page: p } = await openAs('sahib@shoomla.az');
    await go(p, '/');
    show('H first row', await p.evaluate(() => {
      const tr = document.querySelector('[data-testid="dashboard-recent"] tbody tr');
      if (!tr) return null;
      const badge = tr.lastElementChild.querySelector('span');
      return {
        tr: Math.round(tr.getBoundingClientRect().height * 10) / 10,
        tds: [...tr.children].map((td) => `${Math.round(td.getBoundingClientRect().height * 10) / 10} lh ${getComputedStyle(td).lineHeight} va ${getComputedStyle(td).verticalAlign} ff ${getComputedStyle(td).fontFamily.slice(0, 30)}`),
        badge: `${Math.round(badge.getBoundingClientRect().height * 10) / 10} top ${Math.round((badge.getBoundingClientRect().top - tr.getBoundingClientRect().top) * 10) / 10} lh ${getComputedStyle(badge).lineHeight} disp ${getComputedStyle(badge).display} va ${getComputedStyle(badge).verticalAlign}`,
        collapse: getComputedStyle(tr.closest('table')).borderCollapse,
        table: `${Math.round(tr.closest('table').getBoundingClientRect().width)} layout ${getComputedStyle(tr.closest('table')).tableLayout}`,
        cols: [...tr.closest('table').querySelectorAll('th')].map((th) => `${th.innerText.trim()} ${Math.round(th.getBoundingClientRect().width)} ws ${getComputedStyle(th).whiteSpace}`),
        rows: [...tr.closest('table').querySelectorAll('tbody tr')].map((row) => [...row.children].map((td) => `${td.innerText.trim()} ${Math.round(td.getBoundingClientRect().width)}`).join(' | ')),
      };
    }));
    await context.close();
  }

  if (part === 'backend') {
    // The real backend: the seeded Owner and the Viewer on «Demo Bağı» (docs/process/REAL_BACKEND.md), data from
    // ds5-backend-seed.mjs.
    for (const email of ['sahib@shoomla.az', 'baxis@shoomla.az']) {
      const { context, page: p, log } = await openAs(email);
      await go(p, '/');
      showRead(`B ${email}`, await read(p));
      show(`B ${email} reads`, log.reads);
      show(`B ${email} bad`, log.bad);
      show(`B ${email} contract`, log.contract);
      await context.close();
    }
  }
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
