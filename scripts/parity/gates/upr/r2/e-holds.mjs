// UPR2 gate R2 item 3: the round 1 holds B6, B10, B11, B22, B13 (with B15 / B23), B14, B20 re-run (blocks copied from
// r1/b-dialog.mjs unchanged); B25 in f-b25.mjs. Usage: node e-holds.mjs [width height]
import { join } from 'node:path';
import { addRule, calls, chromium, level, newPage, pressed, signIn, toasts } from '../r1/lib.mjs';
import { OUT, save } from './lib2.mjs';

const [width, height] = process.argv[2] ? [Number(process.argv[2]), Number(process.argv[3])] : [1280, 900];
const ZAUR = 'Zaur Əliyev';
const R = { width, errors: {} };
const step = async (name, fn) => {
  try {
    R[name] = await fn();
  } catch (error) {
    R.errors[name] = String(error).slice(0, 400);
  }
};

const browser = await chromium.launch();
try {
  const { context, page } = await newPage(browser, width, height, 'f1');
  await signIn(page, 'sahib@shoomla.az');
  const table = page.getByRole('table', { name: 'İstifadəçilər' });
  await table.waitFor();
  const zaurRow = () => table.getByRole('row').filter({ hasText: 'aqronom@shoomla.az' });
  const dialog = page.getByRole('dialog', { name: `Fərdi icazələr — ${ZAUR}` });
  const saveBtn = dialog.getByRole('button', { name: 'Yadda saxla', exact: true });
  const ask = page.getByRole('dialog', { name: 'Yazdıqlarınız yadda saxlanmayıb. Bağlansın?' });
  const money = dialog.getByRole('switch', { name: 'Maliyyə: Pul məbləğlərini görür' });
  const open = async () => {
    const button = zaurRow().getByRole('button', { name: `Fərdi icazələr: ${ZAUR}` });
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await dialog.getByRole('group', { name: 'Maliyyə' }).waitFor({ timeout: 5000 });
    await page.waitForTimeout(450);
  };
  const gone = async () => {
    await page.waitForTimeout(450);
    return (await dialog.count()) === 0;
  };

  await step('B6', async () => {
    await open();
    const card = await dialog.boundingBox();
    const select = dialog.getByRole('combobox', { name: 'Bağ' });
    return {
      title: await dialog.getByRole('heading').first().innerText(),
      head: (await dialog.innerText()).split('\n').filter(Boolean).slice(0, 6),
      status: await dialog.getByText('Rolun icazələri ilə eynidir').isVisible(),
      saveDisabled: await saveBtn.isDisabled(),
      reset: await dialog.getByRole('button', { name: 'Rola qaytar' }).count(),
      selectValue: (await select.count()) ? await select.inputValue() : null,
      selectDisabled: (await select.count()) ? await select.isDisabled() : null,
      levels: Object.fromEntries(
        await Promise.all(
          ['İdarə paneli', 'Bağlar & Torpaq', 'Əkmələr & Mövsümlər', 'Sahə işləri', 'Materiallar & Anbar', 'Maliyyə', 'Aqronomluq', 'Suvarma & Göllər', 'Texnika', 'Reyestr', 'Xəbərdarlıqlar', 'Audit jurnalı'].map(
            async (m) => [m, await pressed(dialog, m)],
          ),
        ),
      ),
      card,
      inside: card !== null && card.x >= 0 && card.x + card.width <= width && card.y >= 0 && card.y + card.height <= height,
      marks: await dialog.getByText('roldan fərqli', { exact: true }).count(),
      segment: await level(dialog, 'Maliyyə', 'Baxır').evaluate((b) => {
        const s = getComputedStyle(b);
        return { h: b.offsetHeight, font: s.fontSize, weight: s.fontWeight, pad: s.padding, group: b.parentElement.offsetHeight, rowH: b.parentElement.parentElement.offsetHeight };
      }),
    };
  });
  await page.screenshot({ path: join(OUT, `e-B6-${width}.png`) });
  await page.keyboard.press('Escape');
  await gone();
  await open();
  await step('B10', async () => {
    await level(dialog, 'Maliyyə', 'Baxır').click();
    const t = await toasts(page);
    return { toasts: t, finance: await pressed(dialog, 'Maliyyə'), saveDisabled: await saveBtn.isDisabled() };
  });
  await step('B11', async () => {
    await money.click();
    const moneyOnMark = await dialog.getByRole('group', { name: 'Maliyyə' }).locator('..').getByText('roldan fərqli').count();
    await level(dialog, 'Maliyyə', 'Baxır').click();
    return {
      moneyOnMark,
      finance: await pressed(dialog, 'Maliyyə'),
      moneySwitch: await money.count(),
      financeMark: await dialog.getByRole('group', { name: 'Maliyyə' }).locator('..').getByText('roldan fərqli').count(),
      allMarks: await dialog.getByText('roldan fərqli', { exact: true }).count(),
      saveEnabled: !(await saveBtn.isDisabled()),
    };
  });
  await step('B22', async () => {
    const out = {};
    for (const how of ['escape', 'outside', 'imtina']) {
      if (how === 'escape') await page.keyboard.press('Escape');
      if (how === 'outside') await page.mouse.click(3, height - 3);
      if (how === 'imtina') await dialog.getByRole('button', { name: 'İmtina', exact: true }).click();
      await page.waitForTimeout(400);
      out[how] = { ask: await ask.count() };
      if (out[how].ask) {
        out[how].buttons = await ask.getByRole('button').allInnerTexts();
        await ask.getByRole('button', { name: 'Formaya qayıt' }).click();
        await page.waitForTimeout(400);
      }
      out[how].kept = await pressed(dialog, 'Maliyyə');
      out[how].open = await dialog.isVisible();
    }
    return out;
  });
  await step('B13', async () => {
    await addRule(page, { method: 'PUT', url: '/permissions', delay: 2500, once: true });
    const before = (await calls(page)).length;
    await saveBtn.dblclick();
    await page.waitForTimeout(300);
    const busy = {
      saveDisabled: await saveBtn.isDisabled(),
      ariaBusy: await saveBtn.getAttribute('aria-busy'),
      spinner: await saveBtn.locator('svg').count(),
      levelDisabled: await level(dialog, 'Audit jurnalı', 'Tam').isDisabled(),
      imtinaDisabled: await dialog.getByRole('button', { name: 'İmtina', exact: true }).isDisabled(),
      selectDisabled: await dialog.getByRole('combobox', { name: 'Bağ' }).isDisabled(),
    };
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    const afterEscape = { open: await dialog.isVisible(), ask: await ask.count() };
    await page.mouse.click(3, height - 3);
    await page.waitForTimeout(200);
    const afterOutside = { open: await dialog.isVisible(), ask: await ask.count() };
    const t = await toasts(page, 2600);
    const closed = await gone();
    const all = await calls(page);
    return { busy, afterEscape, afterOutside, toasts: t, closed, newCalls: all.slice(before) };
  });
  await step('B14', async () => {
    await open();
    const out = {
      status: await dialog.getByText(/^Roldan fərqli · son dəyişiklik/).innerText(),
      reset: await dialog.getByRole('button', { name: 'Rola qaytar' }).count(),
      finance: await pressed(dialog, 'Maliyyə'),
      marks: await dialog.getByText('roldan fərqli', { exact: true }).count(),
      saveDisabled: await saveBtn.isDisabled(),
    };
    const footer = {};
    for (const name of ['Yadda saxla', 'İmtina', 'Rola qaytar']) {
      const b = dialog.getByRole('button', { name, exact: true });
      const box = await b.boundingBox();
      footer[name] = box && { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width), inside: box.x >= 0 && box.x + box.width <= width && box.y + box.height <= height };
    }
    out.footer = footer;
    await page.screenshot({ path: join(OUT, `e-reopen-${width}.png`) });
    return out;
  });
  await page.keyboard.press('Escape');
  await gone();
  await step('B19pre', async () => { await open(); return true; });
  await step('B20', async () => {
    await dialog.getByRole('button', { name: 'Rola qaytar' }).click();
    const confirm = page.getByRole('dialog', { name: `${ZAUR} rolun icazələrinə qaytarılsın?` });
    await confirm.waitFor();
    const before = (await calls(page)).length;
    await addRule(page, { method: 'DELETE', url: '/permissions', delay: 1500, once: true });
    await confirm.getByRole('button', { name: 'Rola qaytar' }).dblclick();
    await page.waitForTimeout(300);
    const busy = {
      confirmBtnDisabled: await confirm.getByRole('button', { name: 'Rola qaytar' }).isDisabled().catch(() => 'gone'),
    };
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    busy.afterEscapeConfirm = await confirm.count();
    const t = await toasts(page, 1700);
    const closed = await gone();
    return { busy, toasts: t, closed, sent: (await calls(page)).slice(before), pill: await zaurRow().getByText('roldan fərqli', { exact: true }).count() };
  });
  R.allCalls = await calls(page);
  await context.close();
} finally {
  save(`e-holds-${width}.json`, R);
  await browser.close();
}
