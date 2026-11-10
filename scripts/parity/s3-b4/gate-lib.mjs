// S3 B4 gate round 1 helpers (app side, dev server 5173 + MSW): log in as a demo role on /materials, record the
// stock-summary / stock-disposals / batches answers (MSW answers in the service worker, so they are read at `fetch`),
// slow or fail matching requests, read the strip, the banner and the expanded group lines.
// Usage: imported by the other gate-*.mjs scripts of this folder.
import { chromium } from '@playwright/test';

export { chromium };
export const show = (tag, value) => console.log(`${tag}: ${JSON.stringify(value)}`);

export async function login(browser, { width = 1280, email = 'sahib@shoomla.az', path = '/materials' } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  await context.addInitScript(() => {
    window.__gate = { rules: [], hits: [], bodies: {} };
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init?.method ?? (typeof input === 'string' ? 'GET' : input.method) ?? 'GET').toUpperCase();
      const rule = window.__gate.rules.find((r) => url.includes(r.match) && (!r.method || r.method === method));
      if (rule) {
        window.__gate.hits.push(`${method} ${url}`);
        if (rule.delay) await new Promise((r) => setTimeout(r, rule.delay));
        if (rule.fail) {
          return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: 'gate', requestId: 'gate' } }), {
            status: rule.fail,
            headers: { 'content-type': 'application/json' },
          });
        }
      }
      const res = await original(input, init);
      if (method === 'GET' && /stock-summary|stock-disposals|materials\/batches|materials\/stock\b/.test(url)) {
        res.clone().json().then((b) => { window.__gate.bodies[url.replace(location.origin, '')] = b; }).catch(() => {});
      }
      return res;
    };
  });
  const p = await context.newPage();
  await p.goto(`http://localhost:5173${path}`);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1500);
  return p;
}
export const gate = (p, rules) => p.evaluate((rules) => { window.__gate.rules = rules; window.__gate.hits = []; }, rules);
export const bodies = (p) => p.evaluate(() => window.__gate.bodies);

export async function pickFarm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.waitForTimeout(300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).first().click();
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1000);
}

/** The strip sub-text, the banner text and its button, measured. */
export const figures = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent;
    const all = [...document.querySelectorAll('span, div, p')].filter(vis);
    const strip = all.filter((e) => /qiymətli partiya|priced batch/.test(e.innerText) && e.children.length === 0).at(-1);
    const banner = all.filter((e) => /alış qiyməti yoxdur|without a purchase price/.test(e.innerText) && e.children.length === 0).at(-1);
    const bannerBtn = banner ? [...banner.parentElement.querySelectorAll('button')].map((b) => b.innerText.trim()) : null;
    const box = banner?.parentElement?.getBoundingClientRect();
    return {
      strip: strip?.innerText.trim() ?? null,
      banner: banner?.innerText.trim() ?? null,
      bannerBtn,
      bannerBox: box ? `${Math.round(box.width)}x${Math.round(box.height)}` : null,
      docScroll: document.documentElement.scrollWidth,
    };
  });

/** Open every material row of a group («Anbarda» / «Yararsız») and return its rows and lines with styles. */
export async function groupLines(p, heading = 'Yararsız') {
  const section = p.locator('section').filter({ has: p.getByRole('heading', { name: heading, exact: true }) });
  if (!(await section.count())) return null;
  const buttons = section.getByRole('button', { expanded: false });
  for (let i = (await buttons.count()) - 1; i >= 0; i--) await buttons.nth(i).click().catch(() => {});
  await p.waitForTimeout(400);
  return section.evaluate((s) => {
    const out = [];
    for (const d of s.querySelectorAll('div')) {
      const c = getComputedStyle(d);
      if (c.paddingInlineStart === '48px' && d.offsetParent) {
        out.push([...d.children].map((k) => {
          const r = k.getBoundingClientRect();
          const s2 = getComputedStyle(k);
          return `${k.innerText.trim()} [${s2.fontSize}/${s2.fontWeight} w${Math.round(r.width)}]`;
        }).join(' | '));
      } else if (d.children[0]?.getAttribute?.('aria-expanded') !== null && d.querySelector(':scope > button[aria-expanded]')) {
        out.push(`ROW ${d.innerText.replace(/\n/g, ' · ')}`);
      }
    }
    const head = s.querySelector('h2')?.parentElement?.parentElement?.innerText.replace(/\n/g, ' · ');
    return { head, out };
  });
}
