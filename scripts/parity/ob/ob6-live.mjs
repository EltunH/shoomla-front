// OB6 own live run (docs/inventory/drafts/ob6-materials-agronomy.md): the materials, agronomy and farm-scope dialogs on
// the close rule (owner Q717 a), at 1280 and 390. Per module one form: materials «Yeni tara növü» (useChanged),
// agronomy «Yeni tövsiyə» (useChanged + the settled target), farm-scope «Yeni bağ» (trimmed text); at 1280 also the
// field orphan return prefilled with the full qty (Q722 a), the purchase drawer that keeps its draft (Q721 a, no ask) and
// the read-only tara receipt detail (was not dismissible). Mock dev server on :5173 must be running.
// Output: scripts/parity/ob/out/ob6-live-<width>.txt and screenshots of the ask.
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
    await page.waitForTimeout(300);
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
  await page.screenshot({ path: join(OUT, `ob6-ask-${tag}-${width}.png`) });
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
  await page.waitForTimeout(300);
  log(`${tag}    «Bəli, bağla»: dialogs after = ${await dialogCount()} (expect 0)`);
}

const browser = await chromium.launch();
try {
  for (const width of [1280, 390]) {
    const lines = [];
    const log = (line) => lines.push(line);
    const page = await openApp(browser, '/materials', width, 900);
    const base = page.url().split('/materials')[0];
    const dialogCount = () => page.locator('[role="dialog"]').count();

    if (width === 1280) {
      // L5 the field orphan return prefilled with the full qty, untouched: Escape closes at once (Q722 a).
      const field = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Sahədə işlək' }) });
      await field.getByRole('button', { name: /^Anker/ }).click();
      await field.getByRole('button', { name: 'anbara qaytar' }).first().click();
      await page.getByRole('dialog', { name: 'Anbara qaytarılsın?' }).waitFor();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      log(`L5 orphan return prefilled untouched Escape: dialogs after = ${await dialogCount()} (expect 0)`);

      // L6 the purchase drawer, typed: Escape closes without the ask and the draft keeps «Tip» (Q721 a).
      await page.getByRole('button', { name: 'Alış', exact: true }).first().click();
      const drawer = page.getByRole('dialog', { name: 'Yeni anbar elementi' });
      await drawer.waitFor();
      await drawer.getByLabel(/^Tip/).selectOption('EXPENSE');
      await drawer.getByLabel(/^Miqdar/).fill('50');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      log(`L6 purchase typed Escape: dialogs after = ${await dialogCount()} (expect 0), ask = ${await page.getByRole('dialog', { name: ASK }).count()}`);
      await page.getByRole('button', { name: 'Alış', exact: true }).first().click();
      await drawer.waitFor();
      log(`   purchase reopened: Tip = ${await drawer.getByLabel(/^Tip/).inputValue()} (expect EXPENSE)`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    }

    await page.getByRole('button', { name: 'Tara', exact: true }).click();
    await closeRule(page, width, log, 'taraType', {
      title: /^Yeni tara növü/,
      openIt: () => page.getByRole('button', { name: 'Tara növü' }).click(),
      field: (form) => form.getByRole('textbox', { name: /^Ad/ }),
      typed: 'Bidon',
      cancel: 'İmtina',
    });

    if (width === 1280) {
      // L7 the read-only receipt detail (was not dismissible): an outside click closes it.
      await page.getByRole('row').filter({ hasText: /^TA-011/ }).first().click();
      await page.getByRole('dialog', { name: 'Tara qəbzi — TA-011' }).waitFor();
      await page.mouse.click(4, 4);
      await page.waitForTimeout(300);
      log(`L7 receipt detail outside click: dialogs after = ${await dialogCount()} (expect 0)`);
    }

    await page.goto(`${base}/agronomy`);
    await closeRule(page, width, log, 'recommendation', {
      title: 'Yeni tövsiyə',
      openIt: () => page.getByRole('button', { name: '+ Tövsiyə yaz' }).click(),
      field: (form) => form.getByLabel(/^Qeyd/),
      typed: 'küləksiz',
      cancel: 'İmtina',
    });

    await page.goto(`${base}/orchards`);
    await closeRule(page, width, log, 'farm', {
      title: 'Yeni bağ',
      openIt: async () => {
        await page.getByRole('button', { name: /^Bağ seçimi/ }).click();
        await page.getByRole('menuitem', { name: 'Yeni bağ yarat' }).click();
      },
      field: (form) => form.getByRole('textbox').first(),
      typed: 'Lənkəran Bağı',
      cancel: 'İmtina',
    });

    writeFileSync(join(OUT, `ob6-live-${width}.txt`), lines.join('\n') + '\n');
    console.log(`--- ${width}\n${lines.join('\n')}`);
    await page.context().close();
  }
} finally {
  await browser.close();
}
