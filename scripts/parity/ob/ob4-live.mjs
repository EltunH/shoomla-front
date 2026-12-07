// OB4 own live run (docs/inventory/drafts/ob4-registry.md): the registry dialogs on the close rule (owner Q717 a). The
// catalogue form «Yeni vahid» (CatalogFormModal + useChanged), at 1280 and 390; at 1280 also a prefilled party edit
// (RHF isDirty, Q722 a) and the role permissions modal (was not dismissible). Mock dev server on :5173 must be running.
// Output: scripts/parity/ob/out/ob4-live-<width>.txt and screenshots of the ask.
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
    const page = await openApp(browser, '/registry/units', width, 900);
    const form = page.getByRole('dialog', { name: 'Yeni vahid' });
    const ask = page.getByRole('dialog', { name: ASK });
    const dialogCount = () => page.locator('[role="dialog"]').count();
    const openForm = async () => {
      await page.getByRole('button', { name: 'Yeni vahid' }).first().click();
      await form.waitFor();
    };

    // L1 clean: Escape and an outside click close at once (OB4-C1).
    await openForm();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    log(`L1 clean Escape: dialogs after = ${await dialogCount()} (expect 0)`);
    await openForm();
    await page.mouse.click(4, 4);
    await page.waitForTimeout(300);
    log(`   clean outside click: dialogs after = ${await dialogCount()} (expect 0)`);

    // L2 typed: Escape asks; the ask's size at this width.
    await openForm();
    const name = form.getByRole('textbox').first();
    await name.fill('Qutu');
    await page.keyboard.press('Escape');
    await ask.waitFor();
    const box = await ask.boundingBox();
    const back = ask.getByRole('button', { name: 'Formaya qayıt' });
    const yes = ask.getByRole('button', { name: 'Bəli, bağla' });
    log(
      `L2 dirty Escape: ask visible = ${await ask.isVisible()}, card x=${box.x} w=${box.width} h=${Math.round(box.height)}, inside viewport = ${box.x >= 0 && box.x + box.width <= width}, back visible = ${await back.isVisible()}, yes visible = ${await yes.isVisible()}`,
    );
    await page.screenshot({ path: join(OUT, `ob4-ask-${width}.png`) });

    // L3 «Formaya qayıt» keeps the text.
    await back.click();
    await page.waitForTimeout(300);
    log(`L3 back: ask = ${await ask.count()}, form open = ${await form.isVisible()}, text kept = ${JSON.stringify(await name.inputValue())}`);

    // L4 an outside click asks too; «Ləğv et» asks (Q720 a); «Bəli, bağla» closes both.
    await page.mouse.click(4, 4);
    await ask.waitFor();
    log(`L4 dirty outside click: ask visible = ${await ask.isVisible()}`);
    await back.click();
    await form.getByRole('button', { name: 'Ləğv et' }).click();
    await ask.waitFor();
    log(`   footer «Ləğv et» dirty: ask visible = ${await ask.isVisible()}`);
    await yes.click();
    await page.waitForTimeout(300);
    log(`   «Bəli, bağla»: dialogs after = ${await dialogCount()} (expect 0)`);

    if (width === 1280) {
      // L5 a prefilled party edit, untouched: Escape closes at once (Q722 a, RHF isDirty).
      await page.goto(`${page.url().split('/registry')[0]}/registry/customers`);
      const table = page.getByRole('table').first();
      await table.waitFor();
      await table.getByRole('row').nth(1).getByRole('button').first().click();
      await page.getByRole('dialog').getByRole('button', { name: /Redaktə/ }).click();
      const edit = page.getByRole('dialog', { name: /Redaktə/ });
      await edit.waitFor();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      log(`L5 party edit untouched Escape: ask = ${await ask.count()}, dialogs after = ${await dialogCount()} (expect 0)`);

      // L6 the role permissions modal (was not dismissible): Escape closes it.
      await page.goto(`${page.url().split('/registry')[0]}/registry/users`);
      await page.getByRole('button', { name: 'Rolun icazələrini redaktə et: Operator' }).click();
      await page.getByRole('dialog', { name: 'Rol icazələri — Operator' }).waitFor();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      log(`L6 role permissions Escape: dialogs after = ${await dialogCount()} (expect 0)`);
    }

    writeFileSync(join(OUT, `ob4-live-${width}.txt`), lines.join('\n') + '\n');
    console.log(`--- ${width}\n${lines.join('\n')}`);
    await page.context().close();
  }
} finally {
  await browser.close();
}
