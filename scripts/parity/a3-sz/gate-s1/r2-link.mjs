// Gate A3-SZ S1 round 2 (G-6): «İlk qeydi aç» on both sides: time until the detail shows, its buttons, then closing
// it (Escape, then its close control): which dialog is left, the URL, the «Sezonlar» panel; then «Sezonu bağla» again.
// Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/gate-s1/r2-link.mjs [proto|app] [width] [fail]
// fail (app only): the field-work lookups (task types) answer 500 through the running MSW worker.
import { chromium, open, openClose, pendingWork, read, show } from './lib.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const fail = process.argv[4] === 'fail';
const browser = await chromium.launch();
const dialogs = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    return [...document.querySelectorAll('[role="dialog"], div')]
      .filter((e) => vis(e) && (e.getAttribute('role') === 'dialog' || (getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42/.test(getComputedStyle(e).backgroundColor))))
      .filter((e, _, all) => !all.some((o) => o !== e && o.contains(e)))
      .map((e) => e.innerText.trim().split('\n').slice(0, 3).join(' | ').slice(0, 120));
  });
const buttonsOf = (p) =>
  p.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    const top = [...document.querySelectorAll('[role="dialog"], div')].filter((e) => vis(e) && (e.getAttribute('role') === 'dialog' || (getComputedStyle(e).position === 'fixed' && /rgba\(15, 23, 42/.test(getComputedStyle(e).backgroundColor)))).at(-1);
    return top ? [...top.querySelectorAll('button')].filter(vis).map((b) => b.innerText.trim() || b.getAttribute('aria-label')) : null;
  });
const panel = (p) => p.evaluate(() => /Sezonlar/.test(document.body.innerText) && document.body.innerText.match(/Sezonu bağla/g)?.length);
try {
  const p = await open(browser, side, width, { mutate: pendingWork });
  if (fail) {
    await p.evaluate(async () => {
      const src = await (await fetch('/src/mocks/handlers/plantings.ts')).text();
      const { http, HttpResponse } = await import(src.match(/from "(\/node_modules\/\.vite\/deps\/msw\.js\?v=[^"]+)"/)[1]);
      const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/mocks/browser.ts'));
      const { worker } = await import(new URL(url).pathname + new URL(url).search);
      worker.use(http.get('*/task-types', () => HttpResponse.json({ error: { code: 'INTERNAL', message: 'x' } }, { status: 500 })));
    });
  }
  await openClose(p);
  const t0 = Date.now();
  await p.getByRole('button', { name: 'İlk qeydi aç' }).click();
  let shownAt = null;
  for (let i = 0; i < 40; i++) {
    const d = await dialogs(p);
    if (d.length && !/sezonu bağla/.test(d[0])) { shownAt = Date.now() - t0; break; }
    await p.waitForTimeout(50);
  }
  await p.waitForTimeout(fail ? 3000 : 400);
  show('detail shown after ms', shownAt);
  show('dialogs', await dialogs(p));
  show('detail buttons', await buttonsOf(p));
  show('url', p.url());
  show('toasts', await p.evaluate(() => [...document.querySelectorAll('[data-sonner-toast], [data-toaster] > *')].map((e) => e.innerText.trim()).slice(0, 3)));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  show('after Escape dialogs', await dialogs(p));
  const left = await dialogs(p);
  if (left.length) {
    const btns = await buttonsOf(p);
    const close = btns?.find((b) => /Bağla|×|✕|Close/i.test(b ?? ''));
    show('close control', close);
    if (close) await p.getByRole('button', { name: close, exact: true }).last().click().catch(() => {});
    await p.waitForTimeout(500);
    show('after close control dialogs', await dialogs(p));
  }
  show('url after', p.url());
  show('panel «Sezonu bağla» count', await panel(p));
  await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
  await p.waitForTimeout(900);
  show('«Sezonu bağla» again: close dialog', (await read(p))?.title?.text ?? null);
  show('«Sezonu bağla» again: dialogs', await dialogs(p));
  await p.getByRole('button', { name: /^Sezonu bağla$/ }).nth(1).click({ timeout: 3000 }).catch((e) => show('second block click', e.message.split('\n')[0]));
  await p.waitForTimeout(900);
  show('second block «Sezonu bağla»: dialogs', await dialogs(p));
} finally {
  await browser.close();
}
