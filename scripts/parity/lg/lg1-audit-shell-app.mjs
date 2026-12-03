// Group LG slice LG1: the builder's own live run on the app of docs/inventory/drafts/lg1-audit-shell.md (LG1-1 ..
// LG1-32, B1-1 .. B1-18), measured like lg1-audit-shell-proto.mjs so the lines compare tag by tag. Read only.
// Usage: node scripts/parity/lg/lg1-audit-shell-app.mjs [appUrl] [width] [part]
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
  const log = { audit: [], bad: [], contract: [] };
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('does not match the contract'))
      log.contract.push(m.text().split('\n')[0].slice(0, 300));
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (u.pathname === '/v1/audit') {
      const j = await r.json().catch(() => null);
      log.audit.push(
        `${r.status()} ${decodeURIComponent(u.search)} n=${j?.data?.length ?? '-'} total=${j?.meta?.total ?? '-'} capped=${j?.meta?.totalCapped ?? '-'} ${j?.error?.code ?? ''}`.trim(),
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
const mainLines = (p, n) =>
  p.evaluate(
    (count) =>
      document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, count),
    n,
  );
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

const shell = (p) =>
  p.evaluate(() => {
    const st = (el, keys) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.x)},${Math.round(r.y)} | ${keys.map((k) => `${k}=${c[k]}`).join(' ')}`;
    };
    const main = document.querySelector('main');
    const h1 = main.querySelector('h1');
    const ixrac = [...main.querySelectorAll('button')].find((b) => b.innerText.trim() === 'İxrac');
    const card = main.querySelector('section');
    const bar = card?.firstElementChild;
    const lock = bar?.querySelector('svg');
    const lockText = lock?.nextElementSibling;
    const right = bar?.querySelector('div');
    const [search, from, to] = right ? [...right.querySelectorAll('input')] : [];
    const kids = right ? [...right.children] : [];
    const tarix = kids.find((k) => k.innerText?.trim() === 'Tarix:');
    const dash = kids.find((k) => k.innerText?.trim() === '—');
    const count = kids.find((k) => /^\S+ \/ \S+ qeyd/.test(k.innerText ?? ''));
    const clear = kids.find((k) => k.tagName === 'BUTTON');
    const box = ['border', 'borderRadius', 'padding', 'fontSize'];
    return {
      head: {
        title: st(h1, ['fontSize', 'fontWeight', 'letterSpacing', 'color']),
        sub: st(h1?.nextElementSibling, ['fontSize', 'color', 'marginTop']),
        ixrac: st(ixrac, ['backgroundColor', 'color', 'borderRadius', 'padding', 'fontSize', 'fontWeight', 'flexGrow']),
        ixracIcon: ixrac?.querySelector('svg') ? st(ixrac.querySelector('svg'), ['width']) : null,
        banner: main.innerText.includes('yalnız baxışdır'),
      },
      view: st(card, ['backgroundColor', 'border', 'borderRadius', 'overflow']),
      bar: st(bar, ['padding', 'borderBottom', 'display', 'alignItems', 'gap', 'fontSize', 'color', 'flexWrap']),
      lock: { icon: st(lock, ['color', 'width']), text: st(lockText, ['fontSize', 'color', 'fontWeight']) },
      rightGroup: st(right, ['marginLeft', 'display', 'gap', 'flexWrap']),
      search: st(search, [...box, 'width']),
      placeholder: search?.placeholder,
      tarix: st(tarix, ['fontSize', 'color', 'fontWeight']),
      from: st(from, box),
      dash: st(dash, ['color', 'fontSize']),
      to: st(to, box),
      count: st(count, ['backgroundColor', 'color', 'borderRadius', 'padding', 'fontSize', 'fontWeight', 'fontVariantNumeric']),
      countText: count?.innerText,
      clear: st(clear, ['border', 'backgroundColor', 'borderRadius', 'padding', 'fontSize', 'fontWeight', 'color', 'cursor']),
      dates: [from?.value, to?.value],
      docW: document.documentElement.scrollWidth,
    };
  });
const emptyRead = (p) =>
  p.evaluate(() => {
    const card = document.querySelector('main section');
    const text = [...card.querySelectorAll('p')].find((x) => x.innerText.includes('qeyd yoxdur'));
    const block = text?.parentElement;
    const st = (el, keys) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.x)},${Math.round(r.y)} | ${keys.map((k) => `${k}=${c[k]}`).join(' ')}`;
    };
    return {
      block: st(block, ['display', 'flexDirection', 'alignItems', 'gap', 'padding']),
      icon: st(block?.querySelector('svg'), ['color']),
      text: st(text, ['fontSize', 'color', 'fontWeight']),
      count: [...card.querySelectorAll('span')].find((s) => /^\S+ \/ \S+ qeyd/.test(s.innerText))?.innerText,
    };
  });
async function setRange(p, from, to) {
  await p.getByLabel('Başlanğıc tarix').fill(from);
  await p.getByLabel('Son tarix').fill(to);
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
}
async function tabWalk(p) {
  await p.getByRole('button', { name: 'İxrac' }).focus();
  const walk = [await p.evaluate(() => `${document.activeElement.tagName}:${document.activeElement.innerText ?? ''}`)];
  for (let i = 0; i < 11; i += 1) {
    await p.keyboard.press('Tab');
    walk.push(
      await p.evaluate(() => {
        const a = document.activeElement;
        return `${a.tagName.toLowerCase()}[${a.type ?? ''}]:${(a.innerText || a.value || a.placeholder || '').slice(0, 30)}`;
      }),
    );
  }
  return walk;
}
async function openAudit(p) {
  // The phone keeps the nav in its drawer: an in-app navigation instead (no reload, BR-02).
  if (width < 768) return go(p, '/audit');
  await p.locator('nav a', { hasText: 'Audit jurnalı' }).first().click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
}

try {
  if (part === 'all') {
    const { page: p, log } = await openAs('sahib@shoomla.az');
    show('N nav items', await navItems(p));
    await openAudit(p);
    show('H path', new URL(p.url()).pathname);
    show('H main lines', await mainLines(p, 5));
    show('H shell', await shell(p));
    show('T tab order from İxrac', await tabWalk(p));
    await setRange(p, '2020-01-01', '2020-01-02');
    show('E empty', await emptyRead(p));
    await setRange(p, '2017-01-01', new Date().toISOString().slice(0, 10));
    show('C count wide range', (await shell(p)).countText);
    await p.getByRole('button', { name: '× Təmizlə' }).click();
    await p.waitForLoadState('networkidle');
    await wait(p, 900);
    show('X after Təmizlə dates', (await shell(p)).dates);
    show('F requests before farm switch', log.audit.length);
    await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
    await p.getByRole('menuitemradio', { name: /Şamaxı/ }).click();
    await p.waitForLoadState('networkidle');
    await wait(p, 900);
    show('F requests after farm switch', log.audit.length);
    show('Q audit requests', log.audit);
    show('Q other failures', log.bad);
    show('Q contract', log.contract);
    await p.context().close();

    for (const email of ['muhasib@shoomla.az', 'menecer@shoomla.az', 'baxis@shoomla.az']) {
      const { page: r, log: rl } = await openAs(email);
      const items = await navItems(r);
      show(`R ${email} nav has audit`, items.some((i) => i.startsWith('Audit jurnalı')));
      await openAudit(r);
      const s = await shell(r);
      show(`R ${email} head`, { lines: await mainLines(r, 2), banner: s.head.banner, count: s.countText });
      show(`R ${email} requests`, rl.audit);
      await r.context().close();
    }
    for (const email of ['aqronom@shoomla.az', 'operator@shoomla.az']) {
      const { page: r, log: rl } = await openAs(email);
      const items = await navItems(r);
      show(`R ${email} nav has audit`, items.some((i) => i.startsWith('Audit jurnalı')));
      await go(r, '/audit');
      show(`R ${email} typed /audit`, { path: new URL(r.url()).pathname, toasts: await toasts(r), calls: rl.audit });
      await r.context().close();
    }
    const { page: o, log: ol } = await openAs('teskilat@shoomla.az');
    await openAudit(o);
    show('A teskilat «Bütün bağlar» requests', ol.audit);
    await o.context().close();
  }
  if (part === 'backend') {
    const { page: p, log } = await openAs('sahib@shoomla.az');
    show('N nav items', await navItems(p));
    await openAudit(p);
    show('H path', new URL(p.url()).pathname);
    show('H main lines', await mainLines(p, 5));
    show('H shell', await shell(p));
    show('T tab order from İxrac', await tabWalk(p));
    await setRange(p, '2020-01-01', '2020-01-02');
    show('E empty', await emptyRead(p));
    await setRange(p, '2025-01-01', new Date().toISOString().slice(0, 10));
    show('C count wide range', (await shell(p)).countText);
    await p.getByRole('button', { name: '× Təmizlə' }).click();
    await p.waitForLoadState('networkidle');
    await wait(p, 900);
    show('X after Təmizlə', { dates: (await shell(p)).dates, count: (await shell(p)).countText });
    show('Q audit requests', log.audit);
    show('Q other failures', log.bad);
    show('Q contract', log.contract);
    await p.context().close();
  }
} finally {
  await browser.close();
}
