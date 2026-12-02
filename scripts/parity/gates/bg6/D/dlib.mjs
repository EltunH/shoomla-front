// Gate BG6 checker D: shared helpers for the «Bütün bağlar» view-only (BW7), role and party-balance checks in Maliyyə.
// Read only: writes only to the page's own MSW mock. Outputs go outside the repo (the caller redirects stdout).
export * from '../lib.mjs';
import { show, wait } from '../lib.mjs';

export const TABS = ['income', 'opex', 'cash', 'cost-price', 'capex', 'shipments', 'storage-lots', 'write-offs'];
// Maliyyə write labels (az): primaries, kassa, balances, voids, value, close / reopen, lock, salary, capital.
export const WRITE =
  /^(\+ ?)?(Yeni|Sərmayə əlavə et|Kassa əməliyyatı|Kassanı say|Qaytar|Təsdiqlə|Ödə$|Ödəniş al$|İlkin qalıq|Maaş hesabla|Dəyiş$|Xərc əlavə et|Yekunlaşdır|Yenidən aç|Tarixi düzəlt|.*dəyər$|Saxla$|Kilidi götür|işçi)|ləğv et|— sil$|Ödənişi ləğv|sonlandır/i;

export const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
  }
};

/** Write controls, danger × buttons, enabled inputs, callouts and overflow in `main` or the last dialog. */
export const state = (p, scope = 'main') =>
  p.evaluate(
    ({ src, scope }) => {
      const re = new RegExp(src, 'i');
      const dialogs = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].filter((e) => e.getClientRects().length);
      const root = scope === 'dialog' ? dialogs.at(-1) : document.querySelector('main');
      if (!root) return null;
      const visible = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      const writes = {};
      let danger = 0;
      for (const b of root.querySelectorAll('button')) {
        if (!visible(b)) continue;
        const label = (b.innerText.trim() || b.getAttribute('aria-label') || b.title || '').replace(/\s+/g, ' ');
        const aria = b.getAttribute('aria-label') ?? '';
        if (/border-danger-border/.test(b.className)) danger += 1;
        if (!re.test(label) && !re.test(aria) && !re.test(b.title ?? '')) continue;
        const key = `${label.slice(0, 40)}${b.disabled ? ' (disabled)' : ''}`;
        writes[key] = (writes[key] ?? 0) + 1;
      }
      const inputs = [...root.querySelectorAll('input:not([type=hidden]):not([type=search]), textarea, select')]
        .filter((i) => visible(i) && !i.disabled && !i.readOnly && !/axtar|search/i.test(`${i.placeholder} ${i.getAttribute('aria-label') ?? ''}`))
        .map((i) => i.getAttribute('aria-label') || i.name || i.id || i.type);
      const callouts = [...root.querySelectorAll('.rounded-callout, [role=status], [role=note]')]
        .filter(visible)
        .map((c) => {
          const r = c.getBoundingClientRect();
          return `${c.innerText.trim().replace(/\s+/g, ' ').slice(0, 110)} | ${Math.round(r.width)}x${Math.round(r.height)}`;
        });
      return {
        writes,
        dangerX: danger,
        enabledInputs: inputs,
        callouts,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    },
    { src: WRITE.source, scope },
  );

/** Visible text of `main` (or the last dialog), one line, cut. */
export const text = (p, scope = 'main', n = 500) =>
  p.evaluate(
    ({ scope, n }) => {
      const dialogs = [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].filter((e) => e.getClientRects().length);
      const root = scope === 'dialog' ? dialogs.at(-1) : document.querySelector('main');
      return root ? root.innerText.replace(/\s*\n+\s*/g, ' | ').slice(0, n) : null;
    },
    { scope, n },
  );

export const openDialogs = (p) =>
  p.evaluate(() => [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].filter((e) => e.getClientRects().length).length);

/** Closes every open dialog with Escape (max 4). */
export async function closeAll(p) {
  for (let i = 0; i < 4 && (await openDialogs(p)); i += 1) {
    await p.keyboard.press('Escape');
    await wait(p, 350);
  }
  // A dialog that keeps Escape (prototype rule): its own close / cancel button.
  for (let i = 0; i < 4 && (await openDialogs(p)); i += 1) {
    const d = p.locator('[role=dialog]:visible, [role=alertdialog]:visible').last();
    const b = d.getByRole('button', { name: /^(Bağla|Ləğv et|Imtina|İmtina)$/ }).last();
    if (!(await b.count())) break;
    await b.click();
    await wait(p, 400);
  }
}
