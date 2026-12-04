// Group TX slice TX1: the builder's own live run of «Texnika» on the app (docs/inventory/drafts/tx1-machinery-shell.md),
// measured like tx1-machinery-shell-proto.mjs (S1 list, S3 Aqreqat, S2 open/close, S4 «Bütün bağlar», S5 empty orchard,
// R roles, N nav). In-app navigation only after ONE login per account (a reload ends a real-backend session, BR-02).
// Mock (5173): sahib@ f1, menecer@, muhasib@, baxis@, yeni@ (empty f3), teskilat@ («Bütün bağlar»).
// Real (5180): sahib@ only, one login, its first orchard.
// Usage: node scripts/parity/tx/tx1-machinery-shell-app.mjs [appUrl] [width] > scripts/parity/tx/out/tx1-app-<mock|real>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const isReal = APP.includes('5180');
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width, height: 900 } });
const page = await context.newPage();
const reqs = [];
page.on('request', (r) => {
  const u = new URL(r.url());
  if (/^\/v1\/(machines|machine-types)/.test(u.pathname))
    reqs.push({ id: r, line: `${r.method()} ${u.pathname}${decodeURIComponent(u.search)}` });
});
page.on('response', (r) => {
  const hit = reqs.find((x) => x.id === r.request());
  if (hit) hit.status = r.status();
  else if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${decodeURIComponent(new URL(r.url()).pathname + new URL(r.url()).search)}`);
});
const bad = [];
page.on('console', (m) => {
  if (m.type() === 'error') bad.push(m.text().split('\n')[0].slice(0, 200));
});
const flush = (tag) => {
  show(`${tag} requests`, reqs.splice(0).map((x) => `${x.line} ${x.status ?? '-'}`));
  if (bad.length) show(`${tag} console errors`, bad.splice(0));
};

async function login(email) {
  if (!page.url().includes('/login')) await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 800);
}
async function logout() {
  if (width < 1024) {
    await page.getByRole('button', { name: /menyu|menu/i }).first().click();
    await wait(page, 300);
  }
  await page.getByRole('button', { name: 'Çıxış' }).click();
  await page.waitForURL((url) => url.pathname.startsWith('/login'), { timeout: 15000 });
  await wait(page, 500);
}
const go = async (to) => {
  await page.evaluate((path) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, to);
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
};
/** The farm switcher: pick an orchard by its visible name (header combobox / menu). */
async function pickFarm(name) {
  await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
  await page.getByRole('menuitemradio', { name }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1200);
}

const measure = () =>
  page.evaluate(() => {
    const B = (el) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        t: (el.innerText || '').trim().replace(/\n/g, ' | ').slice(0, 70),
        box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
        pad: c.padding, bg: c.backgroundColor, col: c.color, fs: c.fontSize, fw: c.fontWeight,
        rad: c.borderTopLeftRadius, bd: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`,
      };
    };
    const main = document.querySelector('main');
    const tabs = [...main.querySelectorAll('[role=tab]')];
    const banner = [...main.querySelectorAll('div')].find((e) =>
      e.innerText?.trim().startsWith('Bu modulda rolunuz yalnız baxışdır'),
    );
    const buttons = [...main.querySelectorAll('button')].filter((b) => /əlavə et/.test(b.innerText));
    const rows = [...main.querySelectorAll('li > button[aria-expanded]')];
    const first = rows[0];
    const figure = first ? [...first.querySelectorAll(':scope > span:nth-of-type(3) > span')] : [];
    const dashed = [...main.querySelectorAll('div, p')].filter(
      (e) => getComputedStyle(e).borderTopStyle === 'dashed',
    );
    const footer = [...main.querySelectorAll('p')].find((p) => p.innerText.startsWith('Motor-saat iş'));
    return {
      h1: main.querySelectorAll('h1').length,
      banner: B(banner?.closest('[class*=rounded]') ?? banner),
      tablist: B(main.querySelector('[role=tablist]')),
      tabs: tabs.map((x) => ({ ...B(x), sel: x.getAttribute('aria-selected') })),
      add: buttons.map(B),
      rows: rows.length,
      row0: B(first),
      row0tile: B(first?.querySelector('span')),
      row0name: B(first?.querySelector('span > span > span')),
      row0due: B([...(first?.querySelectorAll('span') ?? [])].find((s) => s.innerText === 'baxım vaxtı')),
      row0figures: figure.map((f) => ({ label: B(f.children[0]), value: B(f.children[1]) })),
      allRows: rows.map((r) => r.innerText.replace(/\n/g, ' | ').slice(0, 140)),
      dashed: dashed.map(B),
      footer: B(footer),
      notice: B([...main.querySelectorAll('div')].find((e) => e.innerText?.startsWith('Bütün bağlar seçilib'))),
      error: B(main.querySelector('[role=alert]')),
      docW: document.documentElement.scrollWidth,
    };
  });

async function view(tag) {
  await step(tag, async () => {
    show(tag, await measure());
    flush(tag);
  });
}
async function clickTab(name) {
  await page.getByRole('tab', { name }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 800);
}

if (isReal) {
  await step('login', () => login('sahib@shoomla.az'));
  await step('nav', async () => {
    if (width < 1024) {
      await page.getByRole('button', { name: /menyu|menu/i }).first().click();
      await wait(page, 300);
    }
    await page.getByRole('link', { name: 'Texnika' }).first().click();
    await page.waitForLoadState('networkidle');
    await wait(page, 1500);
  });
  await view('R1 sahib Özügedən');
  await step('R2 tab', () => clickTab(/^Aqreqat/));
  await view('R2 sahib Aqreqat');
  await step('R3 toggle', async () => {
    await clickTab(/^Özügedən/);
    const row = page.locator('main li > button[aria-expanded]').first();
    if (await row.count()) {
      await row.click();
      show('R3 after click', await row.getAttribute('aria-expanded'));
      await page.keyboard.press('Escape');
      show('R3 after Escape', await row.getAttribute('aria-expanded'));
      await row.click();
      show('R3 after second click', await row.getAttribute('aria-expanded'));
    } else show('R3', 'no row');
  });
  await step('R4 fuel', () => clickTab('Yanacaq'));
  await view('R4 sahib Yanacaq');
} else {
  await step('sahib login', () => login('sahib@shoomla.az'));
  await step('sahib f1', () => pickFarm('Quba Bağı'));
  await step('nav', async () => {
    if (width < 1024) {
      await page.getByRole('button', { name: /menyu|menu/i }).first().click();
      await wait(page, 300);
    }
    show('N nav item', await page.getByRole('link', { name: 'Texnika' }).count());
    await page.getByRole('link', { name: 'Texnika' }).first().click();
    await page.waitForLoadState('networkidle');
    await wait(page, 1500);
  });
  await view('S1 sahib Quba Özügedən');
  await step('S3 tab', () => clickTab(/^Aqreqat/));
  await view('S3 sahib Quba Aqreqat');
  await step('S2 toggle', async () => {
    await clickTab(/^Özügedən/);
    const rows = page.locator('main li > button[aria-expanded]');
    await rows.nth(0).click();
    await rows.nth(1).click();
    show('S2 after row1', [await rows.nth(0).getAttribute('aria-expanded'), await rows.nth(1).getAttribute('aria-expanded')]);
    await page.keyboard.press('Escape');
    await page.mouse.click(5, 880);
    show('S2 after Escape/outside', await rows.nth(1).getAttribute('aria-expanded'));
    await clickTab(/^Aqreqat/);
    await clickTab(/^Özügedən/);
    show('S2 after tab switch', await rows.nth(1).getAttribute('aria-expanded'));
  });
  await step('T tab order', async () => {
    await page.getByRole('tab').first().focus();
    const seen = [];
    for (let i = 0; i < 6; i += 1) {
      seen.push(await page.evaluate(() => (document.activeElement?.innerText || document.activeElement?.tagName || '').replace(/\n/g, ' ').slice(0, 30)));
      await page.keyboard.press('Tab');
    }
    show('T order', seen);
  });
  await step('S7 fuel', () => clickTab('Yanacaq'));
  await view('S7 sahib Yanacaq');
  await step('sahib logout', logout);

  for (const email of ['menecer@shoomla.az', 'muhasib@shoomla.az', 'baxis@shoomla.az']) {
    await step(`${email} login`, () => login(email));
    await step(`${email} go`, () => go('/machinery'));
    await view(`R ${email}`);
    await step(`${email} logout`, logout);
  }

  await step('yeni login', () => login('yeni@shoomla.az'));
  await step('yeni go', () => go('/machinery'));
  await view('S5 yeni Test Özügedən');
  await step('S5 tab', () => clickTab(/^Aqreqat/));
  await view('S5 yeni Test Aqreqat');
  await step('yeni logout', logout);

  await step('teskilat login', () => login('teskilat@shoomla.az'));
  await step('teskilat go', () => go('/machinery'));
  await step('teskilat all', () => pickFarm('Bütün bağlar'));
  await view('S4 teskilat Bütün bağlar');
  await step('teskilat logout', logout);
}
await browser.close();
