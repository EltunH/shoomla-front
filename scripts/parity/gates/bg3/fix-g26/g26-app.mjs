// Gate BG3 G-26 fix (one season, one harvest): the screens that show the Quba seasons' harvest, read after the seed
// change (mocks/fieldWork.ts we-28 / we-29, mocks/plantings.ts PARCEL_HARVEST_KG). The Sahib on Quba Bağı: Əkmələr KPI
// and kvartal rows, the «Sezonlar» sort table, the «Sezonu bağla» checks (read, then «Ləğv et», nothing closed), the
// Maliyyə Maya tab's harvest lines, and the Sahə işləri journal (default view row count, the two new lines absent from
// it). Prints /v1 answers >= 400, console errors and page overflow.
// Usage: node scripts/parity/gates/bg3/C/C-run.mjs scripts/parity/gates/bg3/fix-g26/g26-app.mjs <width>
//        > scripts/parity/gates/bg3/fix-g26/out/g26-app-<width>.txt   (app on :5173, npx vite)
import { chromium, openApp } from '../../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const bad = [];
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1800);
};
const pickFarm = async (p, name) => {
  await p.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await p.getByText(name, { exact: true }).last().click();
  await wait(p, 1500);
};
const visibleText = (p, selector) =>
  p.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent !== null)
    .map((e) => e.innerText.replace(/\s+/g, ' ').trim()), selector);
const mainLines = (p, re) => p.evaluate(([src, flags]) => {
  const rx = new RegExp(src, flags);
  return (document.querySelector('main')?.innerText ?? '').split('\n').map((t) => t.trim()).filter((t) => rx.test(t));
}, [re.source, re.flags]);
const dialog = () => page.getByRole('dialog');
const seasons = () => page.getByRole('region', { name: 'Sezonlar' });

try {
  console.log(`== width ${width} ==`);
  page = await openApp(browser, '/plantings', width, 900, 'sahib@shoomla.az');
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400 && !/refresh/.test(r.url())) bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  page.on('console', (m) => { if (m.type() === 'error') bad.push(`console: ${m.text().slice(0, 160)}`); });
  await wait(page, 1500);
  if (!new URL(page.url()).pathname.startsWith('/plantings')) await go(page, '/plantings');
  await pickFarm(page, 'Quba Bağı');

  await step('Əkmələr KPI and rows', async () => {
    show('KPI', await visibleText(page, 'main [role=group]'));
    show('kvartal rows', (await visibleText(page, 'main li')).filter((r) => /kvartal/.test(r)).slice(0, 6));
    show('overflow list', await overflow(page));
  });

  await step('Sezonlar sort table', async () => {
    const manage = page.getByRole('button', { name: 'İdarə et ›' });
    await manage.waitFor();
    if (!(await seasons().isVisible())) await manage.click();
    await seasons().waitFor();
    await wait(page, 1500);
    show('sort rows', (await page.locator('[data-season-sort-row]').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()));
    show('mayaya lines', await mainLines(page, /mayaya/));
    show('overflow panel', await overflow(page));
  });

  await step('Sezonu bağla checks (cancelled)', async () => {
    await seasons().getByRole('button', { name: 'Sezonu bağla', exact: true }).first().click();
    await dialog().waitFor();
    await wait(page, 1500);
    show('close checks Alma', await dialog().getByRole('listitem').allInnerTexts());
    show('overflow close', await overflow(page));
    show('close dialog buttons', await dialog().getByRole('button').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 600);
    show('close buttons in panel', await seasons().getByRole('button', { name: 'Sezonu bağla', exact: true }).count());
    await seasons().getByRole('button', { name: 'Sezonu bağla', exact: true }).nth(1).click();
    await dialog().waitFor();
    await wait(page, 1500);
    show('close checks Şaftalı', await dialog().getByRole('listitem').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 500);
  });

  await step('Maliyyə Maya', async () => {
    await go(page, '/finance?tab=cost-price');
    await wait(page, 1500);
    show('maya harvest lines', (await mainLines(page, /(\d|,)\s?(t|kq)\b/)).slice(0, 30));
    show('overflow maya', await overflow(page));
  });

  await step('Sahə işləri journal', async () => {
    await go(page, '/field-work');
    await wait(page, 1500);
    const rows = await visibleText(page, 'main table tbody tr, main ul[aria-label] > li');
    show('journal rows (default view)', rows.length);
    show('journal Sİ-035 / Sİ-036 in view', rows.filter((r) => /Sİ-03[56]/.test(r)));
    show('journal counts', await mainLines(page, /qeyd|sətir/));
    show('overflow journal', await overflow(page));
  });
  show('bad', bad);
} finally {
  await browser.close();
}
