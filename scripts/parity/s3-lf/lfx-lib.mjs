// Group LF pre-gate reader checks (lfx-*.mjs): helpers on top of the FC / RS / RC ones (scripts/parity/s3-fc/fcx-lib.mjs:
// start, navTo, financeTab, dlg, lines, toasts, step, flat, exportRows, ...). A «RELOAD» line voids a run (the reload
// resets the MSW data): write the output outside the repo while a script runs, copy it into out/ afterwards.
// Usage (library): import { spa, farm, mainLines, termHits, ... } from './lfx-lib.mjs'
import { wait } from '../s3-fc/fcx-lib.mjs';

export * from '../s3-fc/fcx-lib.mjs';

/** Client route change (history push + popstate): the mock state stays. */
export async function spa(p, path) {
  await p.evaluate((to) => { history.pushState({}, '', to); dispatchEvent(new PopStateEvent('popstate')); }, path);
  await p.waitForLoadState('networkidle');
  await wait(p, 1300);
}
/** Header orchard switch by the menu item («Quba», «Şamaxı», «Bütün bağlar»). */
export async function farm(p, name) {
  await p.locator('button[aria-label^="Bağ seçimi"]').first().click();
  await wait(p, 300);
  await p.getByRole('menuitemradio', { name: new RegExp(`^${name}`) }).click();
  await wait(p, 1300);
}
/** Text lines of `main` (or the last visible dialog with scope 'dialog'). */
export const mainLines = (p, scope = 'main', n = 600) => p.evaluate(([scope, n]) => {
  const root = scope === 'dialog'
    ? [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((e) => e.getClientRects().length).at(-1)
    : document.querySelector('main');
  return (root?.innerText ?? '').split('\n').map((t) => t.trim()).filter(Boolean).slice(0, n);
}, [scope, n]);
/** Distinct lines naming a land level, and any raw i18n placeholder left in the text. */
export async function termHits(p, scope = 'main', max = 24) {
  const all = await mainLines(p, scope);
  const words = [...new Set(all.filter((t) => /kvartal|parsel|seksiya|blok/i.test(t)))].slice(0, max);
  const raw = all.filter((t) => /\{\{|\}\}|\$t\(|undefined|NaN/.test(t));
  return raw.length ? { words, raw } : { words };
}
/** Placeholders and labels of the visible inputs of a scope, filtered to the land-level words. */
export const termAttrs = (p, scope = 'main') => p.evaluate((scope) => {
  const root = scope === 'dialog'
    ? [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter((e) => e.getClientRects().length).at(-1)
    : scope === 'header' ? document.querySelector('header') : document.querySelector('main');
  const rx = /kvartal|parsel|seksiya|blok/i;
  return [...(root?.querySelectorAll('input, select, button, [title], [aria-label]') ?? [])]
    .filter((e) => e.getClientRects().length)
    .flatMap((e) => [e.getAttribute('placeholder'), e.getAttribute('title'), e.getAttribute('aria-label'), e.tagName === 'SELECT' ? [...e.options].slice(0, 3).map((o) => o.text).join(' / ') : null])
    .filter((v) => v && rx.test(v))
    .filter((v, i, a) => a.indexOf(v) === i)
    .slice(0, 16);
}, scope);
/** The land KPI cards (text per card). */
export const landKpis = (p) => p.evaluate(() => {
  const label = [...document.querySelectorAll('span')].find((s) => s.innerText.trim() === 'Ümumi ağac');
  const grid = label?.closest('.grid');
  return grid ? [...grid.children].map((c) => c.innerText.replace(/\n/g, ' | ')) : null;
});
/** Land ledger rows «name · trees cell» and the orchard / group summaries (1280), or the phone cards (390). */
export const landTrees = (p) => p.evaluate(() => {
  const table = [...document.querySelectorAll('[role=table]')].find((e) => e.offsetParent);
  const summaries = [...document.querySelectorAll('main span')].filter((s) => s.offsetParent && / ha · .* ağac$/.test(s.innerText.trim()) && s.children.length === 0).map((s) => s.innerText.trim());
  if (table) {
    const rows = [...table.querySelectorAll('[role=row]')].filter((r) => r.querySelector('a')).map((r) => {
      const cells = [...r.querySelectorAll('[role=cell]')];
      return `${cells[0]?.innerText.trim()} | ${cells[5]?.innerText.replace(/\n/g, ' / ')}`;
    });
    return { rows, summaries };
  }
  const cards = [...document.querySelectorAll('main li a')].filter((a) => a.offsetParent).map((a) => a.innerText.replace(/\n/g, ' | ').slice(0, 140));
  return { cards, summaries };
});
/** The kvartal detail «Ölçü» value. */
export const landSize = (p) => p.evaluate(() => {
  const dt = [...document.querySelectorAll('dt')].find((e) => e.innerText.trim() === 'Ölçü');
  return dt?.nextElementSibling?.innerText.trim() ?? null;
});
