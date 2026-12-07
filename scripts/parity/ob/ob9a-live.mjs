// OB9a own live run (docs/inventory/drafts/ob9a-fieldwork-exports-audit.md): the field-work dialogs and the report export
// drawer on the close rule (owner Q717 a), at 1280 and 390: «Səhər planını ləğv et?» (RHF reason) and «Yeni əməliyyat»
// (the plan drawer, RHF) of the field-work journal, «Hesabat ixracı» of the dashboard (the report type, useChanged). Mock
// dev server on :5173 must be running. Output: scripts/parity/ob/out/ob9a-live-<width>.txt and screenshots of the ask.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(OUT, { recursive: true });
const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';

/** Clean Escape / outside click close; changed Escape asks (its box); back keeps; outside click and the footer close ask; «Bəli, bağla» closes. */
async function closeRule(page, width, log, tag, rule) {
  try {
    await runRule(page, width, log, tag, rule);
  } catch (error) {
    log(`${tag} FAILED: ${String(error).split('\n')[0]}`);
    await page.screenshot({ path: join(OUT, `ob9a-fail-${tag}-${width}.png`) });
  }
}

async function runRule(page, width, log, tag, { title, openIt, change, read, cancel }) {
  const form = page.getByRole('dialog', { name: title });
  const ask = page.getByRole('dialog', { name: ASK });
  const dialogCount = () => page.locator('[role="dialog"]').count();
  const open = async () => {
    await openIt();
    await form.waitFor();
    // Previews and option lists answer after the open: wait for them, untouched (Q722 a).
    await page.waitForTimeout(1200);
  };
  await open();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  log(`${tag} L1 clean Escape: dialogs after = ${await dialogCount()} (expect 0)`);
  await open();
  // A drawer is full width below the md break: no outside area to click at 390.
  const formBox = await form.boundingBox();
  const hasOutside = formBox.x > 4;
  if (hasOutside) {
    await page.mouse.click(4, 4);
    await page.waitForTimeout(400);
    log(`${tag}    clean outside click: dialogs after = ${await dialogCount()} (expect 0)`);
  } else {
    log(`${tag}    clean outside click: n-a, the form covers the screen (x=${formBox.x} w=${formBox.width})`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }

  await open();
  const value = await change(form);
  await page.keyboard.press('Escape');
  await ask.waitFor();
  const box = await ask.boundingBox();
  const back = ask.getByRole('button', { name: 'Formaya qayıt' });
  const yes = ask.getByRole('button', { name: 'Bəli, bağla' });
  log(
    `${tag} L2 changed Escape: ask visible = ${await ask.isVisible()}, card x=${box.x} w=${box.width} h=${Math.round(box.height)}, inside viewport = ${box.x >= 0 && box.x + box.width <= width}, back visible = ${await back.isVisible()}, yes visible = ${await yes.isVisible()}`,
  );
  await page.screenshot({ path: join(OUT, `ob9a-ask-${tag}-${width}.png`) });
  await back.click();
  await page.waitForTimeout(300);
  log(`${tag} L3 back: ask = ${await ask.count()}, form open = ${await form.isVisible()}, value kept = ${(await read(form)) === value} (${JSON.stringify(value)})`);
  if (hasOutside) {
    await page.mouse.click(4, 4);
    await ask.waitFor();
    log(`${tag} L4 changed outside click: ask visible = ${await ask.isVisible()}`);
    await back.click();
  } else {
    // The × of the head instead (Q717 a: × asks like Escape).
    await form.getByRole('button', { name: 'Bağla', exact: true }).first().click();
    await ask.waitFor();
    log(`${tag} L4 changed ×: ask visible = ${await ask.isVisible()}`);
    await back.click();
  }
  await form.getByRole('button', { name: cancel, exact: true }).last().click();
  await ask.waitFor();
  log(`${tag}    footer «${cancel}» changed: ask visible = ${await ask.isVisible()}`);
  await yes.click();
  await page.waitForTimeout(400);
  log(`${tag}    «Bəli, bağla»: dialogs after = ${await dialogCount()} (expect 0)`);
}

const browser = await chromium.launch();
try {
  for (const width of [1280, 390]) {
    const lines = [];
    const log = (line) => lines.push(line);
    const page = await openApp(browser, '/field-work', width, 900);
    const base = page.url().split('/field-work')[0];
    // The October seed: clear the journal's default range (fieldWork.test.tsx `openJournal`).
    await page.waitForTimeout(800);
    const clear = page.getByRole('button', { name: 'Təmizlə', exact: true });
    if (await clear.count()) await clear.first().click();
    await page.getByText('Sİ-001').first().waitFor();

    await closeRule(page, width, log, 'fwCancel', {
      title: 'Səhər planını ləğv et?',
      openIt: () => page.getByRole('button', { name: 'Sİ-011 — səhər planını ləğv et' }).first().click(),
      change: async (form) => {
        await form.getByRole('textbox', { name: /^Ləğv səbəbi/ }).fill('Yağış yağdı');
        return 'Yağış yağdı';
      },
      read: (form) => form.getByRole('textbox', { name: /^Ləğv səbəbi/ }).inputValue(),
      cancel: 'İmtina',
    });

    await closeRule(page, width, log, 'planDrawer', {
      title: 'Yeni əməliyyat',
      openIt: () => page.getByRole('button', { name: 'Yeni iş qeydi' }).first().click(),
      change: async (form) => {
        await form.getByLabel('Səhər planı — nə görüləcək (təsvir)').fill('Tam sahə');
        return 'Tam sahə';
      },
      read: (form) => form.getByLabel('Səhər planı — nə görüləcək (təsvir)').inputValue(),
      cancel: 'Ləğv et',
    });

    await page.goto(`${base}/`);
    await closeRule(page, width, log, 'exportDrawer', {
      title: 'Hesabat ixracı',
      openIt: () => page.getByRole('button', { name: 'İxrac', exact: true }).first().click(),
      change: async (form) => {
        await form.getByRole('combobox').selectOption('fw');
        return 'fw';
      },
      read: (form) => form.getByRole('combobox').inputValue(),
      cancel: 'Ləğv et',
    });

    writeFileSync(join(OUT, `ob9a-live-${width}.txt`), lines.join('\n') + '\n');
    console.log(`--- ${width}\n${lines.join('\n')}`);
    await page.context().close();
  }
} finally {
  await browser.close();
}
