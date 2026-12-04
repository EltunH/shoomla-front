// Group TX slice TX7: the builder's own live run of the tank create / edit / delete and the fuel purchase on the app
// (docs/inventory/drafts/tx7-fuel-tank-purchase.md, measured like tx7-fuel-tank-purchase-proto.mjs T1 .. T3, P1 .. P3).
// ONE login (sahib@), in-app navigation only (a reload ends a real-backend session, BR-02). Writes (write=1): one tank
// create «TX7 çən <stamp>», its edit and its delete (an empty tank), then one purchase (1 L × 1 ₼, the first tank, the
// first supplier and person) on the selected orchard; the ids are printed. Usage:
// node scripts/parity/tx/tx7-fuel-tank-purchase-app.mjs [appUrl] [width] [write=1|0] > out/tx7-app-<mock|real>-<width>.txt
import { chromium } from '@playwright/test';

const APP = process.argv[2] ?? 'http://localhost:5173';
const width = Number(process.argv[3] ?? 1280);
const writes = process.argv[4] !== '0';
const stamp = new Date().toISOString().slice(11, 19).replaceAll(':', '');
const NAME = `TX7 çən ${stamp}`;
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
  if (!/^\/v1\/fuel/.test(u.pathname)) return;
  const method = r.request().method();
  if (method === 'GET') {
    if (r.status() >= 400) bad.push(`${r.status()} GET ${u.pathname}`);
    return;
  }
  const body = await r.json().catch(() => null);
  reqs.push(
    `${method} ${u.pathname}${u.search} ${r.status()} sent=${r.request().postData()} id=${body?.data?.id ?? '-'} docNo=${body?.data?.docNo ?? '-'} answer=${JSON.stringify(body?.data ?? body?.error ?? null).slice(0, 160)}`,
  );
});
page.on('console', (m) => {
  if (m.type() === 'error' || /contract|zod/i.test(m.text())) bad.push(m.text().split('\n')[0].slice(0, 200));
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
const toasts = () => page.locator('[data-toast]').allTextContents();
// The search lists' rows (a native select's <option> is an option too).
const listOption = () => dialog.getByRole('listbox').getByRole('option');
const dialog = page.getByRole('dialog');
const field = (re) => dialog.getByLabel(re).first();
const main = (label) => dialog.getByRole('button', { name: label, exact: true });
const mainState = async (label) => {
  await wait(page, 250);
  const b = main(label);
  return `${label}|disabled=${await b.isDisabled()}|${await style(b, ['backgroundColor', 'cursor'])}`;
};
const look = async (tag, tileClass) => {
  show(`${tag} overlay`, await style(page.locator('.fixed.inset-0').last(), ['backgroundColor', 'zIndex', 'padding']));
  show(`${tag} card`, `${await box(dialog)}|${await style(dialog, ['borderRadius', 'maxWidth'])}`);
  const tile = dialog.locator('span').filter({ has: page.locator(`svg.${tileClass}`) }).first();
  show(`${tag} tile`, `${await box(tile)}|${await style(tile, ['backgroundColor', 'borderRadius'])}|${await style(tile.locator('svg'), ['color'])}`);
  const title = dialog.getByRole('heading').first();
  show(`${tag} title`, `${await title.textContent()}|${await style(title, ['fontSize', 'fontWeight'])}`);
  show(`${tag} labels`, await dialog.locator('label').allTextContents());
  show(`${tag} controls`, await dialog.locator('input, select').evaluateAll((list) => list.map((e) => `${e.tagName}:${e.type}=${e.value}|ph=${e.placeholder ?? ''}`)));
  show(`${tag} focus`, await page.evaluate(() => `${document.activeElement?.tagName}|${document.activeElement?.getAttribute('placeholder') ?? ''}`));
  const walk = [];
  for (let i = 0; i < 11; i += 1) {
    await page.keyboard.press('Tab');
    walk.push(await page.evaluate(() => `${document.activeElement?.tagName}|${document.activeElement?.getAttribute('placeholder') ?? document.activeElement?.textContent?.trim().slice(0, 18) ?? ''}|${document.activeElement?.closest('[role=dialog]') ? 'in' : 'OUT'}`));
  }
  show(`${tag} Tab walk`, walk);
  await page.keyboard.press('Escape');
  await page.mouse.click(3, 3);
  show(`${tag} open after Escape / outside`, await dialog.isVisible());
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
  await wait(page, 800);
  show('tanks', await page.locator('article h3').allTextContents());
});

await step('T1 create look', async () => {
  await page.getByRole('button', { name: 'Çən', exact: true }).click();
  await dialog.waitFor({ timeout: 8000 });
  await look('T1', 'lucide-fuel');
  const name = field(/^Ad/);
  for (const [n, c, m] of [[' A ', '', ''], ['AB', '', ''], ['AB', '0', ''], ['AB', '-5', ''], ['AB', '1.5', '-3'], ['AB', '100', '500']]) {
    await name.fill(n);
    await field(/^Tutum/).fill(c);
    await field(/^Minimum/).fill(m);
    show(`T1 name «${n}» cap «${c}» min «${m}»`, `${await mainState('Yarat')}|msgs=${JSON.stringify(await dialog.locator('[role=alert], p.text-danger, [id$=-error]').allTextContents())}`);
  }
  const note = dialog.getByText(/^Çən aktiv bağa yazılır/);
  show('T1 note', `${await box(note)}|${await style(note, ['fontSize', 'color'])}`);
  for (const label of ['İmtina', 'Yarat']) show(`T1 ${label}`, `${await box(main(label))}|${await style(main(label), ['backgroundColor', 'borderRadius', 'fontSize', 'fontWeight'])}`);
  if (!writes) await main('İmtina').click();
});

if (writes) {
  await step('T1 save', async () => {
    await field(/^Ad/).fill(NAME);
    await field(/^Tutum/).fill('100');
    await field(/^Minimum/).fill('10');
    await main('Yarat').dblclick();
    await dialog.waitFor({ state: 'hidden', timeout: 10000 });
    await wait(page, 1200);
    flush('T1');
    show('T1 toasts', await toasts());
    show('T1 card', await page.locator('article').filter({ hasText: NAME }).first().innerText().then((s) => s.replaceAll('\n', ' | ')));
  });
  await step('T2 edit', async () => {
    const card = page.locator('article').filter({ hasText: NAME }).first();
    await card.getByRole('button', { name: 'Redaktə et' }).click();
    await dialog.waitFor({ timeout: 8000 });
    show('T2 title', await dialog.getByRole('heading').first().textContent());
    show('T2 card', `${await box(dialog)}|${await style(dialog, ['maxWidth'])}`);
    show('T2 prefill', await dialog.locator('input').evaluateAll((list) => list.map((e) => e.value)));
    show('T2 note', await dialog.getByText(/^Qeydlər çənə ada görə yox/).count());
    await main('Yadda saxla').click();
    await wait(page, 600);
    show('T2 no change: open / requests', `${await dialog.isVisible()}|${reqs.length}`);
    await card.getByRole('button', { name: 'Redaktə et' }).click();
    await dialog.waitFor({ timeout: 8000 });
    await field(/^Ad/).fill(`${NAME} 2`);
    await field(/^Tutum/).fill('');
    await main('Yadda saxla').dblclick();
    await dialog.waitFor({ state: 'hidden', timeout: 10000 });
    await wait(page, 1200);
    flush('T2');
    show('T2 toasts', await toasts());
  });
  await step('T3 delete', async () => {
    const card = page.locator('article').filter({ hasText: `${NAME} 2` }).first();
    await card.getByRole('button', { name: 'Sil' }).click();
    await dialog.waitFor({ timeout: 8000 });
    show('T3 card', `${await box(dialog)}|${await style(dialog, ['maxWidth'])}`);
    show('T3 title', await dialog.getByRole('heading').first().textContent());
    const tile = dialog.locator('span').filter({ has: page.locator('svg.lucide-trash-2') }).first();
    show('T3 tile', `${await style(tile, ['backgroundColor'])}|${await style(tile.locator('svg'), ['color'])}`);
    show('T3 focus', await page.evaluate(() => document.activeElement?.getAttribute('placeholder') ?? ''));
    await page.keyboard.press('Escape');
    await page.mouse.click(3, 3);
    show('T3 open after Escape / outside', await dialog.isVisible());
    await dialog.getByRole('textbox').fill('ab');
    show('T3 reason ab', await mainState('Sil'));
    await dialog.getByRole('textbox').fill('TX7 canlı yoxlama');
    show('T3 reason ok', await mainState('Sil'));
    await main('Sil').dblclick();
    await dialog.waitFor({ state: 'hidden', timeout: 10000 });
    await wait(page, 1200);
    flush('T3');
    show('T3 toasts', await toasts());
    show('T3 tanks', await page.locator('article h3').allTextContents());
  });
  await step('T4 refused delete', async () => {
    const x = page.locator('article').first().getByRole('button', { name: 'Sil' });
    await x.click();
    await wait(page, 800);
    show('T4 dialog / requests', `${await dialog.isVisible()}|${reqs.length}`);
    show('T4 toasts', (await toasts()).slice(-1));
  });
}

await step('P1 purchase look', async () => {
  await page.getByRole('button', { name: 'Alış (mədaxil)' }).click();
  await dialog.waitFor({ timeout: 8000 });
  await wait(page, 1000);
  await look('P1', 'lucide-plus');
  show('P1 tank options', await field(/^Çən/).locator('option').allTextContents());
  show('P1 total', await dialog.getByText('CƏM').locator('..').innerText().catch(() => '-'));
  show('P1 kassa', await dialog.getByText(/kassası · qalıq/).textContent().catch(() => '-'));
  show('P1 note', await dialog.getByText(/^Pul tərəfi avtomatik/).count());
  show('P1 save', await mainState('Mədaxil et'));
});
await step('P2 rules', async () => {
  const fill = async (l, p) => {
    await field(/^Litr/).fill(l);
    await field(/^Qiymət/).fill(p);
    await wait(page, 700);
  };
  await field(/^Təchizatçı/).click();
  const supplier = listOption().first();
  show('P2 supplier first', await supplier.textContent());
  await supplier.click();
  await field(/^Tapşırıq verən/).click();
  show('P2 persons', await listOption().allTextContents());
  await page.keyboard.press('Escape');
  show('P2 list closed / dialog open', `${await dialog.getByRole('listbox').count()}|${await dialog.isVisible()}`);
  await field(/^Tapşırıq verən/).click();
  await listOption().first().click();
  show('P2 payer', await field(/^Ödəyən/).inputValue().catch(() => '-'));
  for (const [l, p] of [['0', '1.2'], ['0.5', '0'], ['0.5', '1.2'], ['100000', '2']]) {
    await fill(l, p);
    show(`P2 L ${l} × ${p}`, `${await mainState('Mədaxil et')}|total=${await dialog.getByText('CƏM').locator('..').innerText().catch(() => '-')}|over=${await dialog.getByText(/BLOKLANIB/).count()}`);
  }
  await field(/^Ödəniş/).selectOption({ label: 'Nisyə (veriləcək)' });
  show('P2 Nisyə payer fields', await dialog.getByLabel(/^Ödəyən/).count());
  await field(/^Ödəniş/).selectOption({ label: 'Nağd' });
  await fill('1', '1');
});
if (writes) {
  await step('P3 save', async () => {
    show('P3 before', await mainState('Mədaxil et'));
    await main('Mədaxil et').dblclick();
    await wait(page, 2500);
    show('P3 dialog open', await dialog.isVisible());
    flush('P3');
    show('P3 toasts', await toasts());
    show('P3 rows', (await page.getByTitle('Detala bax').allTextContents()).slice(0, 2));
    show('P3 tanks', await page.locator('article').allInnerTexts().then((list) => list.map((s) => s.replaceAll('\n', ' | ').slice(0, 160))));
  });
} else {
  await step('close', () => main('İmtina').click());
}
flush('end');
await browser.close();
