// TXF (gate TX round 1 G-1, G-2, G-4, G-7): the builder's live re-run of the changed controls, 1280 then 390 in ONE
// session per user (viewport resize, in-app navigation only: a reload ends a real-backend session, BR-02). No write:
// every dialog is closed with «İmtina».
//   mock: sezon@ on «Böyük Bağ» (term parsel) and «Sezon Bağı» (Kvartal): fuel footer, issue labels / placeholder /
//         picker order; sahib@ on Quba: the return dialog layout, the expense drawer's «+ Yeni texnika əlavə et…».
//   real: sahib@ (ONE login): footer, issue labels / picker order, the return dialog layout.
// Usage: node scripts/parity/tx/txf-app.mjs mock|real > scripts/parity/tx/out/txf-app-<mode>.txt
import { chromium } from '@playwright/test';

const mode = process.argv[2] ?? 'mock';
const APP = mode === 'real' ? 'http://localhost:5180' : 'http://localhost:5173';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const step = async (tag, fn, p) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    if (p) await closeDialogs(p);
  }
};
const DIALOG = '[role="dialog"]';
async function closeDialogs(p) {
  for (let i = 0; i < 3; i += 1) {
    const cancel = p.locator(DIALOG).last().getByRole('button', { name: /^(İmtina|Bağla)$/ });
    if (!(await cancel.count())) return;
    await cancel.first().click({ timeout: 3000 }).catch(() => {});
    await wait(p, 400);
  }
}
const rect = (l) => l.evaluate((e) => { const b = e.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`; });

async function open(browser, email) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await context.newPage();
  const log = { writes: [], bad: [], errors: [] };
  p.on('console', (m) => {
    if (m.type() === 'error' || /contract|zod/i.test(m.text())) log.errors.push(m.text().split('\n')[0].slice(0, 200));
  });
  p.on('response', (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    const m = r.request().method();
    if (r.status() >= 400) log.bad.push(`${r.status()} ${m} ${u.pathname}`);
    if (m !== 'GET' && !u.pathname.endsWith('/preview')) log.writes.push(`${r.status()} ${m} ${u.pathname}`);
  });
  await p.goto(`${APP}/login`);
  await p.getByLabel('E-poçt').fill(email);
  await p.getByLabel('Parol').fill('demo1234');
  await p.getByRole('button', { name: 'Daxil ol' }).click();
  await p.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await p.waitForLoadState('networkidle');
  return { context, p, log };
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
  await p.locator('button[aria-label^="Bağ seçimi"]:visible').first().click();
  await wait(p, 400);
  await p.getByRole('menuitemradio', { name }).first().click({ timeout: 4000 });
  await p.waitForLoadState('networkidle');
  await wait(p, 900);
}
async function fuelTab(p) {
  await nav(p, 'Texnika');
  await p.getByRole('tab', { name: 'Yanacaq' }).first().click();
  await p.waitForLoadState('networkidle');
  await wait(p, 1200);
}
async function issue(p, tag) {
  show(`${tag} footer`, (await p.locator('main p', { hasText: /seçilibsə ora/ }).first().textContent().catch(() => '-'))?.match(/\([^)]*seçilibsə ora\)/)?.[0] ?? '-');
  const button = p.locator('main').getByRole('button', { name: 'Verilmə', exact: true });
  if (!(await button.count())) return show(`${tag} issue`, 'no button');
  await button.click();
  const d = p.locator(DIALOG).last();
  await d.waitFor({ timeout: 8000 });
  await wait(p, 1200);
  show(`${tag} issue card`, await rect(d));
  show(`${tag} issue labels`, await d.locator('label').allTextContents());
  const kv = d.getByPlaceholder(/axtar…/).first();
  show(`${tag} picker placeholder`, await kv.getAttribute('placeholder').catch(() => '-'));
  await kv.click();
  await wait(p, 600);
  const options = await d.getByRole('listbox').getByRole('option').allTextContents();
  show(`${tag} picker count`, options.length);
  show(`${tag} picker first 6`, options.slice(0, 6));
  const nums = options.map((o) => Number(/(\d+)-/.exec(o)?.[1]));
  const sorted = [...options].sort((a, b) => a.localeCompare(b, 'az', { numeric: true }));
  show(`${tag} picker order = numeric sort`, JSON.stringify(options) === JSON.stringify(sorted));
  show(`${tag} picker numbers (first 12)`, nums.slice(0, 12));
  await p.keyboard.press('Escape');
  const link = d.getByLabel(/^İş qeydinə bağla/);
  if (await link.count()) {
    const values = await link.locator('option').evaluateAll((l) => l.map((o) => o.value).filter(Boolean));
    if (values[0]) {
      await link.selectOption(values[0]);
      await wait(p, 400);
      show(`${tag} work-link box`, await d.locator('p', { hasText: /iş qeydindən avtomatik/ }).first().textContent().catch(() => '-'));
    }
  } else show(`${tag} work-link`, 'no work rows');
  show(`${tag} any «kvartal» text in dialog`, (await d.innerText()).split('\n').filter((l) => /kvartal/i.test(l)));
  await closeDialogs(p);
}
async function giveBack(p, tag) {
  const button = p.locator('main').getByRole('button', { name: 'Qayıdış yaz' }).first();
  if (!(await button.count())) return show(`${tag} return`, 'no debt row');
  await button.click();
  const d = p.locator(DIALOG).last();
  await d.waitFor({ timeout: 8000 });
  await wait(p, 800);
  show(`${tag} return card`, await rect(d));
  for (const label of ['Çən', 'Tarix', 'Litr']) {
    const control = d.getByLabel(new RegExp(`^${label}`)).first();
    show(`${tag} return ${label}`, await rect(control));
  }
  show(`${tag} return docW`, await p.evaluate(() => document.documentElement.scrollWidth));
  await closeDialogs(p);
}

const browser = await chromium.launch();
try {
  if (mode === 'mock') {
    const { context, p, log } = await open(browser, 'sezon@shoomla.az');
    for (const width of [1280, 390]) {
      await p.setViewportSize({ width, height: 900 });
      for (const farm of [/Böyük Bağ/, /Sezon Bağı/]) {
        await step(`M ${width} ${farm}`, async () => {
          await farmSwitch(p, farm);
          await fuelTab(p);
          await issue(p, `M ${width} ${farm.source}`);
        }, p);
      }
    }
    show('M sezon writes', log.writes);
    show('M sezon bad', log.bad);
    show('M sezon errors', log.errors);
    await context.close();
    const s = await open(browser, 'sahib@shoomla.az');
    for (const width of [1280, 390]) {
      await s.p.setViewportSize({ width, height: 900 });
      await step(`M ${width} return`, async () => {
        await fuelTab(s.p);
        await giveBack(s.p, `M ${width}`);
      }, s.p);
    }
    await s.p.setViewportSize({ width: 1280, height: 900 });
    await step('M expense drawer machine form', async () => {
      await nav(s.p, 'Texnika');
      await s.p.locator('main button[aria-expanded]').first().click();
      await wait(s.p, 900);
      await s.p.getByRole('button', { name: 'Xərc yaz' }).first().click();
      await wait(s.p, 1500);
      const select = s.p.locator('select', { has: s.p.locator('option', { hasText: 'Yeni texnika əlavə et' }) }).first();
      show('M drawer machine select', await select.locator('option:checked').textContent().catch(() => '-'));
      const add = await select.locator('option', { hasText: 'Yeni texnika əlavə et' }).getAttribute('value');
      await select.selectOption(add);
      const form = s.p.getByRole('dialog', { name: /Yeni özügedən texnika/ });
      await form.waitFor({ timeout: 8000 });
      show('M drawer machine form', `${await form.getByRole('heading').first().textContent()}|${await rect(form)}`);
      await form.getByRole('button', { name: 'İmtina' }).click();
      await wait(s.p, 500);
      show('M drawer machine form closed', !(await form.isVisible()));
    }, s.p);
    show('M sahib writes', s.log.writes);
    show('M sahib bad', s.log.bad);
    show('M sahib errors', s.log.errors);
    await s.context.close();
  } else {
    const { context, p, log } = await open(browser, 'sahib@shoomla.az');
    for (const width of [1280, 390]) {
      await p.setViewportSize({ width, height: 900 });
      await step(`B ${width}`, async () => {
        await fuelTab(p);
        await issue(p, `B ${width}`);
        await giveBack(p, `B ${width}`);
      }, p);
    }
    show('B writes', log.writes);
    show('B bad', log.bad);
    show('B errors', log.errors);
    await context.close();
  }
} finally {
  await browser.close();
}
