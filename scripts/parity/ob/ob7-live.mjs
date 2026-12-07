// OB7 own live run (docs/inventory/drafts/ob7-finance-a.md): the finance drawers and dialogs on the close rule (owner
// Q717 a), at 1280 and 390. One drawer and one dialog: «Yeni məsrəf» (useChanged, the picker list Escape) and «Kassa
// sayımı» (typed count); at 1280 also «Ödə» from a Məsrəf row, prefilled and refilled by the backend, untouched
// (Q722 a). Mock dev server on :5173 must be running. Output: scripts/parity/ob/out/ob7-live-<width>.txt and screenshots
// of the ask.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(OUT, { recursive: true });
const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';

/** L1 .. L4 for one form: clean Escape / outside click close; typed Escape asks (its box); back keeps; outside click and the footer cancel ask; «Bəli, bağla» closes. */
async function closeRule(page, width, log, tag, { title, openIt, field, typed, cancel, outside = true }) {
  const form = page.getByRole('dialog', { name: title });
  const ask = page.getByRole('dialog', { name: ASK });
  const dialogCount = () => page.locator('[role="dialog"]').count();
  const open = async () => {
    await openIt();
    await form.waitFor();
    await page.waitForTimeout(300);
  };
  await open();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  log(`${tag} L1 clean Escape: dialogs after = ${await dialogCount()} (expect 0)`);
  if (outside) {
    await open();
    await page.mouse.click(4, 4);
    await page.waitForTimeout(400);
    log(`${tag}    clean outside click: dialogs after = ${await dialogCount()} (expect 0)`);
  } else {
    log(`${tag}    outside click: n-a (the drawer is full width below 768 px, no outside area)`);
  }

  await open();
  const input = field(form);
  await input.fill(typed);
  await page.keyboard.press('Escape');
  await ask.waitFor();
  const box = await ask.boundingBox();
  const back = ask.getByRole('button', { name: 'Formaya qayıt' });
  const yes = ask.getByRole('button', { name: 'Bəli, bağla' });
  log(
    `${tag} L2 dirty Escape: ask visible = ${await ask.isVisible()}, card x=${box.x} w=${box.width} h=${Math.round(box.height)}, inside viewport = ${box.x >= 0 && box.x + box.width <= width}, back visible = ${await back.isVisible()}, yes visible = ${await yes.isVisible()}`,
  );
  await page.screenshot({ path: join(OUT, `ob7-ask-${tag}-${width}.png`) });
  await back.click();
  await page.waitForTimeout(300);
  log(`${tag} L3 back: ask = ${await ask.count()}, form open = ${await form.isVisible()}, text kept = ${JSON.stringify(await input.inputValue())}`);
  if (outside) {
    await page.mouse.click(4, 4);
    await ask.waitFor();
    log(`${tag} L4 dirty outside click: ask visible = ${await ask.isVisible()}`);
    await back.click();
  }
  await form.getByRole('button', { name: cancel }).last().click();
  await ask.waitFor();
  log(`${tag}    footer «${cancel}» dirty: ask visible = ${await ask.isVisible()}`);
  await yes.click();
  await page.waitForTimeout(400);
  log(`${tag}    «Bəli, bağla»: dialogs after = ${await dialogCount()} (expect 0)`);
}

const browser = await chromium.launch();
try {
  for (const width of [1280, 390]) {
    const lines = [];
    const log = (line) => lines.push(line);
    const page = await openApp(browser, '/finance?tab=opex', width, 900);
    const base = page.url().split('/finance')[0];
    const dialogCount = () => page.locator('[role="dialog"]').count();
    const openExpense = () => page.getByRole('button', { name: 'Yeni məsrəf', exact: true }).first().click();

    await closeRule(page, width, log, 'expense', {
      title: 'Yeni məsrəf',
      openIt: openExpense,
      field: (form) => form.getByRole('textbox', { name: /^Məbləğ/ }).first(),
      typed: '15',
      cancel: 'Ləğv et',
      outside: width >= 768,
    });

    // L5 an open picker list in a changed drawer: Escape closes the list only, no ask.
    await openExpense();
    const drawer = page.getByRole('dialog', { name: 'Yeni məsrəf' });
    await drawer.waitFor();
    await drawer.getByRole('textbox', { name: /^Məbləğ/ }).first().fill('15');
    const picker = drawer.getByRole('combobox', { name: /Tapşırıq verən/ });
    await picker.click();
    const expanded = await picker.getAttribute('aria-expanded');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    log(
      `L5 picker list open (aria-expanded=${expanded}) + Escape: list = ${await picker.getAttribute('aria-expanded')}, ask = ${await page.getByRole('dialog', { name: ASK }).count()} (expect 0), drawer open = ${await drawer.isVisible()}`,
    );
    await page.keyboard.press('Escape');
    await page.getByRole('dialog', { name: ASK }).getByRole('button', { name: 'Bəli, bağla' }).click();
    await page.waitForTimeout(400);

    if (width === 1280) {
      // L6 «Ödə» from a Məsrəf row: the amount is the record's remaining, refilled by the backend; untouched, Escape closes.
      await page.getByRole('button', { name: 'Ödə — Box Pak MMC' }).first().click();
      const pay = page.getByRole('dialog', { name: /^Ödə — Box Pak MMC/ });
      await pay.waitFor();
      await page.waitForTimeout(1200);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      log(`L6 payment prefilled untouched Escape: dialogs after = ${await dialogCount()} (expect 0)`);
    }

    await page.goto(`${base}/finance?tab=cash`);
    await closeRule(page, width, log, 'cashCount', {
      title: /^Kassa sayımı/,
      openIt: () => page.getByRole('button', { name: 'Kassanı say' }).first().click(),
      field: (form) => form.getByRole('textbox', { name: /^Sayılan məbləğ/ }),
      typed: '100',
      cancel: 'İmtina',
    });

    writeFileSync(join(OUT, `ob7-live-${width}.txt`), lines.join('\n') + '\n');
    console.log(`--- ${width}\n${lines.join('\n')}`);
    await page.context().close();
  }
} finally {
  await browser.close();
}
