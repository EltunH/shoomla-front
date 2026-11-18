// Group RS (registry part 2), app side, read only: what the app shows today where the part 2 tabs and the worker form
// would be reached. Registry sub-nav and the part 2 URLs, the Maliyyə › Məsrəf salary card («İşçi əlavə et») with and
// without staff, the salary dialog's add row, the Məsrəf drawer person picker add row, the field-work plan drawer crew
// category add row. Nothing is written (no save is clicked).
// Usage: node scripts/parity/s3-rs/rs-app-today.mjs [width=1280]   (app dev server on :5173, MSW mock; output saved by
//   the caller as scripts/parity/s3-rs/out/rs-app-today-{width}.txt)
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const APP = process.env.APP_URL ?? 'http://localhost:5173';
const browser = await chromium.launch();
const addRows = (p, re) => p.evaluate((src) => {
  const rx = new RegExp(src);
  return [...document.querySelectorAll('button, [role=option], li')].filter((b) => b.getClientRects().length && rx.test(b.innerText))
    .map((b) => `${b.tagName} «${b.innerText.trim().replace(/\n+/g, ' | ')}» disabled=${b.disabled || b.getAttribute('aria-disabled')} title=${b.title || b.closest('[title]')?.title || ''}`);
}, re.source);
async function step(name, fn) { try { await fn(); } catch (e) { show(`ERROR ${name}`, String(e).slice(0, 240)); } }

try {
  const p = await openApp(browser, '/registry', width);
  await step('nav', async () => {
    await wait(p, 800);
    if (width < 768) {
      show('N phone section select', await p.locator('main select').first().evaluate((s) => [...s.options].map((o) => o.text)).catch(() => null));
    } else {
      show('N registry sidebar', await p.evaluate(() => [...document.querySelectorAll('aside a, aside p, nav a, nav p')].map((a) => a.innerText.trim()).filter(Boolean)));
    }
    for (const seg of ['staff', 'workers', 'users', 'config', 'settings', 'employees']) {
      await p.goto(`${APP}/registry/${seg}`); await p.waitForLoadState('networkidle'); await wait(p, 300);
      show(`N /registry/${seg} →`, [new URL(p.url()).pathname, await p.locator('main h1').first().innerText().catch(() => null)]);
    }
  });
  await step('salary', async () => {
    await p.goto(`${APP}/finance?tab=opex`); await p.waitForLoadState('networkidle'); await wait(p, 800);
    const card = p.locator('main section').filter({ hasText: 'Aylıq maaşlar' }).first();
    show('S Quba salary card', (await card.innerText().catch(() => '')).split('\n').filter(Boolean));
    const open = card.getByRole('button', { name: /Maaş/ }).first();
    if (await open.count()) {
      await open.click(); await wait(p, 900);
      show('S salary dialog add row', await addRows(p, /İşçi əlavə et/));
      await p.keyboard.press('Escape'); await wait(p, 400);
    }
  });
  await step('expense drawer', async () => {
    await p.goto(`${APP}/finance?tab=opex`); await p.waitForLoadState('networkidle'); await wait(p, 600);
    const btn = p.locator('main button').filter({ hasText: /^Yeni (məsrəf|xərc)/ }).first();
    show('X primary', await btn.innerText().catch(() => null));
    await btn.click(); await wait(p, 900);
    const inputs = p.locator('[role=dialog] input[role=combobox], [role=dialog] input[aria-autocomplete]');
    show('X picker placeholders', await inputs.evaluateAll((a) => a.map((i) => i.placeholder)));
    const person = inputs.filter({ has: p.locator('xpath=self::*[contains(@placeholder, "işçi") or contains(@placeholder, "şəxs")]') }).first();
    if (await person.count()) { await person.click(); await wait(p, 400); show('X person picker add row', await addRows(p, /Yeni işçi/)); }
    await p.keyboard.press('Escape'); await wait(p, 400);
  });
  await step('plan drawer', async () => {
    await p.goto(`${APP}/field-work`); await p.waitForLoadState('networkidle'); await wait(p, 600);
    await p.getByRole('button', { name: /^Yeni/ }).first().click(); await wait(p, 900);
    const cat = p.getByPlaceholder(/kateqoriya/).first();
    show('W category placeholder', await cat.getAttribute('placeholder').catch(() => null));
    await cat.click(); await wait(p, 400);
    show('W crew category options', await p.locator('[role=option]').evaluateAll((a) => a.map((x) => x.innerText.trim())));
    show('W crew add row', await addRows(p, /Yeni işçi/));
    await p.keyboard.press('Escape');
  });
  await p.context().close();
  // An orchard without monthly staff (yeni@, «Test Bağı»): the salary card's «İşçi əlavə et».
  const q = await openApp(browser, '/finance?tab=opex', width, 900, 'yeni@shoomla.az');
  await step('salary empty', async () => {
    await wait(q, 900);
    const card = q.locator('main section').filter({ hasText: 'Aylıq maaşlar' }).first();
    show('E Test Bağı salary card', (await card.innerText().catch(() => '')).split('\n').filter(Boolean));
    show('E add button', await addRows(q, /İşçi əlavə et/));
  });
  await q.context().close();
} finally {
  await browser.close();
}
