// Group DS slice DS1: the builder's own live run on the app of the inventory docs/inventory/drafts/ds1-shell-hero.md
// (DS1-1 .. DS1-22, B1-1 .. B1-18), measured the same way as ds1-shell-hero-proto.mjs so the outputs compare line by line.
// Read only: no form is sent (the export drawer is opened and closed, nothing is downloaded).
// Usage: node scripts/parity/ds/ds1-shell-hero-app.mjs [appUrl] [width] [part]
//   appUrl: http://localhost:5173 (MSW mock, default) | http://localhost:5180 (real backend)
//   part: all (default) | sahib | farms | roles | backend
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
  const log = { bad: [], contract: [], summary: [] };
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('does not match the contract')) log.contract.push(m.text().split('\n')[0].slice(0, 300));
  });
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    if (u.pathname === '/v1/dashboard/summary') log.summary.push(`${r.status()} ${u.search}`);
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
  await wait(p, 700);
};
async function pickFarm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name: new RegExp(name) }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 700);
}
const mainLines = (p, n) =>
  p.evaluate((count) => document.querySelector('main').innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, count), n);
const toasts = (p) =>
  p.evaluate(() => (document.querySelector('[data-toaster]')?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean));
const overflow = (p) => p.evaluate(() => `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`);

const st = (el) => {
  if (!el) return null;
  const c = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return `${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} bd ${c.borderTopWidth} ${c.borderTopColor} r ${c.borderTopLeftRadius} pad ${c.padding} cur ${c.cursor} fs ${c.fontSize} fw ${c.fontWeight} col ${c.color} ls ${c.letterSpacing} mt ${c.marginTop}`;
};
const headRead = (p) =>
  p.evaluate((stSrc) => {
    const st = new Function(`return ${stSrc}`)();
    const main = document.querySelector('main');
    const h1 = main.querySelector('h1');
    const button = [...main.querySelectorAll('button')].find((b) => b.innerText.trim() === 'İxrac');
    const bc = button && getComputedStyle(button);
    const br = button?.getBoundingClientRect();
    const svg = button?.querySelector('svg')?.getBoundingClientRect();
    return {
      title: `${st(h1)}`,
      sub: st(h1?.nextElementSibling),
      button: button && `İxrac | ${Math.round(br.width)}x${Math.round(br.height)} bg ${bc.backgroundColor} col ${bc.color} r ${bc.borderTopLeftRadius} pad ${bc.padding} fs ${bc.fontSize} fw ${bc.fontWeight} flex ${bc.flex} | svg ${Math.round(svg?.width ?? 0)}`,
      banner: main.innerText.includes('YALNIZ BAXIR') || main.innerText.includes('yalnız baxış'),
    };
  }, st.toString());
const heroRead = (p) =>
  p.evaluate((stSrc) => {
    const st = new Function(`return ${stSrc}`)();
    const first = [...document.querySelectorAll('main a')].find((a) => a.innerText.startsWith('Əldə olan pul'));
    if (!first) return { missing: document.querySelector('main').innerText.slice(0, 300) };
    const row = first.parentElement;
    const rc = getComputedStyle(row);
    return {
      grid: `${rc.gridTemplateColumns} gap ${rc.gap} mb ${rc.marginBottom}`,
      cards: [...row.children].map((c) => ({
        text: c.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
        tag: c.tagName,
        href: c.getAttribute('href'),
        card: st(c),
        label: st(c.children[0]),
        value: st(c.children[1]),
        sub: st(c.children[2]),
      })),
    };
  }, st.toString());
const heroShort = async (p) => {
  const h = await heroRead(p);
  return h.cards ? h.cards.map((c) => [c.text, c.card.split(' cur ')[0], c.value.split(' col ')[1].split(' ls ')[0]]) : h;
};

try {
  if (part === 'all' || part === 'sahib') {
    const { page: p, log } = await openAs('sahib@shoomla.az');
    show('S landing', await mainLines(p, 2));
    show('S path', new URL(p.url()).pathname);
    show('S head', await headRead(p));
    show('S hero', await heroRead(p));
    show('S overflow', await overflow(p));
    // Tab walk from the page head: the button, then the three cards (app deviation: links, DS1-18).
    await p.locator('main h1').click();
    const walk = [];
    for (let i = 0; i < 5; i += 1) {
      await p.keyboard.press('Tab');
      walk.push(await p.evaluate(() => `${document.activeElement.tagName} ${document.activeElement.innerText?.split('\n')[0] ?? ''}`));
    }
    show('S tab walk', walk);
    await p.keyboard.press('Shift+Tab');
    await p.keyboard.press('Shift+Tab');
    await p.keyboard.press('Enter');
    await wait(p, 900);
    show('S hero 1 Enter', { path: new URL(p.url()).pathname + new URL(p.url()).search, main: await mainLines(p, 2) });
    for (const [i, name] of [[1, 'Əldə olan pul'], [2, 'Olacaq pul'], [3, 'Mənfəət']]) {
      await go(p, '/');
      await p.locator('main a', { hasText: name }).first().click();
      await wait(p, 900);
      show(`K hero ${i}`, { path: new URL(p.url()).pathname + new URL(p.url()).search, main: await mainLines(p, 2) });
    }
    await go(p, '/');
    await p.getByRole('button', { name: 'İxrac' }).click();
    await wait(p, 1200);
    const d = p.getByRole('dialog');
    show('X open', {
      value: await d.locator('select').inputValue(),
      n: await d.locator('select option').count(),
      text: (await d.innerText()).split('\n').map((t) => t.trim()).filter(Boolean),
    });
    await p.keyboard.press('Escape');
    await wait(p, 300);
    show('X after Escape', (await d.count()) ? 'open' : 'closed');
    await p.mouse.click(10, 450);
    await wait(p, 300);
    // App: an outside click closes the drawer (OQ-18, fieldwork-export-journal-b20a.md I-18); open it again for the button.
    show('X after outside click', (await d.count()) ? 'open' : 'closed');
    if (!(await d.count())) {
      await p.getByRole('button', { name: 'İxrac' }).click();
      await wait(p, 800);
    }
    await d.getByRole('button', { name: 'Ləğv et' }).click();
    await wait(p, 400);
    show('X after close button', (await p.getByRole('dialog').count()) ? 'open' : 'closed');
    show('S summary reads', log.summary);
    show('S bad', log.bad);
    show('S contract', log.contract);
  }

  if (part === 'all' || part === 'farms') {
    for (const [email, farm, tag] of [
      ['sahib@shoomla.az', 'Şamaxı', 'Şamaxı Bağı'],
      ['sahib@shoomla.az', 'Bütün bağlar', 'Bütün bağlar (sahib)'],
      ['teskilat@shoomla.az', 'Bütün bağlar', 'Bütün bağlar (teskilat)'],
      ['yeni@shoomla.az', null, 'Test Bağı (yeni, empty)'],
      ['bos@shoomla.az', 'Bütün bağlar', 'Bütün bağlar over Test Bağı (bos)'],
    ]) {
      const { page: p, log } = await openAs(email);
      if (farm) await pickFarm(p, farm);
      await go(p, '/');
      show(`F ${tag} hero`, await heroShort(p));
      show(`F ${tag} summary reads`, log.summary);
      show(`F ${tag} toasts`, await toasts(p));
      if (farm === 'Bütün bağlar' && email === 'teskilat@shoomla.az') {
        await p.getByRole('button', { name: 'İxrac' }).click();
        await wait(p, 1500);
        const text = (await p.getByRole('dialog').innerText()).split('\n').map((t) => t.trim()).filter(Boolean);
        show(`F ${tag} export hint`, text.filter((t) => t.includes('sətir') || t.includes('bağlar')));
      }
      show(`F ${tag} bad`, log.bad);
    }
  }

  if (part === 'all' || part === 'roles') {
    for (const email of ['operator@shoomla.az', 'aqronom@shoomla.az']) {
      const { page: p } = await openAs(email);
      show(`R ${email} landing`, { path: new URL(p.url()).pathname, main: await mainLines(p, 2), toasts: await toasts(p) });
      // The phone nav is a drawer: its links are read hidden by aria-label / text.
      const nav = await p.getByRole('navigation', { name: 'Əsas menyu' }).first().locator('a').evaluateAll((list) =>
        list.map((a) => a.getAttribute('aria-label') ?? a.textContent.trim()),
      );
      show(`R ${email} nav`, nav.filter(Boolean));
      // The logo: one link per width (TopBar.tsx:49, :54), the visible one.
      await p.locator('header a[href="/"]:visible').first().click();
      await wait(p, 900);
      show(`R ${email} after logo`, { path: new URL(p.url()).pathname, main: await mainLines(p, 2), toasts: await toasts(p) });
    }
    for (const email of ['muhasib@shoomla.az', 'baxis@shoomla.az', 'menecer@shoomla.az']) {
      const { page: p, log } = await openAs(email);
      show(`R ${email} landing`, { path: new URL(p.url()).pathname, main: await mainLines(p, 2) });
      show(`R ${email} head`, await headRead(p));
      show(`R ${email} hero`, (await heroShort(p)));
      await p.getByRole('button', { name: 'İxrac' }).click();
      await wait(p, 1200);
      show(`R ${email} export types`, await p.getByRole('dialog').locator('select option').allInnerTexts());
      show(`R ${email} bad`, log.bad);
    }
  }

  if (part === 'backend') {
    // Real backend: the seeded Owner and the Accountant (REAL_BACKEND.md users); per figure the read's status, the
    // contract (Zod) result and the value shown.
    for (const email of ['sahib@shoomla.az', 'muhasib@shoomla.az']) {
      const { page: p, log } = await openAs(email);
      show(`B ${email} path`, new URL(p.url()).pathname);
      show(`B ${email} landing`, await mainLines(p, 2));
      show(`B ${email} head`, await headRead(p));
      show(`B ${email} hero`, await heroRead(p));
      show(`B ${email} summary reads`, log.summary);
      show(`B ${email} contract errors`, log.contract);
      show(`B ${email} bad`, log.bad);
      show(`B ${email} overflow`, await overflow(p));
      await p.getByRole('button', { name: 'İxrac' }).click();
      await wait(p, 1500);
      show(`B ${email} export`, (await p.getByRole('dialog').innerText()).split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 6));
      show(`B ${email} bad after export`, log.bad);
    }
    for (const email of ['operator@shoomla.az']) {
      const { page: p, log } = await openAs(email);
      show(`B ${email} landing`, { path: new URL(p.url()).pathname, toasts: await toasts(p) });
      await p.locator('header a[href="/"]:visible').first().click();
      await wait(p, 900);
      show(`B ${email} after logo`, { path: new URL(p.url()).pathname, toasts: await toasts(p), summary: log.summary });
    }
  }
} finally {
  await browser.close();
}
