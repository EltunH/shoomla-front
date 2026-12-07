// OB5 own live run (docs/inventory/drafts/ob5-machinery-irrigation.md): the machinery and irrigation dialogs on the close
// rule (owner Q717 a), at 1280 and 390. Per module one form: machinery «Yeni çən / depo» (useChanged), irrigation
// «Suvarma yaz» (useChanged); at 1280 also the fuel return prefilled with the debt (RHF isDirty, Q722 a) and the read-only
// fuel move detail (was not dismissible). Mock dev server on :5173 must be running.
// Output: scripts/parity/ob/out/ob5-live-<width>.txt and screenshots of the ask.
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
  };
  await open();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  log(`${tag} L1 clean Escape: dialogs after = ${await dialogCount()} (expect 0)`);
  await open();
  await page.mouse.click(4, 4);
  await page.waitForTimeout(300);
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
  await page.screenshot({ path: join(OUT, `ob5-ask-${tag}-${width}.png`) });
  await back.click();
  await page.waitForTimeout(300);
  log(`${tag} L3 back: ask = ${await ask.count()}, form open = ${await form.isVisible()}, text kept = ${JSON.stringify(await input.inputValue())}`);
  await page.mouse.click(4, 4);
  await ask.waitFor();
  log(`${tag} L4 dirty outside click: ask visible = ${await ask.isVisible()}`);
  await back.click();
  await form.getByRole('button', { name: cancel }).click();
  await ask.waitFor();
  log(`${tag}    footer «${cancel}» dirty: ask visible = ${await ask.isVisible()}`);
  await yes.click();
  await page.waitForTimeout(300);
  log(`${tag}    «Bəli, bağla»: dialogs after = ${await dialogCount()} (expect 0)`);
}

const browser = await chromium.launch();
try {
  for (const width of [1280, 390]) {
    const lines = [];
    const log = (line) => lines.push(line);
    const page = await openApp(browser, '/machinery?tab=fuel', width, 900);
    const base = page.url().split('/machinery')[0];
    const dialogCount = () => page.locator('[role="dialog"]').count();

    await closeRule(page, width, log, 'tank', {
      title: 'Yeni çən / depo',
      openIt: () => page.getByRole('button', { name: 'Çən', exact: true }).click(),
      field: (form) => form.getByRole('textbox').first(),
      typed: 'Üçüncü çən',
      cancel: 'İmtina',
    });

    if (width === 1280) {
      // L5 the return prefilled with the debt, untouched: Escape closes at once (Q722 a, RHF isDirty).
      await page.getByRole('button', { name: 'Qayıdış yaz' }).first().click();
      await page.getByRole('dialog', { name: /^Kənardan qayıdış — / }).waitFor();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      log(`L5 return prefilled untouched Escape: dialogs after = ${await dialogCount()} (expect 0)`);

      // L6 the read-only move detail (was not dismissible): an outside click closes it.
      await page.getByRole('button', { name: /^YN-013\D/ }).click();
      await page.getByRole('dialog', { name: 'YN-013 — yanacaq qeydi' }).waitFor();
      await page.mouse.click(4, 4);
      await page.waitForTimeout(300);
      log(`L6 move detail outside click: dialogs after = ${await dialogCount()} (expect 0)`);
    }

    await page.goto(`${base}/irrigation`);
    await page.getByRole('tab', { name: 'Jurnal' }).click();
    await closeRule(page, width, log, 'log', {
      title: 'Suvarma yaz',
      openIt: () => page.getByRole('button', { name: 'Suvarma yaz' }).first().click(),
      field: (form) => form.getByRole('textbox', { name: /Neçə saat/ }),
      typed: '2',
      cancel: 'Bağla',
    });

    writeFileSync(join(OUT, `ob5-live-${width}.txt`), lines.join('\n') + '\n');
    console.log(`--- ${width}\n${lines.join('\n')}`);
    await page.context().close();
  }
} finally {
  await browser.close();
}
