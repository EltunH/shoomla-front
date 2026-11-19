// Group BW slice BW3a (docs/inventory/drafts/bw3-tara.md T-1 .. T-18; owner Q453 b, Q464 a, Q466 a): the app without
// the automatic tara «Qablaşdırma» expense, measured on http://localhost:5173 (dev server: npx vite). Per width, one
// page for the Sahib (the MSW database lives in the page): the Gəlir sale tara block (residual line, no-price line, help;
// boxes, fonts, overflow), the save (one POST, receipts, Məsrəf «Export tarası» search empty, the load card lines),
// Materiallar › Tara «Tara qəbzi» satış (no toggle, receipt alone, stays on Materiallar) and alış (the toggle text),
// TA-006 detail, the MS-002 void; then menecer@ (satış form) and muhasib@ (Məsrəf «Qablaşdırma» offered).
// Usage: node scripts/parity/s3-bw/bw3a-app.mjs [width] > scripts/parity/s3-bw/out/bw3a-app-<width>.txt
import { chromium, openApp } from '../proto.mjs';

const width = Number(process.argv[2] ?? 1280);
const browser = await chromium.launch();
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};
const toasts = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\n/g, ' ').trim()));
const overflow = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const scrollers = d ? [d, ...d.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') : [];
    return {
      page: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      dialogScrollX: scrollers.map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} ${e.scrollWidth}/${e.clientWidth}`),
    };
  });
/** Text, box, font and colour of every paragraph in the sale tara block. */
const taraBlock = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const sw = d?.querySelector('button[role=switch]');
    if (!sw) return null;
    const box = sw.parentElement;
    const r = box.getBoundingClientRect();
    const geo = (el) => {
      const b = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)} ${s.fontSize}/${s.fontWeight} ${s.color}`;
    };
    return {
      box: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
      notes: [...box.querySelectorAll('p')].map((x) => `${x.innerText} | ${geo(x)}`),
      rows: [...box.querySelectorAll('select')].map((s) => geo(s.parentElement)),
    };
  });
const drawer = (p) => p.getByRole('dialog', { name: 'Yeni gəlir' });
const pick = async (p, label, query, option) => {
  await drawer(p).getByRole('combobox', { name: label }).fill(query);
  await wait(p, 300);
  await p.getByRole('option', { name: option }).first().click();
  await wait(p, 300);
};
const tab = async (p, name) => {
  await p.locator('nav[aria-label] button', { hasText: name }).first().click();
  await wait(p, 1000);
};
/** Client-side navigation (a reload would reseed the mock database; the phone has no side menu). */
const go = async (p, path) => {
  await p.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(p, 1200);
};
const dialogLines = (p) =>
  p.locator('[role=dialog]').last().innerText().then((t) => t.split('\n').map((x) => x.trim()).filter(Boolean));
const receiptForm = async (p, kind) => {
  await p.getByRole('button', { name: 'Yeni tara qəbzi' }).first().click();
  await wait(p, 900);
  const f = p.getByRole('dialog', { name: 'Tara qəbzi' });
  await f.getByRole('combobox', { name: 'Qəbz növü' }).selectOption(kind);
  await wait(p, 700);
  return f;
};
const formState = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const r = d.getBoundingClientRect();
    return {
      dialog: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`,
      switches: [...d.querySelectorAll('[role=switch]')].map((s) => (s.closest('label')?.innerText ?? '').replace(/\s+/g, ' ').trim()),
      value: d.querySelector('[data-testid=tara-value]')?.innerText ?? null,
    };
  });

try {
  const p = await openApp(browser, '/finance', width);
  const errors = [];
  p.on('pageerror', (e) => errors.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await wait(p, 900);

  // ---- T-1 .. T-4, T-25: the sale tara block ----
  await step('T-1 block', async () => {
    await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
    await wait(p, 900);
    await drawer(p).getByRole('switch').click();
    await wait(p, 900);
    show('T-4 on, Qayıdır', await taraBlock(p));
    await drawer(p).getByRole('button', { name: 'Qayıtmır' }).first().click();
    await wait(p, 900);
    show('T-2 Qayıtmır, count empty', await taraBlock(p));
    await drawer(p).getByRole('spinbutton', { name: 'Say' }).first().fill('3');
    await wait(p, 1000);
    show('T-1 Qayıtmır 3 Plastik yeşik', await taraBlock(p));
    show('T-25 overflow', await overflow(p));
    await drawer(p).getByRole('spinbutton', { name: 'Say' }).first().fill('0');
    await wait(p, 900);
    show('T-2 count 0', (await taraBlock(p)).notes);
    await p.keyboard.press('Escape');
    await wait(p, 300);
    if (await drawer(p).count()) {
      await drawer(p).getByRole('button', { name: 'İmtina' }).first().click().catch(() => {});
      await wait(p, 500);
    }
  });

  // ---- T-5, T-7, T-8: the save and its readers ----
  let docNo = '';
  await step('T-5 save', async () => {
    const before = await p.evaluate(() => 0);
    void before;
    await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
    await wait(p, 900);
    await pick(p, /^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
    await drawer(p).getByRole('textbox', { name: /^Miqdar/ }).fill('10');
    await drawer(p).getByRole('textbox', { name: /^Qiymət/ }).fill('2');
    await pick(p, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
    await pick(p, /^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
    await drawer(p).getByRole('switch').click();
    await wait(p, 600);
    await drawer(p).getByRole('spinbutton', { name: 'Say' }).first().fill('2');
    await drawer(p).getByRole('button', { name: 'Tara sətri' }).click();
    await drawer(p).getByRole('combobox', { name: 'Tara növü' }).nth(1).selectOption({ label: 'Taxta palet' });
    await drawer(p).getByRole('spinbutton', { name: 'Say' }).nth(1).fill('1');
    await drawer(p).getByRole('button', { name: 'Qayıtmır' }).nth(1).click();
    await wait(p, 1200);
    show('T-5 before save', await taraBlock(p));
    const posts = [];
    p.on('request', (r) => {
      if (r.method() === 'POST' && /\/v1\/finance\/sales$/.test(new URL(r.url()).pathname)) posts.push(r.url());
    });
    await drawer(p).getByRole('button', { name: 'Gəliri qeyd et' }).dblclick();
    await wait(p, 1600);
    show('T-8 POST count', posts.length);
    const shown = await toasts(p);
    show('T-5 toasts', shown);
    docNo = /GS-\d+/.exec(shown.join(' '))?.[0] ?? '';
  });
  await step('T-5 Məsrəf «Export tarası»', async () => {
    await tab(p, 'Məsrəf');
    await p.locator('main input[placeholder^="axtar"]').first().fill('Export tarası');
    await wait(p, 1200);
    show('T-5 Məsrəf rows «Export tarası»', await p.locator('main tbody tr').evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 200))));
    await p.locator('main input[placeholder^="axtar"]').first().fill('Qablaşdırma');
    await wait(p, 1200);
    show('T-16 Məsrəf rows «Qablaşdırma»', await p.locator('main tbody tr').evaluateAll((r) => r.map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 200))));
    await p.locator('main input[placeholder^="axtar"]').first().fill('');
    await wait(p, 600);
  });
  await step('T-7 load card', async () => {
    // The sale detail of Gəlir carries the load cost (the Göndərmələr list pages by its own filters).
    await tab(p, 'Gəlir');
    await p.getByRole('button', { name: `${docNo} — ətraflı bax` }).first().click();
    await wait(p, 1200);
    show('T-7 sale detail lines', (await dialogLines(p)).filter((x) => /İstehsal|Qablaşdırma|tara|Tara|MS-|maya|Logistika|xərc/i.test(x)));
    show('T-7 overflow', await overflow(p));
    await p.keyboard.press('Escape');
    await wait(p, 500);
  });

  // ---- T-15: MS-002 void ----
  await step('T-15 MS-002 void', async () => {
    await tab(p, 'Məsrəf');
    show('T-15 MS-002 row', await p.locator('main tbody tr', { hasText: 'MS-002' }).first().innerText().then((x) => x.replace(/\s+/g, ' ')));
    await p.getByRole('button', { name: 'MS-002 — ləğv et' }).first().click();
    await wait(p, 700);
    const d = p.locator('[role=dialog]').last();
    await d.getByRole('textbox').fill('səhv');
    await d.getByRole('button', { name: /Ləğv et|Təsdiqlə/ }).last().click();
    await wait(p, 1300);
    show('T-15 toasts', await toasts(p));
    show('T-15 dialogs after', await p.locator('[role=dialog]').count());
  });

  // ---- T-10, T-12, T-13, T-18: Materiallar › Tara ----
  await step('T-10 satış form', async () => {
    await go(p, '/materials');
    await p.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(p, 1200);
    const f = await receiptForm(p, 'satis');
    await f.getByRole('spinbutton', { name: /^Say/ }).fill('1');
    const hara = f.getByRole('combobox', { name: /^Hara\b/ });
    await hara.click();
    await wait(p, 300);
    await p.getByRole('option', { name: 'Bakı Marketləri ASC' }).first().click();
    await wait(p, 1000);
    show('T-10 satış form', await formState(p));
    show('T-10 overflow', await overflow(p));
    await f.getByRole('button', { name: 'Qəbzi yaz' }).click();
    await wait(p, 1300);
    show('T-10 toasts', await toasts(p));
    show('T-10 url, dialogs', [new URL(p.url()).pathname, await p.locator('[role=dialog]').count()]);
  });
  await step('T-12 qaldı → satış → qaldı', async () => {
    const f = await receiptForm(p, 'qaldi');
    const from = f.getByRole('combobox', { name: /^Haradan/ });
    await from.click();
    await wait(p, 300);
    await p.getByRole('option', { name: 'Bakı Marketləri ASC' }).first().click();
    await f.getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await wait(p, 1000);
    show('T-11 qaldı form', await formState(p));
    await f.getByRole('switch').click();
    await f.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('satis');
    await wait(p, 900);
    show('T-12 satış switches', (await formState(p)).switches);
    await f.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('qaldi');
    await wait(p, 900);
    show('T-12 back on qaldı switch', await f.getByRole('switch').getAttribute('aria-checked').catch(() => null));
    await f.getByRole('combobox', { name: 'Qəbz növü' }).selectOption('alis');
    await wait(p, 900);
    show('T-18 alış form', await formState(p));
    show('T-18 overflow', await overflow(p));
    await f.getByRole('button', { name: 'İmtina' }).click();
    await wait(p, 500);
  });
  await step('T-13 TA-006 detail', async () => {
    await p.locator('main tr', { hasText: 'TA-006' }).first().click();
    await wait(p, 900);
    show('T-13 TA-006', await dialogLines(p));
    await p.locator('[role=dialog]').last().getByRole('button', { name: 'Bağla' }).last().click();
    await wait(p, 400);
  });
  show('console errors (sahib)', errors);
  await p.context().close();

  // ---- T-10 for menecer@, T-16 for muhasib@ ----
  await step('menecer satış', async () => {
    const q = await openApp(browser, '/materials', width, 900, 'menecer@shoomla.az');
    await q.getByRole('button', { name: 'Tara', exact: true }).click();
    await wait(q, 1200);
    const f = await receiptForm(q, 'satis');
    await f.getByRole('spinbutton', { name: /^Say/ }).fill('1');
    await wait(q, 1000);
    show('menecer satış form', await formState(q));
    await q.context().close();
  });
  await step('muhasib Məsrəf', async () => {
    const q = await openApp(browser, '/finance?tab=opex', width, 900, 'muhasib@shoomla.az');
    await wait(q, 900);
    await q.getByRole('button', { name: 'Yeni məsrəf' }).first().click();
    await wait(q, 900);
    const cat = q.getByRole('dialog', { name: 'Yeni məsrəf' }).getByRole('combobox', { name: /^Kateqoriya/ });
    await cat.click();
    await wait(q, 400);
    show('muhasib categories', await q.getByRole('option').allInnerTexts());
    await q.context().close();
  });
} finally {
  await browser.close();
}
