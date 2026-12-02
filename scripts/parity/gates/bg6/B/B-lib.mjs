// Gate BG6 round 1, checker B: shared helpers for the FC2 tara block (Gəlir drawer) and FC4 weights scripts.
// App helpers sit on ../lib.mjs (sign-in with request / answer / console logs). Failures and delays are put in front of
// the mock with `worker.use` of the module instance the app loaded (page.route never sees MSW-answered requests).
// Usage (library): import { drawer, block, fillSale, inject, ... } from './B-lib.mjs'
export * from '../lib.mjs';
import { wait } from '../lib.mjs';

export const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    console.log(`${tag} FAILED: ${String(e).split('\n')[0]}`);
  }
};
export const drawer = (p) => p.getByRole('dialog', { name: 'Yeni gəlir' });
export const tara = (p) => drawer(p).getByRole('switch');
export const counts = (p) => drawer(p).getByRole('spinbutton', { name: 'Say' });
export const types = (p) => drawer(p).getByRole('combobox', { name: 'Tara növü' });
export const saveBtn = (p) => drawer(p).getByRole('button', { name: 'Gəliri qeyd et' });
export const toastList = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[data-toast]')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()));

/** The tara box: size, switch, rows (type, options, count, segment styles, balance, notes), the save button. */
export const block = (p) =>
  p.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].at(-1);
    const sw = d?.querySelector('button[role=switch]');
    const save = d && [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Gəliri qeyd et');
    if (!sw) return { switch: null, saveDisabled: save?.disabled ?? null };
    const box = sw.parentElement;
    const r = box.getBoundingClientRect();
    const track = sw.querySelector('span');
    const st = (el) => {
      if (!el) return null;
      const s = getComputedStyle(el);
      const b = el.getBoundingClientRect();
      return `${Math.round(b.width)}x${Math.round(b.height)} bg ${s.backgroundColor} c ${s.color} ${s.fontSize}/${s.fontWeight}`;
    };
    const rows = [...box.querySelectorAll('select')].map((select) => {
      const row = select.parentElement;
      const [y, n] = [...row.querySelectorAll('button[aria-pressed]')];
      const input = row.querySelector('input');
      return {
        type: select.value ? select.options[select.selectedIndex].text : '',
        options: [...select.options].map((o) => o.text),
        count: input.value,
        placeholder: input.placeholder,
        countBox: st(input),
        y: `${y.getAttribute('aria-pressed')} ${st(y)}`,
        n: `${n.getAttribute('aria-pressed')} ${st(n)}`,
        balance: row.querySelector('span.tnum')?.innerText ?? null,
        rowBox: st(row),
        notes: [...row.parentElement.querySelectorAll(':scope > p')].map((x) => `${x.innerText} | ${st(x)}`),
      };
    });
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)} bg ${getComputedStyle(box).backgroundColor} border ${getComputedStyle(box).borderTopColor} radius ${getComputedStyle(box).borderRadius} pad ${getComputedStyle(box).padding}`,
      switch: `${sw.getAttribute('aria-checked')} track ${st(track)}`,
      label: st(sw),
      amber: [...box.querySelectorAll(':scope > p')].map((x) => `${x.innerText} | ${st(x)}`),
      rows,
      add: st([...box.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Tara sətri')),
      saveDisabled: save?.disabled ?? null,
      saveBusy: save?.getAttribute('aria-busy') ?? null,
      scrollWidth: document.documentElement.scrollWidth,
    };
  });

export async function openDrawer(p) {
  await p.getByRole('button', { name: 'Yeni gəlir' }).first().click();
  await wait(p, 900);
}
export async function pick(p, label, query, option) {
  await drawer(p).getByRole('combobox', { name: label }).fill(query);
  await wait(p, 400);
  await p.getByRole('option', { name: option }).first().click();
  await wait(p, 300);
}
/** A sale that is ok without tara: Fuji 10 kq × 2 ₼, Bakı Marketləri ASC, paid, received by Elşən Quliyev. */
export async function fillSale(p) {
  await pick(p, /^Məhsul & sort/, 'Fuji', /^Fuji — Alma/);
  await drawer(p).getByRole('textbox', { name: /^Miqdar/ }).fill('10');
  await drawer(p).getByRole('textbox', { name: /^Qiymət/ }).fill('2');
  await pick(p, /^Müştəri/, 'Bakı', /^Bakı Marketləri ASC$/);
  await pick(p, /^Qəbul edən/, 'Elşən', /^Elşən Quliyev$/);
  await wait(p, 1000);
}
/** Puts a handler in front of the mock. `mode`: 'fail' answers `status` + `body`; 'delay' waits `ms` then falls through. */
export const inject = (p, method, path, { mode = 'fail', status = 500, body = {}, ms = 2500 } = {}) =>
  p.evaluate(
    async ({ method, path, mode, status, body, ms }) => {
      const names = performance.getEntriesByType('resource').map((e) => e.name);
      const { worker } = await import(names.find((n) => n.includes('/src/mocks/browser.ts')));
      const { http, HttpResponse } = await import(names.find((n) => n.includes('/node_modules/.vite/deps/msw.js')));
      worker.use(
        http[method](path, async () => {
          if (mode === 'delay') {
            await new Promise((r) => setTimeout(r, ms));
            return undefined;
          }
          return HttpResponse.json(body, { status });
        }),
      );
      return true;
    },
    { method, path, mode, status, body, ms },
  );
export const resetHandlers = (p) =>
  p.evaluate(async () => {
    const names = performance.getEntriesByType('resource').map((e) => e.name);
    const { worker } = await import(names.find((n) => n.includes('/src/mocks/browser.ts')));
    worker.resetHandlers();
  });
