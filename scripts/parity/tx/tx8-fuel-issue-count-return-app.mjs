// Group TX slice TX8: the builder's own live run of the fuel issue, the tank count and the return on the app
// (docs/inventory/drafts/tx8-fuel-issue-count-return.md, measured like tx8-fuel-issue-count-return-proto.mjs I1 .. I5, C1, R1).
// ONE login (sahib@), in-app navigation only (a reload ends a real-backend session, BR-02). Writes (write=1): one issue
// (1 L to «TX0 MTZ-82» from «TX0 çən 2026-12-04» when they exist, else the first machine / tank), one count of that tank at
// its served balance (no difference), one return of 0.5 L from the first debt row into that tank; the ids are printed.
// Usage: node scripts/parity/tx/tx8-fuel-issue-count-return-app.mjs [appUrl] [width] [write=1|0] > out/tx8-app-<mock|real>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const writes = process.argv[4] !== '0';
const TANK = 'TX0 çən 2026-12-04';
const MACHINE = 'TX0 MTZ-82';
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
  if (r.status() >= 400 && u.pathname.startsWith('/v1/') && !/^\/v1\/fuel/.test(u.pathname))
    bad.push(`${r.status()} ${r.request().method()} ${u.pathname}${u.search}`);
  if (!/^\/v1\/fuel/.test(u.pathname)) return;
  const method = r.request().method();
  if (method === 'GET') {
    if (r.status() >= 400) bad.push(`${r.status()} GET ${u.pathname}`);
    return;
  }
  const body = await r.json().catch(() => null);
  reqs.push(
    `${method} ${u.pathname} ${r.status()} sent=${r.request().postData()} id=${body?.data?.id ?? '-'} docNo=${body?.data?.docNo ?? '-'} answer=${JSON.stringify(body?.data ?? body?.error ?? null).slice(0, 200)}`,
  );
});
page.on('console', (m) => {
  if (m.type() === 'error' || /contract|zod/i.test(m.text())) bad.push(m.text().split('\n')[0].slice(0, 200));
});
const flush = (tag) => {
  show(`${tag} requests`, reqs.splice(0));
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
const toasts = () => page.locator('[data-toast]').allTextContents();
const dialog = page.getByRole('dialog');
const listOption = () => dialog.getByRole('listbox').getByRole('option');
const field = (re) => dialog.getByLabel(re).first();
const main = (label) => dialog.getByRole('button', { name: label, exact: true });
const mainState = async (label) => {
  await wait(page, 350);
  return `${label}|disabled=${await main(label).isDisabled()}`;
};
const pickLabel = async (re, wanted) => {
  const options = await field(re).locator('option').allTextContents();
  const hit = options.find((text) => text.startsWith(wanted));
  if (hit) await field(re).selectOption({ label: hit });
  return hit ?? `(no «${wanted}», kept ${await field(re).inputValue()})`;
};
const look = async (tag, tileClass) => {
  show(`${tag} card`, `${await box(dialog)}|${await style(dialog, ['borderRadius', 'maxWidth'])}`);
  if (tileClass) {
    const tile = dialog.locator('span').filter({ has: page.locator(`svg.${tileClass}`) }).first();
    show(`${tag} tile`, `${await box(tile)}|${await style(tile, ['backgroundColor'])}|${await style(tile.locator('svg'), ['color'])}`);
  }
  const title = dialog.getByRole('heading').first();
  show(`${tag} title`, `${await title.textContent()}|${await style(title, ['fontSize', 'fontWeight'])}`);
  show(`${tag} labels`, await dialog.locator('label').allTextContents());
  show(`${tag} controls`, await dialog.locator('input, select').evaluateAll((list) => list.map((e) => `${e.tagName}:${e.type}=${e.value}|ph=${e.placeholder ?? ''}`)));
  show(`${tag} focus`, await page.evaluate(() => `${document.activeElement?.tagName}|${document.activeElement?.textContent?.trim().slice(0, 18) ?? ''}`));
  const walk = [];
  for (let i = 0; i < 10; i += 1) {
    await page.keyboard.press('Tab');
    walk.push(await page.evaluate(() => `${document.activeElement?.tagName}|${document.activeElement?.getAttribute('placeholder') ?? document.activeElement?.textContent?.trim().slice(0, 16) ?? ''}|${document.activeElement?.closest('[role=dialog]') ? 'in' : 'OUT'}`));
  }
  show(`${tag} Tab walk`, walk);
  await page.keyboard.press('Escape');
  await page.mouse.click(3, 3);
  show(`${tag} open after Escape / outside`, await dialog.isVisible());
};
const close = async () => {
  if (await dialog.isVisible()) await main('İmtina').click();
  await dialog.waitFor({ state: 'hidden', timeout: 5000 });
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
  await page.getByRole('tab', { name: 'Yanacaq' }).click();
  await page.waitForLoadState('networkidle');
  await wait(page, 1000);
  show('tanks', await page.locator('article h3').allTextContents());
  show('journal kvartal rows', (await page.getByTitle('Detala bax').allTextContents()).filter((s) => /bağı ·|kvartal/.test(s)).slice(0, 3));
});

await step('I1 issue look', async () => {
  await page.getByRole('button', { name: 'Verilmə', exact: true }).click();
  await dialog.waitFor({ timeout: 8000 });
  await wait(page, 1200);
  show('I1 chips', await dialog.getByRole('radio').evaluateAll((list) => list.map((e) => `${e.textContent}|${e.getAttribute('aria-checked')}|${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`)));
  show('I1 left', await dialog.getByText(/^qalıq: /).first().textContent().catch(() => '-'));
  show('I1 tanks', await field(/^Çən/).locator('option').allTextContents());
  show('I1 machines', await field(/^Texnika/).locator('option').allTextContents());
  show('I1 link options', (await dialog.getByLabel(/^İş qeydinə bağla/).locator('option').allTextContents().catch(() => [])).slice(0, 4));
  show('I1 note', `${await box(dialog.getByText(/^Verilmə PUL hərəkəti deyil/))}`);
  await look('I1', 'lucide-fuel');
});
await step('I3 rules', async () => {
  for (const l of ['0', '-1', '0.5', '999999']) {
    await field(/^Litr/).fill(l);
    show(`I3 L ${l}`, `${await mainState('Verilməni yaz')}|over=${await dialog.getByText(/^Çəndə bu qədər yanacaq yoxdur/).count()}`);
  }
  await field(/^Litr/).fill('1');
  await field(/^Tarix/).fill('2099-01-01');
  show('I3 date 2099', await mainState('Verilməni yaz'));
  await field(/^Tarix/).fill('');
  show('I3 date empty', await mainState('Verilməni yaz'));
  await field(/^Tarix/).fill(new Date().toISOString().slice(0, 10));
});
await step('I2 link', async () => {
  const link = dialog.getByLabel(/^İş qeydinə bağla/);
  if ((await link.count()) === 0) return show('I2 link', 'not shown (no entries read)');
  await link.selectOption({ index: 1 });
  await wait(page, 400);
  show('I2 box', await dialog.getByText(/^Kvartal: /).textContent().catch(() => '-'));
  show('I2 kvartal picker', await dialog.getByLabel(/^Kvartal —/).count());
  await field(/^Texnika/).selectOption({ index: 1 }).catch(() => undefined);
  show('I2 after machine change box', await dialog.getByText(/^Kvartal: /).count());
});
await step('I2 kvartal search', async () => {
  const kvartal = field(/^Kvartal —/);
  await kvartal.click();
  show('I2 kvartal options', (await listOption().allTextContents()).slice(0, 4));
  await kvartal.fill('zzz');
  await wait(page, 300);
  show('I2 zzz', await dialog.getByText('Tapılmadı.').count());
  await page.keyboard.press('Escape');
  show('I2 Escape list / dialog', `${await dialog.getByRole('listbox').count()}|${await dialog.isVisible()}`);
  await kvartal.fill('');
});
await step('I4 object / person', async () => {
  await dialog.getByRole('radio', { name: 'Digər obyekt' }).click();
  for (const o of ['A', ' AB ']) {
    await field(/^Obyekt/).fill(o);
    show(`I4 object «${o}»`, await mainState('Verilməni yaz'));
  }
  await dialog.getByRole('radio', { name: 'Kənar şəxs' }).click();
  show('I4 person kvartal picker', await dialog.getByLabel(/^Kvartal —/).count());
  await field(/^Kənar şəxs/).click();
  show('I4 person options', (await listOption().allTextContents()).slice(0, 5));
  await field(/^Kənar şəxs/).fill('Qonşu TX8');
  await wait(page, 300);
  show('I4 quick add row', await dialog.getByRole('button', { name: /yeni müştəri kimi/ }).allTextContents());
  await page.keyboard.press('Escape');
  await dialog.getByRole('radio', { name: 'Texnika' }).click();
});
if (writes) {
  await step('I5 save', async () => {
    show('I5 tank', await pickLabel(/^Çən/, TANK));
    show('I5 machine', await pickLabel(/^Texnika/, MACHINE));
    await dialog.getByLabel(/^İş qeydinə bağla/).selectOption({ index: 0 }).catch(() => undefined);
    await field(/^Litr/).fill('1');
    show('I5 before', await mainState('Verilməni yaz'));
    await main('Verilməni yaz').dblclick();
    await wait(page, 2500);
    show('I5 dialog open', await dialog.isVisible());
    flush('I5');
    show('I5 toasts', await toasts());
    if (await dialog.isVisible()) await close();
  });
} else await step('I close', close);

await step('C1 count look', async () => {
  await page.getByRole('button', { name: 'Sayım', exact: true }).click();
  await dialog.waitFor({ timeout: 8000 });
  await look('C1', 'lucide-clipboard-check');
  show('C1 tank', await pickLabel(/^Çən/, TANK));
  const expected = (await dialog.getByText('Gözlənilən').locator('..').innerText()).split('\n').at(-1) ?? '';
  show('C1 expected', expected);
  for (const f of ['', '-1', '0']) {
    await field(/^Faktiki qalıq/).fill(f);
    show(`C1 fact «${f}»`, `${await mainState('Sayımı yaz')}|msg=${await dialog.getByText('Mənfi ola bilməz.').count()}|diff=${await dialog.getByText('Fərq').locator('..').innerText().catch(() => 'none')}`);
  }
  for (const r of ['ab', 'abc']) {
    await field(/^Səbəb/).fill(r);
    show(`C1 fact 0 reason «${r}»`, await mainState('Sayımı yaz'));
  }
  await field(/^Səbəb/).fill('');
  const plain = expected.replace(/\s|L/g, '').replace(',', '.');
  await field(/^Faktiki qalıq/).fill(plain);
  show(`C1 fact = expected «${plain}»`, `${await mainState('Sayımı yaz')}|diff=${await dialog.getByText('Fərq').locator('..').innerText().catch(() => 'none')}`);
  if (writes) {
    await main('Sayımı yaz').dblclick();
    await wait(page, 2500);
    show('C1 dialog open', await dialog.isVisible());
    flush('C1');
    show('C1 toasts', await toasts());
    if (await dialog.isVisible()) await close();
  } else await close();
});

await step('R1 return', async () => {
  const button = page.getByRole('button', { name: 'Qayıdış yaz' }).first();
  if ((await button.count()) === 0) return show('R1', 'no debt row');
  await button.click();
  await dialog.waitFor({ timeout: 8000 });
  await look('R1', '');
  show('R1 owed', await dialog.getByText(/^kənarda: /).textContent().catch(() => '-'));
  const max = await field(/^Litr/).inputValue();
  for (const l of ['0', '0.5', max, String(Number(max) + 0.01), '']) {
    await field(/^Litr/).fill(l);
    show(`R1 L «${l}»`, await mainState('Qayıdışı yaz'));
  }
  if (writes) {
    show('R1 tank', await pickLabel(/^Çən/, TANK));
    await field(/^Litr/).fill('0.5');
    await main('Qayıdışı yaz').dblclick();
    await wait(page, 2500);
    show('R1 dialog open', await dialog.isVisible());
    flush('R1');
    show('R1 toasts', await toasts());
    if (await dialog.isVisible()) await close();
  } else await close();
});
await step('after', async () => {
  await wait(page, 1000);
  show('journal top', (await page.getByTitle('Detala bax').allTextContents()).slice(0, 4));
  show('tanks after', await page.locator('article').allInnerTexts().then((list) => list.map((s) => s.replaceAll('\n', ' | ').slice(0, 120))));
});
flush('end');
await browser.close();
