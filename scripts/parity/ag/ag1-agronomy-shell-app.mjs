// Group AG slice AG1: the builder's own live run on the app of docs/inventory/drafts/ag1-agronomy-shell.md (AG1-1 ..
// AG1-40, B1-1 .. B1-19), measured like ag1-agronomy-shell-proto.mjs (S head, F orchard, R role, T Tab) so the lines
// compare tag by tag. Read only (no write is sent).
// Usage: node scripts/parity/ag/ag1-agronomy-shell-app.mjs [appUrl] [width] [part] > scripts/parity/ag/out/ag1-agronomy-shell-app-<part>-<width>.txt
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend: one Sahib login only)
//   part: all (default, mock) | backend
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
  const log = { agro: [], bad: [], contract: [], parse: [] };
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text().split('\n')[0].slice(0, 300);
    if (text.includes('does not match the contract')) log.contract.push(text);
    else if (/zod|parse|schema/i.test(text)) log.parse.push(text);
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (u.pathname === '/v1/agro-tasks') {
      const j = await r.json().catch(() => null);
      const m = j?.meta ?? {};
      log.agro.push(
        `${r.status()} ${decodeURIComponent(u.search)} n=${j?.data?.length ?? '-'} total=${m.total ?? '-'} open=${m.openCount ?? '-'} late=${m.lateCount ?? '-'} ${j?.error?.code ?? ''}`.trim(),
      );
    } else if (r.status() >= 400) {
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
const toasts = (p) =>
  p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
const navItems = (p) =>
  p.evaluate(() => {
    const nav = [...document.querySelectorAll('nav')].find((n) => n.offsetParent !== null) ?? document.querySelector('nav');
    return [...nav.querySelectorAll('a, button')].map((a) => {
      const icon = [...(a.querySelector('svg')?.classList ?? [])].find((c) => c.startsWith('lucide-') && c !== 'lucide-icon');
      return `${a.innerText.trim()}|${icon?.slice(7) ?? ''}`;
    }).filter((t) => !t.startsWith('|'));
  });
const mainLines = (p, n) =>
  p.evaluate(
    (count) => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, count),
    n,
  );

/** The view's parts with the prototype script's keys (box, font, colours, spacing). */
const view = (p) =>
  p.evaluate(() => {
    const st = (el, keys) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.x)},${Math.round(r.y)} | ${keys.map((k) => `${k}=${c[k]}`).join(' ')}`;
    };
    const main = document.querySelector('main');
    const h1 = [...main.querySelectorAll('h1')].find((h) => h.innerText.includes('Aqronom tövsiyələri'));
    const head = h1?.parentElement?.parentElement;
    const sub = h1?.nextElementSibling;
    const pill = sub?.nextElementSibling;
    const add = [...main.querySelectorAll('button')].find((b) => b.innerText.trim() === '+ Tövsiyə yaz');
    const banner = [...main.querySelectorAll('div')].find((d) => d.innerText.startsWith('Bu modulda rolunuz yalnız baxışdır') && d.firstElementChild?.tagName.toLowerCase() === 'svg');
    const emptyTitle = [...main.querySelectorAll('p')].find((x) => x.innerText === 'Hələ tövsiyə yoxdur');
    const block = emptyTitle?.parentElement;
    const footer = [...main.querySelectorAll('p')].find((x) => x.innerText.startsWith('Aqronom tövsiyə yazır'));
    const list = main.querySelector('ul[aria-label="Aqronom tövsiyələri"]');
    return {
      head: st(head, ['display', 'flexWrap', 'justifyContent', 'alignItems', 'gap', 'marginBottom']),
      title: st(h1, ['fontSize', 'fontWeight', 'color']),
      sub: st(sub, ['fontSize', 'color', 'marginTop']),
      subText: sub?.innerText,
      pill: pill ? st(pill, ['display', 'fontSize', 'fontWeight', 'color', 'backgroundColor', 'borderTopWidth', 'borderTopColor', 'borderRadius', 'padding', 'marginTop']) : null,
      pillText: pill?.innerText ?? null,
      add: st(add, ['minHeight', 'backgroundColor', 'color', 'borderRadius', 'padding', 'fontSize', 'fontWeight', 'cursor', 'borderTopWidth']),
      banner: banner ? st(banner, ['backgroundColor', 'borderTopWidth', 'borderTopColor', 'borderRadius', 'padding', 'marginTop', 'marginBottom', 'gap', 'fontSize', 'color']) : null,
      bannerIcon: banner?.querySelector('svg')?.getAttribute('class') ?? null,
      empty: block ? {
        block: st(block, ['backgroundColor', 'borderTopWidth', 'borderTopStyle', 'borderTopColor', 'borderRadius', 'padding', 'textAlign']),
        icon: `${block.querySelector('svg')?.getAttribute('class')} ${st(block.querySelector('svg'), ['color'])}`,
        title: st(emptyTitle, ['fontSize', 'fontWeight', 'color', 'marginTop']),
        text: st(emptyTitle.nextElementSibling, ['fontSize', 'color', 'marginTop', 'lineHeight']),
      } : null,
      rows: list ? list.children.length : null,
      footer: st(footer, ['display', 'alignItems', 'gap', 'marginTop', 'fontSize', 'color', 'lineHeight']),
      footerIcon: footer ? st(footer.querySelector('svg'), ['marginTop']) + ` ${footer.querySelector('svg')?.getAttribute('class')}` : null,
      footerText: footer?.innerText,
      docW: document.documentElement.scrollWidth,
    };
  });

async function tabWalk(p) {
  const add = p.getByRole('button', { name: '+ Tövsiyə yaz' });
  if (!(await add.count())) return ['no button'];
  await add.focus();
  const walk = [];
  for (let i = 0; i < 4; i += 1) {
    walk.push(await p.evaluate(() => {
      const a = document.activeElement;
      return `${a.tagName.toLowerCase()}:${(a.innerText || a.value || a.placeholder || '').slice(0, 30)}`;
    }));
    await p.keyboard.press('Tab');
  }
  return walk;
}
async function openAgronomy(p) {
  // The phone keeps the nav in its drawer: an in-app navigation instead (no reload, BR-02).
  if (width < 768) return go(p, '/agronomy');
  await p.locator('nav a', { hasText: 'Aqronomluq' }).first().click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
}
async function farm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
}

try {
  if (part === 'all') {
    const { page: p, log } = await openAs('sahib@shoomla.az');
    show('N nav items', await navItems(p));
    await openAgronomy(p);
    show('S path', new URL(p.url()).pathname);
    show('S main lines', await mainLines(p, 4));
    show('S Quba view', await view(p));
    show('T tab walk from + Tövsiyə yaz', await tabWalk(p));
    await farm(p, /Şamaxı/);
    show('F Şamaxı view', await view(p));
    await farm(p, /Bütün bağlar/);
    show('F Bütün bağlar view', await view(p));
    show('Q agro requests', log.agro);
    show('Q other failures', log.bad);
    show('Q contract', log.contract);
    show('Q parse', log.parse);
    await p.context().close();

    for (const [email, farmName] of [
      ['yeni@shoomla.az', null],
      ['teskilat@shoomla.az', /Bütün bağlar/],
      ['sezonbaxis@shoomla.az', null],
      ['baxis@shoomla.az', null],
      ['aqronom@shoomla.az', null],
      ['menecer@shoomla.az', null],
    ]) {
      const { page: r, log: rl } = await openAs(email);
      show(`R ${email} nav has agronomy`, (await navItems(r)).some((i) => i.startsWith('Aqronomluq')));
      await openAgronomy(r);
      if (farmName) await farm(r, farmName);
      const v = await view(r);
      show(`R ${email} view`, { sub: v.subText, pill: v.pillText, add: v.add !== null, banner: v.banner, bannerIcon: v.bannerIcon, empty: v.empty !== null, rows: v.rows, docW: v.docW });
      show(`R ${email} requests`, rl.agro);
      await r.context().close();
    }
    for (const email of ['muhasib@shoomla.az', 'operator@shoomla.az']) {
      const { page: r, log: rl } = await openAs(email);
      show(`R ${email} nav has agronomy`, (await navItems(r)).some((i) => i.startsWith('Aqronomluq')));
      await go(r, '/agronomy');
      show(`R ${email} typed /agronomy`, { path: new URL(r.url()).pathname, toasts: await toasts(r), calls: rl.agro });
      await r.context().close();
    }
  }
  if (part === 'backend') {
    const { page: p, log } = await openAs('sahib@shoomla.az');
    show('N nav items', await navItems(p));
    await openAgronomy(p);
    show('S path', new URL(p.url()).pathname);
    show('S main lines', await mainLines(p, 6));
    show('S first farm view', await view(p));
    const farms = await p.evaluate(() => document.querySelector('header')?.innerText ?? '');
    show('S header', farms.split('\n').slice(0, 4));
    await farm(p, /Demo Bağı/).catch((e) => show('F Demo Bağı switch failed', String(e).slice(0, 120)));
    show('F Demo Bağı view', await view(p));
    await farm(p, /Bütün bağlar/).catch((e) => show('F Bütün bağlar switch failed', String(e).slice(0, 120)));
    show('F Bütün bağlar view', await view(p));
    show('T tab walk from + Tövsiyə yaz', await tabWalk(p));
    // The same session at 390 (one login only: the API throttles it; a reload would end the session, BR-02).
    await p.setViewportSize({ width: 390, height: 900 });
    await wait(p, 900);
    show('P 390 Bütün bağlar view', await view(p));
    await farm(p, /Demo Bağı/).catch((e) => show('P 390 Demo Bağı switch failed', String(e).slice(0, 120)));
    show('P 390 Demo Bağı view', await view(p));
    show('Q agro requests', log.agro);
    show('Q other failures', log.bad);
    show('Q contract', log.contract);
    show('Q parse', log.parse);
    await p.context().close();
  }
} finally {
  await browser.close();
}
