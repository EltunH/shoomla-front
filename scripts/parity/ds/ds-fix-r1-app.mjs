// Group DS gate round 1 fixes (docs/inventory/gates/ds-group.md G-2, G-6, G-7, G-8): the builder's live re-check.
// Read only. Usage: node scripts/parity/ds/ds-fix-r1-app.mjs <appUrl> <width> <part>
//   appUrl http://localhost:5173 (mock) | http://localhost:5180 (real backend)
//   part: kassa (G-2: S1 click, the Verəcək list, every control that reads `?type=`) | recent (G-6 .. G-8 cards)
import { launch } from '../gates/bg5/lock.mjs';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const part = process.argv[4] ?? 'kassa';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0].slice(0, 300));
  }
};
const browser = await launch();

async function openAs(email) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { bad: [], errors: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') log.errors.push(m.text().split('\n')[0].slice(0, 240));
  });
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/v1/') && r.status() >= 400)
      log.bad.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search}`);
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
async function pickFarm(p, name) {
  await p.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await p.getByRole('menuitemradio', { name: new RegExp(name) }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
}
const here = (p) => `${new URL(p.url()).pathname}${new URL(p.url()).search}`;
// In-app navigation: a full load signs the real backend's session out (its refresh answers 422 locally).
const go = async (p, to) => {
  await p.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
};
const toHome = (p) => go(p, '/');
const isMock = APP.includes('5173');

/** The «Verəcək — kənar» section: pressed chips and the rows (name, type chip, amount). */
const payables = (p) =>
  p.evaluate(() => {
    const head = [...document.querySelectorAll('main h3')].find((h) => h.textContent.startsWith('Verəcək — kənar'));
    const section = head?.closest('section');
    if (!section) return null;
    const chips = [...section.querySelectorAll('button[aria-pressed]')].map(
      (b) => `${b.textContent.trim()}${b.getAttribute('aria-pressed') === 'true' ? ' [on]' : ''}`,
    );
    const rows = [...section.querySelectorAll('div.border-t')].map((row) => {
      const name = row.querySelector('.text-body')?.childNodes[0]?.textContent?.trim() ?? '';
      const type = row.querySelector('span.inline-block')?.textContent?.trim() ?? '';
      const amount = row.querySelector('span.tnum.flex-none')?.textContent?.trim() ?? '';
      return `${name} · ${type} · ${amount}`;
    });
    return { chips, rows };
  });
const s1Value = (p) =>
  p.evaluate(() => {
    const link = [...document.querySelectorAll('main section[aria-label="Siqnallar"] a')].find((a) =>
      a.querySelector('[data-label]')?.textContent.startsWith('İşçilərə borc'),
    );
    return link ? link.querySelector('[data-value]').textContent.replace(/\s/g, ' ') : null;
  });

async function kassa(email, farm) {
  const { context, page, log } = await openAs(email);
  if (farm) await pickFarm(page, farm);
  await toHome(page);
  show(`K ${farm ?? 'default'} S1 value`, await s1Value(page));
  await step('K S1 click', async () => {
    await page.locator('main section[aria-label="Siqnallar"] a', { hasText: 'İşçilərə borc' }).click();
    await page.waitForLoadState('networkidle');
    await wait(page, 1200);
    show('K S1 url', here(page));
    show('K S1 list', await payables(page));
  });
  if (isMock) await step('K reload keeps link types', async () => {
    await page.reload();
    await page.waitForLoadState('networkidle');
    await wait(page, 1200);
    show('K reload url', here(page));
    show('K reload list chips', (await payables(page))?.chips);
  });
  for (const chip of ['İşçi / briqada', 'İşçi', 'Hamısı']) {
    await step(`K chip ${chip}`, async () => {
      const head = page.locator('main section', { has: page.getByRole('heading', { name: /^Verəcək — kənar/ }) });
      await head.getByRole('button', { name: chip, exact: true }).click();
      await wait(page, 600);
      const list = await payables(page);
      show(`K chip ${chip} url`, here(page));
      show(`K chip ${chip} list`, list);
    });
  }
  await step('K section card Alacaq then Verəcək', async () => {
    await go(page, '/');
    await go(page, '/finance?tab=cash&section=payable&type=EMPLOYEE,WORKER');
    show('K typed link chips', (await payables(page))?.chips);
    await page.getByRole('button', { name: /^Alacaq — kənar/ }).click();
    await wait(page, 600);
    show('K Alacaq card url', here(page));
    await page.getByRole('button', { name: /^Verəcək — kənar/ }).click();
    await wait(page, 900);
    show('K Verəcək card after url', here(page));
    show('K Verəcək card after chips', (await payables(page))?.chips);
  });
  await step('K DS3 Verəcək debt card link', async () => {
    await toHome(page);
    await page.locator('main a', { hasText: /^Verəcək/ }).first().click();
    await page.waitForLoadState('networkidle');
    await wait(page, 1200);
    show('K DS3 Verəcək url', here(page));
    show('K DS3 Verəcək chips', (await payables(page))?.chips);
  });
  show('K overflow', await page.evaluate(() => `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`));
  show('K bad', log.bad);
  show('K console errors', log.errors);
  await context.close();
}

const recentRows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[data-recent-row]')].map((row) =>
      [...row.querySelectorAll('td')].map((td) => td.textContent.trim()).join(' | '),
    ),
  );
const yieldRows = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[data-yield-row]')].map(
      (row) => `${row.querySelector('[data-name]').textContent} ${row.querySelector('[data-figure]').textContent}`,
    ),
  );

async function recent(email, farms) {
  const { context, page, log } = await openAs(email);
  for (const farm of farms) {
    await step(`R ${farm}`, async () => {
      if (farm !== 'default') await pickFarm(page, farm);
      await toHome(page);
      show(`R ${farm} yield`, await yieldRows(page));
      show(`R ${farm} recent`, await recentRows(page));
    });
  }
  show('R overflow', await page.evaluate(() => `${document.documentElement.scrollWidth}/${document.documentElement.clientWidth}`));
  show('R bad', log.bad);
  show('R console errors', log.errors);
  await context.close();
}

if (part === 'kassa') {
  await kassa('sahib@shoomla.az', null);
  if (APP.includes('5173')) await kassa('sahib@shoomla.az', 'Bütün bağlar');
}
if (part === 'recent') {
  if (APP.includes('5173')) {
    await recent('sezon@shoomla.az', ['default', 'Böyük Bağ']);
    await recent('teskilat@shoomla.az', ['Bütün bağlar']);
    await recent('sahib@shoomla.az', ['default']);
  } else {
    await recent('sahib@shoomla.az', ['default']);
    await recent('baxis@shoomla.az', ['default']);
  }
}
await browser.close();
