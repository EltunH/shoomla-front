// Group AG gate round 1 fixes (docs/inventory/gates/ag-group.md G-1, G-2, G-7): the builder's live re-run of the touched
// controls. G-1: «Bütün bağlar» is view only (no «+ Tövsiyə yaz», «Görülüb», «İş qeydinə çevir», «Təsirli oldu», «Təkrar
// lazımdır»; the notice), a picked orchard keeps them. G-7: blanks only write no `?q=`. G-2: the form's line and body.
// Usage: node scripts/parity/ag/r1fix-app.mjs [appUrl] [part] > scripts/parity/ag/out/r1fix-<part>.txt
//   part: mock-1280 | mock-390 (http://localhost:5173; one save into the page's own mock at 1280)
//         backend (http://localhost:5180: ONE Sahib login, 1280 then 390 in the same session, in-app navigation only,
//         every POST /v1/agro-tasks* aborted by the script: no write)
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const part = process.argv[3] ?? 'mock-1280';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const DIALOG = 'div[role="dialog"]';
const NOTICE = 'Bütün bağlar seçilib — hər bağın tövsiyələri';
const WRITES = ['İş qeydinə çevir', 'Görülüb', 'Təsirli oldu', 'Təkrar lazımdır'];

async function step(tag, fn) {
  try {
    await fn();
  } catch (error) {
    show(`${tag} ERROR`, String(error).split('\n')[0].slice(0, 200));
  }
}

async function openAs(browser, email, width, { blockWrites = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { writes: [], errors: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') log.errors.push(m.text().split('\n')[0].slice(0, 200));
  });
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/v1/') && r.method() !== 'GET')
      log.writes.push(`${r.method()} ${u.pathname} ${(r.postData() ?? '').slice(0, 600)}`);
  });
  if (blockWrites) await page.route(/\/v1\/agro-tasks/, (route) => (route.request().method() === 'GET' ? route.continue() : route.abort()));
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await wait(page, 900);
  return { context, page, log };
}

async function nav(p, label) {
  let link = p.locator('nav a:visible', { hasText: label }).first();
  if (!(await link.count())) {
    const menu = p.getByRole('button', { name: 'Menyunu aç' });
    if (await menu.count()) await menu.click();
    await wait(p, 400);
    link = p.locator('nav a:visible', { hasText: label }).first();
  }
  await link.click({ timeout: 8000 });
  await p.waitForLoadState('networkidle');
  await wait(p, 1000);
}

async function farmSwitch(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi"]').first().click();
  await wait(p, 400);
  const item = p.getByRole('menuitemradio', { name }).first();
  if (!(await item.count())) {
    await p.keyboard.press('Escape');
    return null;
  }
  await item.click({ timeout: 4000 });
  await p.waitForLoadState('networkidle');
  await wait(p, 1000);
  return p.locator('button[aria-label^="Bağ seçimi"]').first().getAttribute('aria-label');
}

const viewInfo = (p, writes, noticeText) =>
  p.evaluate(
    ([names, notice]) => {
      const main = document.querySelector('main');
      const ul = document.querySelector('ul[aria-label="Aqronom tövsiyələri"]');
      const cards = ul ? [...ul.children] : [];
      const box = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const c = getComputedStyle(el);
        return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} col ${c.color} mb ${c.marginBottom}`;
      };
      const noticeEl = [...(main?.querySelectorAll('*') ?? [])].find((e) => e.children.length < 3 && (e.innerText || '').startsWith(notice));
      return {
        add: [...(main?.querySelectorAll('button') ?? [])].some((b) => b.innerText.includes('Tövsiyə yaz')),
        cards: cards.length,
        cardWrites: [...new Set(cards.flatMap((li) => [...li.querySelectorAll('button')].map((b) => b.innerText.trim())))].filter((t) => names.includes(t)),
        notice: noticeEl ? `${noticeEl.innerText.slice(0, 60)}… ${box(noticeEl.closest('[role="note"], div') ?? noticeEl)}` : null,
        banner: [...(main?.querySelectorAll('*') ?? [])].some((e) => (e.innerText || '').startsWith('Bu modulda rolunuz yalnız baxışdır') && e.children.length < 3),
        docW: document.documentElement.scrollWidth,
        url: location.pathname + location.search,
      };
    },
    [writes, noticeText],
  );

const missing = (p) => p.evaluate(() => document.querySelector('[data-testid="agro-missing"]')?.innerText ?? null);
const saveState = (p) =>
  p.evaluate(() => {
    const b = [...document.querySelectorAll('div[role="dialog"] button')].find((x) => x.innerText.trim() === 'Tövsiyəni yaz');
    return b ? `aria-disabled ${b.getAttribute('aria-disabled')} disabled ${b.disabled}` : null;
  });
const selects = (p) => p.locator(`${DIALOG} select`);

async function searchRun(p, tag) {
  const input = p.getByRole('textbox', { name: /^Tövsiyə axtar/ });
  if (!(await input.count())) return show(`${tag} S`, 'no search box');
  await input.fill('   ');
  await wait(p, 500);
  show(`${tag} S «   » url / cards`, `${await p.evaluate(() => location.pathname + location.search)} / ${(await viewInfo(p, WRITES, NOTICE)).cards}`);
  await input.fill('  AQ-00 ');
  await wait(p, 500);
  show(`${tag} S «  AQ-00 » url`, await p.evaluate(() => location.pathname + location.search));
  await input.fill('');
  await wait(p, 400);
  show(`${tag} S «» url`, await p.evaluate(() => location.pathname + location.search));
}

/** The form up to the save: kvartal, target, the first preparation (if any), dose 1,5 L/ha; then a 200-char note. */
async function formRun(p, log, tag, { saveOnce }) {
  await p.getByRole('button', { name: '+ Tövsiyə yaz' }).click();
  await p.waitForSelector(DIALOG);
  await p.waitForLoadState('networkidle');
  await wait(p, 700);
  show(`${tag} F line on open`, await missing(p));
  const parcel = await selects(p).nth(1).evaluate((s) => s.options[1]?.value ?? null);
  if (parcel) await selects(p).nth(1).selectOption(parcel);
  await wait(p, 400);
  const targets = await selects(p).nth(2).evaluate((s) => [...s.options].map((o) => o.textContent));
  if (targets.includes('Unlu şeh')) await selects(p).nth(2).selectOption({ label: 'Unlu şeh' });
  else {
    await selects(p).nth(2).selectOption('__other');
    await p.getByLabel('Yeni hədəf').fill('Monilioz');
  }
  await wait(p, 300);
  const prep = p.locator(`${DIALOG} select[aria-label="Preparat"]`).first();
  const preps = await prep.evaluate((s) => [...s.options].map((o) => o.textContent));
  show(`${tag} F preparation options`, preps);
  if (preps.length < 2) {
    show(`${tag} F line (no preparation)`, await missing(p));
    show(`${tag} F save button`, await saveState(p));
    // aria-disabled: Playwright waits for an enabled button unless forced (the first backend run timed out here).
    await p.getByRole('button', { name: 'Tövsiyəni yaz' }).click({ force: true });
    await wait(p, 600);
    show(`${tag} F writes after a click on the not-ok button`, log.writes.filter((w) => w.includes('agro-tasks')));
    await p.getByRole('button', { name: 'İmtina' }).click();
    await wait(p, 400);
    return;
  }
  await prep.selectOption({ label: preps[1] });
  await p.locator(`${DIALOG} input[aria-label="Doza"]`).first().fill('1,5');
  await p.locator(`${DIALOG} select[aria-label="Ölçü vahidi"]`).first().selectOption('L_PER_HA');
  await wait(p, 300);
  show(`${tag} F line all set`, await missing(p));
  const note = p.getByLabel('Qeyd');
  await note.fill('a'.repeat(200));
  await wait(p, 300);
  show(`${tag} F line with a 200-char note`, await missing(p));
  show(`${tag} F save button with it`, await saveState(p));
  await note.fill(' Monilioz əlaməti ');
  await wait(p, 300);
  show(`${tag} F line with a short note`, await missing(p));
  if (!saveOnce) {
    await p.getByRole('button', { name: 'İmtina' }).click();
    await wait(p, 400);
    return;
  }
  await p.getByRole('button', { name: 'Tövsiyəni yaz' }).click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1000);
  show(`${tag} F save body`, log.writes.filter((w) => w.startsWith('POST /v1/agro-tasks ')));
  show(`${tag} F dialog open after save`, await p.locator(DIALOG).count());
}

const browser = await chromium.launch();
try {
  if (part.startsWith('mock')) {
    const width = Number(part.split('-')[1] ?? 1280);
    for (const [email, all, one] of [
      ['sahib@shoomla.az', /Bütün bağlar/, /Quba Bağı/],
      ['teskilat@shoomla.az', /Bütün bağlar/, /Sezon Bağı/],
      ['aqronom@shoomla.az', null, null],
      ['baxis@shoomla.az', null, null],
    ]) {
      await step(`M ${email}`, async () => {
        const { context, page, log } = await openAs(browser, email, width);
        await nav(page, 'Aqronomluq');
        show(`M ${email} start switcher`, await page.locator('button[aria-label^="Bağ seçimi"]').first().getAttribute('aria-label'));
        show(`M ${email} start view`, await viewInfo(page, WRITES, NOTICE));
        if (all) {
          show(`M ${email} switch all`, await farmSwitch(page, all));
          show(`M ${email} all view`, await viewInfo(page, WRITES, NOTICE));
          await searchRun(page, `M ${email} all`);
          show(`M ${email} switch one`, await farmSwitch(page, one));
          show(`M ${email} one view`, await viewInfo(page, WRITES, NOTICE));
          if (email === 'sahib@shoomla.az') await formRun(page, log, `M ${email}`, { saveOnce: width === 1280 });
        }
        show(`M ${email} console errors`, log.errors);
        await context.close();
      });
    }
  } else if (part === 'backend') {
    const { context, page, log } = await openAs(browser, 'sahib@shoomla.az', 1280, { blockWrites: true });
    for (const width of [1280, 390]) {
      await step(`B ${width}`, async () => {
        await page.setViewportSize({ width, height: 900 });
        await wait(page, 500);
        await nav(page, 'Aqronomluq');
        show(`B ${width} switcher`, await page.locator('button[aria-label^="Bağ seçimi"]').first().getAttribute('aria-label'));
        show(`B ${width} view`, await viewInfo(page, WRITES, NOTICE));
        const all = await farmSwitch(page, /Bütün bağlar/);
        show(`B ${width} switch all`, all);
        if (all) {
          show(`B ${width} all view`, await viewInfo(page, WRITES, NOTICE));
          await searchRun(page, `B ${width} all`);
          show(`B ${width} switch back`, await farmSwitch(page, /^(?!Bütün)/));
          show(`B ${width} one view`, await viewInfo(page, WRITES, NOTICE));
        }
        if ((await viewInfo(page, WRITES, NOTICE)).add) await formRun(page, log, `B ${width}`, { saveOnce: false });
      });
    }
    show('B writes (sign-in only expected; agro-tasks POST aborted by the script)', log.writes);
    show('B console errors', log.errors);
    await context.close();
  }
} finally {
  await browser.close();
}
