// UPR2 own live run (docs/inventory/drafts/upr2-user-override.md, B1, B2, B6, B10, B11, B13, B14, B20, B22, B25, B31):
// the per-user permission override on the mock app. Mock dev server on :5173 must be running. Output:
// scripts/parity/upr/out/upr2-live-<width>.json and screenshots.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_URL, chromium } from '../proto.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(OUT, { recursive: true });
const ZAUR = 'Zaur Əliyev';
const TITLE = `Fərdi icazələr — ${ZAUR}`;
const PILL = 'roldan fərqli';

const browser = await chromium.launch();
try {
  for (const [width, height] of [
    [1280, 900],
    [390, 844],
  ]) {
    const result = {};
    const context = await browser.newContext({ viewport: { width, height } });
    await context.addInitScript(() =>
      localStorage.setItem(
        'shoomla.farm-scope',
        JSON.stringify({ state: { selection: 'f1' }, version: 1 }),
      ),
    );
    const page = await context.newPage();
    const puts = [];
    const deletes = [];
    page.on('request', (request) => {
      if (/\/v1\/users\/[^/]+\/permissions/.test(request.url())) {
        if (request.method() === 'PUT') puts.push(request.postDataJSON());
        if (request.method() === 'DELETE') deletes.push(request.url());
      }
    });
    const signIn = async (email) => {
      await page.getByLabel('E-poçt').fill(email);
      await page.getByLabel('Parol').fill('demo1234');
      await page.getByRole('button', { name: 'Daxil ol' }).click();
      await page.waitForLoadState('networkidle');
    };
    await page.goto(`${APP_URL}/registry/users`);
    await signIn('sahib@shoomla.az');
    const table = page.getByRole('table', { name: 'İstifadəçilər' });
    await table.waitFor();
    const zaurRow = () => table.getByRole('row').filter({ hasText: 'aqronom@shoomla.az' });
    const dialog = page.getByRole('dialog', { name: TITLE });
    const toastText = async () => {
      await page.waitForTimeout(400);
      return page.locator('[aria-live="polite"] [role="status"], [aria-live="polite"] [role="alert"]').allInnerTexts();
    };
    const pressed = (module) =>
      dialog
        .getByRole('group', { name: module })
        .getByRole('button', { pressed: true })
        .innerText();
    const level = (module, value) =>
      dialog.getByRole('group', { name: module }).getByRole('button', { name: `${module}: ${value}` });
    const moneySwitch = dialog.getByRole('switch', { name: 'Maliyyə: Pul məbləğlərini görür' });
    const footer = async () => {
      const out = {};
      for (const name of ['Yadda saxla', 'İmtina', 'Rola qaytar']) {
        const button = dialog.getByRole('button', { name, exact: true });
        if (!(await button.count())) continue;
        const box = await button.boundingBox();
        out[name] = {
          visible: await button.isVisible(),
          inside: box !== null && box.x >= 0 && box.x + box.width <= width && box.y + box.height <= height,
        };
      }
      return out;
    };
    const openDialog = async () => {
      const button = zaurRow().getByRole('button', { name: `Fərdi icazələr: ${ZAUR}` });
      await button.scrollIntoViewIfNeeded();
      const box = await button.boundingBox();
      result.B31_button = { visible: await button.isVisible(), box };
      await button.click();
      await dialog.getByRole('group', { name: 'Maliyyə' }).waitFor();
      // The open animation ends before any measure or screenshot.
      await page.waitForTimeout(500);
    };

    // B1: the button on every row but the own one.
    result.B1 = await table.getByRole('row').evaluateAll((rows) =>
      rows.slice(1).map((row) => ({
        name: row.querySelector('td p')?.textContent,
        pencil: Boolean(row.querySelector('button[aria-label^="Redaktə et"]')),
        override: Boolean(row.querySelector('button[aria-label^="Fərdi icazələr"]')),
      })),
    );

    // B6: the dialog prefilled from the role row.
    await openDialog();
    const card = await dialog.boundingBox();
    result.B6 = {
      title: await dialog.getByRole('heading').first().innerText(),
      text: (await dialog.innerText()).split('\n').slice(0, 6),
      status: await dialog.getByText('Rolun icazələri ilə eynidir').isVisible(),
      saveDisabled: await dialog.getByRole('button', { name: 'Yadda saxla' }).isDisabled(),
      reset: await dialog.getByRole('button', { name: 'Rola qaytar' }).count(),
      finance: await pressed('Maliyyə'),
      dialogInside: card !== null && card.x >= 0 && card.x + card.width <= width,
      footer: await footer(),
    };
    await page.screenshot({ path: join(OUT, `upr2-dialog-${width}.png`) });

    // B10: Finance «Baxır» with money off.
    await level('Maliyyə', 'Baxır').click();
    result.B10 = { toasts: await toastText(), finance: await pressed('Maliyyə') };

    // B11: money on, then «Baxır».
    await moneySwitch.click();
    await level('Maliyyə', 'Baxır').click();
    const financeRow = dialog.getByRole('group', { name: 'Maliyyə' }).locator('..');
    result.B11 = {
      finance: await pressed('Maliyyə'),
      moneySwitch: await moneySwitch.count(),
      financeDot: await financeRow.getByText(PILL).count(),
    };

    // B22: a changed dialog asks on Escape; «Formaya qayıt» keeps the draft.
    await page.keyboard.press('Escape');
    const ask = page.getByRole('dialog', { name: 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?' });
    await ask.waitFor();
    await page.screenshot({ path: join(OUT, `upr2-ask-${width}.png`) });
    await ask.getByRole('button', { name: 'Formaya qayıt' }).click();
    await page.waitForTimeout(300);
    result.B22 = { askShown: true, kept: await pressed('Maliyyə'), open: await dialog.isVisible() };

    // B13: save.
    await dialog.getByRole('button', { name: 'Yadda saxla' }).click();
    result.B13 = { toasts: await toastText() };
    await dialog.waitFor({ state: 'detached' });
    await page.waitForTimeout(500);
    const body = puts.at(-1);
    result.B13.put = {
      count: puts.length,
      farmId: body?.farmId,
      updatedAt: body?.updatedAt,
      modules: body && Object.keys(body.modules).length,
      finance: body?.modules.finance,
      toggles: body?.toggles.length,
      money: body?.toggles.find((item) => item.key === 'SEE_MONEY' && item.module === 'finance'),
    };
    // B2: the pill.
    result.B2 = { pill: await zaurRow().getByText(PILL).count() };
    await page.screenshot({ path: join(OUT, `upr2-pill-${width}.png`) });

    // B14 / B31: reopened, the status, «Rola qaytar», the footer inside the screen.
    await openDialog();
    result.B14 = {
      status: (await dialog.getByText(/^Roldan fərqli · son dəyişiklik/).innerText()),
      finance: await pressed('Maliyyə'),
      footer: await footer(),
    };
    await page.screenshot({ path: join(OUT, `upr2-reopen-${width}.png`) });

    // B20: «Rola qaytar» → confirm.
    await dialog.getByRole('button', { name: 'Rola qaytar' }).click();
    const confirm = page.getByRole('dialog', { name: `${ZAUR} rolun icazələrinə qaytarılsın?` });
    await confirm.waitFor();
    await confirm.getByRole('button', { name: 'Rola qaytar' }).click();
    result.B20 = { toasts: await toastText() };
    await dialog.waitFor({ state: 'detached' });
    await page.waitForTimeout(500);
    result.B20.deletes = deletes.length;
    result.B20.pill = await zaurRow().getByText(PILL).count();

    // B25: the override again, then the Aqronom signs in: Maliyyə in the nav on f1.
    await openDialog();
    await moneySwitch.click();
    await level('Maliyyə', 'Baxır').click();
    await dialog.getByRole('button', { name: 'Yadda saxla' }).click();
    await dialog.waitFor({ state: 'detached' });
    if (width < 1024) await page.getByRole('button', { name: 'Menyunu aç' }).first().click();
    await page.getByRole('button', { name: 'Çıxış' }).first().click();
    await page.waitForTimeout(800);
    if (await page.getByRole('dialog').count())
      await page.getByRole('dialog').getByRole('button').last().click();
    await signIn('aqronom@shoomla.az');
    await page.waitForTimeout(1500);
    if (width < 1024) await page.getByRole('button', { name: 'Menyunu aç' }).first().click();
    await page.waitForTimeout(500);
    result.B25 = {
      url: page.url(),
      financeLinks: await page.getByRole('link', { name: 'Maliyyə' }).count(),
    };
    await page.screenshot({ path: join(OUT, `upr2-aqronom-${width}.png`) });

    writeFileSync(join(OUT, `upr2-live-${width}.json`), JSON.stringify(result, null, 2));
    await context.close();
  }
} finally {
  await browser.close();
}
