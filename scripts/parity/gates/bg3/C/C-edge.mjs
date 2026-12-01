// Gate BG3 checker C: the edge set on the BW8f write controls (docs/inventory/drafts/bw8f-plantings.md) in the app,
// measured on http://localhost:5173 (MSW). The Sahib on Quba: the loss dialog (empty, 0, invalid, a 2-letter reason,
// Escape, outside click, double click), the void dialog (4-letter reason, Escape, double click), the replant double
// click, the drawer create double click (Şamaxı 2-ci parsel), the bearing-year field (focus + Tab, 1900, 2200), the
// close dialog double click. Prints every /v1 write (method, path, query, body) and every /v1 answer >= 400 per step.
// Usage: node scripts/parity/gates/bg3/C/C-edge.mjs [width] > scripts/parity/gates/bg3/C/out/C-edge-<width>.txt
import { openApp } from '../../../proto.mjs';
import { launch } from '../lock.mjs';

const width = Number(process.argv[2] ?? 1280);
const show = (tag, v) => console.log(`${tag}: ${JSON.stringify(v)}`);
const wait = (p, ms = 500) => p.waitForTimeout(ms);
const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);
let page;
const step = async (tag, fn) => {
  try {
    await fn();
  } catch (e) {
    show(`${tag} FAILED`, String(e).split('\n')[0]);
    await page.keyboard.press('Escape').catch(() => {});
    await wait(page, 400);
  }
};
const go = async (path) => {
  await page.evaluate((to) => {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await wait(page, 1500);
};
const pickFarm = async (name) => {
  await page.getByRole('button', { name: /Bağı|Bağ|bağlar/ }).first().click();
  await page.getByText(name, { exact: true }).last().click();
  await wait(page, 1500);
};
const log = { writes: [], bad: [] };
const flush = (tag) => {
  show(`${tag} writes`, log.writes);
  show(`${tag} bad`, log.bad);
  log.writes.length = 0;
  log.bad.length = 0;
};
const dialog = () => page.getByRole('dialog');
const dialogText = async () => lines(await dialog().innerText());
const box = async () =>
  dialog().evaluate((d) => {
    const r = d.getBoundingClientRect();
    return { left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth };
  });
const panel = () => page.getByRole('region', { name: 'Alma · 1-ci kvartal' });

const browser = await launch();
try {
  console.log(`== width ${width} ==`);
  page = await openApp(browser, '/plantings', width, 900, 'sahib@shoomla.az');
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (!url.pathname.startsWith('/v1/') || r.method() === 'GET') return;
    log.writes.push(`${r.method()} ${url.pathname}${url.search} ${(r.postData() ?? '').slice(0, 260)}`);
  });
  page.on('response', (r) => {
    if (r.url().includes('/v1/') && r.status() >= 400)
      log.bad.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  await wait(page, 1200);
  if (!new URL(page.url()).pathname.startsWith('/plantings')) await go('/plantings');
  await pickFarm('Quba Bağı');

  const openLoss = async () => {
    await go('/plantings?parcel=f1k1');
    const loss = panel().getByRole('button', { name: 'İtki / köçür', exact: true });
    if (!(await loss.isVisible())) await panel().getByRole('button', { name: /^Fuji/ }).click();
    await loss.click();
    await dialog().getByLabel('Səbəb', { exact: true }).waitFor();
    await wait(page, 600);
  };
  const save = () => dialog().getByRole('button', { name: 'İtkini qeyd et', exact: true });
  const qty = () => dialog().getByLabel(/^İtən ağac sayı/);

  await step('loss: empty, 0, invalid, 2-letter reason', async () => {
    await openLoss();
    show('loss open', await dialogText());
    show('loss reason value', await dialog().getByLabel('Səbəb', { exact: true }).inputValue());
    show('loss box', await box());
    show('empty: save disabled', await save().isDisabled());
    await save().click({ trial: false }).catch((e) => show('empty click', String(e).split('\n')[0]));
    await wait(page, 500);
    show('empty after click', await dialogText());
    for (const v of ['0', 'abc', '-3', '2.5']) {
      await qty().fill(v);
      await qty().blur();
      await wait(page, 400);
      show(`qty ${v}: value / disabled / alerts`, [
        await qty().inputValue(),
        await save().isDisabled(),
        await dialog().locator('[role=alert], [aria-live] p, p[id$=error]').allInnerTexts(),
      ]);
      if (!(await save().isDisabled())) {
        await save().click();
        await wait(page, 600);
        show(`qty ${v} after click`, await dialogText());
      }
    }
    await qty().fill('1');
    await dialog().getByLabel('Səbəb', { exact: true }).selectOption({ label: '+ Başqa səbəb…' });
    await dialog().getByLabel('+ Başqa səbəb…').fill('Su');
    await wait(page, 300);
    show('typed «Su»: disabled', await save().isDisabled());
    if (!(await save().isDisabled())) await save().click();
    await wait(page, 600);
    show('typed «Su» after', await dialogText());
    await dialog().getByLabel('+ Başqa səbəb…').fill('');
    await wait(page, 300);
    show('typed empty: disabled', await save().isDisabled());
    await page.keyboard.press('Escape');
    await wait(page, 600);
    show('Escape: dialogs open', await dialog().count());
  });
  flush('loss edges');

  await step('loss: outside click', async () => {
    await openLoss();
    await qty().fill('2');
    await page.mouse.click(5, 450);
    await wait(page, 600);
    show('outside click: dialogs open', await dialog().count());
    if (await dialog().count()) await page.keyboard.press('Escape');
    await wait(page, 400);
  });
  flush('loss outside');

  await step('loss: double click save (qty 1, picked reason)', async () => {
    await openLoss();
    await qty().fill('1');
    await wait(page, 300);
    await save().dblclick();
    await wait(page, 1800);
    show('dialogs open', await dialog().count());
  });
  flush('loss dblclick');

  await step('void: 4-letter reason, Escape, double click', async () => {
    await go('/plantings?parcel=f1k1&tab=history');
    const trash = panel().getByRole('button', { name: /Yanlış yazılmış itki qeydini sil/ });
    show('trash count', await trash.count());
    // nth(1): the 1-tree loss of the double click (the 150-tree one stays for the replant step).
    await trash.nth(1).click();
    await wait(page, 600);
    show('void open', await dialogText());
    show('void box', await box());
    const ok = dialog().getByRole('button', { name: 'Ləğv et', exact: true });
    show('void empty: disabled', await ok.isDisabled());
    await dialog().getByRole('textbox').fill('abcd');
    await wait(page, 300);
    show('void «abcd»: disabled', await ok.isDisabled());
    if (!(await ok.isDisabled())) {
      await ok.click();
      await wait(page, 600);
      show('void «abcd» after', await dialogText());
      show('void «abcd» toasts / alerts', await page.locator('[role=alert], [role=status]').allInnerTexts());
    }
    await page.keyboard.press('Escape');
    await wait(page, 500);
    show('Escape: dialogs open', await dialog().count());
    await trash.nth(1).click();
    await wait(page, 600);
    show('void reopened textbox', await dialog().getByRole('textbox').inputValue());
    await dialog().getByRole('textbox').fill('say səhv yazılıb');
    await ok.dblclick();
    await wait(page, 1800);
    show('dialogs open', await dialog().count());
  });
  flush('void');

  await step('replant: double click', async () => {
    await go('/plantings?parcel=f1k1&tab=history');
    await panel().getByRole('button', { name: 'Yenidən əkin', exact: true }).first().click();
    await wait(page, 1200);
    show('replant open', await dialogText());
    show('replant box', await box());
    const ok = dialog().getByRole('button', { name: 'Əkildi qeyd et', exact: true });
    for (let i = 0; i < 10 && (await ok.isDisabled()); i += 1) await wait(page, 300);
    await ok.dblclick();
    await wait(page, 1800);
    show('dialogs open', await dialog().count());
  });
  flush('replant');

  await step('drawer: double click create, Şamaxı 2-ci parsel rows 20-21', async () => {
    await go('/plantings');
    await page.getByRole('button', { name: 'Yeni əkmə', exact: true }).first().click();
    await wait(page, 1200);
    await dialog().getByLabel('Bağ', { exact: true }).selectOption({ label: 'Şamaxı Bağı' });
    await wait(page, 1200);
    await dialog().getByLabel('Parsel', { exact: true }).click();
    await dialog().getByRole('option', { name: 'Alma bağı · 2-ci parsel', exact: true }).click();
    await dialog().getByLabel('başlanğıc').first().fill('15');
    await dialog().getByLabel('son', { exact: true }).first().fill('16');
    await wait(page, 1500);
    show('drawer box', await box());
    const ok = dialog().getByRole('button', { name: 'Əkməni yarat', exact: true });
    for (let i = 0; i < 20 && (await ok.isDisabled()); i += 1) await wait(page, 300);
    await ok.dblclick();
    await wait(page, 2000);
    show('dialogs open', await dialog().count());
  });
  flush('drawer');

  await step('bearing year: focus + Tab, 1900, 2200', async () => {
    await pickFarm('Quba Bağı');
    await go('/plantings');
    await page.getByRole('button', { name: 'İdarə et ›' }).click();
    const seasons = page.getByRole('region', { name: 'Sezonlar' });
    await seasons.waitFor();
    await wait(page, 1200);
    await seasons.getByRole('button', { name: /Kvartal: 3/ }).first().click();
    await wait(page, 600);
    const row = seasons.getByText('Alma · 3-cü kvartal', { exact: true }).locator('..');
    const input = row.getByRole('spinbutton');
    show('3-cü before', [await input.inputValue(), lines(await row.innerText())]);
    await input.focus();
    await page.keyboard.press('Tab');
    await wait(page, 1200);
    show('focus+Tab row', lines(await row.innerText()));
    flush('focus+Tab');
    for (const v of ['1900', '2200']) {
      await input.fill(v);
      await input.blur();
      await wait(page, 1200);
      show(`${v} row`, [await input.inputValue(), lines(await row.innerText())]);
      flush(`year ${v}`);
    }
  });

  await step('close: double click', async () => {
    const seasons = page.getByRole('region', { name: 'Sezonlar' });
    await seasons.getByRole('button', { name: 'Sezonu bağla', exact: true }).first().click();
    await dialog().waitFor();
    await wait(page, 1500);
    show('close box', await box());
    const ok = dialog().getByRole('button', { name: 'Sezonu bağla', exact: true });
    show('close no reason: disabled', await ok.isDisabled());
    await dialog().getByPlaceholder('Niyə indi bağlanır?').fill('ab');
    show('close «ab»: disabled', await ok.isDisabled());
    await dialog().getByPlaceholder('Niyə indi bağlanır?').fill('Yığım bitdi');
    for (let i = 0; i < 20 && (await ok.isDisabled()); i += 1) await wait(page, 300);
    await ok.dblclick();
    await wait(page, 2000);
    show('dialogs open', await dialog().count());
  });
  flush('close');
} finally {
  await browser.close();
}
