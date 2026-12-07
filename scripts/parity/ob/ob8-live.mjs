// OB8 own live run (docs/inventory/drafts/ob8-finance-b.md): finance B dialogs on the close rule (owner Q717 a), at
// 1280 and 390: «Yeni saxlama lotu» (useChanged; the backend's warning days untouched), the Məsrəf void «Maliyyə qeydini
// ləğv et?» (typed reason) and «Ziyan qeydi» (useChanged). Mock dev server on :5173 must be running. Output:
// scripts/parity/ob/out/ob8-live-<width>.txt and screenshots of the ask.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(OUT, { recursive: true });
const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';

/** L1 .. L4 for one form: clean Escape / outside click close; typed Escape asks (its box); back keeps; outside click and the footer cancel ask; «Bəli, bağla» closes. */
async function closeRule(page, width, log, tag, { title, openIt, field, typed, cancel }) {
  const form = page.getByRole('dialog', { name: title });
  const ask = page.getByRole('dialog', { name: ASK });
  const dialogCount = () => page.locator('[role="dialog"]').count();
  const open = async () => {
    await openIt();
    await form.waitFor();
    // The lot form's warning days come from the backend after the open: wait for them, untouched (Q722 a).
    await page.waitForTimeout(1200);
  };
  await open();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  log(`${tag} L1 clean Escape: dialogs after = ${await dialogCount()} (expect 0)`);
  await open();
  await page.mouse.click(4, 4);
  await page.waitForTimeout(400);
  log(`${tag}    clean outside click: dialogs after = ${await dialogCount()} (expect 0)`);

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
  await page.screenshot({ path: join(OUT, `ob8-ask-${tag}-${width}.png`) });
  await back.click();
  await page.waitForTimeout(300);
  log(`${tag} L3 back: ask = ${await ask.count()}, form open = ${await form.isVisible()}, text kept = ${JSON.stringify(await input.inputValue())}`);
  await page.mouse.click(4, 4);
  await ask.waitFor();
  log(`${tag} L4 dirty outside click: ask visible = ${await ask.isVisible()}`);
  await back.click();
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
    const page = await openApp(browser, '/finance?tab=storage-lots', width, 900);
    const base = page.url().split('/finance')[0];

    await closeRule(page, width, log, 'lotForm', {
      title: 'Yeni saxlama lotu',
      openIt: () => page.getByRole('button', { name: 'Yeni lot', exact: true }).first().click(),
      field: (form) => form.getByRole('textbox', { name: /^Qeyd/ }),
      typed: 'soyuducu',
      cancel: 'İmtina',
    });

    await page.goto(`${base}/finance?tab=opex`);
    await closeRule(page, width, log, 'voidExpense', {
      title: 'Maliyyə qeydini ləğv et?',
      openIt: () => page.getByRole('button', { name: 'MS-001 — ləğv et' }).first().click(),
      field: (form) => form.getByRole('textbox', { name: 'Ləğv səbəbi' }),
      typed: 'səhv',
      cancel: 'İmtina',
    });

    await page.goto(`${base}/finance?tab=write-offs`);
    await closeRule(page, width, log, 'writeOffRecord', {
      title: 'Ziyan qeydi',
      openIt: () => page.getByRole('button', { name: 'Yeni', exact: true }).first().click(),
      field: (form) => form.getByRole('textbox', { name: /^Nə zərər gördü/ }),
      typed: 'dolu',
      cancel: 'İmtina',
    });

    writeFileSync(join(OUT, `ob8-live-${width}.txt`), lines.join('\n') + '\n');
    console.log(`--- ${width}\n${lines.join('\n')}`);
    await page.context().close();
  }
} finally {
  await browser.close();
}
