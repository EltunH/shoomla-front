// SA-B gate round 1: prototype profile head / tabs / modal frame facts (owner data seeded).
// Usage: node scripts/parity/gates/agv/sa-b/proto.mjs <1280|390>   (prototype on :8090). Out: ./out/proto-<w>.json
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const SA_URL = 'http://127.0.0.1:8090/Super%20Admin.dc.html';
const OWNER = process.env.SHOOMLA_OWNER_DATA ?? 'C:/Users/user/Documents/Projects/Layihə analizi və hesabat export 03.11.26/agri-data-2026-11-03.json';
const W = Number(process.argv[2] ?? 1280);
const H = W === 390 ? 844 : 900;
const mobile = W <= 480;
const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });
const data = JSON.parse(readFileSync(OWNER, 'utf8'));
const seed = Object.fromEntries(Object.entries(data).filter(([k]) => k !== '_export').map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const R = { width: W };
async function step(name, fn) { try { R[name] = await fn(); } catch (e) { R[name] = { error: String(e?.message ?? e).slice(0, 300) }; } }
const MODAL = 'div[style*="max-width: 540px"]';
const btn = (p, name) => p.getByRole('button', { name, exact: true });
const headBtn = (p, label) => p.locator('main section').first().getByRole('button', { name: label, exact: true });

const modalFacts = (p) =>
  p.evaluate((sel) => {
    const d = document.querySelector(sel);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const box = (el) => { const q = el.getBoundingClientRect(); return { t: el.innerText.trim().slice(0, 25), x: Math.round(q.x), w: Math.round(q.width), h: Math.round(q.height), right: Math.round(r.right - q.right) }; };
    const buttons = [...d.querySelectorAll('button')];
    return {
      dialog: { x: Math.round(r.x), w: Math.round(r.width) },
      close: box(buttons[0]),
      footer: buttons.slice(-2).map(box),
      fields: [...d.querySelectorAll('select, input, textarea')].map((f) => ({ tag: f.tagName, h: Math.round(f.getBoundingClientRect().height), w: Math.round(f.getBoundingClientRect().width) })),
      titleFs: getComputedStyle(d.querySelector('span')).fontSize,
    };
  }, MODAL);

async function run() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: W, height: H } });
  try {
    await context.addInitScript((s) => {
      if (location.port !== '8090' || localStorage.getItem('__seeded')) return;
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
      localStorage.setItem('__seeded', '1');
    }, seed);
    const p = await context.newPage();
    p.setDefaultTimeout(8000);
    await p.goto(SA_URL);
    await wait(1800);
    const openTenant = async (name) => {
      await p.locator(mobile ? 'main > nav button' : 'aside button').nth(1).click();
      await wait(400);
      await p.locator('main section button', { hasText: name }).first().click();
      await wait(500);
    };
    await step('nav', () => openTenant('Quba Meyvə Bağları'));
    await step('head', () =>
      p.evaluate(() => {
        const sec = document.querySelector('main section');
        const r = sec.getBoundingClientRect();
        return {
          box: { x: Math.round(r.x), w: Math.round(r.width) },
          buttons: [...sec.querySelectorAll('button')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText.trim(), h: Math.round(q.height), x: Math.round(q.x), y: Math.round(q.y) }; }),
          back: (() => { const b = [...document.querySelectorAll('main button')].find((x) => x.innerText.includes('Müştərilər')); const q = b.getBoundingClientRect(); return { t: b.innerText, h: Math.round(q.height), color: getComputedStyle(b).color, fs: getComputedStyle(b).fontSize }; })(),
        };
      }));
    await step('tabs', () =>
      p.evaluate(() => {
        const nav = [...document.querySelectorAll('nav')].find((n) => n.innerText.includes('Xülasə'));
        return [...nav.querySelectorAll('button')].map((b) => { const cs = getComputedStyle(b); return { t: b.innerText, h: Math.round(b.getBoundingClientRect().height), color: cs.color, fw: cs.fontWeight, fs: cs.fontSize, bb: cs.borderBottomColor }; });
      }));
    await step('alerts', () => p.evaluate(() => [...document.querySelector('main section').children].filter((c) => c.querySelector('strong')).map((a) => ({ t: a.innerText, fs: getComputedStyle(a).fontSize, color: getComputedStyle(a).color }))));
    for (const label of ['Lisenziya', 'Dondur', 'Profilə daxil ol']) {
      await step(`modal.${label}`, async () => { await headBtn(p, label).click(); await wait(300); const f = await modalFacts(p); await p.locator(MODAL).locator('button').first().click(); await wait(250); return f; });
    }
    // Expiring alert reached through the licence modal (P:725): expiry 15 days ahead.
    await step('alert.expiring', async () => {
      await headBtn(p, 'Lisenziya').click(); await wait(300);
      await p.locator(MODAL).locator('input[type="date"]').fill('2026-12-25');
      await p.locator(MODAL).locator('input:not([type])').fill('gate yoxlaması');
      await p.locator(MODAL).getByRole('button', { name: 'Yadda saxla', exact: true }).click(); await wait(400);
      return p.evaluate(() => [...document.querySelector('main section').children].filter((c) => c.querySelector('strong')).map((a) => ({ t: a.innerText, color: getComputedStyle(a).color, bg: getComputedStyle(a).backgroundColor })));
    });
    // Head of a customer with every button at 390 / 1280 and a long name: does the row wrap?
    await step('head.real', async () => { await openTenant('AgroŞəfa MMC'); return p.evaluate(() => [...document.querySelector('main section').querySelectorAll('button')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.innerText.trim(), x: Math.round(q.x), y: Math.round(q.y) }; })); });
    await step('notes', async () => {
      await p.locator('nav').filter({ hasText: 'Xülasə' }).getByRole('button', { name: 'Qeydlər', exact: true }).click();
      await wait(300);
      await btn(p, 'Qeyd əlavə et').click();
      await wait(200);
      await p.locator('main textarea').fill('abcdef');
      await wait(200);
      const ta = await p.locator('main textarea').evaluate((t) => ({ h: Math.round(t.getBoundingClientRect().height), fs: getComputedStyle(t).fontSize }));
      return { ta };
    });
  } finally {
    await context.close();
    await browser.close();
  }
  writeFileSync(new URL(`proto-${W}.json`, outDir), JSON.stringify(R, null, 2));
  console.log('saved proto-' + W);
}
run();
