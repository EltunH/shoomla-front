// LT gate round 1: sidebar heads per role, collapsed rail, 390 drawer, the active side bar on nested / Registry routes.
// Usage: node scripts/parity/gates/lt/r1-nav.mjs   (app on http://localhost:5173, MSW). Prints JSON lines.
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../../proto.mjs';

const OUT = fileURLToPath(new URL('./out/', import.meta.url));
const APP = 'http://localhost:5173';
const browser = await chromium.launch();
const state = (p, root) =>
  p.evaluate((r) => {
    const nav = document.querySelector(r + ' nav');
    if (!nav) return null;
    const items = [...nav.querySelectorAll(':scope > p[data-nav-group], :scope > div > div > a')].map((el) =>
      el.tagName === 'P' ? `#${el.textContent}` : el.textContent.trim() || el.getAttribute('aria-label'),
    );
    const bars = [...nav.querySelectorAll('[data-nav-bar]')].map((b) => {
      const a = b.closest('a');
      const rb = b.getBoundingClientRect();
      const ra = document.querySelector(r).getBoundingClientRect();
      return {
        item: a.textContent.trim() || a.getAttribute('aria-label'),
        barX: Math.round(rb.x - ra.x),
        w: rb.width,
        h: Math.round(rb.height),
        color: getComputedStyle(b).backgroundColor,
      };
    });
    const headStyle = (() => {
      const h = nav.querySelector('p[data-nav-group]');
      if (!h) return null;
      const s = getComputedStyle(h);
      return [s.fontSize, s.fontWeight, s.color, s.letterSpacing, s.textTransform].join(' ');
    })();
    const sub = nav.querySelector('[class*="ms-[22px]"] p');
    const subStyle = sub ? (() => { const s = getComputedStyle(sub); return [s.fontSize, s.fontWeight, s.color, s.letterSpacing, s.textTransform].join(' '); })() : null;
    const logout = [...document.querySelectorAll(r + ' button')].map((b) => b.textContent.trim()).filter((t) => /Çıxış/.test(t));
    return { items, bars, headStyle, subStyle, logout, overflow: document.documentElement.scrollWidth > innerWidth };
  }, root);
const log = (k, v) => console.log(k, JSON.stringify(v));
try {
  const p = await openApp(browser, '/', 1280, 900);
  log('sahib / 1280', await state(p, 'aside'));
  await p.goto(APP + '/orchards');
  await p.waitForLoadState('networkidle');
  const row = p.locator('main a[href^="/orchards/"]').first();
  const href = await row.getAttribute('href').catch(() => null);
  if (href) {
    await p.goto(APP + href);
    await p.waitForLoadState('networkidle');
  }
  log(`sahib nested ${href} url=${p.url()}`, (await state(p, 'aside')).bars);
  await p.goto(APP + '/registry/customers');
  await p.waitForLoadState('networkidle');
  const reg = await state(p, 'aside');
  log(`sahib registry url=${p.url()}`, { bars: reg.bars, items: reg.items, subStyle: reg.subStyle, headStyle: reg.headStyle });
  const subActive = await p.evaluate(() => [...document.querySelectorAll('aside nav a[aria-current=page]')].map((a) => a.textContent.trim()));
  log('registry aria-current', subActive);
  await p.screenshot({ path: OUT + 'nav-registry-1280.png', clip: { x: 0, y: 0, width: 260, height: 900 } });
  await p.goto(APP + '/finance');
  await p.waitForLoadState('networkidle');
  await p.getByRole('button', { name: 'Menyunu yığ' }).first().click();
  await p.waitForTimeout(500);
  log('sahib collapsed', await state(p, 'aside'));
  await p.getByRole('button', { name: 'Menyunu aç' }).first().click().catch(() => undefined);

  const o = await openApp(browser, '/', 1280, 900, 'operator@shoomla.az');
  log('operator / 1280', await state(o, 'aside'));

  const m = await openApp(browser, '/', 390, 844);
  await m.goto(APP + '/finance');
  await m.waitForLoadState('networkidle');
  await m.getByRole('button', { name: 'Menyunu aç' }).click();
  await m.waitForTimeout(500);
  log('sahib 390 drawer', await state(m, '[role=dialog]'));
  await m.screenshot({ path: OUT + 'nav-390.png' });
} finally {
  await browser.close();
}
