// Group DS slice DS3: the builder's own live run on the app of the inventory docs/inventory/drafts/ds3-debts-year-cards.md
// (DS3-1 .. DS3-22, B3-1 .. B3-13), measured as ds3-debts-year-proto.mjs measures the prototype so the lines compare.
// Read only. Records every `/dashboard/summary` and `/balances/summary` answer (status, the values) and any contract
// (Zod) console error.
// Usage: node scripts/parity/ds/ds3-debts-year-app.mjs [appUrl] [width] [part]
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend)
//   part: all (default: farms, roles, clicks, tab) | farms | roles | clicks | tab | backend
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();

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
    if (u.pathname === '/v1/dashboard/summary' || u.pathname === '/v1/balances/summary') {
      const j = await r.json().catch(() => null);
      log.reads.push(`${r.status()} ${u.pathname}${u.search} ${JSON.stringify(j?.data ?? j?.error ?? null).slice(0, 400)}`);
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
  await wait(p, 900);
};
async function pickFarm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name: new RegExp(name) }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
}
const here = (p) => `${new URL(p.url()).pathname}${new URL(p.url()).search}`;

/** The block row as the prototype script reads it. */
const blocks = (p) =>
  p.evaluate(() => {
    const row = document.querySelector('[data-testid="dashboard-blocks"]');
    if (!row) return null;
    if (row.querySelector('[role="alert"]')) return { error: row.innerText.split('\n').filter(Boolean) };
    const st = (el) => { if (!el) return null; const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} fs ${c.fontSize} fw ${c.fontWeight} col ${c.color} mt ${c.marginTop}`; };
    const box = (el) => { const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} bd ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding} cur ${c.cursor} tab ${el.tabIndex}`; };
    const [borcCol, ilCol] = row.children;
    const g = (el) => { const c = getComputedStyle(el); return `${c.gridTemplateColumns} gap ${c.gap}`; };
    const headSt = (el) => { const c = getComputedStyle(el); return `${el.innerText.trim()} ${c.fontSize} ${c.fontWeight} ls ${c.letterSpacing} ${c.textTransform} ${c.color} mb ${c.marginBottom}`; };
    const borc = [...borcCol.children[1].children].map((c) => {
      const bar = c.children[2]; const lines = c.children[3];
      return {
        text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
        card: box(c), label: st(c.children[0]), value: st(c.children[1]),
        bar: `${Math.round(bar.getBoundingClientRect().height)} ${getComputedStyle(bar).backgroundColor} r ${getComputedStyle(bar).borderTopLeftRadius} mt ${getComputedStyle(bar).marginTop}`,
        segs: [...bar.children].map((s) => `${s.style.width} ${getComputedStyle(s).backgroundColor}`),
        lines: [...lines.children].map((l) => { const dot = l.firstElementChild.firstElementChild; const v = l.lastElementChild; return `${l.innerText.replace(/\n/g, ' | ')} · dot ${getComputedStyle(dot).backgroundColor} ${Math.round(dot.getBoundingClientRect().width)}x${Math.round(dot.getBoundingClientRect().height)} r ${getComputedStyle(dot).borderTopLeftRadius} · key ${st(l.firstElementChild)} · val ${st(v)}`; }),
      };
    });
    const il = [...ilCol.children[1].children].map((c) => ({ text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean), card: box(c), label: st(c.children[0]), value: st(c.children[1]), sub: st(c.children[2]) }));
    return { row: g(row), borcGrid: g(borcCol.children[1]), ilGrid: g(ilCol.children[1]), borcHead: headSt(borcCol.children[0]), ilHead: headSt(ilCol.children[0]), borc, il, overflow: `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}` };
  });
/** Where a click landed: the finance tab and the open Kassa section (aria-pressed / aria-selected). */
const after = (p) =>
  p.evaluate(() => ({
    tab: [...document.querySelectorAll('main [role="tab"][aria-selected="true"]')].map((b) => b.innerText.trim()).slice(0, 2),
    section: [...document.querySelectorAll('main button[aria-pressed="true"]')].map((b) => b.innerText.split('\n')[0].trim()).slice(0, 3),
  }));
const CARDS = [['B1', 'Alacaq'], ['B2', 'Verəcək'], ['I1', 'Gəlir'], ['I2', 'Xərc — illik məsrəf'], ['I3', 'Sərmayə'], ['I4', 'Ziyan']];
const cardLink = (p, label) => p.locator('[data-testid="dashboard-blocks"] a').filter({ hasText: new RegExp(`^${label}`) }).first();

try {
  if (part === 'all' || part === 'farms') {
    for (const [email, farms] of [
      ['sahib@shoomla.az', ['Quba Bağı', 'Şamaxı Bağı']],
      ['teskilat@shoomla.az', ['Bütün bağlar']],
      ['yeni@shoomla.az', [null]],
    ]) {
      const { context, page: p, log } = await openAs(email);
      for (const farm of farms) {
        if (farm) await pickFarm(p, farm);
        await go(p, '/');
        show(`F ${email} ${farm ?? 'own'}`, await blocks(p));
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
      const b = await blocks(p);
      show(`R ${email}`, b && { borc: b.borc?.map((c) => c.text), il: b.il?.map((c) => c.text), error: b.error });
      show(`R ${email} bad`, log.bad);
      show(`R ${email} contract`, log.contract);
      await context.close();
    }
  }

  if (part === 'all' || part === 'clicks') {
    const { context, page: p } = await openAs('sahib@shoomla.az');
    for (const [index, [tag, label]] of CARDS.entries()) {
      await go(p, '/');
      const link = cardLink(p, label);
      // Every other card by Enter (app deviation: links, the prototype's divs are tabIndex -1).
      if (index % 2) {
        await link.focus();
        await p.keyboard.press('Enter');
      } else {
        await link.click();
      }
      await wait(p, 1200);
      show(`K ${tag} ${index % 2 ? 'Enter' : 'click'}`, { path: here(p), ...(await after(p)) });
    }
    await context.close();
  }

  if (part === 'all' || part === 'tab') {
    const { context, page: p } = await openAs('sahib@shoomla.az');
    await go(p, '/');
    // From the strip's last link, Tab walks B1, B2, I1 .. I4.
    await p.locator('main section[aria-label="Siqnallar"] a').last().focus();
    const walk = [];
    for (let i = 0; i < 6; i += 1) {
      await p.keyboard.press('Tab');
      walk.push(await p.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.innerText?.split('\n')[0] ?? ''}`));
    }
    show('T tab walk', walk);
    await context.close();
  }

  if (part === 'backend') {
    // The real backend: the seeded Owner and the Viewer on «Demo Bağı» (docs/process/REAL_BACKEND.md).
    for (const email of ['sahib@shoomla.az', 'baxis@shoomla.az']) {
      const { context, page: p, log } = await openAs(email);
      await go(p, '/');
      show(`B ${email}`, await blocks(p));
      for (const [tag, label] of CARDS) {
        await go(p, '/');
        await cardLink(p, label).click();
        await wait(p, 1500);
        show(`B ${email} K ${tag}`, { path: here(p), ...(await after(p)) });
      }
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
