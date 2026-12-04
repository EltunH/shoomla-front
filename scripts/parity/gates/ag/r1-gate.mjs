// Gate AG round 1 (checker): live checks of the Aqronomluq group on the prototype, the mock app and the real backend app.
// Usage (repo root), one at a time, under 4 minutes each:
//   SHOOMLA_OWNER_DATA=<file> timeout 280 node scripts/parity/gates/ag/r1-gate.mjs proto-widths
//   timeout 280 node scripts/parity/gates/ag/r1-gate.mjs mock-widths
//   timeout 280 node scripts/parity/gates/ag/r1-gate.mjs mock-roles <width>
//   timeout 280 node scripts/parity/gates/ag/r1-gate.mjs mock-flows <width>
//   timeout 280 node scripts/parity/gates/ag/r1-gate.mjs backend          (ONE sahib login on 5180, in-app nav, no write)
// Outputs: redirect to scripts/parity/gates/ag/out/r1-<part>.txt. Mock writes go only into the page's in-memory db.
import { launch } from '../bg5/lock.mjs';
import { openAs as openProtoAs, nav as protoNav } from '../../s3-lf/lf-lib.mjs';

const part = process.argv[2] ?? 'mock-roles';
const WIDTH = Number(process.argv[3] ?? 1280);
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

/** Head row of the view: title box, row box, shell title box above it. Same code on prototype and app. */
const HEAD = `() => {
  const title = [...document.querySelectorAll('main *')].filter((e) => e.children.length === 0 && (e.innerText || '').trim() === 'Aqronom tövsiyələri').at(-1);
  if (!title) return null;
  const b = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) + '@' + Math.round(r.x) + ',' + Math.round(r.y); };
  let row = title; while (row && row.parentElement && !(getComputedStyle(row).display === 'flex' && getComputedStyle(row).justifyContent === 'space-between')) row = row.parentElement;
  const main = document.querySelector('main');
  return { title: b(title), row: b(row), main: b(main), docW: document.documentElement.scrollWidth };
}`;
const head = (p) => p.evaluate(`(${HEAD})()`);

async function openApp(browser, base, email, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const log = { writes: [], errors: [], reads: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') log.errors.push(m.text().split('\n')[0].slice(0, 200));
  });
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/v1/')) return;
    const m = r.request().method();
    if (m !== 'GET' && !u.pathname.endsWith('/preview'))
      log.writes.push(`${r.status()} ${m} ${u.pathname} ${(r.request().postData() ?? '').slice(0, 500)}`);
    else if (/agro|materials|targets|plantings|work-entries|task-types/.test(u.pathname))
      log.reads.push(`${r.status()} ${m} ${u.pathname}${u.search}`);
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
  if (!(await link.count())) return false;
  await link.click({ timeout: 8000 });
  await settle(p, 1200);
  return true;
}
const viewInfo = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main');
    const ul = document.querySelector('ul[aria-label="Aqronom tövsiyələri"]');
    const cards = ul ? [...ul.children] : [];
    return {
      lines: main?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 4),
      banner: [...document.querySelectorAll('main *')].some((e) => (e.innerText || '').startsWith('Bu modulda rolunuz yalnız baxışdır') && e.children.length < 3),
      add: [...document.querySelectorAll('main button')].some((b) => b.innerText.includes('Tövsiyə yaz')),
      cards: cards.length,
      buttons: [...new Set(cards.flatMap((li) => [...li.querySelectorAll('button')].map((b) => b.innerText.trim())))],
      firstDocs: cards.slice(0, 10).map((li) => li.querySelector('[data-docno]')?.innerText ?? '?'),
      search: !!main?.querySelector('input[placeholder]'),
      docW: document.documentElement.scrollWidth,
      url: location.pathname + location.search,
    };
  });
const toastTexts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.replace(/\n/g, ' ')));
async function closeDialogs(p) {
  for (let i = 0; i < 3; i++) {
    const d = p.locator(DIALOG);
    if (!(await d.count())) return;
    const cancel = d.last().getByRole('button', { name: /İmtina|Bağla|Ləğv/ });
    if (await cancel.count()) await cancel.first().click().catch(() => {});
    else await p.keyboard.press('Escape');
    await wait(p, 400);
  }
}
async function farmSwitch(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi"]').first().click();
  await wait(p, 400);
  await p.getByRole('menuitemradio', { name }).first().click({ timeout: 4000 });
  await settle(p, 900);
  return p.locator('button[aria-label^="Bağ seçimi"]').first().getAttribute('aria-label');
}

const browser = await launch();
try {
  if (part === 'proto-widths') {
    for (const w of [1280, 1024, 820, 819, 800, 768, 600, 390]) {
      const p = await openProtoAs(browser, w);
      await step(`P ${w}`, async () => {
        await protoNav(p, w, 'Aqronomluq');
        if (w < 820) await p.keyboard.press('Escape').catch(() => {});
        await wait(p, 500);
        show(`P ${w} head`, await head(p));
      });
      await p.context().close();
    }
  }

  if (part === 'mock-widths') {
    const { page: p, context } = await openApp(browser, 'http://localhost:5173', 'sahib@shoomla.az', 1280);
    await nav(p, 'Aqronomluq');
    for (const w of [1280, 1024, 820, 819, 800, 768, 767, 600, 390]) {
      await step(`A ${w}`, async () => {
        await p.setViewportSize({ width: w, height: 900 });
        await wait(p, 600);
        show(`A ${w} head`, await head(p));
      });
    }
    await context.close();
  }

  if (part === 'mock-roles') {
    const roles = ['sahib', 'aqronom', 'menecer', 'operator', 'muhasib', 'baxis', 'yeni', 'sezon', 'sezonbaxis', 'teskilat', 'bos'];
    for (const r of roles) {
      const { page: p, context, log } = await openApp(browser, 'http://localhost:5173', `${r}@shoomla.az`, WIDTH);
      await step(`R ${r}`, async () => {
        const ok = await nav(p, 'Aqronomluq');
        show(`R ${r} nav item`, ok);
        if (!ok) {
          await p.goto('http://localhost:5173/agronomy');
          await settle(p, 1200);
          show(`R ${r} typed /agronomy`, { url: new URL(p.url()).pathname, toasts: await toastTexts(p), agroReads: log.reads.filter((x) => x.includes('agro-tasks')) });
          return;
        }
        show(`R ${r} view`, await viewInfo(p));
        show(`R ${r} reads`, log.reads.filter((x) => x.includes('agro-tasks')).slice(0, 6));
        const add = p.getByRole('button', { name: /Tövsiyə yaz/ });
        if (await add.count()) {
          await add.click();
          await wait(p, 900);
          const farms = await p.locator(`${DIALOG} select`).first().locator('option').allInnerTexts();
          show(`R ${r} form Bağ options`, farms);
          await closeDialogs(p);
        }
      });
      show(`R ${r} console errors`, log.errors.filter((e) => !e.includes('auth/refresh')).slice(0, 5));
      await context.close();
    }
  }

  if (part === 'mock-flows') {
    const { page: p, context, log } = await openApp(browser, 'http://localhost:5173', 'sahib@shoomla.az', WIDTH);
    await nav(p, 'Aqronomluq');
    show('F view', await viewInfo(p));
    // Search folding and ?q=
    await step('S search', async () => {
      const box = p.getByLabel(/^Tövsiyə axtar/).first();
      for (const q of ['MONİLİOZ', 'MONILIOZ', 'monılıoz', 'BORDO', 'bordo', 'zzzz', 'AQ-00', '  ']) {
        await box.fill(q);
        await wait(p, 400);
        const v = await viewInfo(p);
        const visible = await p.evaluate(() => [...document.querySelectorAll('ul[aria-label="Aqronom tövsiyələri"] > li')].filter((li) => li.offsetParent).length);
        show(`S «${q}»`, { url: v.url, visible, none: (await p.getByText('Uyğun tövsiyə tapılmadı.').count()) > 0, lines: v.lines?.slice(0, 2) });
      }
      await box.fill('');
    });
    // Form: Bağ change resets, Escape / outside keep, focus back
    await step('M form', async () => {
      await p.getByRole('button', { name: /Tövsiyə yaz/ }).click();
      await wait(p, 900);
      const d = p.locator(DIALOG);
      const sel = d.locator('select');
      show('M selects', await sel.count());
      const box = await d.first().boundingBox();
      show('M card box', box);
      // kvartal
      const kv = sel.nth(1);
      const kvOpts = await kv.locator('option').allInnerTexts();
      show('M kvartal options', kvOpts.slice(0, 5));
      if (kvOpts.length > 1) await kv.selectOption({ index: 1 });
      await wait(p, 400);
      show('M missing after kvartal', await d.getByTestId('agro-missing').innerText().catch(() => null));
      await p.keyboard.press('Escape');
      await wait(p, 400);
      show('M open after Escape', await d.count());
      await p.mouse.click(5, 5);
      await wait(p, 400);
      show('M open after outside', await d.count());
      const farmOpts = await sel.first().locator('option').allInnerTexts();
      show('M Bağ options', farmOpts);
      if (farmOpts.length > 1) {
        await sel.first().selectOption({ index: 1 });
        await wait(p, 600);
        show('M kvartal after Bağ change', await sel.nth(1).inputValue());
        show('M missing after Bağ change', await d.getByTestId('agro-missing').innerText().catch(() => null));
        await sel.first().selectOption({ index: 0 });
        await wait(p, 600);
      }
      await d.getByRole('button', { name: 'İmtina' }).click();
      await wait(p, 500);
      show('M focus after İmtina', await p.evaluate(() => document.activeElement?.innerText?.trim()));
    });
    // Save: double click, one POST
    await step('W save', async () => {
      await p.getByRole('button', { name: /Tövsiyə yaz/ }).click();
      await wait(p, 900);
      const d = p.locator(DIALOG);
      const sel = d.locator('select');
      await sel.nth(1).selectOption({ index: 1 });
      await wait(p, 300);
      // target: first real option of the select whose options include «Başqa»
      const n = await sel.count();
      for (let i = 2; i < n; i++) {
        const opts = await sel.nth(i).locator('option').allInnerTexts();
        if (opts.some((o) => o.includes('Başqa')) && opts.length > 2) { await sel.nth(i).selectOption({ index: 1 }); show('W target', opts[1]); }
        else if (opts.some((o) => /preparat seçin/.test(o)) && opts.length > 1) { await sel.nth(i).selectOption({ index: 1 }); show('W prep', opts[1]); }
      }
      await wait(p, 400);
      show('W missing', await d.getByTestId('agro-missing').innerText().catch(() => null));
      const before = log.writes.length;
      const btn = d.getByRole('button', { name: 'Tövsiyəni yaz' });
      await btn.dblclick();
      await wait(p, 300);
      show('W button during', { dis: await btn.isDisabled().catch(() => 'gone'), busy: await btn.getAttribute('aria-busy').catch(() => 'gone') });
      await settle(p, 1500);
      show('W writes', log.writes.slice(before));
      show('W toasts', await toastTexts(p));
      show('W dialog open', await d.count());
    });
    // Görülüb: double click, one POST
    await step('D done', async () => {
      const card = p.locator('ul[aria-label="Aqronom tövsiyələri"] > li').filter({ has: p.getByRole('button', { name: 'Görülüb' }) }).first();
      const no = await card.locator('[data-docno]').innerText().catch(() => '?');
      await card.getByRole('button', { name: 'Görülüb' }).click();
      await wait(p, 700);
      const d = p.locator(DIALOG);
      show('D box', await d.first().boundingBox());
      await p.keyboard.press('Escape');
      await wait(p, 300);
      show('D open after Escape', await d.count());
      const before = log.writes.length;
      await d.getByRole('button', { name: 'Görülüb' }).dblclick();
      await settle(p, 1200);
      show(`D ${no} writes`, log.writes.slice(before));
      show('D toasts', await toastTexts(p));
    });
    // Təsirli oldu
    await step('E eval', async () => {
      const b = p.getByRole('button', { name: 'Təsirli oldu' }).first();
      show('E buttons', await p.getByRole('button', { name: 'Təsirli oldu' }).count());
      if (!(await b.count())) return;
      const before = log.writes.length;
      await b.dblclick();
      await settle(p, 1200);
      show('E writes', log.writes.slice(before));
      show('E toasts', await toastTexts(p));
    });
    // Təkrar lazımdır prefill
    await step('T repeat', async () => {
      const b = p.getByRole('button', { name: 'Təkrar lazımdır' }).first();
      if (!(await b.count())) { show('T', 'no button'); return; }
      await b.click();
      await wait(p, 1000);
      const d = p.locator(DIALOG);
      const vals = await d.evaluate((el) => [...el.querySelectorAll('select, input, textarea')].map((x) => `${x.tagName.toLowerCase()}=${x.value}`).slice(0, 14));
      show('T values', vals);
      show('T pressed', await d.evaluate((el) => [...el.querySelectorAll('[aria-pressed="true"]')].map((x) => x.innerText.trim())));
      await d.getByRole('button', { name: 'İmtina' }).click();
      await wait(p, 400);
    });
    // İş qeydinə çevir → field work drawer
    await step('X toWork', async () => {
      const b = p.getByRole('button', { name: 'İş qeydinə çevir' }).first();
      const card = p.locator('ul[aria-label="Aqronom tövsiyələri"] > li').filter({ has: b }).first();
      show('X card', (await card.innerText()).replace(/\n/g, ' | ').slice(0, 200));
      await b.click();
      await settle(p, 1800);
      show('X url', new URL(p.url()).pathname);
      const d = p.locator(DIALOG).last();
      show('X drawer', (await d.innerText().catch(() => 'none')).replace(/\n/g, ' | ').slice(0, 500));
      const box = await d.boundingBox().catch(() => null);
      show('X drawer box', box);
      await p.keyboard.press('Escape');
      await wait(p, 500);
      show('X open after Escape', await p.locator(DIALOG).count());
      await closeDialogs(p);
      // The page's own plan button: no prefill afterwards
      const plan = p.getByRole('button', { name: /Yeni əməliyyat|Planla|əməliyyat/ }).first();
      if (await plan.count()) {
        await plan.click();
        await settle(p, 1200);
        show('X page plan drawer', (await p.locator(DIALOG).last().innerText().catch(() => 'none')).replace(/\n/g, ' | ').slice(0, 300));
        await closeDialogs(p);
      } else show('X page plan button', 'not found');
      show('X field-work console', log.errors.filter((e) => !e.includes('auth/refresh')).slice(0, 5));
    });
    show('F console errors', log.errors.filter((e) => !e.includes('auth/refresh')).slice(0, 8));
    await context.close();
  }

  if (part === 'toast') {
    const { page: p, context, log } = await openApp(browser, 'http://localhost:5173', 'sahib@shoomla.az', WIDTH);
    await nav(p, 'Aqronomluq');
    await step('Q save toast', async () => {
      await p.getByRole('button', { name: /Tövsiyə yaz/ }).click();
      await wait(p, 900);
      const d = p.locator(DIALOG);
      const sel = d.locator('select');
      await sel.nth(1).selectOption({ index: 1 });
      const n = await sel.count();
      for (let i = 2; i < n; i++) {
        const opts = await sel.nth(i).locator('option').allInnerTexts();
        if (opts.some((o) => o.includes('Başqa')) && opts.length > 2) await sel.nth(i).selectOption({ index: 1 });
        else if (opts.some((o) => /preparat seçin/.test(o)) && opts.length > 1) await sel.nth(i).selectOption({ index: 1 });
      }
      await d.getByLabel('Qeyd').fill('Gate AG toast probe');
      await wait(p, 300);
      const t0 = Date.now();
      await d.getByRole('button', { name: 'Tövsiyəni yaz' }).click();
      const seen = [];
      for (let i = 0; i < 25; i++) {
        const ts = await toastTexts(p);
        seen.push(`${Date.now() - t0}ms dlg ${await d.count()} ${JSON.stringify(ts)}`);
        await wait(p, 200);
      }
      show('Q timeline', seen.filter((x, i) => i % 3 === 0));
      show('Q writes', log.writes);
      show('Q new card', await p.evaluate(() => [...document.querySelectorAll('ul[aria-label="Aqronom tövsiyələri"] > li')].map((li) => li.innerText.replace(/\n/g, ' | ')).find((t) => t.includes('Gate AG toast probe'))?.slice(0, 200) ?? null));
    });
    await context.close();
  }

  if (part === 'all') {
    for (const email of ['teskilat@shoomla.az', 'sahib@shoomla.az']) {
      const { page: p, context, log } = await openApp(browser, 'http://localhost:5173', email, WIDTH);
      await step(`U ${email}`, async () => {
        await nav(p, 'Aqronomluq');
        show(`U ${email} switch`, await farmSwitch(p, /Bütün bağlar/));
        const v = await viewInfo(p);
        show(`U ${email} view`, v);
        show(`U ${email} reads`, log.reads.filter((x) => x.includes('agro-tasks')));
        const add = p.getByRole('button', { name: /Tövsiyə yaz/ });
        if (await add.count()) {
          await add.click();
          await wait(p, 900);
          show(`U ${email} form Bağ`, await p.locator(`${DIALOG} select`).first().locator('option').allInnerTexts());
          await closeDialogs(p);
        }
        // Other screens under «Bütün bağlar»: the field-work page's notice / buttons
        const b = p.getByRole('button', { name: 'İş qeydinə çevir' }).first();
        if (await b.count()) {
          await b.click();
          await settle(p, 1800);
          show(`U ${email} toWork url`, new URL(p.url()).pathname);
          show(`U ${email} toWork switcher`, await p.locator('button[aria-label^="Bağ seçimi"]').first().getAttribute('aria-label'));
          show(`U ${email} toWork drawer`, (await p.locator(DIALOG).last().innerText().catch(() => 'none')).replace(/\n/g, ' | ').slice(0, 260));
          await closeDialogs(p);
          show(`U ${email} field-work page lines`, await p.evaluate(() => document.querySelector('main')?.innerText.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 6)));
        }
      });
      show(`U ${email} errors`, log.errors.filter((e) => !e.includes('401')).slice(0, 5));
      await context.close();
    }
  }

  if (part === 'backend') {
    const { page: p, context, log } = await openApp(browser, 'http://localhost:5180', 'sahib@shoomla.az', 1280);
    for (const w of [1280, 390]) {
      await step(`B ${w}`, async () => {
        if (w !== 1280) {
          await p.setViewportSize({ width: w, height: 900 });
          await wait(p, 500);
          await nav(p, 'Sahə işləri');
        }
        show(`B ${w} nav`, await nav(p, 'Aqronomluq'));
        show(`B ${w} head`, await head(p));
        show(`B ${w} view`, await viewInfo(p));
        const box = p.getByLabel(/^Tövsiyə axtar/).first();
        if (await box.count()) {
          await box.fill('probe');
          await wait(p, 400);
          show(`B ${w} search probe`, await viewInfo(p));
          await box.fill('');
        }
        const add = p.getByRole('button', { name: /Tövsiyə yaz/ });
        if (await add.count()) {
          await add.click();
          await settle(p, 1200);
          const d = p.locator(DIALOG);
          show(`B ${w} form`, await d.evaluate((el) => [...el.querySelectorAll('select')].map((s) => [...s.options].map((o) => o.text).slice(0, 6))));
          show(`B ${w} form missing`, await d.getByTestId('agro-missing').innerText().catch(() => null));
          show(`B ${w} form box`, await d.first().boundingBox());
          await d.getByRole('button', { name: 'İmtina' }).click();
          await wait(p, 400);
        }
      });
    }
    show('B reads', log.reads.slice(0, 30));
    show('B writes', log.writes);
    show('B console errors', log.errors.slice(0, 10));
    await context.close();
  }
} finally {
  await browser.close();
}
