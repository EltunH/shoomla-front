// Group DS slice DS2: the builder's own live run on the app of the inventory docs/inventory/drafts/ds2-signals.md
// (DS2-1 .. DS2-18, B2-1 .. B2-17), measured as ds2-signals-proto.mjs measures the prototype so the lines compare.
// Read only except the period pick on Xəbərdarlıqlar (part `period`, mock only: it writes the farm's window, then
// puts it back). Records every `/dashboard/signals` and `/finance/payroll-today` answer: status, Zod parse (the app's
// contract console error) and the values shown.
// Usage: node scripts/parity/ds/ds2-signals-app.mjs [appUrl] [width] [part]
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend)
//   part: all (default: farms, roles, clicks, period, tab) | farms | roles | clicks | period | tab | backend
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
    if (u.pathname === '/v1/dashboard/signals' || u.pathname === '/v1/finance/payroll-today') {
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
const mainLines = (p, n) =>
  p.evaluate((count) => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, count), n);
const overflow = (p) => p.evaluate(() => `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);
const here = (p) => `${new URL(p.url()).pathname}${new URL(p.url()).search}`;

/** The strip as the prototype script reads it (row style, per item text, kind, box, icon, label, value). */
const strip = (p) =>
  p.evaluate(() => {
    const row = document.querySelector('main section[aria-label="Siqnallar"]');
    if (!row) return null;
    const rc = getComputedStyle(row);
    return {
      row: `gap ${rc.gap} wrap ${rc.flexWrap} pb ${rc.paddingBottom} bb ${rc.borderBottomWidth} ${rc.borderBottomColor} m ${rc.margin}`,
      items: [...row.children].filter((c) => c.tagName === 'A').map((c) => {
        const cs = getComputedStyle(c);
        const r = c.getBoundingClientRect();
        const svg = c.querySelector('svg');
        const val = c.querySelector('[data-value]');
        const lab = c.querySelector('[data-label]');
        return {
          text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean).join(' / '),
          kind: c.getAttribute('data-signal'),
          box: `${Math.round(r.width)}x${Math.round(r.height)} bg ${cs.backgroundColor} bd ${cs.borderTopColor} r ${cs.borderTopLeftRadius} pad ${cs.padding} cur ${cs.cursor} tag ${c.tagName}`,
          icon: `${svg?.getAttribute('class')?.match(/lucide-[a-z-]+/)?.[0]} ${svg ? getComputedStyle(svg).color : ''} ${svg ? Math.round(svg.getBoundingClientRect().width) : ''}`,
          label: lab ? `${getComputedStyle(lab).fontSize} ${getComputedStyle(lab).fontWeight} ${getComputedStyle(lab).color}` : null,
          value: val ? `${getComputedStyle(val).fontSize} ${getComputedStyle(val).fontWeight} ${getComputedStyle(val).color}` : null,
        };
      }),
      text: row.children.length && !row.querySelector('a') ? row.innerText.slice(0, 200) : undefined,
    };
  });
const short = async (p) => {
  const s = await strip(p);
  return s?.items ? s.items.map((x) => `${x.kind} ${x.text}`) : s;
};
/** What the page shows after a signal click (as the prototype script's K lines). */
const after = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main');
    const pressed = [...main.querySelectorAll('button[aria-pressed="true"]')].map((b) => b.innerText.split('\n')[0].trim()).slice(0, 8);
    const selects = [...main.querySelectorAll('select')].filter((s) => s.offsetParent).map((s) => s.options[s.selectedIndex]?.text);
    const month = [...main.querySelectorAll('input[type=month]')].map((i) => i.value);
    return { head: main.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 2), pressed, selects, month };
  });

try {
  if (part === 'all' || part === 'farms') {
    for (const [email, farm, tag] of [
      ['sahib@shoomla.az', null, 'Quba Bağı'],
      ['sahib@shoomla.az', 'Bütün bağlar', 'Bütün bağlar (sahib)'],
      ['sahib@shoomla.az', 'Şamaxı', 'Şamaxı Bağı'],
      ['teskilat@shoomla.az', 'Bütün bağlar', 'Bütün bağlar (teskilat)'],
      ['yeni@shoomla.az', null, 'Test Bağı (yeni, empty)'],
    ]) {
      const { context, page: p, log } = await openAs(email);
      if (farm) await pickFarm(p, farm);
      await go(p, '/');
      show(`F ${tag}`, await strip(p));
      show(`F ${tag} overflow`, await overflow(p));
      show(`F ${tag} reads`, log.reads);
      show(`F ${tag} bad`, log.bad);
      show(`F ${tag} contract`, log.contract);
      await context.close();
    }
  }

  if (part === 'all' || part === 'roles') {
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az', 'menecer@shoomla.az']) {
      const { context, page: p, log } = await openAs(email);
      await go(p, '/');
      show(`R ${email}`, await short(p));
      show(`R ${email} reads`, log.reads);
      show(`R ${email} bad`, log.bad);
      await context.close();
    }
  }

  if (part === 'all' || part === 'clicks') {
    const { context, page: p } = await openAs('sahib@shoomla.az');
    await pickFarm(p, 'Bütün bağlar');
    await go(p, '/');
    const labels = (await strip(p)).items.map((x) => x.text.split(' / ')[0]);
    for (const label of labels) {
      await go(p, '/');
      await p.locator('main section[aria-label="Siqnallar"] a', { hasText: label }).first().click();
      await wait(p, 1500);
      show(`K ${label}`, { path: here(p), ...(await after(p)) });
    }
    await context.close();
  }

  if (part === 'all' || part === 'tab') {
    const { context, page: p } = await openAs('sahib@shoomla.az');
    await go(p, '/');
    // From the last hero card, Tab walks the strip in its order (app deviation: links, the prototype's are tabIndex -1).
    await p.locator('main a', { hasText: 'Mənfəət' }).first().focus();
    const walk = [];
    for (let i = 0; i < 6; i += 1) {
      await p.keyboard.press('Tab');
      walk.push(await p.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.innerText?.split('\n')[0] ?? ''}`));
    }
    show('T tab walk', walk);
    await p.keyboard.press('Shift+Tab');
    await p.keyboard.press('Enter');
    await wait(p, 1200);
    show('T Enter on the walk’s last signal', { path: here(p), ...(await after(p)) });
    await context.close();
  }

  if (part === 'period') {
    // Mock only: the Sahib's pick writes Quba's window; the run ends on «Son 7 gün» (the seed's value).
    const { context, page: p, log } = await openAs('sahib@shoomla.az');
    for (const chip of ['Bu gün', 'Son 30 gün', 'Hamısı', 'Son 7 gün']) {
      await go(p, '/alerts');
      await p.getByRole('button', { name: /^Sahə · \d+$/ }).click();
      await wait(p, 600);
      const btn = p.getByRole('button', { name: chip, exact: true });
      const there = await btn.count();
      if (there) {
        await btn.click();
        await wait(p, 900);
      }
      await go(p, '/');
      const s = await strip(p);
      show(`N ${chip}`, { chipFound: there, norm: s?.items.filter((x) => /Norma altı/.test(x.text)).map((x) => `${x.kind} ${x.text}`) });
    }
    show('N reads', log.reads.filter((r) => r.includes('/dashboard/signals')).map((r) => r.split(' {')[0]));
    await context.close();
  }

  if (part === 'backend') {
    // The real backend: the seeded Owner and the Viewer on «Demo Bağı» (docs/process/REAL_BACKEND.md).
    for (const email of ['sahib@shoomla.az', 'baxis@shoomla.az']) {
      const { context, page: p, log } = await openAs(email);
      await go(p, '/');
      show(`B ${email}`, await strip(p));
      show(`B ${email} overflow`, await overflow(p));
      const labels = ((await strip(p))?.items ?? []).map((x) => x.text.split(' / ')[0]);
      for (const label of labels) {
        await go(p, '/');
        await p.locator('main section[aria-label="Siqnallar"] a', { hasText: label }).first().click();
        await wait(p, 1500);
        show(`B ${email} K ${label}`, { path: here(p), ...(await after(p)) });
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
