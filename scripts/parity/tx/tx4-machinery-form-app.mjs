// Group TX slice TX4: the builder's own live run of the add / edit machine modal on the app
// (docs/inventory/drafts/tx4-machinery-form.md, measured like tx4-machinery-form-proto.mjs F1, F2, E1). ONE login (sahib@),
// in-app navigation only (a reload ends a real-backend session, BR-02). Writes: one create of «TX4 Canlı <time>» and one
// edit of that same machine (its «Növbəti baxım»), on the mock and on the real backend alike; the ids are printed.
// Usage: node scripts/parity/tx/tx4-machinery-form-app.mjs [appUrl] [width] [write=1] > scripts/parity/tx/out/tx4-app-<mock|real>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const writes = process.argv[4] !== '0';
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
const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
const reqs = [];
const bad = [];
page.on('response', async (r) => {
  const u = new URL(r.url());
  if (!/^\/v1\/(machines|machine-types)/.test(u.pathname) || r.request().method() === 'GET') {
    if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
    return;
  }
  const body = await r.json().catch(() => null);
  reqs.push(
    `${r.request().method()} ${u.pathname} ${r.status()} sent=${r.request().postData()} id=${body?.data?.id ?? '-'} error=${JSON.stringify(body?.error ?? null)}`,
  );
});
page.on('console', (m) => {
  if (m.type() === 'error') bad.push(m.text().split('\n')[0].slice(0, 200));
});
const flush = (tag) => {
  show(`${tag} writes`, reqs.splice(0));
  if (bad.length) show(`${tag} errors`, bad.splice(0));
};
const box = async (locator) => {
  const b = await locator.boundingBox();
  return b ? `${Math.round(b.width)}x${Math.round(b.height)}` : 'none';
};

await step('login', async () => {
  await page.goto(`${APP}/login`);
  await page.getByLabel('E-poçt').fill('sahib@shoomla.az');
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
});
await step('nav', async () => {
  if (width < 1024) await page.getByRole('button', { name: /menyu|menu/i }).first().click();
  await page.getByRole('link', { name: 'Texnika' }).first().click();
  await page.waitForLoadState('networkidle');
  await wait(page, 800);
});

const dialog = page.getByRole('dialog');
await step('F1 open', async () => {
  const add = page.getByRole('button', { name: /^(\+ )?Özügedən əlavə et$/ }).first();
  await add.click();
  await dialog.waitFor({ timeout: 8000 });
  show('F1 title', await dialog.getByRole('heading').first().textContent());
  show('F1 card', await box(dialog));
  show('F1 focus', await page.evaluate(() => document.activeElement?.textContent?.trim().slice(0, 30) ?? ''));
  show('F1 type', await dialog.getByRole('combobox', { name: /^Növ/ }).inputValue());
  show('F1 year / life', [
    await dialog.getByRole('textbox', { name: /^Alış ili/ }).inputValue(),
    await dialog.getByRole('textbox', { name: /^Faydalı ömür/ }).inputValue(),
  ]);
  const save = dialog.getByRole('button', { name: 'Əlavə et' });
  show('F1 save', [await save.getAttribute('aria-disabled'), await save.evaluate((e) => getComputedStyle(e).backgroundColor)]);
  await page.keyboard.press('Escape');
  await page.mouse.click(5, 5);
  show('F1 open after Escape / outside', await dialog.isVisible());
});
await step('F1 implement', async () => {
  await dialog.getByRole('radio', { name: /^Aqreqat/ }).click();
  show('F1 implement title', await dialog.getByRole('heading').first().textContent());
  show('F1 implement card', await box(dialog));
  show('F1 implement type', await dialog.getByRole('combobox', { name: /^Növ/ }).inputValue());
  await dialog.getByRole('radio', { name: /^Özügedən/ }).click();
});
const name = `TX4 Canlı ${new Date().toISOString().slice(11, 19)}`;
if (writes) {
  await step('F2 create', async () => {
    await dialog.getByRole('textbox', { name: /^Ad/ }).fill(name);
    await dialog.getByRole('textbox', { name: /^Alış qiyməti/ }).fill('450');
    await dialog.getByRole('textbox', { name: /^Cari sayğac/ }).fill('12');
    await dialog.getByRole('button', { name: 'Əlavə et' }).dblclick();
    await dialog.waitFor({ state: 'hidden', timeout: 10000 });
    await wait(page, 1200);
    flush('F2');
    show('F2 row', await page.getByRole('button', { name: new RegExp(`^${name}`) }).count());
  });
  await step('E1 edit', async () => {
    await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
    await page.getByRole('region', { name }).getByRole('button', { name: 'Redaktə' }).click();
    await dialog.waitFor({ timeout: 8000 });
    show('E1 title', await dialog.getByRole('heading').first().textContent());
    show('E1 card', await box(dialog));
    await dialog.getByRole('button', { name: 'Yadda saxla' }).click();
    await wait(page, 800);
    show('E1 no change closes', !(await dialog.isVisible()));
    await page.getByRole('region', { name }).getByRole('button', { name: 'Redaktə' }).click();
    await dialog.getByRole('textbox', { name: /^Növbəti baxım/ }).fill('250');
    await dialog.getByRole('button', { name: 'Yadda saxla' }).dblclick();
    await dialog.waitFor({ state: 'hidden', timeout: 10000 });
    await wait(page, 1000);
    flush('E1');
  });
} else {
  await step('close', () => dialog.getByRole('button', { name: 'İmtina' }).click());
}
flush('end');
await browser.close();
