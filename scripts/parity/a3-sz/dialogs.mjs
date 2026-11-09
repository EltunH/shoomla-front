// A3-SZ: the three season dialogs (sort modal, «Sezonu bağla», «Yenidən aç») on the prototype or the app.
// Map: wiki/prototype/Season Dialogs Logic.md. Usage: SHOOMLA_OWNER_DATA=<file> node scripts/parity/a3-sz/dialogs.mjs [proto|app] [width]
import { chromium, openApp, openProto, protoNav } from '../a3-pl/gate/h.mjs';

const side = process.argv[2] ?? 'proto';
const width = Number(process.argv[3] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const browser = await chromium.launch();

/** The open dialog: title, every text line, inputs, buttons with colours. */
const dialog = (p) =>
  p.evaluate(() => {
    const vis = (e) => e && e.offsetParent !== null;
    const roots = [...document.querySelectorAll('[role="dialog"], div')].filter(
      (e) => e.innerText.trim() && (e.getAttribute('role') === 'dialog' || (getComputedStyle(e).position === 'fixed' && getComputedStyle(e).backgroundColor === 'rgba(15, 23, 42, 0.45)')),
    );
    const root = document.querySelector('[role="dialog"]') ?? roots.at(-1);
    if (!root) return null;
    const card = root.getAttribute('role') === 'dialog' ? root : (root.querySelector('div') ?? root);
    const r = card.getBoundingClientRect();
    return {
      box: `${Math.round(r.width)}x${Math.round(r.height)}`,
      text: root.innerText.split('\n').map((t) => t.trim()).filter(Boolean),
      inputs: [...root.querySelectorAll('input, textarea')].filter(vis).map((i) => `${i.type || 'textarea'}=${i.value}|${i.placeholder}`),
      buttons: [...root.querySelectorAll('button')].filter(vis).map((b) => {
        const c = getComputedStyle(b);
        return `${b.innerText.trim()} ${c.backgroundColor} ${c.color} ${c.cursor}${b.disabled ? ' disabled' : ''}`;
      }),
    };
  });

try {
  const p = side === 'app' ? await openApp(browser, '/plantings', width, 900, 'sahib@shoomla.az') : await openProto(browser, width);
  if (side === 'proto') await protoNav(p, width);
  await p.waitForTimeout(800);
  await p.getByRole('button', { name: /İdarə et/ }).first().click();
  await p.waitForTimeout(600);
  // Sort modal: the first sort row of the first block.
  const rows = p.locator(side === 'app' ? '[data-season-sort-row]' : '.agri-row').filter({ hasText: /davam edir|bitdi|pəncərə/ });
  show('sort rows', await rows.count());
  if (await rows.count()) {
    await rows.first().click();
    await p.waitForTimeout(500);
    show('S1 sort modal', await dialog(p));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    show('S2 after Escape open', Boolean(await dialog(p)));
    await p.mouse.click(5, 5);
    await p.waitForTimeout(300);
    show('S3 after outside click open', Boolean(await dialog(p)));
    const close = p.getByRole('button', { name: /^Bağla$/ });
    // Only inside a dialog: since 63a03f4 the Sezonlar strip toggle is a «Bağla» too (regression pass 2026-11-08).
    if ((await dialog(p)) && (await close.count())) await close.last().click();
    await p.waitForTimeout(300);
  }
  // Close dialog.
  await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
  await p.waitForTimeout(600);
  show('C1 close open', await dialog(p));
  const date = p.locator('input[type="date"]').last();
  for (const v of ['2099-01-01', '2000-01-01', '']) {
    await date.fill(v);
    await p.waitForTimeout(400);
    show(`C2 end «${v}»`, (await dialog(p))?.text.filter((t) => /tarix|Növbəti|→/.test(t)));
  }
  await date.fill(new Date().toISOString().slice(0, 10));
  await p.waitForTimeout(300);
  const reason = p.locator('textarea').last();
  if (await reason.count()) {
    for (const v of ['ab', 'abc']) {
      await reason.fill(v);
      await p.waitForTimeout(300);
      show(`C3 reason «${v}»`, (await dialog(p))?.buttons);
    }
  }
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  show('C4 after Escape open', Boolean(await dialog(p)));
  await p.getByRole('button', { name: /^Ləğv$/ }).last().click().catch(() => {});
  await p.waitForTimeout(300);
  if (process.argv[4] === 'close') {
    // Close the season (reason «abc»), so its archive row and «Yenidən aç» exist.
    await p.getByRole('button', { name: /^Sezonu bağla$/ }).first().click();
    await p.waitForTimeout(500);
    if (await p.locator('textarea').count()) await p.locator('textarea').last().fill('abc');
    await p.waitForTimeout(300);
    await p.getByRole('button', { name: /^Sezonu bağla$/ }).last().click();
    await p.waitForTimeout(800);
    show('C5 after save: dialog open', Boolean(await dialog(p)));
    show('C5 toasts', await p.evaluate(() => [...document.querySelectorAll('div')].filter((e) => e.offsetParent && e.children.length < 3 && /^W*Sezon (bağlandı|yenidən açıldı)W*$/.test(e.innerText.trim())).map((e) => e.innerText.trim())));
  }
  // Reopen: archive of the first block that has one.
  const arch = p.getByRole('button', { name: /Arxiv: \d+ bağlı sezon/ });
  show('archives', await arch.count());
  if (await arch.count()) {
    await arch.first().click();
    await p.waitForTimeout(400);
    const re = p.getByRole('button', { name: /^Yenidən aç$/ });
    show('reopen buttons', await re.count());
    if (await re.count()) {
      await re.first().click();
      await p.waitForTimeout(500);
      show('R1 reopen open', await dialog(p));
      for (const v of ['ab', 'abc']) {
        await p.locator('textarea').last().fill(v);
        await p.waitForTimeout(300);
        show(`R2 reason «${v}»`, (await dialog(p))?.buttons);
      }
    }
  }
} finally {
  await browser.close();
}
