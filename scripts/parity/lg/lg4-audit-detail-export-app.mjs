// Group LG slice LG4: the builder's own live run on the app of docs/inventory/drafts/lg4-audit-detail-export.md (LG4-1 ..
// LG4-38, B4-1 .. B4-30), tagged as lg0-audit-proto.mjs / lg4-audit-detail-export-proto.mjs so the lines compare tag by
// tag (M modal, K keyboard, D double click, L long rows, X export, F «Bütün bağlar» reader, B Baxış, R roles).
// Read only, except the mock export, which (as the prototype's) writes its own journal row.
// Usage: node scripts/parity/lg/lg4-audit-detail-export-app.mjs [appUrl] [width] [part]
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend: one Sahib login only)
//   part: all (default, mock) | backend
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'all';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const browser = await chromium.launch();
const DETAIL = 'Audit qeydinin təfsilatı';

async function openAs(email, size = width) {
  const context = await browser.newContext({ viewport: { width: size, height: 900 }, acceptDownloads: true });
  const page = await context.newPage();
  const log = { req: [], contract: [] };
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('does not match the contract'))
      log.contract.push(m.text().split('\n')[0].slice(0, 300));
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!/^\/v1\/(audit|exports)/.test(u.pathname)) return;
    const j = await r.json().catch(() => null);
    log.req.push(
      `${r.status()} ${u.pathname}${u.searchParams.get('type') ? `?type=${u.searchParams.get('type')}` : ''} q=${u.searchParams.get('q') ?? '-'} farmId=${u.searchParams.get('farmId') ?? '-'} n=${j?.data?.length ?? j?.data?.rowCount ?? '-'} total=${j?.meta?.total ?? '-'} ${j?.error?.code ?? ''}`.trim(),
    );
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
const wide = async (p) => {
  await p.getByLabel('Başlanğıc tarix').fill('2020-01-01');
  await p.waitForLoadState('networkidle');
  await wait(p, 700);
};
const active = (p) =>
  p.evaluate(() => {
    const a = document.activeElement;
    const inModal = Boolean(a?.closest('[role="dialog"]'));
    return `${a.tagName.toLowerCase()}|${(a.getAttribute('aria-label') || a.title || a.innerText || '').trim().slice(0, 30)}|inModal=${inModal}`;
  });
const dialogs = (p) => p.evaluate(() => document.querySelectorAll('[role="dialog"]').length);
const lock = (p) =>
  p.evaluate(() => ({
    body: getComputedStyle(document.body).overflow,
    locked: document.body.hasAttribute('data-scroll-locked'),
  }));
const closeX = async (p) => {
  await p.getByRole('dialog', { name: DETAIL }).getByRole('button', { name: 'Bağla' }).click();
  await wait(p, 400);
};

/** The open modal: card box and styles, layout, header icon, section heads, each key → value with styles. */
const modal = (p) =>
  p.evaluate((name) => {
    const card = [...document.querySelectorAll('[role="dialog"]')].find((d) => d.getAttribute('aria-labelledby') && document.getElementById(d.getAttribute('aria-labelledby'))?.innerText === name);
    if (!card) return 'no modal';
    const c = getComputedStyle(card);
    const r = card.getBoundingClientRect();
    const overlay = card.parentElement;
    const oc = getComputedStyle(overlay);
    const sections = [...card.querySelectorAll('section')];
    const grid = sections[0]?.parentElement;
    const icon = card.querySelector('svg.lucide-history')?.parentElement;
    const st = (el, keys) => (el ? keys.map((k) => `${k}=${getComputedStyle(el)[k]}`).join(' ') : null);
    const scroller = card.children[1];
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.left)},${Math.round(r.top)}`,
      card: st(card, ['backgroundColor', 'borderRadius', 'padding', 'maxHeight', 'maxWidth']),
      overlay: st(overlay, ['backgroundColor', 'padding', 'zIndex', 'position']),
      scroll: { clientH: scroller?.clientHeight, scrollH: scroller?.scrollHeight, overflowY: scroller && getComputedStyle(scroller).overflowY },
      icon: icon ? `${Math.round(icon.getBoundingClientRect().width)} ${st(icon, ['borderRadius', 'backgroundColor'])} svg=${st(icon.querySelector('svg'), ['color', 'width'])}` : null,
      title: st(card.querySelector('h2'), ['fontSize', 'fontWeight', 'color']),
      layout: grid ? { display: getComputedStyle(grid).display, cols: getComputedStyle(grid).gridTemplateColumns, gap: getComputedStyle(grid).columnGap, rightMarginTop: sections[1] && getComputedStyle(sections[1]).marginTop } : null,
      heads: sections.map((s) => `${s.querySelector('h3').innerText} ${st(s.querySelector('h3'), ['fontSize', 'fontWeight', 'letterSpacing', 'textTransform', 'color', 'paddingBottom', 'borderBottom'])}`),
      line: st(card.querySelector('dl > div'), ['display', 'gap', 'padding', 'borderBottom']),
      key: st(card.querySelector('dt'), ['width', 'fontSize', 'fontWeight', 'letterSpacing', 'textTransform', 'color']),
      value: st(card.querySelector('dd'), ['fontSize', 'fontWeight', 'color']),
      text: [card.querySelector('h2')?.innerText, ...sections.flatMap((s) => [s.querySelector('h3').innerText, ...[...s.querySelectorAll('dt')].flatMap((dt) => [dt.innerText, dt.nextElementSibling?.innerText])])],
      closeBtn: st(card.querySelector('button[aria-label="Bağla"]'), ['backgroundColor', 'cursor', 'color']),
    };
  }, DETAIL);

/** The row of the table whose cells contain `text` (first match). */
const rowWith = (p, text) => p.locator('main tbody tr', { hasText: text }).first();

async function modalRun(p, label) {
  // M: a row per kind the data holds: a create, an update, a docNo, a reason, SYSTEM, a refusal, a sign-in.
  for (const [tag, text] of [
    ['create', 'yaradıldı'],
    ['update', 'dəyişdi'],
    ['voided', 'ləğv edildi'],
    ['approved', 'təsdiqləndi'],
    ['system', 'Sistem'],
    ['refusal', 'rədd edildi'],
    ['login', 'giriş etdi'],
  ]) {
    const row = rowWith(p, text);
    if (!(await row.count())) {
      show(`M ${label} «${tag}»`, 'no such row');
      continue;
    }
    show(`M ${label} «${tag}» row`, await row.evaluate((tr) => [...tr.children].slice(0, 5).map((td) => td.innerText.trim().replace(/\n/g, ' / '))));
    await row.locator('td').nth(2).click();
    await wait(p, 400);
    show(`M ${label} «${tag}» modal`, await modal(p));
    await closeX(p);
  }
}

async function mockRun() {
  const { page: p, log } = await openAs('sahib@shoomla.az');
  await go(p, '/audit');
  await wide(p);
  await modalRun(p, 'sahib');

  const first = p.locator('main tbody tr').first();
  await first.locator('button[title="Ətraflı bax"]').click();
  await wait(p, 400);
  show('M eye button opens', (await dialogs(p)) === 1);
  await p.keyboard.press('Escape');
  await wait(p, 300);
  show('M open after Escape', (await dialogs(p)) === 1);
  await p.mouse.click(5, 5);
  await wait(p, 300);
  show('M open after outside click', (await dialogs(p)) === 1);
  await closeX(p);
  show('M open after ×', (await dialogs(p)) === 1);

  // K: keyboard to «Bax», Enter, focus, Tab, scroll lock, Enter on ×, focus after.
  show('K row tabIndex / role', await first.evaluate((tr) => ({ tabIndex: tr.tabIndex, role: tr.getAttribute('role') })));
  await first.locator('button[title="Ətraflı bax"]').focus();
  await p.keyboard.press('Enter');
  await wait(p, 400);
  show('K Enter on «Bax» opens', (await dialogs(p)) === 1);
  show('K focus after open', await active(p));
  const walk = [];
  for (let i = 0; i < 4; i++) {
    await p.keyboard.press('Tab');
    await wait(p, 80);
    walk.push(await active(p));
  }
  show('K Tab x4 while open', walk);
  show('K scroll lock while open', await lock(p));
  await p.getByRole('dialog', { name: DETAIL }).getByRole('button', { name: 'Bağla' }).focus();
  await p.keyboard.press('Enter');
  await wait(p, 400);
  show('K Enter on × closes', (await dialogs(p)) === 0);
  show('K focus after close', await active(p));
  show('K scroll lock after close', await lock(p));
  await first.locator('td').nth(2).click();
  await wait(p, 400);
  await closeX(p);
  show('K focus after a row click and ×', await active(p));

  await first.locator('td').nth(1).dblclick();
  await wait(p, 400);
  show('D overlays after a double click', await dialogs(p));
  await closeX(p);
  show('D overlays after ×', await dialogs(p));

  // L: the longest change rows.
  const longest = await p.evaluate(() => {
    const tds = [...document.querySelectorAll('main tbody tr td:nth-child(5)')];
    return tds.sort((a, b) => b.title.length - a.title.length).slice(0, 2).map((td) => td.title);
  });
  for (const title of longest) {
    await p.locator('main tbody tr td:nth-child(5)', { hasText: title.slice(0, 30) }).first().click();
    await wait(p, 400);
    const m = await modal(p);
    show(`L «${title.slice(0, 40)}» modal`, typeof m === 'string' ? m : { box: m.box, parts: m.text.slice(14), scroll: m.scroll, maxH: m.card });
    await closeX(p);
  }

  // X: «İxrac» on the page (search «fin»), the audit type, the file, the toast, the journal's own row.
  await p.getByLabel('jurnalda axtar — kim / modul / dəyişiklik…').fill('fin');
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
  const chip = () => p.evaluate(() => [...document.querySelectorAll('main span')].find((s) => /qeyd/.test(s.innerText) && /\//.test(s.innerText))?.innerText);
  show('X journal «fin» before', await chip());
  await p.getByRole('button', { name: 'İxrac', exact: true }).click();
  await wait(p, 500);
  const drawer = p.getByRole('dialog', { name: 'Hesabat ixracı' });
  show('X drawer start type', await drawer.getByRole('combobox').inputValue());
  show('X types', await drawer.getByRole('combobox').evaluate((s) => [...s.options].map((o) => o.value)));
  await drawer.getByRole('combobox').selectOption('audit');
  await p.waitForLoadState('networkidle');
  await wait(p, 600);
  show('X drawer audit', { value: await drawer.getByRole('combobox').inputValue(), text: (await drawer.innerText()).split('\n').filter(Boolean) });
  await p.keyboard.press('Escape');
  await wait(p, 300);
  show('X drawer after Escape', await drawer.isVisible());
  const [download] = await Promise.all([p.waitForEvent('download'), drawer.getByRole('button', { name: 'İxrac et' }).click()]);
  const text = readFileSync(await download.path(), 'utf8');
  const lines = text.replace(/^﻿/, '').split('\r\n');
  show('X file', { name: download.suggestedFilename(), bom: text.startsWith('﻿'), crlf: text.includes('\r\n'), lines: lines.length, head: lines.slice(0, 3) });
  await wait(p, 500);
  show('X toasts', await p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.trim()).filter(Boolean)));
  show('X drawer closed after download', !(await drawer.isVisible()));
  await p.getByLabel('jurnalda axtar — kim / modul / dəyişiklik…').fill('');
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
  show('X newest row', await p.evaluate(() => document.querySelector('main tbody tr')?.innerText.replace(/\n/g, ' | ')));
  show('requests', log.req.slice(-12));
  show('contract', log.contract);
  await p.context().close();

  // F / B / R: the audit type and its hint for other readers; Aqronom and Operator have no page.
  for (const email of ['teskilat@shoomla.az', 'baxis@shoomla.az', 'menecer@shoomla.az', 'muhasib@shoomla.az']) {
    const { page: r, log: rl } = await openAs(email);
    await go(r, '/audit');
    await r.getByRole('button', { name: 'İxrac', exact: true }).click();
    await wait(r, 500);
    const d = r.getByRole('dialog', { name: 'Hesabat ixracı' });
    const types = await d.getByRole('combobox').evaluate((s) => [...s.options].map((o) => o.value));
    if (types.includes('audit')) {
      await d.getByRole('combobox').selectOption('audit');
      await r.waitForLoadState('networkidle');
      await wait(r, 600);
    }
    show(`R ${email}`, { types, hint: (await d.innerText()).split('\n').filter((l) => l.startsWith('Audit jurnalı')), requests: rl.req.filter((l) => l.includes('exports')) });
    await r.context().close();
  }
}

async function backendRun() {
  const { page: p, log } = await openAs('sahib@shoomla.az');
  // In-app navigation only: a reload ends the session (BR-02).
  await p.getByRole('link', { name: 'Audit jurnalı' }).first().click();
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
  await p.getByLabel('Başlanğıc tarix').fill('2026-01-01');
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
  await modalRun(p, `backend ${width}`);
  const row = rowWith(p, 'yaradıldı');
  await row.locator('button[title="Ətraflı bax"]').click();
  await wait(p, 400);
  show('K focus after open', await active(p));
  await closeX(p);
  show('K focus after close', await active(p));
  // The other width in the same session (one login only).
  const other = width === 1280 ? 390 : 1280;
  await p.setViewportSize({ width: other, height: 900 });
  await wait(p, 600);
  await modalRun(p, `backend ${other}`);
  await p.setViewportSize({ width, height: 900 });
  await wait(p, 400);
  // X: no audit export route on the backend (map §11): the count and the file.
  await p.getByRole('button', { name: 'İxrac', exact: true }).click();
  await wait(p, 500);
  const drawer = p.getByRole('dialog', { name: 'Hesabat ixracı' });
  await drawer.getByRole('combobox').selectOption('audit');
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
  show('X drawer audit', (await drawer.innerText()).split('\n').filter(Boolean));
  await drawer.getByRole('button', { name: 'İxrac et' }).click();
  await wait(p, 1200);
  show('X toasts', await p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.trim()).filter(Boolean)));
  show('X drawer open after the failure', await drawer.isVisible());
  show('requests', log.req);
  show('contract', log.contract);
  await p.context().close();
}

try {
  if (part === 'all') await mockRun();
  if (part === 'backend') await backendRun();
} catch (e) {
  console.log('ERR', String(e).slice(0, 600));
}
await browser.close();
