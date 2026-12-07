// OB group gate round 1 fixes, the builder's live run (mock app on :5173, must be running): Escape in each open in-form
// list closes only the list (G-1 agronomy sorts, plan drawer sorts and names; G-2 attendance staff search), the purchase
// drawer asks only for a field it does not keep (G-3, Q729 b). Usage: node scripts/parity/ob/r1fix-live.mjs <width>
// (1280 or 390). Output: scripts/parity/ob/out/r1fix-live-<width>.txt.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, openApp } from '../proto.mjs';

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

  await step('L1', async () => {
    // «Yeni tövsiyə»: a kvartal picked, the sort list open, a sort picked (the form is changed), Escape.
    await page.getByRole('button', { name: '+ Tövsiyə yaz' }).click();
    const form = page.getByRole('dialog', { name: 'Yeni tövsiyə', includeHidden: true });
    await form.waitFor();
    await form.getByLabel(/^Kvartal/).selectOption('f1k1');
    await form.getByRole('button', { name: /^Bütün sortlar/ }).click();
    const list = form.getByRole('group', { name: /^Sort/ });
    await list.waitFor();
    await list.getByRole('button', { pressed: false }).first().click();
    await page.keyboard.press('Escape');
    await settle();
    log(`L1 agronomy sort list open, changed form, Escape: list open = ${await list.count()}, ask = ${await ask.count()}, form open = ${await form.count()}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`L1   second Escape (list closed): ask = ${await ask.count()}`);
    if (await ask.count()) await ask.getByRole('button', { name: 'Bəli, bağla' }).click();
    await settle();
    log(`L1   after «Bəli, bağla»: dialogs = ${await dialogs()}`);
  });

  await step('L2', async () => {
    // «Günlük davamiyyət» clean: the staff search list opens on focus, Escape.
    await page.goto(`${base}/field-work`);
    await page.getByRole('button', { name: 'Davamiyyət tabeli' }).click();
    await page.getByRole('button', { name: 'Davamiyyət yaz' }).click();
    const form = page.getByRole('dialog', { name: 'Günlük davamiyyət' });
    await form.waitFor();
    await settle();
    await form.getByLabel(/^işçi axtar/).click();
    await settle();
    const list = form.locator('.shadow-dropdown');
    log(`L2 attendance staff search focused: list shown = ${await list.count()}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`L2   Escape: list shown = ${await list.count()}, form open = ${await form.count()}, ask = ${await ask.count()}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`L2   second Escape (clean): dialogs = ${await dialogs()}, ask = ${await ask.count()}`);
  });

  await step('L3', async () => {
    // «İş planı»: the sorts list on the clean drawer, then the names list on a monthly line (a change).
    await page.goto(`${base}/field-work`);
    await page.getByRole('button', { name: 'Yeni iş qeydi' }).click();
    const drawer = page.getByRole('dialog', { name: 'Yeni əməliyyat', includeHidden: true });
    await drawer.waitFor();
    await page.waitForTimeout(1200);
    const sorts = drawer.getByRole('button', { name: 'Sort: Bütün sortlar' });
    await sorts.click();
    log(`L3 plan sorts list opened: expanded = ${await sorts.getAttribute('aria-expanded')}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`L3   Escape: expanded = ${await sorts.getAttribute('aria-expanded')}, drawer open = ${await drawer.count()}, ask = ${await ask.count()}`);
    await drawer.getByRole('button', { name: 'Aylıq maaşlı' }).click();
    const names = drawer.getByRole('button', { name: 'işçiləri adbaad seç…' });
    await names.click();
    log(`L3 plan names list opened: expanded = ${await names.getAttribute('aria-expanded')}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`L3   Escape: expanded = ${await names.getAttribute('aria-expanded')}, drawer open = ${await drawer.count()}, ask = ${await ask.count()}`);
    await page.keyboard.press('Escape');
    await settle();
    log(`L3   second Escape (monthly line added): ask = ${await ask.count()}`);
    if (await ask.count()) await ask.getByRole('button', { name: 'Bəli, bağla' }).click();
    await settle();
    await page.keyboard.press('Escape');
    await settle();
    log(`L3   after: dialogs = ${await dialogs()}`);
  });

  await step('L4', async () => {
    // Materials «Alış»: a kept field (Tip) changed closes at once; a typed quantity asks; typed back closes.
    await page.goto(`${base}/materials`);
    const open = async () => {
      await page.getByRole('button', { name: 'Alış', exact: true }).first().click();
      const drawer = page.getByRole('dialog', { name: 'Yeni anbar elementi', includeHidden: true });
      await drawer.waitFor();
      return drawer;
    };
    let drawer = await open();
    await drawer.getByLabel(/^Tip/).selectOption('EXPENSE');
    await page.keyboard.press('Escape');
    await settle();
    log(`L4 purchase Tip changed, Escape: dialogs = ${await dialogs()}, ask = ${await ask.count()}`);
    drawer = await open();
    log(`L4   reopened: Tip = ${await drawer.getByLabel(/^Tip/).inputValue()}`);
    const qty = drawer.getByLabel(/^Miqdar/);
    await qty.fill('50');
    await page.keyboard.press('Escape');
    await settle();
    log(`L4 typed qty 50, Escape: ask = ${await ask.count()}, drawer open = ${await drawer.count()}`);
    await ask.getByRole('button', { name: 'Formaya qayıt' }).click();
    await settle();
    log(`L4   «Formaya qayıt»: Miqdar = ${JSON.stringify(await qty.inputValue())}`);
    if (WIDTH >= 1000) {
      await page.mouse.click(4, 4);
    } else {
      await drawer.getByRole('button', { name: 'Bağla' }).first().click();
    }
    await settle();
    log(`L4   ${WIDTH >= 1000 ? 'outside click' : '×'}: ask = ${await ask.count()}`);
    await ask.getByRole('button', { name: 'Bəli, bağla' }).click();
    await settle();
    drawer = await open();
    log(`L4   reopened after «Bəli, bağla»: Tip = ${await drawer.getByLabel(/^Tip/).inputValue()}, Miqdar = ${JSON.stringify(await drawer.getByLabel(/^Miqdar/).inputValue())}`);
    await drawer.getByLabel(/^Miqdar/).fill('50');
    await drawer.getByLabel(/^Miqdar/).fill('');
    await page.keyboard.press('Escape');
    await settle();
    log(`L4 qty typed and cleared, Escape: dialogs = ${await dialogs()}, ask = ${await ask.count()}`);
    drawer = await open();
    await drawer.getByLabel(/^Tip/).selectOption('CAPEX');
    await page.keyboard.press('Escape');
    await settle();
  });
  await page.context().close();
} finally {
  writeFileSync(join(OUT, `r1fix-live-${WIDTH}.txt`), lines.join('\n') + '\n');
  await browser.close();
}
