// Gate AG round 2 (checker): re-check of the round 1 fixes (60755611): G-1 «Bütün bağlar» view only, G-2 folded text on
// the real backend, G-7 trimmed ?q=, and the controls that read them.
// Usage (repo root), one at a time, under 4 minutes each:
//   timeout 280 node scripts/parity/gates/ag/r2-gate.mjs mock-roles <width>   > scripts/parity/gates/ag/out/r2-mock-roles-<width>.txt
//   timeout 280 node scripts/parity/gates/ag/r2-gate.mjs mock-flows <width>   > scripts/parity/gates/ag/out/r2-mock-flows-<width>.txt
//   timeout 280 node scripts/parity/gates/ag/r2-gate.mjs backend              > scripts/parity/gates/ag/out/r2-backend.txt
// backend: ONE sahib login on 5180, in-app navigation only, every non-GET /v1/agro-tasks request aborted (its body is
// recorded first). To reach the form's ok path the script appends ONE fake preparation to the browser's copy of the
// GET /v1/materials/catalog?isPreparation=true answer (route fulfil, nothing reaches the backend).
import { launch } from '../bg5/lock.mjs';

const part = process.argv[2] ?? 'mock-roles';
const WIDTH = Number(process.argv[3] ?? 1280);
const MOCK = 'http://localhost:5173';
const REAL = 'http://localhost:5180';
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
const NOTICE = 'Bütün bağlar seçilib — hər bağın tövsiyələri';
const FW_NOTICE = 'Bütün bağlar seçilib — hər bağın qeydləri';
const WRITES = ['İş qeydinə çevir', 'Görülüb', 'Təsirli oldu', 'Təkrar lazımdır'];

async function openApp(browser, base, email, width, { abortAgroWrites = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { writes: [], errors: [], aborted: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') log.errors.push(m.text().split('\n')[0].slice(0, 200));
  });
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    const m = r.request().method();
    if (m !== 'GET' && !u.pathname.endsWith('/preview'))
      log.writes.push(`${r.status()} ${m} ${u.pathname} ${(r.request().postData() ?? '').slice(0, 400)}`);
  });
  if (abortAgroWrites)
    await page.route(/\/v1\/agro-tasks/, (route) => {
      const req = route.request();
      if (req.method() === 'GET') return route.continue();
      log.aborted.push(`${req.method()} ${new URL(req.url()).pathname} ${req.postData() ?? ''}`);
      return route.abort();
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
    if (await menu.count()) await menu.first().click();
    await wait(p, 500);
    link = p.locator('nav a:visible', { hasText: label }).first();
  }
  if (!(await link.count())) {
    await p.keyboard.press('Escape');
    return false;
  }
  await link.click({ timeout: 8000 });
  await settle(p, 1200);
  return true;
}
async function switcherOptions(p) {
  const btn = p.locator('button[aria-label^="Bağ seçimi"]').first();
  if (!(await btn.count())) return null;
  await btn.click();
  await wait(p, 400);
  const names = await p.getByRole('menuitemradio').allInnerTexts();
  await p.keyboard.press('Escape');
  await wait(p, 300);
  return names.map((n) => n.replace(/\s+/g, ' ').trim());
}
async function farmSwitch(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi"]').first().click();
  await wait(p, 400);
  const item = p.getByRole('menuitemradio', { name }).first();
  if (!(await item.count())) {
    await p.keyboard.press('Escape');
    return null;
  }
  await item.click({ timeout: 4000 });
  await settle(p, 1000);
  return p.locator('button[aria-label^="Bağ seçimi"]').first().getAttribute('aria-label');
}
const viewInfo = (p) =>
  p.evaluate(
    ([names, notice]) => {
      const main = document.querySelector('main');
      const ul = document.querySelector('ul[aria-label="Aqronom tövsiyələri"]');
      const cards = ul ? [...ul.children] : [];
      const noticeEl = [...(main?.querySelectorAll('*') ?? [])].find((e) => e.children.length < 3 && (e.innerText || '').startsWith(notice));
      const box = (el) => {
        const r = el.getBoundingClientRect();
        const c = getComputedStyle(el);
        return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} col ${c.color} pad ${c.paddingTop}/${c.paddingInlineStart}`;
      };
      return {
        add: [...(main?.querySelectorAll('button') ?? [])].some((b) => b.innerText.includes('Tövsiyə yaz')),
        cards: cards.length,
        visible: cards.filter((li) => li.getClientRects().length > 0).length,
        cardWrites: [...new Set(cards.flatMap((li) => [...li.querySelectorAll('button')].map((b) => b.innerText.trim())))].filter((t) => names.includes(t)),
        notice: noticeEl ? `${noticeEl.innerText.length} chars; ${box(noticeEl)}` : null,
        banner: [...(main?.querySelectorAll('*') ?? [])].some((e) => (e.innerText || '').startsWith('Bu modulda rolunuz yalnız baxışdır') && e.children.length < 3),
        empty: (main?.innerText ?? '').includes('Hələ tövsiyə yoxdur') || (main?.innerText ?? '').includes('tövsiyə yoxdur'),
        docW: document.documentElement.scrollWidth,
        url: location.pathname + location.search,
      };
    },
    [WRITES, NOTICE],
  );
const fieldWorkInfo = (p) =>
  p.evaluate((notice) => {
    const main = document.querySelector('main');
    return {
      notice: [...(main?.querySelectorAll('*') ?? [])].some((e) => e.children.length < 3 && (e.innerText || '').startsWith(notice)),
      buttons: [...new Set([...(main?.querySelectorAll('button') ?? [])].map((b) => b.innerText.trim()).filter((t) => t.startsWith('+') || /planla|Yeni/i.test(t)))],
      dialogs: [...document.querySelectorAll('div[role="dialog"]')].map((d) => (d.querySelector('h2')?.innerText ?? d.innerText.slice(0, 40)).trim()),
      url: location.pathname + location.search,
      docW: document.documentElement.scrollWidth,
    };
  }, FW_NOTICE);
const line = (p) => p.evaluate(() => document.querySelector('[data-testid="agro-missing"]')?.innerText ?? null);
const saveState = (p) =>
  p.evaluate(() => {
    const b = [...document.querySelectorAll('div[role="dialog"] button')].find((x) => x.innerText.trim() === 'Tövsiyəni yaz');
    return b ? `aria-disabled ${b.getAttribute('aria-disabled')} disabled ${b.disabled}` : null;
  });
async function closeForm(p, tag) {
  const d = p.locator(DIALOG).last();
  if (!(await d.count())) return show(`${tag} close`, 'no dialog');
  const cancel = d.getByRole('button', { name: 'İmtina', exact: true });
  try {
    await cancel.click({ timeout: 5000 });
  } catch (e) {
    const diag = await p.evaluate(() => {
      const b = [...document.querySelectorAll('div[role="dialog"] button')].find((x) => x.innerText.trim() === 'İmtina');
      if (!b) return 'no İmtina in dialog';
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return `box ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} vh ${innerHeight}; top at centre: ${top?.tagName} ${(top?.innerText ?? '').slice(0, 40)} ${top?.getAttribute('class')?.slice(0, 80)}`;
    });
    show(`${tag} İmtina not clickable`, `${String(e).split('\n')[0].slice(0, 120)} | ${diag}`);
    await cancel.click({ force: true, timeout: 3000 }).catch(() => {});
  }
  await wait(p, 500);
  show(`${tag} dialogs after İmtina`, await p.locator(DIALOG).count());
}
async function searchSet(p, value) {
  const input = p.getByRole('textbox', { name: /^Tövsiyə axtar/ });
  if (!(await input.count())) return 'no search box';
  await input.fill(value);
  await wait(p, 500);
  const v = await viewInfo(p);
  return `url ${v.url} visible ${v.visible}/${v.cards} box «${await input.inputValue()}»`;
}

const browser = await launch();
try {
  if (part === 'mock-roles') {
    for (const email of ['sahib', 'aqronom', 'menecer', 'operator', 'baxis', 'teskilat', 'bos', 'sezon', 'sezonbaxis']) {
      await step(`R ${email}`, async () => {
        const { context, page, log } = await openApp(browser, MOCK, `${email}@shoomla.az`, WIDTH);
        try {
          const options = await switcherOptions(page);
          show(`R ${email} switcher options`, options);
          const ok = await nav(page, 'Aqronomluq');
          show(`R ${email} nav Aqronomluq`, ok ? 'yes' : `no (url ${await page.evaluate(() => location.pathname)})`);
          if (!ok) return;
          show(`R ${email} start ${await page.locator('button[aria-label^="Bağ seçimi"]').first().getAttribute('aria-label')}`, await viewInfo(page));
          if ((options ?? []).some((o) => o.startsWith('Bütün bağlar'))) {
            show(`R ${email} switch`, await farmSwitch(page, /Bütün bağlar/));
            show(`R ${email} all`, await viewInfo(page));
            const first = (options ?? []).find((o) => !o.startsWith('Bütün bağlar'));
            if (first) {
              show(`R ${email} switch`, await farmSwitch(page, first.split(' ').slice(0, 2).join(' ')));
              show(`R ${email} back on one`, await viewInfo(page));
            }
          }
          show(`R ${email} writes`, log.writes.filter((w) => !w.includes('/auth/')));
          show(`R ${email} console errors`, log.errors);
        } finally {
          await context.close();
        }
      });
    }
  } else if (part === 'mock-flows') {
    const { context, page, log } = await openApp(browser, MOCK, 'sahib@shoomla.az', WIDTH);
    try {
      await step('F agronomy on Quba', async () => {
        await nav(page, 'Aqronomluq');
        show('F Quba view', await viewInfo(page));
      });
      await step('F toWork on Quba', async () => {
        const btn = page.locator('ul[aria-label="Aqronom tövsiyələri"] button', { hasText: 'İş qeydinə çevir' }).first();
        await btn.click({ timeout: 5000 });
        await settle(page, 1200);
        show('F toWork field-work', await fieldWorkInfo(page));
        show('F toWork switcher', await page.locator('button[aria-label^="Bağ seçimi"]').first().getAttribute('aria-label'));
        const d = page.locator(DIALOG).last();
        const bagSel = await d.locator('select').first().evaluate((s) => s.options[s.selectedIndex]?.textContent ?? null).catch(() => null);
        show('F toWork drawer first select', bagSel);
        const cancel = d.getByRole('button', { name: /İmtina|Bağla/ }).first();
        await cancel.click({ timeout: 5000 });
        await settle(page, 600);
        show('F toWork after close', await fieldWorkInfo(page));
      });
      await step('F field-work under all', async () => {
        show('F fw switch', await farmSwitch(page, /Bütün bağlar/));
        show('F fw all', await fieldWorkInfo(page));
        show('F fw switch', await farmSwitch(page, /Quba Bağı/));
        show('F fw Quba', await fieldWorkInfo(page));
        show('F fw switch', await farmSwitch(page, /Bütün bağlar/));
      });
      await step('F agronomy under all + search', async () => {
        await nav(page, 'Aqronomluq');
        show('F all view', await viewInfo(page));
        for (const q of ['   ', '  MONİLİOZ ', 'MONILIOZ', 'monılıoz', 'Monilioz əl', 'zzzz', '  AQ-00 ', ''])
          show(`F all search «${q}»`, await searchSet(page, q));
        await searchSet(page, ' bordo ');
        show('F switch with q', await farmSwitch(page, /Quba Bağı/));
        const v = await viewInfo(page);
        show('F Quba after switch (q kept?)', { ...v, box: await page.getByRole('textbox', { name: /^Tövsiyə axtar/ }).inputValue() });
        show('F Quba clear', await searchSet(page, ''));
      });
      await step('F repeat prefill on Quba', async () => {
        const btn = page.locator('ul[aria-label="Aqronom tövsiyələri"] button', { hasText: 'Təkrar lazımdır' }).first();
        if (!(await btn.count())) return show('F repeat', 'no button');
        await btn.click({ timeout: 5000 });
        await page.waitForSelector(DIALOG);
        await settle(page, 800);
        const d = page.locator(DIALOG).last();
        show('F repeat note', await d.getByLabel('Qeyd').inputValue());
        show('F repeat selects', await d.locator('select').evaluateAll((ss) => ss.map((s) => s.options[s.selectedIndex]?.textContent ?? '')));
        show('F repeat line', await line(page));
        show('F repeat save', await saveState(page));
        await closeForm(page, 'F repeat');
      });
      await step('F add on Quba (mock text = note)', async () => {
        await page.getByRole('button', { name: '+ Tövsiyə yaz' }).click({ timeout: 5000 });
        await page.waitForSelector(DIALOG);
        await settle(page, 700);
        show('F add Bağ options', await page.locator(`${DIALOG} select`).first().evaluate((s) => [...s.options].map((o) => o.textContent)));
        await closeForm(page, 'F add');
      });
      show('F writes', log.writes.filter((w) => !w.includes('/auth/')));
      show('F console errors', log.errors);
    } finally {
      await context.close();
    }
  } else if (part === 'backend') {
    const { context, page, log } = await openApp(browser, REAL, 'sahib@shoomla.az', 1280, { abortAgroWrites: true });
    const FAKE_ID = '00000000-0000-4000-8000-00000000a6f2';
    await page.route(/\/v1\/materials\/catalog\?.*isPreparation=true/, async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      const key = Object.keys(json).find((k) => Array.isArray(json[k]));
      const farmId = new URL(route.request().url()).searchParams.get('farmId');
      if (key)
        json[key].push({ id: FAKE_ID, farmId, systemKey: null, name: 'R2 Probe Preparat', active: true, phiDays: null, doseNormMilli: null, doseUnit: null, reiHandDays: null, reiMachineDays: null, washHours: null });
      show('B catalog answer (real) keys / count', `${Object.keys(json).join(',')} / ${key ? json[key].length - 1 : '?'}`);
      await route.fulfill({ response, json });
    });
    for (const width of [1280, 390]) {
      await step(`B ${width}`, async () => {
        await page.setViewportSize({ width, height: 900 });
        await wait(page, 600);
        show(`B ${width} nav`, await nav(page, 'Aqronomluq'));
        show(`B ${width} switcher`, await page.locator('button[aria-label^="Bağ seçimi"]').first().getAttribute('aria-label'));
        show(`B ${width} one view`, await viewInfo(page));
        show(`B ${width} switch`, await farmSwitch(page, /Bütün bağlar/));
        show(`B ${width} all view`, await viewInfo(page));
        for (const q of ['   ', '  Probe ', ''])
          show(`B ${width} all search «${q}»`, await searchSet(page, q));
        show(`B ${width} switch`, await farmSwitch(page, /Demo Bağı/));
        show(`B ${width} back on one`, await viewInfo(page));
      });
      await step(`B ${width} form`, async () => {
        await page.getByRole('button', { name: '+ Tövsiyə yaz' }).click({ timeout: 5000 });
        await page.waitForSelector(DIALOG);
        await settle(page, 900);
        const sel = page.locator(`${DIALOG} select`);
        show(`B ${width} F line on open`, await line(page));
        const parcel = await sel.nth(1).evaluate((s) => s.options[1]?.value ?? null);
        if (parcel) await sel.nth(1).selectOption(parcel);
        await wait(page, 500);
        await sel.nth(2).selectOption('__other');
        await page.getByLabel('Yeni hədəf').fill('Monilioz');
        await wait(page, 300);
        show(`B ${width} F line, no preparation picked`, await line(page));
        show(`B ${width} F save`, await saveState(page));
        await page.getByRole('button', { name: 'Tövsiyəni yaz' }).click({ force: true, timeout: 5000 });
        await wait(page, 700);
        show(`B ${width} F agro writes after a forced click on the not-ok button`, log.aborted);
        const prep = page.locator(`${DIALOG} select[aria-label="Preparat"]`).first();
        const preps = await prep.evaluate((s) => [...s.options].map((o) => o.textContent));
        show(`B ${width} F preparation options (one injected)`, preps);
        if (!preps.includes('R2 Probe Preparat')) return closeForm(page, `B ${width}`);
        await prep.selectOption({ label: 'R2 Probe Preparat' });
        await page.locator(`${DIALOG} input[aria-label="Doza"]`).first().fill('0.125'); // closeout R2-1: typed dose kept, no rounding
        await page.locator(`${DIALOG} select[aria-label="Ölçü vahidi"]`).first().selectOption('KG_PER_HA');
        await wait(page, 300);
        show(`B ${width} F line all set, no note`, await line(page));
        const note = page.getByLabel('Qeyd');
        await note.fill('x'.repeat(200));
        await wait(page, 300);
        show(`B ${width} F line, 200-char note`, await line(page));
        show(`B ${width} F save`, await saveState(page));
        const lineBox = await page.evaluate(() => {
          const el = document.querySelector('[data-testid="agro-missing"]');
          if (!el) return null;
          const r = el.getBoundingClientRect();
          const d = el.closest('div[role="dialog"]')?.getBoundingClientRect();
          return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} in dialog ${Math.round(d?.x ?? 0)},${Math.round(d?.width ?? 0)} docW ${document.documentElement.scrollWidth}`;
        });
        show(`B ${width} F line box`, lineBox);
        await page.getByRole('button', { name: 'Tövsiyəni yaz' }).click({ force: true, timeout: 5000 });
        await wait(page, 700);
        show(`B ${width} F agro writes after a forced click, text too long`, log.aborted);
        await note.fill('  Monilioz əlaməti  ');
        await wait(page, 300);
        show(`B ${width} F line, short note`, await line(page));
        show(`B ${width} F save`, await saveState(page));
        if (width === 1280) {
          await page.getByRole('button', { name: 'Tövsiyəni yaz' }).click({ timeout: 5000 });
          await wait(page, 1200);
          show(`B ${width} F aborted body (would be sent)`, log.aborted);
          show(`B ${width} F dialogs after the aborted save`, await page.locator(DIALOG).count());
          show(`B ${width} F toasts`, await page.evaluate(() => [...document.querySelectorAll('[data-toast], [role="status"], li[data-sonner-toast]')].map((t) => t.innerText.replace(/\n/g, ' ').slice(0, 120))));
        }
        await closeForm(page, `B ${width}`);
      });
    }
    show('B all writes seen (responses)', log.writes);
    show('B agro writes aborted', log.aborted);
    show('B console errors', log.errors);
    await context.close();
  }
} finally {
  await browser.close();
}
