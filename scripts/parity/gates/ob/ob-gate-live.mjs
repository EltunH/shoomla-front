// OB group gate round 1, the checker's own live run (mock app on :5173, must be running). Checks the brief's risks the
// builders' runs did not: Escape inside an open in-form list (agronomy sorts, attendance staff search), what the
// purchase drawer keeps (Q721 a premise), the planting drawer's edit / create split, focus after «Formaya qayıt», and the
// ask geometry at 390. Output: scripts/parity/gates/ob/out/ob-gate-live.txt.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../../proto.mjs';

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
const focusInfo = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    const dialog = el?.closest('[role="dialog"]');
    return `${el?.tagName} label=${el?.getAttribute('aria-label') ?? el?.id ?? ''} inDialog=${dialog?.getAttribute('aria-labelledby') ? document.getElementById(dialog.getAttribute('aria-labelledby'))?.textContent : 'none'}`;
  });

const browser = await chromium.launch();
try {
  const page = await openApp(browser, '/agronomy', 1280, 900);
  const base = page.url().split('/agronomy')[0];
  const dialogs = () => page.locator('[role="dialog"]').count();
  const ask = page.getByRole('dialog', { name: ASK });

  await step('G1', async () => {
    // Agronomy «Yeni tövsiyə»: a kvartal picked (the sort list appears only then), list open, Escape.
    await page.getByRole('button', { name: '+ Tövsiyə yaz' }).click();
    const form = page.getByRole('dialog', { name: 'Yeni tövsiyə' });
    await form.waitFor();
    await form.getByLabel(/^Kvartal/).selectOption('f1k1');
    const sorts = form.getByRole('button', { name: /^Bütün sortlar/ });
    await sorts.click();
    const list = form.getByRole('group', { name: /^Sort/ });
    await list.waitFor();
    await list.getByRole('button').first().focus();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    log(`G1 agronomy sort list open, Escape: ask = ${await ask.count()}, list open = ${await list.count()}, dialogs = ${await dialogs()}`);
    if (await ask.count()) {
      await ask.getByRole('button', { name: 'Formaya qayıt' }).click();
      await page.waitForTimeout(300);
      log(`G1   after «Formaya qayıt»: list open = ${await list.count()}, focus = ${await focusInfo(page)}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      log(`G1   second Escape: ask = ${await ask.count()}, list open = ${await list.count()}`);
      if (await ask.count()) await ask.getByRole('button', { name: 'Bəli, bağla' }).click();
    }
    await page.waitForTimeout(300);
    if (await dialogs()) await page.keyboard.press('Escape');
  });

  await step('G2', async () => {
    // Field work «Günlük davamiyyət»: the staff search list opens on focus; the form is clean; Escape.
    await page.goto(`${base}/field-work`);
    await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
    await page.getByRole('button', { name: 'Davamiyyət yaz' }).click();
    const form = page.getByRole('dialog', { name: 'Günlük davamiyyət' });
    await form.waitFor();
    await page.waitForTimeout(300);
    const search = form.getByLabel(/^işçi axtar/);
    await search.click();
    await page.waitForTimeout(300);
    const listRows = await form.locator('.shadow-dropdown').count();
    log(`G2 attendance staff search focused: list shown = ${listRows}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    log(`G2 attendance clean, Escape in the open staff list: dialogs = ${await dialogs()} (form ${await form.count()}), ask = ${await ask.count()}`);
    if (await dialogs()) await page.keyboard.press('Escape');
  });

  await step('G3', async () => {
    // Materials purchase drawer: what a typed quantity becomes after Escape (Q721 a: «nothing is lost»).
    await page.goto(`${base}/materials`);
    await page.getByRole('button', { name: 'Alış', exact: true }).first().click();
    const drawer = page.getByRole('dialog', { name: 'Yeni anbar elementi' });
    await drawer.waitFor();
    await drawer.getByLabel(/^Miqdar/).fill('50');
    const price = drawer.getByLabel(/^Qiymət|Vahid qiymət/).first();
    const hasPrice = await price.count();
    if (hasPrice) await price.fill('12');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    log(`G3 purchase typed qty 50${hasPrice ? ' price 12' : ''}, Escape: dialogs = ${await dialogs()}, ask = ${await ask.count()}`);
    await page.getByRole('button', { name: 'Alış', exact: true }).first().click();
    await drawer.waitFor();
    log(`G3   reopened: Miqdar = ${JSON.stringify(await drawer.getByLabel(/^Miqdar/).inputValue())}${hasPrice ? `, price = ${JSON.stringify(await price.inputValue())}` : ''}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  });

  await step('G4', async () => {
    // Plantings: the edit drawer (Q717 a) and the create drawer (Q721 a).
    await page.goto(`${base}/plantings?parcel=f1k1`);
    const panel = page.getByRole('region', { name: 'Alma · 1-ci kvartal' });
    await panel.waitFor();
    await panel.getByRole('button', { name: /Fuji/ }).first().click();
    const edit = page.getByRole('dialog', { name: 'Əkməni redaktə et' });
    await panel.getByRole('button', { name: 'Redaktə', exact: true }).first().click();
    await edit.waitFor();
    await page.waitForTimeout(800);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    log(`G4 planting edit untouched, Escape: dialogs = ${await dialogs()}, ask = ${await ask.count()}`);
    await panel.getByRole('button', { name: 'Redaktə', exact: true }).first().click();
    await edit.waitFor();
    await page.waitForTimeout(800);
    const boxes = edit.locator('input:not([disabled]):not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), textarea');
    const field = boxes.last();
    const label = (await field.getAttribute('aria-label')) ?? (await field.getAttribute('id'));
    await field.fill('7');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    log(`G4 planting edit changed (${label}), Escape: ask = ${await ask.count()}, edit open = ${await edit.count()}`);
    if (await ask.count()) {
      await ask.getByRole('button', { name: 'Formaya qayıt' }).click();
      await page.waitForTimeout(300);
      log(`G4   «Formaya qayıt» focus = ${await focusInfo(page)}`);
      await page.mouse.click(4, 4);
      await page.waitForTimeout(300);
      log(`G4   changed outside click: ask = ${await ask.count()}`);
      if (await ask.count()) await ask.getByRole('button', { name: 'Bəli, bağla' }).click();
    }
    await page.waitForTimeout(300);
    log(`G4   after «Bəli, bağla»: dialogs = ${await dialogs()}`);
    await page.getByRole('button', { name: '+ Əkmə' }).first().click();
    const create = page.getByRole('dialog', { name: 'Yeni əkmə' });
    await create.waitFor();
    await page.waitForTimeout(800);
    const cfield = create.locator('input:not([disabled]):not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), textarea').last();
    await cfield.fill('9');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    log(`G4 planting create changed, Escape: dialogs = ${await dialogs()}, ask = ${await ask.count()}`);
    await page.getByRole('button', { name: '+ Əkmə' }).first().click();
    await create.waitFor();
    await page.waitForTimeout(500);
    log(`G4   create reopened: last field = ${JSON.stringify(await cfield.inputValue())} (draft kept: expect "9")`);
    await page.keyboard.press('Escape');
  });
  await page.context().close();

  await step('G5', async () => {
    // The ask at 390 over «Yeni bağ», and focus after «Formaya qayıt».
    const small = await openApp(browser, '/orchards', 390, 844);
    await small.getByRole('button', { name: /^Bağ seçimi/ }).click();
    await small.getByRole('menuitem', { name: 'Yeni bağ yarat' }).click();
    const form = small.getByRole('dialog', { name: 'Yeni bağ' });
    await form.waitFor();
    await form.getByRole('textbox').first().fill('Lənkəran');
    await small.keyboard.press('Escape');
    const smallAsk = small.getByRole('dialog', { name: ASK });
    await smallAsk.waitFor();
    const box = await smallAsk.boundingBox();
    const back = await smallAsk.getByRole('button', { name: 'Formaya qayıt' }).boundingBox();
    const yes = await smallAsk.getByRole('button', { name: 'Bəli, bağla' }).boundingBox();
    log(`G5 ask at 390: card x=${box.x} y=${Math.round(box.y)} w=${box.width} h=${Math.round(box.height)}; back x=${Math.round(back.x)} w=${Math.round(back.width)}; yes x=${Math.round(yes.x)} w=${Math.round(yes.width)}; inside = ${box.x >= 0 && box.x + box.width <= 390 && yes.x + yes.width <= 390}`);
    await small.screenshot({ path: join(OUT, 'ob-gate-ask-390.png') });
    await smallAsk.getByRole('button', { name: 'Formaya qayıt' }).click();
    await small.waitForTimeout(300);
    log(`G5   «Formaya qayıt» (Escape-opened) focus = ${await focusInfo(small)}`);
    await small.context().close();
  });
} finally {
  writeFileSync(join(OUT, 'ob-gate-live.txt'), lines.join('\n') + '\n');
  await browser.close();
}
