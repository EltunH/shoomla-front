// OB9b own live run (docs/inventory/drafts/ob9b-plantings-land-legacy.md): the plantings and land dialogs on the close
// rule (owner Q717 a), at 1280 and 390: «Ağac itkisi / köçürmə» of a planting (useChanged) and the «Yeni kvartal»
// wizard (RHF, was `closeOnEscape={false}`). Mock dev server on :5173 must be running. Output:
// scripts/parity/ob/out/ob9b-live-<width>.txt and screenshots of the ask.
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
    await page.screenshot({ path: join(OUT, `ob9b-fail-${tag}-${width}.png`) });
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
  await page.screenshot({ path: join(OUT, `ob9b-ask-${tag}-${width}.png`) });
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
    const page = await openApp(browser, '/plantings?parcel=f1k1', width, 900);
    const panel = page.getByRole('region', { name: 'Alma · 1-ci kvartal' });
    await panel.waitFor();
    await panel.getByRole('button', { name: /Fuji/ }).first().click();
    await closeRule(page, width, log, 'loss', {
      title: 'Ağac itkisi / köçürmə',
      openIt: () => panel.getByRole('button', { name: 'İtki / köçür', exact: true }).first().click(),
      change: async (form) => {
        await form.getByLabel(/İtən ağac sayı/).fill('10');
        return '10';
      },
      read: (form) => form.getByLabel(/İtən ağac sayı/).inputValue(),
      cancel: 'İmtina',
    });

    const base = page.url().split('/plantings')[0];
    await page.goto(`${base}/orchards`);
    // At 390 the list is cards, not a table: wait for the add button.
    await page.getByRole('button', { name: 'Kvartal əlavə et' }).first().waitFor();
    await page.waitForTimeout(800);
    await closeRule(page, width, log, 'wizard', {
      title: 'Yeni kvartal',
      openIt: () => page.getByRole('button', { name: 'Kvartal əlavə et' }).first().click(),
      change: async (form) => {
        const next = form.getByRole('button', { name: 'Növbəti', exact: true });
        await next.waitFor();
        await page.waitForTimeout(600);
        await next.click();
        await form.getByLabel(/Cərgə sayı/).first().fill('10');
        return '10';
      },
      read: (form) => form.getByLabel(/Cərgə sayı/).first().inputValue(),
      cancel: 'Ləğv et',
    });

    writeFileSync(join(OUT, `ob9b-live-${width}.txt`), lines.join('\n') + '\n');
    console.log(`--- ${width}\n${lines.join('\n')}`);
    await page.context().close();
  }
} finally {
  await browser.close();
}
