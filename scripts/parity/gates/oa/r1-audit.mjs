// OA gate round 1, checker's own run: OA1 audit (Q678 b orchard, Q679 b close, Q677 b filters) on the app.
// Usage: timeout 280 node scripts/parity/gates/oa/r1-audit.mjs <width> [email] [part: full|role] [app]
//   app: mock (default, 5173) | backend (5180: one login, in-app navigation only, no write)
import { box, go, overflow, pickFarm, show, wait } from '../bg5/lib.mjs';
import { launch } from '../bg5/lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const email = process.argv[3] ?? 'sahib@shoomla.az';
const part = process.argv[4] ?? 'full';
const app = process.argv[5] ?? 'mock';
const BASE = app === 'backend' ? 'http://localhost:5180' : 'http://localhost:5173';
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const browser = await launch();
try {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const reads = [];
  const bad = [];
  const errors = [];
  const writes = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().split('\n')[0].slice(0, 180)));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/v1/') && !['GET', 'HEAD'].includes(r.method()) && !u.pathname.startsWith('/v1/auth'))
      writes.push(`${r.method()} ${u.pathname}`);
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (r.status() >= 400) bad.push(`${r.status()} ${u.pathname}`);
    if (u.pathname !== '/v1/audit' && u.pathname !== '/v1/exports/preview') return;
    const j = await r.json().catch(() => null);
    const s = u.searchParams;
    const keys = ['type', 'farmId', 'module', 'operation', 'rejected', 'q', 'page', 'limit', 'sort']
      .map((k) => (s.has(k) ? `${k}=${s.getAll(k).join('|')}` : null))
      .filter(Boolean)
      .join(' ');
    reads.push(`${r.status()} ${u.pathname} ${keys} n=${j?.data?.length ?? j?.data?.rowCount ?? '-'} total=${j?.meta?.total ?? '-'} ${j?.error?.code ?? ''} ${j?.error?.details ? JSON.stringify(j.error.details).slice(0, 160) : ''}`.trim());
  });
  const flush = (tag) => show(`${tag} reads`, reads.splice(0));
  await page.goto(`${BASE}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  show('landed', page.url());
  await go(page, '/audit');
  await wait(page, 600);
  show('url', page.url());
  show('farm switcher', await page.getByRole('button', { name: /^Bağ seçimi/ }).first().innerText().catch(() => 'none'));
  flush('open');

  const sel = (name) => page.getByRole('combobox', { name, exact: true }).first();
  const chip = () => page.getByRole('button', { name: 'Yalnız rədd' }).first();
  const geometry = () =>
    page.evaluate(() => {
      const card = document.querySelector('main section');
      const bar = card?.firstElementChild;
      if (!bar) return { error: 'no bar' };
      const r = (el) => {
        const b = el.getBoundingClientRect();
        return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right) };
      };
      const els = [...bar.querySelectorAll('select, input, button, span')]
        .filter((el) => el.getBoundingClientRect().width > 0 && !el.closest('button, label') || el.tagName === 'BUTTON')
        .filter((el) => el.getBoundingClientRect().width > 0);
      const items = els.map((el) => ({
        tag: el.tagName.toLowerCase(),
        name: (el.getAttribute('aria-label') ?? (el.tagName === 'SELECT' ? el.selectedOptions[0]?.text : el.textContent?.trim())).slice(0, 26),
        ...r(el),
      }));
      const overlaps = [];
      for (let i = 0; i < items.length; i += 1)
        for (let j = i + 1; j < items.length; j += 1) {
          const a = items[i];
          const b = items[j];
          if (a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5)
            overlaps.push(`${a.name} × ${b.name}`);
        }
      const cs = (el) => {
        const s = getComputedStyle(el);
        return `${s.fontSize}/${s.fontWeight} pad ${s.padding} rad ${s.borderRadius} border ${s.borderColor} bg ${s.backgroundColor} color ${s.color} h ${Math.round(el.getBoundingClientRect().height)}`;
      };
      const selects = [...bar.querySelectorAll('select')].map((el) => `${el.getAttribute('aria-label')}: ${cs(el)}`);
      const inputs = [...bar.querySelectorAll('input')].map((el) => `${el.getAttribute('aria-label') ?? el.type}: ${cs(el)}`);
      const chipEl = [...bar.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Yalnız rədd');
      return {
        bar: r(bar),
        card: r(card),
        items,
        overlaps,
        outside: items.filter((i) => i.x < 0 || i.r > window.innerWidth).map((i) => i.name),
        docScroll: document.documentElement.scrollWidth,
        cardScroll: `${card.scrollWidth}/${card.clientWidth}`,
        selects,
        inputs,
        chip: chipEl ? cs(chipEl) : null,
      };
    });
  show('geometry', await geometry());
  if (part === 'role') {
    show('rows', await page.locator('main table tbody tr').count());
    show('overflow', await overflow(page));
    show('bad', bad);
    show('errors', errors);
    show('writes', writes);
    process.exitCode = 0;
  } else {
    await step('options', async () => {
      const opts = (name) => sel(name).evaluate((s) => [...s.options].map((o) => `${o.text}=${o.value}`));
      const mods = await opts('Modul');
      const ops = await opts('Əməliyyat');
      show('module options', mods);
      show('operation options', ops);
      const texts = ops.map((o) => o.split('=')[0]);
      show('operation dup words', texts.filter((t, i) => texts.indexOf(t) !== i));
      show('operation has rədd', texts.some((t) => /rədd/.test(t)));
    });
    if (app === 'mock' && email !== 'teskilat@shoomla.az') {
      // Quba has 1 row in the window on the mock: the behaviours run on «Bütün bağlar» (more rows), the orchard part last.
      await step('to all', async () => {
        await pickFarm(page, 'Bütün bağlar');
        flush('start Bütün bağlar');
        show('rows all', await page.locator('main table tbody tr').count());
      });
    }
    await step('module', async () => {
      await sel('Modul').selectOption({ label: 'Maliyyə' });
      await wait(page, 1200);
      flush('module Maliyyə');
      show('module Maliyyə first cells', await page.locator('main table tbody tr').evaluateAll((rows) => rows.slice(0, 4).map((r) => r.innerText.replace(/\s+/g, ' ').slice(0, 90))));
      await sel('Modul').selectOption({ label: 'Reyestr' });
      await wait(page, 1000);
      flush('module Reyestr');
      await sel('Modul').selectOption({ index: 0 });
      await wait(page, 1000);
      flush('module all');
    });
    await step('operation', async () => {
      await sel('Əməliyyat').selectOption({ label: 'yaradıldı' });
      await wait(page, 1000);
      flush('op yaradıldı');
      await sel('Əməliyyat').selectOption({ label: 'giriş etdi' });
      await wait(page, 1000);
      flush('op giriş etdi');
      await sel('Əməliyyat').selectOption({ index: 0 });
      await wait(page, 1000);
      flush('op all');
    });
    await step('chip', async () => {
      await chip().hover();
      show('chip hover cursor', await chip().evaluate((e) => getComputedStyle(e).cursor));
      await chip().click();
      await wait(page, 1000);
      show('chip on', await chip().getAttribute('aria-pressed'));
      show('chip on style', await chip().evaluate((e) => `${getComputedStyle(e).backgroundColor} ${getComputedStyle(e).borderColor} ${getComputedStyle(e).color}`));
      flush('chip on');
      show('chip on body', (await page.locator('main section').first().innerText()).replace(/\s+/g, ' ').slice(-200));
      await chip().dblclick();
      await wait(page, 1000);
      show('chip after dblclick', await chip().getAttribute('aria-pressed'));
      flush('chip dbl');
      await chip().click();
      await wait(page, 800);
      show('chip off', await chip().getAttribute('aria-pressed'));
      flush('chip off');
    });
    await step('combined + clear', async () => {
      await sel('Modul').selectOption({ label: 'Maliyyə' });
      await sel('Əməliyyat').selectOption({ label: 'yaradıldı' });
      await chip().click();
      await page.getByLabel(/jurnalda axtar/).first().fill('fin');
      await wait(page, 1500);
      flush('combined');
      show('combined geometry', await geometry());
      await page.getByRole('button', { name: '× Təmizlə' }).click();
      await wait(page, 1500);
      show('after clear', { module: await sel('Modul').inputValue(), op: await sel('Əməliyyat').inputValue(), chip: await chip().getAttribute('aria-pressed') });
      flush('clear');
    });
    await step('detail close', async () => {
      const view = page.getByRole('button', { name: /^Bax/ }).first();
      await view.click();
      await wait(page, 600);
      show('detail open', await page.getByRole('dialog').count());
      await page.keyboard.press('Escape');
      await wait(page, 600);
      show('after Escape dialogs', await page.getByRole('dialog').count());
      show('focus after Escape', await page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.textContent?.trim().slice(0, 20)} same=${document.activeElement === [...document.querySelectorAll('main button')].filter((b) => /^Bax/.test(b.getAttribute('aria-label') ?? b.textContent.trim()))[0]}`));
      await view.click();
      await wait(page, 600);
      const d = await page.getByRole('dialog').boundingBox();
      show('detail box', d);
      await page.mouse.click(5, 450);
      await wait(page, 600);
      show('after outside click dialogs', await page.getByRole('dialog').count());
      show('focus after outside', await page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.textContent?.trim().slice(0, 20)} same=${document.activeElement === [...document.querySelectorAll('main button')].filter((b) => /^Bax/.test(b.getAttribute('aria-label') ?? b.textContent.trim()))[0]}`));
      await view.click();
      await wait(page, 600);
      await page.getByRole('dialog').getByRole('button', { name: 'Bağla' }).first().click();
      await wait(page, 500);
      show('after × dialogs', await page.getByRole('dialog').count());
    });
    await step('paging', async () => {
      const more = page.getByRole('button', { name: /^Daha/ }).first();
      show('more before', await more.innerText().catch(() => 'none'));
      if (await more.isVisible().catch(() => false)) {
        await more.click();
        await wait(page, 1200);
        show('rows after more', await page.locator('main table tbody tr').count());
        flush('more');
        await sel('Modul').selectOption({ label: 'Maliyyə' });
        await wait(page, 1200);
        show('rows after module', await page.locator('main table tbody tr').count());
        show('more after module', await more.innerText().catch(() => 'none'));
        flush('module after more');
        await sel('Modul').selectOption({ index: 0 });
        await wait(page, 1200);
        show('rows after module back', await page.locator('main table tbody tr').count());
        flush('module back');
      }
    });
    await step('export f1', async () => {
      await sel('Modul').selectOption({ label: 'Maliyyə' });
      await wait(page, 900);
      flush('pre export');
      await page.getByRole('button', { name: 'İxrac' }).first().click();
      await wait(page, 900);
      const d = page.getByRole('dialog').last();
      await d.getByRole('combobox').first().selectOption('audit');
      await wait(page, 1200);
      show('export hint', (await d.innerText()).split('\n').find((l) => /Audit jurnalı —/.test(l)) ?? 'none');
      flush('export preview');
      await page.keyboard.press('Escape');
      await wait(page, 500);
      if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape');
      await wait(page, 500);
      show('dialogs after export close', await page.getByRole('dialog').count());
      await sel('Modul').selectOption({ index: 0 });
      await wait(page, 900);
      flush('module reset');
    });
    if (app === 'mock') {
      await step('orchard', async () => {
        await pickFarm(page, 'Şamaxı Bağı');
        await wait(page, 900);
        flush('Şamaxı');
        await pickFarm(page, 'Bütün bağlar');
        await wait(page, 900);
        flush('Bütün bağlar');
        await page.getByRole('button', { name: 'İxrac' }).first().click();
        await wait(page, 900);
        const d = page.getByRole('dialog').last();
        await d.getByRole('combobox').first().selectOption('audit');
        await wait(page, 1200);
        show('export hint all', (await d.innerText()).split('\n').find((l) => /Audit jurnalı —/.test(l)) ?? 'none');
        flush('export preview all');
        await page.keyboard.press('Escape');
        await wait(page, 500);
        show('geometry all', await geometry());
        await pickFarm(page, 'Quba Bağı');
        flush('back Quba');
      });
    } else {
      await step('orchard backend', async () => {
        await page.getByRole('button', { name: /^Bağ seçimi/ }).first().click();
        await wait(page, 400);
        show('backend orchard menu', await page.getByRole('menuitemradio').allInnerTexts());
        const all = page.getByRole('menuitemradio', { name: /Bütün bağlar/ });
        if (await all.count()) {
          await all.first().click();
          await page.waitForLoadState('networkidle');
          await wait(page, 1200);
          flush('backend Bütün bağlar');
        } else await page.keyboard.press('Escape');
        await sel('Əməliyyat').selectOption({ label: 'giriş etdi' });
        await wait(page, 1200);
        flush('backend op login');
        await sel('Əməliyyat').selectOption({ index: 0 });
        await wait(page, 900);
        flush('backend op reset');
      });
      await page.setViewportSize({ width: 390, height: 900 });
      await wait(page, 800);
      show('backend 390 geometry', await geometry());
      show('backend 390 overflow', await overflow(page));
      await step('backend 390 detail', async () => {
        await page.getByRole('button', { name: /^Bax/ }).first().click();
        await wait(page, 600);
        show('backend 390 detail', await box(page.getByRole('dialog').first()));
        await page.keyboard.press('Escape');
        await wait(page, 500);
        show('backend 390 after Escape', await page.getByRole('dialog').count());
      });
    }
    show('overflow end', await overflow(page));
    show('bad', bad);
    show('errors', errors);
    show('writes', writes);
    show('still logged in', !page.url().includes('/login'));
  }
} finally {
  await browser.close();
}
