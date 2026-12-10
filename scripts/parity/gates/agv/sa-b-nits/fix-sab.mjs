// AGV gate SA-B round 1 nits: live re-check of every control the fixes touch (profile head, tabs, notes, history,
// entry / status / edit / licence dialogs), app /platform/customers/:id on the MSW mock.
// Usage: node scripts/parity/gates/agv/sa-b-nits/fix-sab.mjs [1280|390]   (app on :5173). Out: out/fix-sab-<w>.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { APP, chromium, stepper, wait } from '../../../agv/sa/lib.mjs';

const outDir = new URL('./out/', import.meta.url);
mkdirSync(outDir, { recursive: true });

const btn = (page, name) => page.getByRole('button', { name, exact: true }).first();
const dlg = (page) => page.locator('[role="dialog"]').last();
const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((t) => t.innerText.replace(/\s+/g, ' ').trim()));
const tab = async (page, label) => { await page.getByRole('tab', { name: label, exact: true }).click(); await wait(800); };

async function openOrg(page, id) {
  await page.evaluate((path) => { window.history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')); }, '/platform/customers/' + id);
  await wait(1200);
}

const head = (page) =>
  page.evaluate(() => {
    const h1 = document.querySelector('main h1');
    const card = h1.closest('[class*="rounded-card"]');
    const buttons = [...card.querySelectorAll('button, span.min-h-11')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.innerText.trim(), y: Math.round(r.y), x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height) }; });
    const cs = getComputedStyle(h1);
    return { h1: { fs: cs.fontSize, fw: cs.fontWeight, ls: cs.letterSpacing }, buttons, rows: [...new Set(buttons.map((b) => b.y))].length };
  });

const tabs = (page) =>
  page.evaluate(() => [...document.querySelectorAll('[role="tab"]')].map((b) => { const cs = getComputedStyle(b); return { t: b.innerText, sel: b.getAttribute('aria-selected'), fs: cs.fontSize, fw: cs.fontWeight, color: cs.color, h: Math.round(b.getBoundingClientRect().height) }; }));

/** Frame facts of the open dialog: width, title, sub line, ×, footer alignment, error box place, field heights. */
const frame = (page) =>
  page.evaluate(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].pop();
    const r = d.getBoundingClientRect();
    const rect = (el) => { if (!el) return null; const q = el.getBoundingClientRect(); return { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height) }; };
    const title = d.querySelector('h2');
    const desc = d.querySelector('p[id]');
    const close = d.querySelector('button[aria-label]');
    const submit = d.querySelector('button[type="submit"]');
    const footer = submit?.parentElement;
    const alert = d.querySelector('[role="alert"]');
    const form = d.querySelector('form');
    const fields = [...form.querySelectorAll('input:not([type="radio"]), select, textarea')].map((e) => ({ tag: e.tagName, type: e.type, ...rect(e) }));
    return {
      dialog: { w: Math.round(r.width), right: Math.round(r.right), x: Math.round(r.x) },
      title: title?.innerText, titleFs: title && getComputedStyle(title).fontSize,
      desc: desc?.innerText ?? null, descFs: desc && getComputedStyle(desc).fontSize,
      close: rect(close),
      okRightGap: submit ? Math.round(r.right - submit.getBoundingClientRect().right) : null,
      footerJustify: footer && getComputedStyle(footer).justifyContent,
      alert: alert ? { text: alert.innerText, isLastInForm: form.lastElementChild === alert, ...rect(alert) } : null,
      footerY: footer ? Math.round(footer.getBoundingClientRect().y) : null,
      fields,
    };
  });

async function closeDialog(page) {
  await page.keyboard.press('Escape');
  await wait(400);
  const ask = page.getByRole('button', { name: 'Bəli, bağla' });
  if (await ask.count()) { await ask.click(); await wait(400); }
}

async function run(width, height) {
  const r = { width };
  const step = stepper(r);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    const auditUrls = [];
    page.on('request', (req) => { if (/\/platform\/audit\?/.test(req.url())) auditUrls.push(req.url().split('?')[1]); });
    await page.goto(APP + '/platform/login');
    await page.getByLabel('E-poçt').fill('admin@shoomla.az');
    await page.getByLabel('Şifrə').fill('demo1234');
    await btn(page, 'Daxil ol').click();
    await page.waitForURL(/\/platform$/);
    await wait(1200);

    // G-10 / G-12 h1 / G-8 tabs
    await openOrg(page, 'org-1');
    await step('head.org-1', () => head(page));
    await step('tabs.org-1', () => tabs(page));
    await openOrg(page, 'org-4');
    await step('head.org-4', () => head(page));

    // G-2 / G-3 / G-11 dialogs on org-1: open, empty submit, frame
    await openOrg(page, 'org-1');
    for (const [key, open, ok] of [['enter', 'Profilə daxil ol', 'Sessiyanı başlat'], ['status', 'Dondur', 'Dondur'], ['edit', 'Redaktə et', 'Yadda saxla'], ['lic', 'Lisenziya', 'Yadda saxla']]) {
      await step(`dlg.${key}.open`, async () => { await btn(page, open).click(); await wait(500); return frame(page); });
      await step(`dlg.${key}.emptySubmit`, async () => { await dlg(page).getByRole('button', { name: ok, exact: true }).click(); await wait(400); return frame(page); });
      await closeDialog(page);
    }

    // G-12 notes: too short toast, added toast, «who · when» under the text
    await tab(page, 'Qeydlər');
    await step('notes.tooShort', async () => { await page.locator('main textarea').fill('ab'); await btn(page, 'Qeyd əlavə et').click(); await wait(400); return { toasts: await toasts(page), inlineAlert: await page.locator('main [role="alert"]').count(), kept: await page.locator('main textarea').inputValue() }; });
    await step('notes.added', async () => {
      await page.locator('main textarea').fill('Canlı yoxlama qeydi');
      await btn(page, 'Qeyd əlavə et').click();
      await wait(1200);
      const li = await page.evaluate(() => { const p = [...document.querySelectorAll('main li p')].find((x) => x.innerText === 'Canlı yoxlama qeydi'); const meta = p?.nextElementSibling; return p ? { textY: Math.round(p.getBoundingClientRect().y), metaY: meta && Math.round(meta.getBoundingClientRect().y), meta: meta?.innerText, metaFs: meta && getComputedStyle(meta).fontSize, metaColor: meta && getComputedStyle(meta).color } : null; });
      return { toasts: await toasts(page), li };
    });

    // G-12 history: the request's limit, row count
    await step('history.org-1', async () => { auditUrls.length = 0; await tab(page, 'Platforma tarixçəsi'); await wait(600); return { requests: [...auditUrls], rows: await page.locator('main tbody tr').count() }; });

    // G-12 empty texts (org-3)
    await openOrg(page, 'org-3');
    await step('empty.org-3', async () => {
      const out = {};
      for (const label of ['Qeydlər', 'Platforma tarixçəsi', 'Lisenziya']) { await tab(page, label); out[label] = await page.evaluate(() => document.querySelector('[role="tablist"]').parentElement.innerText.split('Platforma tarixçəsi').slice(1).join('|').replace(/\s+/g, ' ').slice(0, 400)); }
      return out;
    });
    await step('doc', () => page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth })));
    await context.close();
  } finally {
    await browser.close();
  }
  return r;
}

const arg = process.argv[2];
for (const w of arg ? [Number(arg)] : [1280, 390]) {
  const res = await run(w, w <= 480 ? 844 : 900);
  const file = new URL(`fix-sab-${w}.json`, outDir);
  writeFileSync(file, JSON.stringify(res, null, 2));
  console.log('saved', file.pathname);
}
