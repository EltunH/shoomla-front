// OB group gate round 2, the checker's own live run (mock app on :5173, must be running). Confirms the round 1 fixes:
// G-1 / G-2 Escape in each open in-form list (focus on a row and on the list's own button; picks stay; the next Escape
// is the dialog's; focus moved out of the open list), the combobox exception and a plain Escape (one Modal, one
// Drawer); G-3 the purchase drawer's ask per field, «Ləğv et», a successful save. Usage:
// node scripts/parity/gates/ob/ob-gate-r2-live.mjs <width> (1280 or 390). Output: out/ob-gate-r2-live-<width>.txt.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../../proto.mjs';

const WIDTH = Number(process.argv[2] ?? 1280);
const HEIGHT = WIDTH < 500 ? 844 : 900;
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(OUT, { recursive: true });
const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';
const lines = [];
const log = (line) => {
  lines.push(line);
  console.log(line);
};
const step = async (name, fn) => {
  try {
    await fn();
  } catch (error) {
    log(`${name} ERROR: ${String(error.message).split('\n')[0]}`);
  }
};

const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/agronomy', WIDTH, HEIGHT);
  const base = page.url().split('/agronomy')[0];
  const dialogs = () => page.locator('[role="dialog"]').count();
  const ask = page.getByRole('dialog', { name: ASK });
  const settle = () => page.waitForTimeout(350);
  const focusTag = () =>
    page.evaluate(() => {
      const el = document.activeElement;
      return `${el?.tagName}${el?.getAttribute('aria-pressed') ? ' pressed=' + el.getAttribute('aria-pressed') : ''}${el?.getAttribute('aria-expanded') ? ' expanded=' + el.getAttribute('aria-expanded') : ''} text=${(el?.textContent ?? '').trim().slice(0, 30)}`;
    });
  const closeAll = async () => {
    for (let i = 0; i < 4 && (await dialogs()); i += 1) {
      if (await ask.count()) await ask.getByRole('button', { name: 'Bəli, bağla' }).click();
      else await page.keyboard.press('Escape');
      await settle();
    }
  };

  await step('A', async () => {
    // Agronomy «Yeni tövsiyə» (Modal).
    const openForm = async () => {
      await page.getByRole('button', { name: '+ Tövsiyə yaz' }).click();
      const form = page.getByRole('dialog', { name: 'Yeni tövsiyə', includeHidden: true });
      await form.waitFor();
      return form;
    };
    let form = await openForm();
    await page.keyboard.press('Escape');
    await settle();
    log(`A0 clean «Yeni tövsiyə», plain Escape: dialogs = ${await dialogs()}, ask = ${await ask.count()}`);
    form = await openForm();
    await form.getByLabel(/^Kvartal/).selectOption('f1k1');
    const button = form.getByRole('button', { name: /^Bütün sortlar/ });
    await button.click();
    const list = form.getByRole('group', { name: /^Sort/ });
    await list.waitFor();
    log(`A1 list open by click, focus = ${await focusTag()}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`A1   Escape (focus on the list's button, form changed by the kvartal): list = ${await list.count()}, ask = ${await ask.count()}, form = ${await form.count()}`);
    await form.locator('button[aria-expanded]').first().click();
    await list.waitFor();
    const row = list.getByRole('button', { pressed: false }).first();
    const rowName = (await row.textContent()).trim();
    await row.click();
    log(`A2 row «${rowName}» picked, focus = ${await focusTag()}`);
    await page.keyboard.press('Escape');
    await settle();
    const head = form.locator('button[aria-expanded]').first();
    log(`A2   Escape (focus on a row): list = ${await list.count()}, ask = ${await ask.count()}, form = ${await form.count()}, list button text = «${(await head.textContent()).trim()}», expanded = ${await head.getAttribute('aria-expanded')}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`A2   next Escape (list closed, changed): ask = ${await ask.count()}`);
    if (await ask.count()) await ask.getByRole('button', { name: 'Formaya qayıt' }).click();
    await settle();
    log(`A2   «Formaya qayıt»: ask = ${await ask.count()}, form = ${await form.count()}, picks = «${(await head.textContent()).trim()}»`);
    // Edge: the list open, the focus moved to another field of the form (the list stays open), Escape.
    await head.click();
    await list.waitFor();
    await form.getByLabel(/^Kvartal/).focus();
    log(`A3 list open, focus moved to the Kvartal select: list = ${await list.count()}, focus = ${await focusTag()}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`A3   Escape: list in DOM (css) = ${await form.locator('[role="group"].shadow-dropdown').count()}, ask = ${await ask.count()}, form = ${await form.count()}`);
    // Edge: a click on the list's own padding / empty dialog area (no focusable target).
    await closeAll();
    log(`A    end: dialogs = ${await dialogs()}`);
  });

  await step('B', async () => {
    // «Günlük davamiyyət» (Modal): a staff picked from the open search list.
    await page.goto(`${base}/field-work`);
    await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
    await page.getByRole('button', { name: 'Davamiyyət yaz' }).click();
    const form = page.getByRole('dialog', { name: 'Günlük davamiyyət' });
    await form.waitFor();
    await settle();
    const search = form.getByLabel(/^işçi axtar/);
    await search.click();
    await settle();
    const list = form.locator('.shadow-dropdown');
    log(`B0 list open: rows = ${await list.locator('button[aria-pressed]').count()}, pressed = ${await list.locator('button[aria-pressed="true"]').count()}`);
    const row = list.locator('button[aria-pressed]').first();
    const rowName = (await row.textContent()).trim();
    await row.click();
    await settle();
    log(`B1 staff «${rowName}» picked in the open list, focus = ${await focusTag()}, list = ${await list.count()}`);
    await page.keyboard.press('Escape');
    await settle();
    const pickedNow = await form.getByText(rowName, { exact: false }).count();
    log(`B1   Escape (focus on a row): list = ${await list.count()}, ask = ${await ask.count()}, form = ${await form.count()}, staff selected text = «${(await form.getByText(/seçilib|\d+ \/ \d+/).first().textContent().catch(() => '?'))}», name shown = ${pickedNow}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`B1   next Escape (changed): ask = ${await ask.count()}`);
    if (await ask.count()) await ask.getByRole('button', { name: 'Formaya qayıt' }).click();
    await settle();
    // Edge: open list, focus moved out (the note field), Escape.
    await search.click();
    await settle();
    await form.locator('textarea').first().focus().catch(() => undefined);
    log(`B2 list open, focus moved = ${await focusTag()}, list = ${await list.count()}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`B2   Escape: list = ${await list.count()}, ask = ${await ask.count()}, form = ${await form.count()}`);
    await closeAll();
  });

  await step('C', async () => {
    // «Yeni əməliyyat» plan drawer (Drawer).
    await page.goto(`${base}/field-work`);
    const openDrawer = async () => {
      await page.getByRole('button', { name: 'Yeni iş qeydi' }).click();
      const drawer = page.getByRole('dialog', { name: 'Yeni əməliyyat', includeHidden: true });
      await drawer.waitFor();
      await page.waitForTimeout(1200);
      return drawer;
    };
    let drawer = await openDrawer();
    await page.keyboard.press('Escape');
    await settle();
    log(`C0 clean drawer, plain Escape: dialogs = ${await dialogs()}, ask = ${await ask.count()}`);
    drawer = await openDrawer();
    // Combobox exception: a FormSearchSelect in the drawer.
    const combo = drawer.locator('[role="combobox"][aria-expanded]').first();
    log(`C1 comboboxes in the drawer = ${await drawer.getByRole('combobox').count()}, first = «${await combo.getAttribute('aria-label') ?? ''}»`);
    await combo.click();
    await settle();
    log(`C1   opened: expanded = ${await combo.getAttribute('aria-expanded')}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`C1   Escape: expanded = ${await combo.getAttribute('aria-expanded')}, drawer = ${await drawer.count()}, ask = ${await ask.count()}`);
    const sorts = drawer.getByRole('button', { name: 'Sort: Bütün sortlar' });
    await sorts.click();
    const sortsRow = drawer.locator('.shadow-dropdown').getByRole('button', { pressed: false }).first();
    const sortName = (await sortsRow.textContent()).trim();
    await sortsRow.click();
    log(`C2 sort «${sortName}» picked, focus = ${await focusTag()}`);
    await page.keyboard.press('Escape');
    await settle();
    const sortsHead = drawer.getByRole('button', { name: /^Sort:/ });
    log(`C2   Escape (focus on a row): head = «${(await sortsHead.textContent()).trim()}», expanded = ${await sortsHead.getAttribute('aria-expanded')}, drawer = ${await drawer.count()}, ask = ${await ask.count()}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`C2   next Escape (sort picked = changed): ask = ${await ask.count()}`);
    if (await ask.count()) await ask.getByRole('button', { name: 'Formaya qayıt' }).click();
    await settle();
    await drawer.getByRole('button', { name: 'Aylıq maaşlı' }).click();
    const names = drawer.getByRole('button', { name: 'işçiləri adbaad seç…' });
    await names.click();
    log(`C3 names list opened, focus = ${await focusTag()}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`C3   Escape (focus on the list's button): expanded = ${await names.getAttribute('aria-expanded')}, drawer = ${await drawer.count()}, ask = ${await ask.count()}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`C3   next Escape: ask = ${await ask.count()}`);
    if (await ask.count()) await ask.getByRole('button', { name: 'Bəli, bağla' }).click();
    await settle();
    log(`C    after «Bəli, bağla»: dialogs = ${await dialogs()}`);
    await closeAll();
  });

  await step('D', async () => {
    // Materials «Alış» (PurchaseDrawer).
    await page.goto(`${base}/materials`);
    const open = async () => {
      await page.getByRole('button', { name: 'Alış', exact: true }).first().click();
      const drawer = page.getByRole('dialog', { name: 'Yeni anbar elementi', includeHidden: true });
      await drawer.waitFor();
      await settle();
      return drawer;
    };
    const outside = async (drawer) => {
      if (WIDTH >= 1000) await page.mouse.click(4, 4);
      else await drawer.getByRole('button', { name: 'Bağla' }).first().click();
      await settle();
    };
    const how = WIDTH >= 1000 ? 'outside click' : '×';
    let drawer = await open();
    // Combobox exception: the material search list.
    const material = drawer.getByRole('combobox').first();
    await material.click();
    await settle();
    log(`D0 material combobox opened: expanded = ${await material.getAttribute('aria-expanded')}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`D0   Escape: expanded = ${await material.getAttribute('aria-expanded')}, drawer = ${await drawer.count()}, ask = ${await ask.count()}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`D0   next Escape (clean): dialogs = ${await dialogs()}, ask = ${await ask.count()}`);
    // Each lost field alone asks.
    const cases = [
      ['price', async (d) => d.getByLabel(/^Alış qiyməti/).fill('3')],
      ['date', async (d) => d.getByLabel(/^Tarix/).fill('2026-12-01')],
      [
        'credit: price, due date, beh typed, then price cleared (due / beh hidden, still set)',
        async (d) => {
          await d.getByLabel(/^Ödəniş/).selectOption('CREDIT');
          await d.getByLabel(/^Alış qiyməti/).fill('3');
          await d.getByLabel(/^Gözlənilən ödəniş tarixi/).fill('2026-12-30');
          await d.getByLabel(/^Beh/).fill('1');
          await d.getByLabel(/^Alış qiyməti/).fill('');
        },
      ],
    ];
    for (const [name, change] of cases) {
      drawer = await open();
      await change(drawer);
      await outside(drawer);
      log(`D1 ${name} changed, ${how}: ask = ${await ask.count()}, drawer = ${await drawer.count()}`);
      if (await ask.count()) await ask.getByRole('button', { name: 'Bəli, bağla' }).click();
      await settle();
      await closeAll();
    }
    // Supplier picked from its search list.
    drawer = await open();
    log(`D2 search lists in the drawer = ${await drawer.locator('[role="combobox"][aria-expanded]').count()}`);
    const supplier = drawer.locator('[role="combobox"][aria-expanded]').last();
    await supplier.click();
    await settle();
    log(`D2 supplier list open: options = ${await page.getByRole('option').count()}`);
    // A quick-added supplier (the add row of the search list) is picked like a choice.
    await supplier.fill('R2 Firma');
    await settle();
    await page.getByRole('button', { name: /R2 Firma.*yeni təchizatçı/ }).click();
    await page.waitForTimeout(1200);
    log(`D2 quick-added supplier: value = «${await supplier.inputValue()}», ask = ${await ask.count()}`);
    await drawer.getByRole('button', { name: 'Ləğv et' }).click();
    await settle();
    log(`D2   «Ləğv et»: ask = ${await ask.count()}, drawer = ${await drawer.count()}`);
    if (await ask.count()) await ask.getByRole('button', { name: 'Bəli, bağla' }).click();
    await settle();
    await closeAll();
    // Pay (a kept field) to CREDIT, beh typed: asks; Pay kept on reopen after «Bəli, bağla».
    drawer = await open();
    await drawer.getByLabel(/^Ödəniş/).selectOption('CREDIT');
    await drawer.getByLabel(/^Miqdar/).fill('2');
    await drawer.getByLabel(/^Alış qiyməti/).fill('10');
    await settle();
    const advance = drawer.getByLabel(/^Beh/);
    log(`D3 credit priced: beh field = ${await advance.count()}`);
    await drawer.getByLabel(/^Miqdar/).fill('');
    await drawer.getByLabel(/^Alış qiyməti/).fill('');
    await page.keyboard.press('Escape');
    await settle();
    log(`D3   qty / price typed and cleared, Pay changed only, Escape: dialogs = ${await dialogs()}, ask = ${await ask.count()}`);
    drawer = await open();
    log(`D3   reopened: Ödəniş = ${await drawer.getByLabel(/^Ödəniş/).inputValue()}`);
    await drawer.getByLabel(/^Ödəniş/).selectOption('RETRO');
    // A successful save closes without the ask (RETRO: no money, no persons).
    await material.click();
    await page.getByRole('option').first().click();
    await drawer.getByLabel(/^Miqdar/).fill('2');
    await drawer.getByLabel(/^Alış qiyməti/).fill('3');
    await settle();
    const save = drawer.getByRole('button', { name: 'Yadda saxla' });
    await page.waitForTimeout(900);
    log(`D4 RETRO filled: save enabled = ${await save.isEnabled()}`);
    await save.click();
    await page.waitForTimeout(1500);
    log(`D4   save: dialogs = ${await dialogs()}, ask = ${await ask.count()}, toast = «${(await page.locator('[data-sonner-toast], [role="status"]').first().textContent().catch(() => '?'))?.trim().slice(0, 60)}»`);
    await closeAll();
  });
  await page.context().close();
} finally {
  writeFileSync(join(OUT, `ob-gate-r2-live-${WIDTH}.txt`), lines.join('\n') + '\n');
  await browser.close();
}
