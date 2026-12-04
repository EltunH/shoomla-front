// Gate CF1 round 2 (checker): the G-1 opener design on the mock (5173), sahib@, and the G-4 value check. Never confirms.
//   key   : keyboard opens (Enter on the party row, Tab-free focus + Enter on «Sil», Space on a switch), Escape, focus
//   two   : two plain confirms in a row by dispatched (non-focusing) clicks: focus after the 2nd is the 2nd opener
//   value : C22 leave date / C15 source orchard kept after Escape and an outside click, focus after cancel
//   tap   : 390 touch context (hasTouch, isMobile), taps: switch confirm and the party card -> «Sil» delete
//   late  : a dispatched click on a plain control, then later (no click, focus on body) a confirm opened by keyboard
//           focus + Enter on another opener: is anything stale used? (opener = the focused switch, never the 1st click)
// Usage: timeout 280 node scripts/parity/gates/cf/r2-design.mjs <width> [part,...|all]
import { openApp } from '../../proto.mjs';
import { launch } from '../bg5/lock.mjs';
import { show, wait, step, dialog, act, top, btn } from './gate-lib.mjs';

const width = Number(process.argv[2] ?? 1280);
const part = process.argv[3] ?? 'all';
const on = (x) => part === 'all' || part.split(',').includes(x);
const wide = width >= 820;
const noFocusClick = (loc) =>
  loc.evaluate((e) => e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })));
const sws = (p) => p.locator('main [role="switch"][aria-checked="true"]:visible');

const browser = await launch();
const run = (tag, path, fn, opts = {}) =>
  step(tag, async () => {
    let p;
    if (opts.touch) {
      const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true });
      p = await context.newPage();
      await p.goto('http://localhost:5173' + path);
      await p.getByLabel('E-poçt').fill('sahib@shoomla.az');
      await p.getByLabel('Parol').fill('demo1234');
      await p.getByRole('button', { name: 'Daxil ol' }).tap();
      await p.waitForLoadState('networkidle');
    } else p = await openApp(browser, path, width, 900);
    try {
      await wait(p, 1200);
      await fn(p);
    } finally {
      await p.context().close();
    }
  });
const partyName = (p) =>
  wide
    ? p.locator('main tbody tr').nth(1).locator('button:visible').first()
    : p.locator('main button:visible').filter({ hasText: /MMC|ASC|Market/ }).nth(1);

try {
  if (on('key')) await run('KEY', '/registry/customers', async (p) => {
    const row = partyName(p);
    const name = (await row.innerText()).trim();
    await row.focus();
    await p.keyboard.press('Enter');
    await dialog(p).waitFor();
    await wait(p, 500);
    show('KEY detail', { top: await top(p), focus: await act(p) });
    const del = p.locator('[role="dialog"] button:visible').filter({ hasText: /^Sil$/ }).last();
    await del.focus();
    await p.keyboard.press('Enter');
    await wait(p, 700);
    show('KEY confirm', { top: await top(p), focus: await act(p) });
    await p.keyboard.press('Escape');
    await wait(p, 600);
    show('KEY focus after delete confirm Escape', { top: await top(p), focus: await act(p), row: name });
    const s = sws(p).first();
    const label = await s.getAttribute('aria-label');
    await s.focus();
    await p.keyboard.press('Space');
    await dialog(p).waitFor();
    await wait(p, 500);
    show('KEY switch confirm (Space)', { top: await top(p) });
    await p.keyboard.press('Escape');
    await wait(p, 600);
    show('KEY focus after switch confirm Escape', { top: await top(p), focus: await act(p), opener: label });
  });

  if (on('two')) await run('TWO', '/registry/customers', async (p) => {
    const all = sws(p);
    const l1 = await all.nth(0).getAttribute('aria-label');
    const l2 = await all.nth(1).getAttribute('aria-label');
    await noFocusClick(all.nth(0));
    await dialog(p).waitFor();
    await wait(p, 500);
    await p.keyboard.press('Escape');
    await wait(p, 600);
    show('TWO after 1st', { top: await top(p), focus: await act(p), opener1: l1 });
    await p.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await noFocusClick(sws(p).nth(1));
    await dialog(p).waitFor();
    await wait(p, 500);
    show('TWO 2nd confirm', { top: await top(p), focusBefore: 'blurred' });
    await p.keyboard.press('Escape');
    await wait(p, 600);
    show('TWO after 2nd', { top: await top(p), focus: await act(p), opener2: l2 });
    // Two in a row with the 2nd opened by a real (focusing) click right after.
    await sws(p).nth(0).click();
    await dialog(p).waitFor();
    await wait(p, 400);
    await p.mouse.click(4, 4);
    await wait(p, 500);
    await sws(p).nth(1).click();
    await dialog(p).waitFor();
    await wait(p, 400);
    await p.mouse.click(4, 4);
    await wait(p, 600);
    show('TWO real clicks, after 2nd outside click', { top: await top(p), focus: await act(p), opener2: l2 });
  });

  if (on('value')) {
    await run('VALUE-C22', '/registry/staff', async (p) => {
      const s = sws(p).first();
      const label = await s.getAttribute('aria-label');
      await s.click();
      await dialog(p).waitFor();
      await wait(p, 500);
      const date = dialog(p).locator('input[type="date"]').first();
      show('VALUE-C22 date inputs', await dialog(p).locator('input[type="date"]').count());
      await date.fill('2026-10-20');
      await p.keyboard.press('Escape');
      await wait(p, 500);
      show('VALUE-C22 after Escape', { top: await top(p), value: await date.inputValue().catch(() => 'gone') });
      await p.mouse.click(4, 4);
      await wait(p, 500);
      show('VALUE-C22 after outside click', { top: await top(p), value: await date.inputValue().catch(() => 'gone') });
      await dialog(p).locator('button').filter({ hasText: /^Ləğv et$/ }).click();
      await wait(p, 500);
      show('VALUE-C22 cancel', { top: await top(p), focus: await act(p), opener: label, switchChecked: await p.locator(`[aria-label="${label}"]`).first().getAttribute('aria-checked') });
    });
    await run('VALUE-C15', '/registry/users', async (p) => {
      await btn(p, /^Başqa bağdan köçür$/).first().click();
      await dialog(p).waitFor();
      await wait(p, 500);
      const sel = dialog(p).locator('select').first();
      const opts = await sel.locator('option').evaluateAll((os) => os.map((o) => [o.value, o.textContent]));
      show('VALUE-C15 options', opts);
      const pick = opts.map((o) => o[0]).filter(Boolean).at(-1);
      if (pick) await sel.selectOption(pick);
      await p.keyboard.press('Escape');
      await wait(p, 500);
      show('VALUE-C15 after Escape', { top: await top(p), value: await sel.inputValue().catch(() => 'gone'), picked: pick });
      await p.mouse.click(4, 4);
      await wait(p, 500);
      show('VALUE-C15 after outside click', { top: await top(p), value: await sel.inputValue().catch(() => 'gone') });
      await dialog(p).locator('button').filter({ hasText: /^Ləğv et$/ }).click();
      await wait(p, 500);
      show('VALUE-C15 cancel', { top: await top(p), focus: await act(p) });
    });
  }

  if (on('tap')) await run('TAP', '/registry/customers', async (p) => {
    const s = sws(p).first();
    const label = await s.getAttribute('aria-label');
    await s.tap();
    await dialog(p).waitFor();
    await wait(p, 500);
    show('TAP switch confirm', { top: await top(p) });
    await p.keyboard.press('Escape');
    await wait(p, 600);
    show('TAP focus after switch confirm', { top: await top(p), focus: await act(p), opener: label });
    const card = p.locator('main button:visible').filter({ hasText: /MMC|ASC|Market/ }).nth(1);
    const name = (await card.innerText()).trim().split('\n')[0];
    await card.tap();
    await dialog(p).waitFor();
    await wait(p, 700);
    await p.locator('[role="dialog"] button:visible').filter({ hasText: /^Sil$/ }).last().tap();
    await wait(p, 800);
    show('TAP delete confirm', { top: await top(p) });
    await dialog(p).locator('button').filter({ hasText: /^Ləğv et$/ }).tap();
    await wait(p, 600);
    show('TAP focus after delete cancel', { top: await top(p), focus: await act(p), card: name });
  }, { touch: true });

  if (on('late')) await run('LATE', '/registry/customers', async (p) => {
    // A non-focusing click on the 1st row's name opens its detail; Escape. Then a later keyboard open of a switch.
    const first = partyName(p);
    await noFocusClick(first);
    await dialog(p).waitFor();
    await wait(p, 500);
    await p.keyboard.press('Escape');
    await wait(p, 600);
    show('LATE after detail', { top: await top(p), focus: await act(p) });
    const s = sws(p).nth(2);
    const label = await s.getAttribute('aria-label');
    await s.focus();
    await p.keyboard.press('Enter');
    await dialog(p).waitFor();
    await wait(p, 500);
    await p.keyboard.press('Escape');
    await wait(p, 600);
    show('LATE focus after keyboard confirm', { top: await top(p), focus: await act(p), opener: label });
  });
} finally {
  await browser.close();
}
