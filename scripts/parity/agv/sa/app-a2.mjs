// AGV4-SA part A, second app pass: crop / sort / many pages / create edge cases / login double click.
// The first pass (app-a.mjs) lost the MSW state to a vite full reload (another agent edits src/ in parallel);
// this pass marks the window and reports a reload instead of reading stale state.
// Usage: node scripts/parity/agv/sa/app-a2.mjs [1280|390]. Out: out/app-a2-<w>.json
import { APP, chromium, measure, save, stepper, wait } from './lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const height = width <= 480 ? 844 : 900;
const r = {};
const step = stepper(r);
const browser = await chromium.launch();
const reloaded = (page) => page.evaluate(() => !window.__mark);
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('main tbody tr')].map((tr) => tr.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)));
const pager = (page) => page.evaluate(() => {
  const b = [...document.querySelectorAll('main button')].find((x) => x.innerText.trim() === 'Növbəti');
  return b ? b.closest('div.flex.items-center.justify-between')?.innerText.replace(/\s+/g, ' ') : null;
});
const nav = async (page, label) => { await page.locator('nav[aria-label] a', { hasText: label }).first().click(); await wait(800); };
const btn = (page, name) => page.getByRole('button', { name, exact: true });
try {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.goto(APP + '/platform/login');
  await page.getByLabel('E-poçt').waitFor();
  await step('login.text', () => page.evaluate(() => document.body.innerText));
  await step('login.measure', () => measure(page, { card: 'div.max-w-md', email: 'input[type="email"]', submit: 'button[type="submit"]' }));
  await page.getByLabel('E-poçt').fill('admin@shoomla.az');
  await page.getByLabel('Şifrə').fill('demo1234');
  await btn(page, 'Daxil ol').dblclick();
  await page.waitForURL(/\/platform$/);
  await wait(1200);
  await page.evaluate(() => { window.__mark = 1; });

  await step('audit.loginRows', async () => {
    await nav(page, 'Platforma auditi');
    await page.locator('main select').selectOption('login');
    await wait(800);
    return rows(page);
  });
  await nav(page, 'Müştərilər');
  await step('cust.crop', async () => {
    const out = {};
    const opts = await page.evaluate(() => [...document.querySelectorAll('main select')[0].options].map((o) => o.value));
    for (const v of opts) {
      await page.locator('main select').nth(0).selectOption(v);
      await wait(700);
      out[v || 'all'] = (await rows(page)).map((x) => x.slice(0, 24));
    }
    await page.locator('main select').nth(0).selectOption('');
    await wait(600);
    return out;
  });
  await step('cust.sort', async () => {
    const out = {};
    const opts = await page.evaluate(() => [...document.querySelectorAll('main select')[1].options].map((o) => o.value));
    for (const v of opts) {
      await page.locator('main select').nth(1).selectOption(v);
      await wait(700);
      out[v] = (await rows(page)).map((x) => x.slice(0, 24));
    }
    await page.locator('main select').nth(1).selectOption('area');
    await wait(600);
    return out;
  });
  await step('cust.inviteEscape', async () => {
    await btn(page, 'Yeni müştəri').click();
    const inputs = page.locator('[role="dialog"] input');
    await inputs.nth(0).fill('Escape Test MMC');
    await inputs.nth(1).fill('Sahib Esc');
    await inputs.nth(2).fill('not-an-email');
    await page.locator('[role="dialog"]').getByRole('button', { name: 'Yarat' }).click();
    await wait(1200);
    const shown = await page.evaluate(() => document.querySelector('[role="dialog"] code')?.innerText ?? null);
    await page.keyboard.press('Escape');
    await wait(500);
    return { invalidEmailAccepted: !!shown, link: shown, dialogAfterEscape: await page.evaluate(() => !!document.querySelector('[role="dialog"]')), reloaded: await reloaded(page) };
  });
  await step('cust.createDouble', async () => {
    await btn(page, 'Yeni müştəri').click();
    const inputs = page.locator('[role="dialog"] input');
    await inputs.nth(0).fill('Double Click MMC');
    await inputs.nth(1).fill('Sahib DC');
    await inputs.nth(2).fill('dc@parity.az');
    await page.locator('[role="dialog"]').getByRole('button', { name: 'Yarat' }).dblclick();
    await wait(1200);
    await page.keyboard.press('Escape');
    await wait(400);
    await page.locator('main input').first().fill('Double Click');
    await wait(900);
    const found = await rows(page);
    await page.locator('main input').first().fill('');
    await wait(800);
    return { rowsNamedDoubleClick: found.length, reloaded: await reloaded(page) };
  });
  await step('cust.manyPages', async () => {
    for (let i = 1; i <= 7; i++) {
      await btn(page, 'Yeni müştəri').click();
      const inputs = page.locator('[role="dialog"] input');
      await inputs.nth(0).fill(`Parity Bağ ${i}`);
      await inputs.nth(1).fill(`Sahib ${i}`);
      await inputs.nth(2).fill(`sahib${i}@parity.az`);
      await page.locator('[role="dialog"]').getByRole('button', { name: 'Yarat' }).click();
      await page.locator('[role="dialog"] code').waitFor({ timeout: 8000 });
      await page.keyboard.press('Escape');
      await wait(300);
    }
    await wait(900);
    const p1 = await pager(page);
    const r1 = (await rows(page)).length;
    const chips = await page.evaluate(() => [...document.querySelectorAll('main button[aria-pressed]')].map((b) => b.innerText.replace(/\s+/g, ' ')));
    const sub = await page.evaluate(() => document.querySelector('main h1')?.nextElementSibling?.innerText ?? null);
    await btn(page, 'Növbəti').click();
    await wait(900);
    const p2 = await pager(page);
    const r2 = await rows(page);
    const nextDisabled = await btn(page, 'Növbəti').isDisabled();
    await page.locator('main input').first().fill('Parity');
    await wait(900);
    const afterSearch = await pager(page);
    await page.locator('main input').first().fill('');
    await wait(800);
    return { p1, r1, chips, sub, p2, r2, nextDisabled, pagerAfterSearchFromPage2: afterSearch, reloaded: await reloaded(page) };
  });
  await step('cust.measure', () => measure(page, { pagerBar: 'main div.flex.items-center.justify-between.border-t', tableWrap: 'main .overflow-x-auto', table: 'main table' }));
  await step('audit.manyPages', async () => {
    await nav(page, 'Platforma auditi');
    await page.locator('main select').selectOption('ALL');
    await wait(800);
    for (let i = 0; i < 13; i++) {
      await page.getByRole('button', { name: 'CSV ixrac' }).click();
      await page.getByRole('button', { name: 'CSV ixrac' }).isEnabled();
      await wait(700);
    }
    await wait(800);
    const p1 = await pager(page);
    const r1 = (await rows(page)).length;
    let p2 = null;
    if (p1) { await btn(page, 'Növbəti').click(); await wait(800); p2 = await pager(page); }
    return { p1, r1, p2, firstRows: (await rows(page)).slice(0, 3), reloaded: await reloaded(page) };
  });
  await context.close();
} finally {
  await browser.close();
}
console.log(save(`app-a2-${width}.json`, r));
