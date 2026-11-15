// Group gate B19 + B20 (docs/inventory/gates/fieldwork-b19-b20.md), app side of B19a / B19b: the entry detail «KİM»
// cells, the «NƏTİCƏ NORMADAN AŞAĞIDIR» block, the dose line and the journal chip titles, with computed styles and
// boxes; Escape / outside click / double click on the eye button. Read-only: never saves.
// Usage: node scripts/parity/gate-fieldwork-b19-b20/detail-app.mjs <width> <email> <Sİ-n,...> [farm label]
import { chromium } from '@playwright/test';
import { openApp } from '../proto.mjs';

const [widthArg, email, docsArg, farm] = process.argv.slice(2);
const width = Number(widthArg ?? 1280);
const docs = (docsArg ?? '').split(',').filter(Boolean);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);

const browser = await chromium.launch();
const p = await openApp(browser, '/field-work', width, 900, email);
await p.goto('http://localhost:5173/field-work');
await p.waitForLoadState('networkidle');
await p.waitForTimeout(1200);
if (farm) {
  // Header orchard switcher.
  const sw = p.locator('header button').filter({ hasText: /Quba Bağı|Şamaxı Bağı|Bütün bağlar|Sezon Bağı|Böyük Bağ|Test Bağı/ }).first();
  await sw.click();
  await p.waitForTimeout(400);
  await p.getByText(farm, { exact: true }).last().click();
  await p.waitForTimeout(1200);
}
show('nav', await p.evaluate(() => location.pathname));
const clear = p.getByRole('button', { name: 'Təmizlə' });
if (await clear.count()) { await clear.first().click(); await p.waitForTimeout(1000); }
show('journal count text', await p.evaluate(() => [...document.querySelectorAll('span,p,div')].map((e) => e.innerText?.trim()).find((t) => /\bqeyd\b/.test(t ?? '') && /\//.test(t ?? '') && (t ?? '').length < 30) ?? null));

const read = () =>
  p.evaluate(() => {
    const px = (n) => Math.round(n * 10) / 10;
    const font = (s) => { const c = getComputedStyle(s); return `${c.fontSize}/${c.fontWeight} ${c.color} lh${c.lineHeight}`; };
    const dlg = [...document.querySelectorAll('[role="dialog"]')].find((d) => d.offsetParent || d.getClientRects().length);
    if (!dlg) return null;
    const head = [...dlg.querySelectorAll('p,div')].find((e) => e.innerText.trim() === 'KİM — tapşırıq · məsuliyyət · icra · ödəniş');
    const grid = head?.nextElementSibling;
    const kim = grid ? [...grid.children].map((c) => {
      const r = c.getBoundingClientRect();
      return { t: [...c.children].map((s) => s.innerText.trim().replace(/\n+/g, ' / ')).join(' | '), w: px(r.width), h: px(r.height), f: [...c.children].slice(0, 3).map(font) };
    }) : null;
    const box = (title) => {
      const t = [...dlg.querySelectorAll('p,span')].find((s) => s.innerText.trim().startsWith(title));
      if (!t) return null;
      let b = t; while (b && b !== dlg && !/rgb\(255, 251, 235\)/.test(getComputedStyle(b).backgroundColor)) b = b.parentElement;
      const r = (b || t).getBoundingClientRect();
      const c = getComputedStyle(b || t);
      return {
        lines: (b || t).innerText.split('\n').map((x) => x.trim()).filter(Boolean),
        box: `x${px(r.left)} w${px(r.width)} h${px(r.height)}`,
        style: `${c.paddingTop} ${c.paddingRight} r${c.borderTopLeftRadius} ${c.borderTopColor} ${c.backgroundColor}`,
        rowFonts: [...(b || t).querySelectorAll('dl > div')].slice(0, 2).map((row) => [...row.children].map(font).join(' || ') + ` h${px(row.getBoundingClientRect().height)}`),
        title: font(t),
        footer: (() => { const f = [...(b || t).querySelectorAll('p')].pop(); if (!f) return null; const c2 = getComputedStyle(f); return `${c2.borderTopStyle} ${c2.borderTopColor} pt${c2.paddingTop} ${font(f)}`; })(),
        icon: (() => { const i = (b || t).querySelector('svg'); if (!i) return null; const r2 = i.getBoundingClientRect(); return `${px(r2.width)}x${px(r2.height)} ${getComputedStyle(i).color}`; })(),
      };
    };
    const card = dlg.getBoundingClientRect();
    return {
      title: dlg.querySelector('h2')?.innerText.replace(/\n+/g, ' | '),
      card: `x${px(card.left)} w${px(card.width)} h${px(card.height)}`,
      kimHead: head ? font(head) : null,
      kimGrid: grid ? `${px(grid.getBoundingClientRect().width)} cols ${getComputedStyle(grid).gridTemplateColumns}` : null,
      kim,
      norm: box('NƏTİCƏ NORMADAN AŞAĞIDIR'),
      dose: box('Doza kənarı (±'),
      buttons: [...dlg.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim() || b.getAttribute('aria-label')),
      pageScroll: document.documentElement.scrollWidth > window.innerWidth,
    };
  });

for (const doc of docs) {
  const open = p.getByRole('button', { name: `${doc} — ətraflı bax`, exact: true });
  if (!(await open.count())) { show(doc, 'row not in journal'); continue; }
  const row = p.locator('tr, article', { has: open }).first();
  const chips = await row.locator('span[title]').evaluateAll((s) => s.map((x) => `${x.innerText.trim()} :: ${x.title}`)).catch(() => []);
  show(`${doc} chips`, chips);
  if (await row.locator('span[title]').filter({ hasText: /^(norma altı|doza kənarı)$/ }).count()) {
    const chip = row.locator('span[title]').filter({ hasText: /^(norma altı|doza kənarı)$/ }).first();
    show(`${doc} chip style`, await chip.evaluate((s) => { const c = getComputedStyle(s); const r = s.getBoundingClientRect(); return `${c.fontSize}/${c.fontWeight} ${c.color} ${c.backgroundColor} ${c.borderTopColor} r${c.borderTopLeftRadius} pad ${c.paddingTop} ${c.paddingLeft} ${Math.round(r.width)}x${Math.round(r.height)} icon ${s.querySelector('svg')?.getBoundingClientRect().width}`; }));
  }
  await open.first().click();
  await p.waitForTimeout(700);
  show(`${doc} detail`, await read());
  if (process.env.EDGE) {
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    show(`${doc} after Escape open`, Boolean(await read()));
    if (await read()) { await p.mouse.click(3, 3); await p.waitForTimeout(300); show(`${doc} after outside click open`, Boolean(await read())); }
    if (!(await read())) { await open.first().dblclick(); await p.waitForTimeout(600); show(`${doc} dialogs after dblclick`, await p.locator('[role="dialog"]').count()); }
  }
  const close = p.getByRole('button', { name: 'Bağla', exact: true });
  if (await close.count()) { await close.last().click(); await p.waitForTimeout(300); }
}
await browser.close();
