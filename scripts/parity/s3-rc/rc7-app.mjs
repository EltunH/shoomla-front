// S3 RC7 (audit D-8) on the app (MSW mock) before the slice is built: the category pickers of the Məsrəf, Sərmayə
// and Gəlir drawers (items, the «tezliklə» add row), the sales channel control, the registry nav. Counterpart of
// rc7-proto.mjs parts xc / sr / gi. Read-only: nothing is saved.
// Usage: [APP_URL=http://localhost:5173] node scripts/parity/s3-rc/rc7-app.mjs [width]   (dev server, `npx vite`)
import { chromium } from '../proto.mjs';

const APP = process.env.APP_URL ?? 'http://localhost:5173';
/** A new app page logged in as a demo user (password demo1234), then on `path`. */
async function openApp(browser, path, width, height, email = 'sahib@shoomla.az') {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  await page.goto(APP + path);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForLoadState('networkidle');
  if (!page.url().includes(path.split('?')[0])) { await page.goto(APP + path); await page.waitForLoadState('networkidle'); }
  return page;
}

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

/** The open SearchSelect list: options and the sticky add row (text, disabled, title). */
const list = (p) => p.evaluate(() => {
  const lb = [...document.querySelectorAll('[role="listbox"]')].find((e) => e.getClientRects().length);
  if (!lb) return null;
  const add = lb.parentElement?.querySelector(':scope > button');
  return {
    items: [...lb.querySelectorAll('[role="option"]')].map((o) => o.innerText.trim()),
    add: add ? `${add.innerText.trim()}|disabled=${add.disabled}|title=${add.title}|${getComputedStyle(add).cursor}` : null,
    empty: lb.parentElement?.innerText.includes('Uyğun kateqoriya tapılmadı.') ?? false,
  };
});

try {
  for (const [code, tab, btn, ph] of [['xc', 'opex', 'Yeni məsrəf', 'kateqoriya axtar…'], ['sr', 'capex', 'Sərmayə əlavə et', 'kateqoriya axtar və seçin…']]) {
    const p = await openApp(browser, `/finance?tab=${tab}`, width, 900);
    await p.waitForTimeout(1200);
    await p.getByRole('button', { name: btn, exact: true }).first().click();
    await p.waitForTimeout(800);
    const inp = p.getByPlaceholder(ph).first();
    show(`${code}0 value at open`, await inp.inputValue().catch(() => 'no input'));
    await inp.click(); await p.waitForTimeout(300);
    show(`${code}1 empty query`, await list(p));
    for (const q of ['Sı', 'kommunal', 'Kommunal.', 'zzzz']) {
      await inp.fill(q); await p.waitForTimeout(250);
      show(`${code}2 query «${q}»`, await list(p));
    }
    await p.context().close();
  }
  const p = await openApp(browser, '/finance?tab=income', width, 900);
  await p.waitForTimeout(1200);
  await p.getByRole('button', { name: 'Yeni gəlir', exact: true }).first().click();
  await p.waitForTimeout(800);
  const dlg = p.getByRole('dialog').last();
  show('gi0 sale texts', (await dlg.innerText()).split('\n').map((t) => t.trim()).filter((t) => /Satış növü|Yerli|İxrac|kanal/i.test(t)));
  await dlg.getByRole('button', { name: 'Xidmət / Digər gəlir' }).click(); await p.waitForTimeout(400);
  const sel = dlg.locator('select').filter({ has: p.locator('option', { hasText: '+ Yeni gəlir kateqoriyası…' }) }).first();
  show('gi1 category options', await sel.evaluate((s) => [...s.options].map((o) => `${o.text}${o.disabled ? ' (disabled)' : ''}`)).catch(() => 'no select'));
  await p.context().close();
  // Registry nav: which sections the app has today.
  const r = await openApp(browser, '/registry/customers', width, 900);
  await r.waitForTimeout(1000);
  show('reg0 sections', await r.evaluate(() => [...document.querySelectorAll('main a, main [role="tab"], aside a')].map((a) => a.innerText.trim()).filter(Boolean).slice(0, 30)));
  await r.context().close();
} finally {
  await browser.close();
}
