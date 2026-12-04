// Group TX slice TX5: the builder's own live run of the service modal and the delete confirm on the app
// (docs/inventory/drafts/tx5-machinery-service-delete.md, measured like tx5-machinery-service-delete-proto.mjs S1-S3, D1).
// ONE login (sahib@), in-app navigation only (a reload ends a real-backend session, BR-02). Writes (write=1): one service
// and one delete, both on the machine named by the 4th argument (real backend: the TX4 machine «TX4 Canlı …» only); the
// ids are printed. Usage:
// node scripts/parity/tx/tx5-machinery-service-delete-app.mjs [appUrl] [width] [write=1|0] [name regex] > out/tx5-app-<mock|real>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const writes = process.argv[4] !== '0';
const target = new RegExp(process.argv[5] ?? '^Belarus MTZ-82');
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
  if (!/^\/v1\/machines/.test(u.pathname)) return;
  const method = r.request().method();
  if (method === 'GET') {
    if (r.status() >= 400) bad.push(`${r.status()} GET ${u.pathname}`);
    return;
  }
  const body = await r.json().catch(() => null);
  reqs.push(
    `${method} ${u.pathname}${u.search} ${r.status()} sent=${r.request().postData()} id=${body?.data?.id ?? '-'} error=${JSON.stringify(body?.error ?? null)}`,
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
const style = (locator, keys) =>
  locator.evaluate((e, k) => {
    const s = getComputedStyle(e);
    return k.map((key) => `${key} ${s[key]}`).join('; ');
  }, keys);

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

const rows = page.getByRole('button', { name: target });
let name = '';
await step('card', async () => {
  show('rows matching', await rows.count());
  if ((await rows.count()) !== 1) throw new Error('not exactly one machine matches; stopping the writes');
  await rows.first().click();
  const region = page.getByRole('region').filter({ has: page.getByRole('tab', { name: 'Baxım' }) });
  await region.first().waitFor({ timeout: 8000 });
  name = (await region.first().getAttribute('aria-label')) ?? '';
  show('card', name);
});
const card = () => page.getByRole('region', { name, exact: true });
const dialog = page.getByRole('dialog');

await step('S1 open', async () => {
  await card().getByRole('button', { name: 'Baxım yaz' }).click();
  await dialog.waitFor({ timeout: 8000 });
  show('S1 overlay', await style(page.locator('.fixed.inset-0.z-60').last(), ['backgroundColor', 'zIndex', 'padding']));
  show('S1 card', `${await box(dialog)}|${await style(dialog, ['borderRadius', 'maxWidth'])}`);
  const tile = dialog.locator('span').filter({ has: page.locator('svg.lucide-wrench') }).first();
  show('S1 tile', `${await box(tile)}|${await style(tile, ['backgroundColor', 'borderRadius'])}|${await style(tile.locator('svg'), ['color'])}`);
  const title = dialog.getByRole('heading').first();
  show('S1 title', `${await title.textContent()}|${await style(title, ['fontSize', 'fontWeight', 'color'])}`);
  show('S1 labels', await dialog.locator('label').allTextContents());
  show('S1 controls', await dialog.locator('input').evaluateAll((list) => list.map((e) => `${e.type}=${e.value}|ph=${e.placeholder}|max=${e.max}`)));
  const note = dialog.getByText(/^Baxımın PULU/);
  show('S1 note', `${await box(note)}|${await style(note, ['fontSize', 'color'])}`);
  for (const label of ['İmtina', 'Baxımı yaz']) {
    const b = dialog.getByRole('button', { name: label });
    show(`S1 ${label}`, `${await box(b)}|${await style(b, ['fontSize', 'fontWeight', 'backgroundColor', 'borderRadius', 'cursor'])}|aria-disabled=${await b.getAttribute('aria-disabled')}`);
  }
  show('S1 focus', await page.evaluate(() => `${document.activeElement?.tagName}|${document.activeElement?.getAttribute('type')}`));
  const walk = [];
  for (let i = 0; i < 7; i += 1) {
    await page.keyboard.press('Tab');
    walk.push(await page.evaluate(() => `${document.activeElement?.tagName}|${document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim().slice(0, 20) ?? ''}|${document.activeElement?.closest('[role=dialog]') ? 'in' : 'OUT'}`));
  }
  show('S1 Tab walk', walk);
  await page.keyboard.press('Escape');
  await page.mouse.click(5, 5);
  show('S1 open after Escape / outside', await dialog.isVisible());
});

const input = (re) => dialog.getByRole('textbox', { name: re });
const state = async (tag) => {
  // The button's colour has a transition: read it after it settles.
  await wait(page, 300);
  const alert = dialog.getByRole('alert');
  const save = dialog.getByRole('button', { name: 'Baxımı yaz' });
  show(tag, {
    t: (await alert.count()) ? await alert.allTextContents() : [],
    box: (await alert.count()) ? `${await box(alert.first())}|${await style(alert.first(), ['fontSize', 'fontWeight', 'color', 'backgroundColor'])}` : '-',
    main: `${await save.getAttribute('aria-disabled')}|${await style(save, ['backgroundColor', 'cursor'])}`,
  });
};
await step('S2 rules', async () => {
  const counter = await input(/^Sayğac/).inputValue();
  await input(/^Nə edildi/).fill('ab');
  await state('S2 note ab');
  await input(/^Nə edildi/).fill(' abc ');
  await state('S2 note « abc »');
  await input(/^Sayğac/).fill('');
  await state('S2 counter empty');
  await input(/^Sayğac/).fill('0');
  await state('S2 counter 0');
  await input(/^Sayğac/).fill(counter);
  await input(/^Növbəti baxım/).fill(counter);
  await state('S2 next = counter');
  await dialog.getByLabel(/^Tarix/).fill('2099-01-01');
  await state('S2 date 2099-01-01');
  show('S2 date message', await dialog.getByText('Tarix bu gündən sonra ola bilməz.').count());
  await dialog.getByLabel(/^Tarix/).fill(new Date().toISOString().slice(0, 10));
  await input(/^Növbəti baxım/).fill('');
  await state('S2 next empty');
});

if (writes && name) {
  await step('S4 save', async () => {
    const counter = Number((await input(/^Sayğac/).inputValue()).replace(',', '.'));
    await input(/^Nə edildi/).fill('TX5 canlı baxım');
    await input(/^Növbəti baxım/).fill(String(Math.round(counter + 250)));
    await dialog.getByRole('button', { name: 'Baxımı yaz' }).dblclick();
    await dialog.waitFor({ state: 'hidden', timeout: 10000 });
    await wait(page, 1200);
    flush('S4');
    show('S4 focus back', await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ''));
    show('S4 kpi', await card().locator('[data-kpi-label]').evaluateAll((list) => list.map((e) => e.parentElement?.textContent ?? '')));
    await card().getByRole('tab', { name: 'Baxım' }).click();
    await wait(page, 1000);
    show('S4 service rows', (await card().getByRole('row').allTextContents()).slice(0, 3));
  });
  await step('D1 open', async () => {
    await card().getByRole('button', { name: 'Texnikanı sil' }).click();
    await dialog.waitFor({ timeout: 8000 });
    show('D1 card', `${await box(dialog)}|${await style(dialog, ['borderRadius', 'maxWidth'])}`);
    show('D1 title', `${await dialog.getByRole('heading').first().textContent()}|${await style(dialog.getByRole('heading').first(), ['fontSize', 'fontWeight'])}`);
    const text = dialog.getByText(/reyestrdən silinəcək/);
    show('D1 text', `${await text.textContent()}|${await box(text)}|${await style(text, ['fontSize', 'color'])}`);
    for (const label of ['İmtina', 'Sil']) {
      const b = dialog.getByRole('button', { name: label, exact: true });
      show(`D1 ${label}`, `${await box(b)}|${await style(b, ['backgroundColor', 'color'])}|disabled=${await b.isDisabled()}`);
    }
    show('D1 focus', await page.evaluate(() => `${document.activeElement?.tagName}|${document.activeElement?.getAttribute('placeholder')}`));
    await page.keyboard.press('Escape');
    await page.mouse.click(5, 5);
    show('D1 open after Escape / outside', await dialog.isVisible());
    const reason = dialog.getByRole('textbox', { name: /^Silmə səbəbi/ });
    await reason.fill(' ab ');
    show('D1 Sil with « ab »', await dialog.getByRole('button', { name: 'Sil', exact: true }).isDisabled());
    await reason.fill('TX5 canlı yoxlama');
    show('D1 Sil with a reason', await dialog.getByRole('button', { name: 'Sil', exact: true }).isDisabled());
  });
  await step('D2 delete', async () => {
    await dialog.getByRole('button', { name: 'Sil', exact: true }).dblclick();
    await dialog.waitFor({ state: 'hidden', timeout: 10000 });
    await wait(page, 1200);
    flush('D2');
    show('D2 row left', await page.getByRole('button', { name: new RegExp(`^${name}`) }).count());
    show('D2 card left', await page.getByRole('region', { name, exact: true }).count());
    show('D2 class chip', await page.getByRole('tab').filter({ hasText: /Özügedən/ }).first().textContent().catch(() => '-'));
  });
} else {
  await step('close', () => dialog.getByRole('button', { name: 'İmtina' }).click());
}
flush('end');
await browser.close();
