// Group OA slice OA1: the builder's own live run of docs/inventory/drafts/oa1-audit.md on the app (Q678 b header orchard,
// Q679 b detail closes on Escape / outside click, Q677 b module / operation / «Rədd» filters). Read only (the mock run
// appends nothing; the real run writes nothing).
// Usage: node scripts/parity/oa/oa1-audit-app.mjs [appUrl] [width] [part]
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend: one Sahib login only)
//   part: layout (geometry only) | all (default: geometry + behaviour)
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width, height: 900 } });
const page = await context.newPage();
const reads = [];
page.on('response', async (r) => {
  const u = new URL(r.url());
  if (u.pathname !== '/v1/audit' && u.pathname !== '/v1/exports/preview') return;
  const j = await r.json().catch(() => null);
  const s = u.searchParams;
  const keys = ['type', 'farmId', 'module', 'operation', 'rejected', 'q', 'page']
    .map((k) => (s.has(k) ? `${k}=${s.getAll(k).join('|')}` : null))
    .filter(Boolean)
    .join(' ');
  reads.push(
    `${r.status()} ${u.pathname} ${keys} n=${j?.data?.length ?? j?.data?.rowCount ?? '-'} total=${j?.meta?.total ?? '-'} ${j?.error?.code ?? ''}`.trim(),
  );
});
const settle = async (ms = 700) => {
  await page.waitForLoadState('networkidle').catch(() => {});
  await wait(page, ms);
};
const flush = (tag) => {
  show(`${tag} requests`, reads.splice(0));
};
async function step(tag, fn) {
  try {
    await fn();
  } catch (error) {
    show(`${tag} FAILED`, String(error).split('\n')[0]);
  }
}

await page.goto(`${APP}/login`);
await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
await page.getByLabel('Parol').fill('demo1234');
await page.getByRole('button', { name: 'Daxil ol' }).click();
await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
await settle(900);
// In-app navigation only (a reload ends the real session, BR-02).
await page.evaluate(() => {
  window.history.pushState({}, '', '/audit');
  window.dispatchEvent(new PopStateEvent('popstate'));
});
await settle(1200);
flush('open');

/** The filter bar: every control's box, rows by top, overlaps, the page's sideways scroll. */
const geometry = () =>
  page.evaluate(() => {
    const sec = document.querySelector('main section');
    const bar = sec?.firstElementChild;
    if (!bar) return { error: 'no bar' };
    const r = (el) => {
      const b = el.getBoundingClientRect();
      return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
    };
    const items = [...bar.querySelectorAll('input, select, button, span, p')]
      .filter((el) => el.getBoundingClientRect().width > 0)
      .filter((el) => !(el.tagName === 'SPAN' && el.closest('button')))
      .map((el) => ({
        tag: el.tagName.toLowerCase(),
        name:
          el.getAttribute('aria-label') ??
          (el.tagName === 'SELECT' ? el.selectedOptions[0]?.text : el.textContent?.trim().slice(0, 28)),
        ...r(el),
      }));
    const overlaps = [];
    for (let i = 0; i < items.length; i += 1)
      for (let j = i + 1; j < items.length; j += 1) {
        const a = items[i];
        const b = items[j];
        const inside = (o, p) => o.x >= p.x && o.y >= p.y && o.x + o.w <= p.x + p.w && o.y + o.h <= p.y + p.h;
        if (inside(a, b) || inside(b, a)) continue;
        if (a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1)
          overlaps.push(`${a.name} x ${b.name}`);
      }
    const outside = items.filter((it) => it.x < 0 || it.x + it.w > document.documentElement.clientWidth);
    return {
      viewport: document.documentElement.clientWidth,
      docScrollWidth: document.documentElement.scrollWidth,
      sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      bar: r(bar),
      // Lines: control centres more than 12px apart start a new line.
      rows: items
        .map((it) => it.y + it.h / 2)
        .sort((a, b) => a - b)
        .filter((c, i, all) => i === 0 || c - all[i - 1] > 12).length,
      overlaps,
      outside: outside.map((it) => it.name),
      items,
    };
  });

await step('G default', async () => show('G default', await geometry()));
if (part === 'layout') {
  await browser.close();
  process.exit(0);
}

const bar = () => page.locator('main section').first();
await step('M module Maliyyə', async () => {
  await bar().getByRole('combobox', { name: 'Modul', exact: true }).selectOption({ label: 'Maliyyə' });
  await settle();
  flush('M');
});
await step('O operation yaradıldı', async () => {
  await bar().getByRole('combobox', { name: 'Əməliyyat', exact: true }).selectOption({ label: 'yaradıldı' });
  await settle();
  flush('O');
});
await step('R Rədd on', async () => {
  await bar().getByRole('button', { name: 'Yalnız rədd' }).click();
  await settle();
  flush('R');
  show('R pressed', await bar().getByRole('button', { name: 'Yalnız rədd' }).getAttribute('aria-pressed'));
});
await step('G filtered', async () => show('G filtered', await geometry()));
await step('C clear', async () => {
  await bar().getByRole('button', { name: '× Təmizlə' }).click();
  await settle();
  flush('C');
  show('C values', {
    module: await bar().getByRole('combobox', { name: 'Modul', exact: true }).inputValue(),
    operation: await bar().getByRole('combobox', { name: 'Əməliyyat', exact: true }).inputValue(),
    pressed: await bar().getByRole('button', { name: 'Yalnız rədd' }).getAttribute('aria-pressed'),
  });
});
await step('D detail Escape', async () => {
  const view = page.getByRole('button', { name: 'Ətraflı bax' }).first();
  await view.click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await wait(page, 500);
  show('D after Escape dialogs', await page.getByRole('dialog').count());
  show('D focus on Bax', await view.evaluate((el) => el === document.activeElement));
});
await step('D detail outside click', async () => {
  await page.getByRole('button', { name: 'Ətraflı bax' }).first().click();
  await page.getByRole('dialog').waitFor();
  await page.mouse.click(5, 5);
  await wait(page, 500);
  show('D after outside click dialogs', await page.getByRole('dialog').count());
});
await step('X export audit', async () => {
  await bar().getByRole('combobox', { name: 'Modul', exact: true }).selectOption({ label: 'Maliyyə' });
  await settle();
  await page.getByRole('button', { name: 'İxrac' }).first().click();
  const drawer = page.getByRole('dialog');
  await drawer.getByRole('combobox').selectOption('audit');
  await settle(900);
  show('X hint', (await drawer.locator('p').allTextContents()).filter((x) => x.includes('Audit')).join(' | '));
  flush('X');
  await drawer.getByRole('button', { name: 'Ləğv et' }).click();
  await settle();
  await bar().getByRole('button', { name: '× Təmizlə' }).click();
  await settle();
  flush('X clear');
});
await step('F header orchard', async () => {
  // At 390 the orchard picker sits in the off-canvas menu.
  const picker = page.getByRole('button', { name: /^Bağ seçimi/ });
  if (!(await picker.isVisible())) await page.getByRole('button', { name: 'Menyunu aç' }).click();
  await picker.click();
  const items = page.getByRole('menuitemradio');
  const names = await items.allTextContents();
  show('F orchards', names);
  // The second orchard of the list (Şamaxı on the mock), then «Bütün bağlar» when the reader has it.
  await items.nth(names.length > 2 ? 2 : 1).click();
  await settle(1000);
  flush('F switched');
  show('F count', await bar().locator('span.tnum').textContent().catch(() => '-'));
  if (names.length > 2) {
    if (!(await picker.isVisible())) await page.getByRole('button', { name: 'Menyunu aç' }).click();
    await picker.click();
    await items.nth(0).click();
    await settle(1000);
    flush('F all orchards');
    show('F count all', await bar().locator('span.tnum').textContent().catch(() => '-'));
    await bar().getByRole('combobox', { name: 'Əməliyyat', exact: true }).selectOption({ label: 'giriş etdi' });
    await settle();
    flush('F all + giriş etdi');
    show('F count login', await bar().locator('span.tnum').textContent().catch(() => '-'));
    await bar().getByRole('button', { name: 'Yalnız rədd' }).click();
    await settle();
    flush('F all + giriş etdi + Rədd');
    await bar().getByRole('button', { name: '× Təmizlə' }).click();
    await bar().getByRole('button', { name: 'Yalnız rədd' }).click();
    await settle();
    flush('F all + Rədd');
    show('F count refused', await bar().locator('span.tnum').textContent().catch(() => '-'));
    await bar().getByRole('button', { name: '× Təmizlə' }).click();
    await settle();
  }
});
await browser.close();
