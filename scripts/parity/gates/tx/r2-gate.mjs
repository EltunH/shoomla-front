// Gate TX round 2 (checker): live re-check of the round 1 fixes G-1, G-2, G-4, G-7 and their readers.
// Usage (repo root), one at a time, under 4 minutes each:
//   timeout 280 node scripts/parity/gates/tx/r2-gate.mjs term <width>       (sezon@ Sezon Bağı / Böyük Bağ, teskilat@ ALL)
//   timeout 280 node scripts/parity/gates/tx/r2-gate.mjs worklink <width>   (sahib@ Şamaxı «Parsel»: mock tank, work link box)
//   timeout 280 node scripts/parity/gates/tx/r2-gate.mjs return <width>     (sahib@ Quba «Qayıdış yaz» layout)
//   timeout 280 node scripts/parity/gates/tx/r2-gate.mjs regress <width>    (machinery index readers, deep link, drawer add)
//   timeout 280 node scripts/parity/gates/tx/r2-gate.mjs backend            (ONE sahib login on 5180, in-app nav, no write)
// Mock writes (worklink tank, regress machine) live in the page's in-memory MSW store and end with the context.
import { launch } from '../bg5/lock.mjs';

const part = process.argv[2] ?? 'term';
const WIDTH = Number(process.argv[3] ?? 1280);
const MOCK = 'http://localhost:5173';
const show = (tag, v) => console.log(`${tag}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const settle = async (p, ms = 700) => {
  await p.waitForLoadState('networkidle').catch(() => {});
  await wait(p, ms);
};
async function step(tag, fn) {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0].slice(0, 300));
  }
}
const DIALOG = 'div[role="dialog"]';

async function openApp(browser, base, email, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { writes: [], errors: [], bad: [], chunks: [] };
  page.on('console', (m) => {
    if (m.type() === 'error' || /contract|zod/i.test(m.text())) log.errors.push(m.text().split('\n')[0].slice(0, 220));
  });
  page.on('pageerror', (e) => log.errors.push(`pageerror ${String(e).slice(0, 200)}`));
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (/MachineFormDialog|MachineryView/.test(u.pathname)) log.chunks.push(`${r.status()} ${u.pathname.split('/').pop()}`);
    if (!u.pathname.startsWith('/v1/')) return;
    const m = r.request().method();
    if (r.status() >= 400) log.bad.push(`${r.status()} ${m} ${u.pathname}`);
    if (m !== 'GET' && !u.pathname.endsWith('/preview')) log.writes.push(`${r.status()} ${m} ${u.pathname}`);
  });
  await page.goto(`${base}/login`);
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 });
  await settle(page, 900);
  return { context, page, log };
}
async function nav(p, label) {
  let link = p.locator('nav a:visible', { hasText: label }).first();
  if (!(await link.count())) {
    const menu = p.getByRole('button', { name: 'Menyunu aç' });
    if (await menu.count()) await menu.click();
    await wait(p, 400);
    link = p.locator('nav a:visible', { hasText: label }).first();
  }
  if (!(await link.count())) {
    await p.keyboard.press('Escape').catch(() => {});
    return false;
  }
  await link.click({ timeout: 8000 });
  await settle(p, 1200);
  return true;
}
async function farmSwitch(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi"]').first().click();
  await wait(p, 400);
  const item = p.getByRole('menuitemradio', { name }).first();
  if (!(await item.count())) {
    await p.keyboard.press('Escape');
    return 'no such item';
  }
  await item.click({ timeout: 4000 });
  await settle(p, 900);
  return p.locator('button[aria-label^="Bağ seçimi"]').first().getAttribute('aria-label');
}
async function closeDialogs(p) {
  for (let i = 0; i < 4; i++) {
    const d = p.locator(DIALOG);
    if (!(await d.count())) return;
    const cancel = d.last().getByRole('button', { name: /^(İmtina|Bağla|Ləğv et)$/ });
    if (await cancel.count()) await cancel.first().click().catch(() => {});
    else await p.keyboard.press('Escape');
    await wait(p, 400);
  }
}
const dlg = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('div[role="dialog"]')].at(-1);
    if (!d) return null;
    const r = d.getBoundingClientRect();
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      title: d.querySelector('h2')?.innerText ?? null,
      labels: [...d.querySelectorAll('label')].map((l) => l.innerText.trim().replace(/\s+/g, ' ')).filter(Boolean),
      placeholders: [...d.querySelectorAll('input')].filter((i) => i.offsetParent).map((i) => i.placeholder).filter(Boolean),
      kvartalWords: (d.innerText.match(/[^\n]*kvartal[^\n]*/gi) ?? []).slice(0, 6),
    };
  });
const footer = (p) =>
  p.evaluate(() => [...document.querySelectorAll('main p')].map((e) => e.innerText).find((t) => /seçilibsə ora/.test(t)) ?? null);
const mainBtn = (p, name) => p.locator('main').getByRole('button', { name, exact: true }).first();
const fuelTab = async (p) => {
  await p.getByRole('tab', { name: 'Yanacaq' }).first().click();
  await settle(p, 1200);
};
const options = (p) => p.locator('[role="option"]').evaluateAll((l) => l.map((e) => e.innerText.trim()));
const isNumericOrder = (labels) =>
  JSON.stringify(labels) === JSON.stringify(labels.toSorted((a, b) => a.localeCompare(b, 'az', { numeric: true })));
const layout = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('div[role="dialog"]')].at(-1);
    if (!d) return null;
    const card = [...d.querySelectorAll('*')].find((e) => e.querySelector('h2') && e.getBoundingClientRect().width < window.innerWidth) ?? d;
    const r = (e) => {
      const b = e.getBoundingClientRect();
      return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`;
    };
    return {
      card: r(card),
      labels: [...d.querySelectorAll('label')].filter((l) => l.offsetParent).map((l) => `${l.innerText.trim()}|${r(l)}`),
      controls: [...d.querySelectorAll('input, select')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.type}|${r(e)}`),
      docW: document.documentElement.scrollWidth,
    };
  });

async function issueTexts(p, tag) {
  await mainBtn(p, 'Verilmə').click();
  await settle(p, 900);
  show(`${tag} issue machine target`, await dlg(p));
  await p.locator(DIALOG).getByRole('radio', { name: /Digər obyekt/ }).first().click();
  await wait(p, 400);
  show(`${tag} issue object target`, await dlg(p));
  const kv = p.locator(DIALOG).getByPlaceholder(/axtar/).first();
  if (await kv.count()) {
    await kv.click();
    await wait(p, 700);
    const all = await options(p);
    show(`${tag} picker count / numeric order`, { count: all.length, numeric: isNumericOrder(all) });
    show(`${tag} picker first 12`, all.slice(0, 12));
    await p.keyboard.press('Escape');
  }
  await closeDialogs(p);
}

const browser = await launch();
try {
  if (part === 'term') {
    const { context, page: p, log } = await openApp(browser, MOCK, 'sezon@shoomla.az', WIDTH);
    try {
      for (const farm of [/Böyük Bağ/, /Sezon Bağı/]) {
        await step(`T ${farm}`, async () => {
          show('T switch', await farmSwitch(p, farm));
          await nav(p, 'Texnika');
          await fuelTab(p);
          show(`T ${farm} footer`, await footer(p));
          show(`T ${farm} docW`, await p.evaluate(() => document.documentElement.scrollWidth));
          await issueTexts(p, `T ${farm}`);
        });
      }
      show('T writes', log.writes.filter((w) => !/auth/.test(w)));
      show('T console', log.errors.slice(0, 6));
    } finally {
      await context.close();
    }
    const t = await openApp(browser, MOCK, 'teskilat@shoomla.az', WIDTH);
    try {
      await step('T teskilat ALL', async () => {
        show('T teskilat switch', await farmSwitch(t.page, /Bütün bağlar/));
        await nav(t.page, 'Texnika');
        await fuelTab(t.page);
        show('T teskilat ALL footer', await footer(t.page));
        show('T teskilat ALL Verilmə', await mainBtn(t.page, 'Verilmə').count());
      });
      await step('T teskilat Böyük', async () => {
        show('T teskilat switch', await farmSwitch(t.page, /Böyük Bağ/));
        await settle(t.page, 900);
        show('T teskilat Böyük footer', await footer(t.page));
      });
      show('T teskilat writes', t.log.writes.filter((w) => !/auth/.test(w)));
    } finally {
      await t.context.close();
    }
  }

  if (part === 'worklink') {
    const { context, page: p, log } = await openApp(browser, MOCK, 'sahib@shoomla.az', WIDTH);
    try {
      await step('W f2', async () => {
        show('W switch', await farmSwitch(p, /Şamaxı/));
        await nav(p, 'Texnika');
        await fuelTab(p);
        const create = mainBtn(p, '+ Çən yarat');
        show('W create button', await create.count());
        if (await create.count()) {
          await create.click();
          await settle(p, 700);
          await p.locator(DIALOG).getByRole('button', { name: 'Yarat', exact: true }).click();
          await settle(p, 1200);
        }
        show('W footer', await footer(p));
        await mainBtn(p, 'Verilmə').click();
        await settle(p, 900);
        const d = await dlg(p);
        show('W issue', d);
        const link = p.locator(DIALOG).getByLabel(/^İş qeydinə bağla/);
        const opts = await link.evaluate((s) => [...s.options].map((o) => o.text));
        show('W link options', opts);
        if (opts.length > 1) {
          await link.selectOption({ index: 1 });
          await wait(p, 600);
          show('W box', await p.locator(DIALOG).locator('p').evaluateAll((l) => l.map((e) => e.innerText).filter((t) => /iş qeydindən/.test(t))));
          show('W after link', await dlg(p));
        }
        await closeDialogs(p);
      });
      show('W writes', log.writes.filter((w) => !/auth/.test(w)));
      show('W console', log.errors.slice(0, 6));
    } finally {
      await context.close();
    }
  }

  if (part === 'return') {
    const { context, page: p, log } = await openApp(browser, MOCK, 'sahib@shoomla.az', WIDTH);
    try {
      await step('R return', async () => {
        await nav(p, 'Texnika');
        await fuelTab(p);
        await mainBtn(p, 'Qayıdış yaz').click();
        await settle(p, 800);
        show('R layout', await layout(p));
        show('R dialog', await dlg(p));
        await closeDialogs(p);
      });
      show('R writes', log.writes.filter((w) => !/auth/.test(w)));
      show('R console', log.errors.slice(0, 6));
    } finally {
      await context.close();
    }
  }

  if (part === 'regress') {
    const { context, page: p, log } = await openApp(browser, MOCK, 'sahib@shoomla.az', WIDTH);
    try {
      await step('G nav', async () => {
        show('G nav Texnika', await nav(p, 'Texnika'));
        show('G view', { url: await p.evaluate(() => location.pathname), rows: await p.locator('main button[aria-expanded]').count() });
      });
      await step('G drawer add', async () => {
        await p.locator('main button[aria-expanded]').first().click();
        await settle(p, 900);
        await p.getByRole('button', { name: 'Xərc yaz' }).first().click();
        await settle(p, 1500);
        const sel = p.locator(DIALOG).locator('select').filter({ hasText: 'Yeni texnika əlavə et' }).first();
        show('G drawer machine select before', await sel.evaluate((s) => `${s.options[s.selectedIndex]?.text} [${[...s.options].map((o) => o.text).join(' / ')}]`));
        const newOpt = await sel.evaluate((s) => [...s.options].find((o) => /Yeni texnika/.test(o.text))?.value);
        await sel.selectOption(newOpt);
        await settle(p, 1500);
        const form = await dlg(p);
        show('G machine form', { title: form?.title, box: form?.box, labels: form?.labels });
        await p.locator(DIALOG).last().getByPlaceholder(/MTZ|məs\./).first().fill('R2 Gate Traktor');
        await p.locator(DIALOG).last().getByLabel(/^Alış qiyməti/).fill('1000');
        await wait(p, 300);
        const save = p.locator(DIALOG).last().getByRole('button', { name: /^(Əlavə et|Yadda saxla)$/ }).first();
        show('G save button', { text: await save.innerText().catch(() => 'none'), disabled: await save.isDisabled().catch(() => null) });
        await save.click({ timeout: 8000 });
        await settle(p, 2000);
        show('G dialogs after save', await p.locator(DIALOG).evaluateAll((l) => l.map((d) => d.querySelector('h2')?.innerText)));
        show('G drawer machine select after', await sel.evaluate((s) => `${s.options[s.selectedIndex]?.text} [${[...s.options].map((o) => o.text).join(' / ')}]`));
        await closeDialogs(p);
      });
      await step('G deep link', async () => {
        await p.goto(`${MOCK}/machinery`);
        await settle(p, 1500);
        show('G deep link', { url: await p.evaluate(() => location.pathname), rows: await p.locator('main button[aria-expanded]').count(), h1: await p.locator('main h1').first().innerText().catch(() => null) });
      });
      await step('G mirror', async () => {
        await nav(p, 'Materiallar');
        const tile = p.locator('main button', { hasText: /Özügedən — reyestrə keçid/ }).first();
        await tile.click();
        await settle(p, 1000);
        show('G mirror', (await p.locator('main').innerText()).split('\n').map((t) => t.trim()).filter((t) => /Traktor|MTZ|Bağı/.test(t)).slice(0, 8));
        const link = p.locator('main a', { hasText: /Reyestrdə bax/ }).first();
        if (await link.count()) {
          await link.click();
          await settle(p, 1200);
          show('G mirror link', { url: await p.evaluate(() => location.pathname), rows: await p.locator('main button[aria-expanded]').count() });
        }
      });
      await step('G write-offs', async () => {
        await nav(p, 'Maliyyə');
        const tab = p.locator('main').getByText('Ziyan', { exact: true }).first();
        show('G write-offs tab', await tab.innerText().catch(() => 'none'));
        if (await tab.count()) {
          await tab.click();
          await settle(p, 1500);
          show('G write-offs', { url: await p.evaluate(() => location.pathname + location.search), text: (await p.locator('main').innerText()).split('\n').filter((t) => /MTZ|Traktor|Texnika/.test(t)).slice(0, 5) });
        }
      });
      show('G chunks', log.chunks);
      show('G writes', log.writes.filter((w) => !/auth/.test(w)));
      show('G bad', log.bad);
      show('G console', log.errors.slice(0, 8));
    } finally {
      await context.close();
    }
    const o = await openApp(browser, MOCK, 'operator@shoomla.az', WIDTH);
    try {
      await step('G operator', async () => {
        show('G operator Texnika nav', await nav(o.page, 'Texnika'));
        await nav(o.page, 'Materiallar');
        const tile = o.page.locator('main button', { hasText: /Özügedən — reyestrə keçid/ }).first();
        if (await tile.count()) {
          await tile.click();
          await settle(o.page, 1000);
          show('G operator mirror', (await o.page.locator('main').innerText()).split('\n').map((t) => t.trim()).filter((t) => /Traktor|MTZ|Bağı/.test(t)).slice(0, 6));
        } else show('G operator mirror', 'no tile');
        await o.page.goto(`${MOCK}/machinery`);
        await settle(o.page, 1500);
        show('G operator typed /machinery', await o.page.evaluate(() => location.pathname));
      });
      show('G operator writes', o.log.writes.filter((w) => !/auth/.test(w)));
      show('G operator console', o.log.errors.filter((e) => !/401/.test(e)).slice(0, 5));
    } finally {
      await o.context.close();
    }
  }

  if (part === 'writeoffs') {
    // The damage journal (finance write-offs) reads machine names through the machinery index (`damageRows.ts:44`).
    const { context, page: p, log } = await openApp(browser, MOCK, 'sahib@shoomla.az', WIDTH);
    try {
      await step('Z write-offs', async () => {
        await p.goto(`${MOCK}/finance?tab=write-offs`);
        await settle(p, 2000);
        const lines = (await p.locator('main').innerText()).split('\n').map((t) => t.trim()).filter(Boolean);
        show('Z url', await p.evaluate(() => location.pathname + location.search));
        show('Z head', lines.slice(0, 12));
        show('Z machine lines', lines.filter((t) => /MTZ|Çiləyici|Traktor|Texnika|texnika/.test(t)).slice(0, 8));
      });
      show('Z machine reads', log.chunks);
      show('Z bad', log.bad);
      show('Z console', log.errors.slice(0, 5));
    } finally {
      await context.close();
    }
  }

  if (part === 'backend') {
    const { context, page: p, log } = await openApp(browser, 'http://localhost:5180', 'sahib@shoomla.az', 1280);
    try {
      for (const w of [1280, 390]) {
        if (w === 390) {
          await p.setViewportSize({ width: 390, height: 900 });
          await settle(p, 800);
        }
        await step(`B ${w}`, async () => {
          show(`B ${w} nav`, await nav(p, 'Texnika'));
          show(`B ${w} rows`, await p.locator('main button[aria-expanded]').count());
          await fuelTab(p);
          show(`B ${w} footer`, await footer(p));
          await issueTexts(p, `B ${w}`);
          const r = mainBtn(p, 'Qayıdış yaz');
          if (await r.count()) {
            await r.click();
            await settle(p, 800);
            show(`B ${w} return`, await layout(p));
            await closeDialogs(p);
          } else show(`B ${w} return`, 'none');
          await p.getByRole('tab', { name: /Özügedən/ }).first().click();
          await settle(p, 600);
          if (w === 1280) {
            const row = p.locator('main button[aria-expanded]').first();
            if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
            await settle(p, 900);
            await p.getByRole('button', { name: 'Xərc yaz' }).first().click();
            await settle(p, 1500);
            const sel = p.locator(DIALOG).locator('select').filter({ hasText: 'Yeni texnika əlavə et' }).first();
            const newOpt = await sel.evaluate((s) => [...s.options].find((o) => /Yeni texnika/.test(o.text))?.value);
            await sel.selectOption(newOpt);
            await settle(p, 1500);
            const f = await dlg(p);
            show('B drawer machine form', { title: f?.title, box: f?.box });
            await closeDialogs(p);
            await nav(p, 'Texnika');
          }
        });
      }
      show('B chunks', log.chunks);
      show('B writes', log.writes);
      show('B bad', log.bad);
      show('B console', log.errors);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
