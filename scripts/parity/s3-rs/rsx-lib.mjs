// Group RS pre-gate reader checks (rsx-*.mjs): helpers on top of the group RC ones (scripts/parity/s3-rc/rcx-lib.mjs:
// start, navTo, registryTab, financeTab, pickFarm, ...). A «RELOAD» line voids a run (the reload resets the MSW data):
// write the output outside the repo while a script runs, copy it into out/ afterwards.
// Usage (library): import { pickers, ... } from './rsx-lib.mjs'
import { dlg, wait } from '../s3-rc/rcx-lib.mjs';

export * from '../s3-rc/rcx-lib.mjs';

/** Text lines of a locator. */
export const textOf = async (loc) => (await loc.innerText()).split('\n').map((t) => t.trim()).filter(Boolean);

/**
 * Every visible picker of the host (the last dialog unless given): a native select gives its option texts, a
 * combobox is opened and its visible options read, then closed with Tab. Keys «{label}». Options filtered by `rx`.
 */
export async function pickers(p, rx, host = dlg(p)) {
  const out = {};
  const label = (e) => e.evaluate((x) => x.getAttribute('aria-label') ?? x.labels?.[0]?.innerText?.trim() ?? x.id);
  const selects = host.locator('select');
  for (let i = 0; i < (await selects.count()); i += 1) {
    const s = selects.nth(i);
    if (!(await s.isVisible())) continue;
    const opts = (await s.evaluate((x) => [...x.options].map((o) => o.text))).filter((t) => rx.test(t));
    out[`select ${await label(s)}`] = opts;
  }
  const combos = host.locator('input[role="combobox"]');
  for (let i = 0; i < (await combos.count()); i += 1) {
    const c = combos.nth(i);
    if (!(await c.isVisible()) || (await c.isDisabled())) continue;
    await c.click().catch(() => {}); await wait(p, 300);
    const opts = (await p.locator('[role="option"]:visible').allInnerTexts()).map((t) => t.trim()).filter((t) => rx.test(t));
    out[`combo ${await label(c)}`] = opts;
    await c.press('Tab').catch(() => {}); await wait(p, 150);
  }
  return out;
}

/** Closes every open dialog with Escape (and a leave confirm when one asks). */
export async function closeAll(p) {
  const open = p.locator('[role="dialog"], [role="alertdialog"], div.fixed.inset-0[data-state="open"]');
  for (let i = 0; i < 4 && (await open.count()); i += 1) {
    await p.keyboard.press('Escape'); await wait(p, 400);
    const leave = dlg(p).getByRole('button', { name: /^(Çıx|Bəli|Bağla|Çıxmaq)$/ }).first();
    if (await leave.count()) { await leave.click().catch(() => {}); await wait(p, 300); }
  }
}
