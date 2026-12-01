// Gate BG1a checker E: the readers of the catalogues (bw8b inventory section 10) after the backend wiring, for the
// Sahib on «Quba Bağı». Switches one row off per catalogue in the registry (the MSW database lives in the page, a
// reload reseeds it), then reads the pickers of other modules; reads the system labels in az and en; logs every
// catalogue request (query + body keys) and every /v1 answer >= 400.
// Usage: node scripts/parity/gates/bg1a/E-readers.mjs [width]
import { chromium, openApp } from '../../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const phone = width < 820;
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const CAT = /\/v1\/(units|loss-reasons|product-categories|products|varieties|task-types|fin-categories|worker-categories|materials\/catalog)(\/|\?|$)/;

const browser = await chromium.launch();
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1400);
};
const firstCells = (p) =>
  p.evaluate((isPhone) => {
    const list = document.querySelector('[aria-label="Siyahının qeydləri"]');
    if (isPhone && list) return [...list.querySelectorAll('li')].map((li) => li.innerText.split('\n')[0]);
    return [...document.querySelectorAll('main table tbody tr')].map((tr) => tr.querySelector('td')?.innerText.trim());
  }, phone);
/** Switches a row off (or on) by its shown name, through the confirm when one opens. */
const toggle = async (name) => {
  await page.getByRole('switch', { name: `${name} — aktivlik` }).first().click();
  await wait(page, 600);
  const confirm = page.getByRole('dialog').getByRole('button', { name: /^(Deaktiv et|Aktiv et)$/ });
  if (await confirm.count()) await confirm.first().click();
  await wait(page, 900);
  show(`${name} switch now`, await page.getByRole('switch', { name: `${name} — aktivlik` }).first().getAttribute('aria-checked'));
};

try {
  page = await openApp(browser, '/registry/units', width, 900);
  const calls = [];
  page.on('request', (r) => {
    if (CAT.test(r.url())) {
      const u = new URL(r.url());
      let body = null;
      try {
        body = r.postData() ? Object.keys(JSON.parse(r.postData())) : null;
      } catch {}
      calls.push(`${r.method()} ${u.pathname}${u.search} ${body ? JSON.stringify(body) : ''}`);
    }
  });
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400) show('HTTP', `${r.status()} ${r.request().method()} ${r.url()}`);
  });
  page.on('console', (m) => m.type() === 'error' && show('console', m.text().slice(0, 200)));

  await step('units tab az', async () => {
    await go(page, '/registry/losses');
    await go(page, '/registry/units');
    show('units', await firstCells(page));
  });
  await step('language en', async () => {
    await page.getByRole('button', { name: /dili|language/i }).first().click();
    await wait(page, 800);
    show('units en', await firstCells(page));
    await go(page, '/registry/losses');
    show('losses en', await firstCells(page));
    await go(page, '/registry/tasks');
    show('tasks en', await firstCells(page));
    await page.getByRole('button', { name: /dili|language/i }).first().click();
    await wait(page, 800);
  });

  await step('loss reason off -> loss dialog', async () => {
    await go(page, '/registry/losses');
    await toggle('Mexaniki zədə');
    await go(page, '/plantings?parcel=f1k1');
    const panel = page.getByRole('region', { name: 'Alma · 1-ci kvartal' });
    await panel.getByRole('button', { name: /Fuji/ }).first().click();
    await wait(page, 600);
    await panel.getByRole('button', { name: 'İtki / köçür' }).first().click();
    await wait(page, 900);
    const select = page.getByRole('dialog').last().getByLabel('Səbəb');
    show('loss options', await select.locator('option').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });

  await step('unit cüt off (system units have no switch, baseSwitch false; «Bağlama» is seeded off) -> task / material unit pickers', async () => {
    await go(page, '/registry/units');
    await toggle('cüt');
    await go(page, '/registry/tasks');
    await page.getByRole('button', { name: 'Yeni əməliyyat' }).first().click();
    await wait(page, 900);
    show('task form units', await page.getByRole('dialog').last().getByRole('combobox', { name: /Vahid/ }).first().locator('option').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 600);
    await go(page, '/registry/materials');
    await page.getByRole('button', { name: 'Yeni material' }).first().click();
    await wait(page, 900);
    show('material form units', await page.getByRole('dialog').last().getByLabel(/^Vahid/).locator('option').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });

  await step('product Nar off -> planting drawer, kvartal wizard', async () => {
    await go(page, '/registry/products');
    await toggle('Nar');
    await go(page, '/plantings');
    await page.getByRole('button', { name: 'Yeni əkmə' }).first().click();
    await wait(page, 1000);
    const d = page.getByRole('dialog').last();
    await d.getByLabel(/^Məhsul/).first().click();
    await wait(page, 600);
    show('drawer products', await d.getByRole('listbox').getByRole('option').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 400);
    await page.keyboard.press('Escape');
    await wait(page, 600);
    await go(page, '/orchards');
    await page.getByRole('button', { name: 'Kvartal əlavə et' }).first().click();
    await wait(page, 900);
    const w = page.getByRole('dialog').last();
    await w.getByLabel('Meyvə', { exact: false }).first().click();
    await wait(page, 600);
    show('wizard products', await w.getByRole('listbox').getByRole('option').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 400);
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });

  await step('variety Gala off -> planting drawer sorts', async () => {
    await go(page, '/registry/varieties');
    await toggle('Gala');
    await go(page, '/plantings');
    await page.getByRole('button', { name: 'Yeni əkmə' }).first().click();
    await wait(page, 1000);
    const d = page.getByRole('dialog', { name: 'Yeni əkmə' });
    await d.getByLabel(/^Kvartal/).first().click();
    await d.getByRole('option', { name: 'Alma bağı · 3-cü kvartal' }).click();
    await wait(page, 500);
    await d.getByLabel(/^Sort/).first().click();
    await wait(page, 400);
    show('drawer sorts (Alma)', await d.getByRole('listbox').getByRole('option').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 400);
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });

  await step('task Ot biçini off -> field-work task picker', async () => {
    await go(page, '/registry/tasks');
    await toggle('Ot biçini');
    await go(page, '/field-work');
    await page.getByRole('button', { name: 'Yeni iş qeydi' }).first().click();
    await wait(page, 1200);
    const d = page.getByRole('dialog', { name: 'Yeni əməliyyat' });
    await d.getByRole('button', { name: 'İşə görə' }).click();
    await d.getByRole('combobox', { name: 'iş növü seçin' }).first().click();
    await wait(page, 400);
    show('field-work task options', await d.getByRole('option').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 400);
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });

  await step('material Anker off -> purchase drawer', async () => {
    await go(page, '/registry/materials');
    await toggle('Anker');
    await go(page, '/materials');
    await page.getByRole('button', { name: 'Alış' }).first().click();
    await wait(page, 1200);
    const d = page.getByRole('dialog').last();
    await d.getByLabel(/^Material/).first().click();
    await wait(page, 500);
    show('purchase material options', await d.getByRole('option').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 400);
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });

  await step('fin category Kommunal off -> expense drawer', async () => {
    await go(page, '/registry/categories');
    await toggle('Kommunal');
    await go(page, '/finance?tab=opex');
    await page.getByRole('button', { name: 'Yeni məsrəf' }).first().click();
    await wait(page, 1000);
    const d = page.getByRole('dialog', { name: 'Yeni məsrəf' });
    await d.getByRole('combobox', { name: /^Kateqoriya/ }).click();
    await wait(page, 500);
    show('expense category options', await d.getByRole('option').allInnerTexts());
    await page.keyboard.press('Escape');
    await wait(page, 400);
    await page.keyboard.press('Escape');
    await wait(page, 600);
  });

  show('catalogue calls', [...new Set(calls)]);
} finally {
  await browser.close();
}
