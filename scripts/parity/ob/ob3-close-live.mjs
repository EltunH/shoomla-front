// OB3 own live run (docs/inventory/drafts/ob3-close-shared.md): the shared close guard on a real form dialog that is
// dismissible today, the registry import «İmport — Müştərilər» (ImportModal, dirty from its own text). Mock dev server on
// :5173 must be running. Output: scripts/parity/ob/out/ob3-live-<width>.txt and screenshots of the ask.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(OUT, { recursive: true });
const ASK = 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?';

const browser = await chromium.launch();
try {
  for (const width of [1280, 390]) {
    const lines = [];
    const log = (line) => lines.push(line);
    const page = await openApp(browser, '/registry/customers', width, 900);
    const importDialog = page.getByRole('dialog', { name: 'İmport — Müştərilər' });
    const ask = page.getByRole('dialog', { name: ASK });
    const dialogCount = () => page.locator('[role="dialog"]').count();
    const openImport = async () => {
      await page.getByRole('button', { name: 'İmport' }).click();
      await importDialog.waitFor();
    };

    // L1 clean: Escape closes at once (OB3-1).
    await openImport();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    log(`L1 clean Escape: dialogs after = ${await dialogCount()} (expect 0)`);

    // L2 clean: an outside click closes at once (OB3-2).
    await openImport();
    await page.mouse.click(4, 4);
    await page.waitForTimeout(300);
    log(`L2 clean outside click: dialogs after = ${await dialogCount()} (expect 0)`);

    // L3 dirty Escape asks (OB3-4); the ask's look and size (OB3-22).
    await openImport();
    await importDialog.getByRole('textbox').fill('Ad\nAb');
    await page.keyboard.press('Escape');
    await ask.waitFor();
    const box = await ask.boundingBox();
    const back = ask.getByRole('button', { name: 'Formaya qayıt' });
    const yes = ask.getByRole('button', { name: 'Bəli, bağla' });
    log(
      `L3 dirty Escape: ask visible = ${await ask.isVisible()}, card x=${box.x} y=${Math.round(box.y)} w=${box.width} h=${Math.round(box.height)}, inside viewport = ${box.x >= 0 && box.x + box.width <= width}`,
    );
    log(
      `   buttons visible: back = ${await back.isVisible()}, yes = ${await yes.isVisible()}, focused = ${await page.evaluate(() => document.activeElement?.textContent)}`,
    );
    const backBox = await back.boundingBox();
    const yesBox = await yes.boundingBox();
    log(
      `   back ${Math.round(backBox.x)},${Math.round(backBox.y)} ${Math.round(backBox.width)}x${Math.round(backBox.height)}; yes ${Math.round(yesBox.x)},${Math.round(yesBox.y)} ${Math.round(yesBox.width)}x${Math.round(yesBox.height)}`,
    );
    await page.screenshot({ path: join(OUT, `ob3-ask-${width}.png`) });

    // L4 «Formaya qayıt»: only the ask closes, the text stays, the focus is back in the box (OB3-7, OB3-14).
    await back.click();
    await page.waitForTimeout(300);
    log(
      `L4 back: ask = ${await ask.count()}, import open = ${await importDialog.isVisible()}, text kept = ${JSON.stringify(await importDialog.getByRole('textbox').inputValue())}, focus = ${await page.evaluate(() => document.activeElement?.tagName + ' ' + (document.activeElement?.getAttribute('aria-label') ?? ''))}`,
    );

    // L5 dirty outside click asks; Escape on the ask = back (OB3-5, OB3-9).
    await page.mouse.click(4, 4);
    await ask.waitFor();
    log(`L5 dirty outside click: ask visible = ${await ask.isVisible()}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    log(`   Escape on the ask: ask = ${await ask.count()}, import open = ${await importDialog.isVisible()}`);

    // L6 click outside the ask = back (OB3-10).
    await page.keyboard.press('Escape');
    await ask.waitFor();
    await page.mouse.click(4, 4);
    await page.waitForTimeout(300);
    log(`L6 outside the ask: ask = ${await ask.count()}, import open = ${await importDialog.isVisible()}`);

    // L7 footer «Bağla» asks (Q720 a); «Bəli, bağla» closes both (OB3-8, OB3-13).
    await importDialog.getByRole('button', { name: 'Bağla', exact: true }).click();
    await ask.waitFor();
    log(`L7 footer «Bağla» dirty: ask visible = ${await ask.isVisible()}`);
    await yes.click();
    await page.waitForTimeout(300);
    log(`   «Bəli, bağla»: dialogs after = ${await dialogCount()} (expect 0)`);

    writeFileSync(join(OUT, `ob3-live-${width}.txt`), lines.join('\n') + '\n');
    console.log(`--- ${width}\n${lines.join('\n')}`);
    await page.context().close();
  }
} finally {
  await browser.close();
}
