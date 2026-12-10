// UPR2 gate R1: the dialog rows B6 .. B24 (B15 B16 B17 B18 B23 B24 by in-page fetch interception), at 1280 and 390.
// Usage: node b-dialog.mjs [width height]
import { join } from 'node:path';
import { addRule, calls, chromium, level, newPage, OUT, pressed, save, signIn, toasts } from './lib.mjs';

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

  await step('B31_button', async () => {
    const button = zaurRow().getByRole('button', { name: `Fərdi icazələr: ${ZAUR}` });
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    const pencil = await zaurRow().getByRole('button', { name: `Redaktə et: ${ZAUR}` }).boundingBox();
    const cs = await button.evaluate((b) => {
      const s = getComputedStyle(b);
      return { w: b.offsetWidth, h: b.offsetHeight, radius: s.borderRadius, bg: s.backgroundColor, color: s.color, cursor: s.cursor, title: b.title };
    });
    const pcs = await zaurRow().getByRole('button', { name: `Redaktə et: ${ZAUR}` }).evaluate((b) => {
      const s = getComputedStyle(b);
      return { w: b.offsetWidth, h: b.offsetHeight, radius: s.borderRadius, bg: s.backgroundColor, color: s.color, cursor: s.cursor };
    });
    return { box, pencil, cs, pcs, inViewport: box && box.x >= 0 && box.x + box.width <= width };
  });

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
  await page.screenshot({ path: join(OUT, `b-dialog-${width}.png`) });

  // B21: a clean dialog closes on Escape, outside click, ×, «İmtina».
  await step('B21', async () => {
    const out = {};
    await page.keyboard.press('Escape');
    out.escape = await gone();
    await open();
    await page.mouse.click(3, height - 3);
    out.outside = await gone();
    if (!out.outside) {
      await page.keyboard.press('Escape');
      await gone();
    }
    await open();
    const x = dialog.getByRole('button', { name: /Bağla/ });
    out.xCount = await x.count();
    if (out.xCount) {
      await x.first().click();
      out.x = await gone();
    }
    await open();
    await dialog.getByRole('button', { name: 'İmtina', exact: true }).click();
    out.imtina = await gone();
    out.askEver = await ask.count();
    return out;
  });

  await open();
  await step('B9', async () => {
    await level(dialog, 'Maliyyə', 'Görmür').click();
    return { finance: await pressed(dialog, 'Maliyyə'), saveDisabled: await saveBtn.isDisabled() };
  });
  await step('B10', async () => {
    await level(dialog, 'Maliyyə', 'Baxır').click();
    const t = await toasts(page);
    return { toasts: t, finance: await pressed(dialog, 'Maliyyə'), saveDisabled: await saveBtn.isDisabled() };
  });
  await step('B12', async () => {
    const before = await pressed(dialog, 'Sahə işləri');
    await level(dialog, 'Sahə işləri', 'Tam').click();
    const sw = dialog.getByRole('switch', { name: 'Sahə işləri: Günlük haqqı dəyişə bilər' });
    const atTam = { disabled: await sw.isDisabled(), checked: await sw.getAttribute('aria-checked') };
    await sw.click();
    const on = await sw.getAttribute('aria-checked');
    const markWhileOn = await dialog.getByRole('group', { name: 'Sahə işləri' }).locator('..').getByText('roldan fərqli').count();
    await level(dialog, 'Sahə işləri', 'Baxır').click();
    const after = {
      checked: await sw.getAttribute('aria-checked'),
      disabled: await sw.isDisabled(),
      lockedText: await sw.locator('xpath=ancestor::label[1]').innerText(),
    };
    await level(dialog, 'Sahə işləri', before).click();
    return { before, atTam, on, markWhileOn, after, backTo: await pressed(dialog, 'Sahə işləri'), dirtyAfterRevert: !(await saveBtn.isDisabled()) };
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
  await step('B8', async () => {
    const select = dialog.getByRole('combobox', { name: 'Bağ' });
    return { count: await select.count(), disabled: (await select.count()) ? await select.isDisabled() : null };
  });
  // B22: a changed dialog asks on Escape, outside click, «İmtina»; «Formaya qayıt» keeps the draft.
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
  await page.screenshot({ path: join(OUT, `b-dirty-${width}.png`) });

  // B15 + B23 + B13: double click with a slow PUT; Escape and outside click while it runs.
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
  await step('B13_body', async () => {
    const raw = await page.evaluate(() => window.__gate.calls.filter((c) => c.method === 'PUT').map((c) => c.body));
    const body = raw[0] && JSON.parse(raw[0]);
    return body && { puts: raw.length, farmId: body.farmId, updatedAt: body.updatedAt, modules: Object.keys(body.modules).length, finance: body.modules.finance, toggles: body.toggles.length, keys: Object.keys(body), toggleKeys: Object.keys(body.toggles[0]), money: body.toggles.find((t) => t.key === 'SEE_MONEY') };
  });
  await step('B2', async () => ({
    pill: await zaurRow().getByText('roldan fərqli', { exact: true }).count(),
    pillTitle: await zaurRow().getByText('roldan fərqli', { exact: true }).getAttribute('title'),
    pillStyle: await zaurRow().getByText('roldan fərqli', { exact: true }).evaluate((e) => {
      const s = getComputedStyle(e);
      return { bg: s.backgroundColor, color: s.color, font: s.fontSize, weight: s.fontWeight, radius: s.borderRadius, pad: s.padding };
    }),
    rolePill: await zaurRow().getByText('Aqronom', { exact: true }).evaluate((e) => {
      const s = getComputedStyle(e);
      return { bg: s.backgroundColor, color: s.color, font: s.fontSize, weight: s.fontWeight, radius: s.borderRadius, pad: s.padding };
    }),
  }));
  await page.screenshot({ path: join(OUT, `b-pill-${width}.png`) });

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
    await page.screenshot({ path: join(OUT, `b-reopen-${width}.png`) });
    return out;
  });
  // B7: the other farm of the select reads its own row.
  await step('B7', async () => {
    const select = dialog.getByRole('combobox', { name: 'Bağ' });
    await select.selectOption('f2');
    await page.waitForTimeout(700);
    const out = {
      head: (await dialog.innerText()).split('\n').filter(Boolean).slice(0, 2),
      status: await dialog.getByText('Rolun icazələri ilə eynidir').count(),
      finance: await pressed(dialog, 'Maliyyə'),
      reset: await dialog.getByRole('button', { name: 'Rola qaytar' }).count(),
      lastCall: (await calls(page)).at(-1),
    };
    await select.selectOption('f1');
    await page.waitForTimeout(700);
    out.back = await pressed(dialog, 'Maliyyə');
    return out;
  });

  // B16: 409 (the token rewritten in flight → the mock's real 409).
  await step('B16', async () => {
    await level(dialog, 'Audit jurnalı', 'Tam').click();
    const before = (await calls(page)).length;
    await addRule(page, { method: 'PUT', url: '/permissions', patch: 'stale', once: true });
    await saveBtn.click();
    const t = await toasts(page, 900);
    return {
      toasts: t,
      open: await dialog.isVisible(),
      calls: (await calls(page)).slice(before),
      audit: await pressed(dialog, 'Audit jurnalı'),
      saveEnabled: !(await saveBtn.isDisabled()),
    };
  });
  await step('B17', async () => {
    if ((await pressed(dialog, 'Audit jurnalı')) !== 'Tam') await level(dialog, 'Audit jurnalı', 'Tam').click();
    await page.waitForTimeout(3500);
    await addRule(page, { method: 'PUT', url: '/permissions', patch: 'moneyOff', once: true });
    await saveBtn.click();
    const t = await toasts(page, 900);
    return { toasts: t, open: await dialog.isVisible(), saveEnabled: !(await saveBtn.isDisabled()) };
  });
  await step('B18', async () => {
    const out = {};
    for (const [status, code] of [
      [403, 'FORBIDDEN_SCOPE'],
      [500, 'INTERNAL'],
    ]) {
      await page.waitForTimeout(3500);
      await addRule(page, { method: 'PUT', url: '/permissions', status, code, once: true });
      await saveBtn.click();
      const t = await toasts(page, 900);
      out[status] = { toasts: t, open: await dialog.isVisible(), saveEnabled: !(await saveBtn.isDisabled()) };
    }
    return out;
  });
  // Close the changed dialog through the ask.
  await step('askClose', async () => {
    await page.keyboard.press('Escape');
    await ask.waitFor();
    const buttons = await ask.getByRole('button').allInnerTexts();
    await ask.getByRole('button').filter({ hasNotText: 'Formaya qayıt' }).first().click();
    return { buttons, closed: await gone() };
  });

  // B19 / B20: «Rola qaytar».
  await step('B19', async () => {
    await open();
    await dialog.getByRole('button', { name: 'Rola qaytar' }).click();
    const confirm = page.getByRole('dialog', { name: `${ZAUR} rolun icazələrinə qaytarılsın?` });
    await confirm.waitFor();
    const text = await confirm.innerText();
    const before = (await calls(page)).length;
    await confirm.getByRole('button', { name: 'İmtina' }).click();
    await page.waitForTimeout(400);
    return { text, sent: (await calls(page)).slice(before), dialogOpen: await dialog.isVisible(), confirmGone: (await confirm.count()) === 0 };
  });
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

  // B24: the read fails → ErrorState, retry, no save (Tural: a user whose row is not cached yet).
  await step('B24', async () => {
    await addRule(page, { method: 'GET', url: '/permissions', status: 500, code: 'INTERNAL' });
    const row = table.getByRole('row').filter({ hasText: 'menecer@shoomla.az' });
    await row.getByRole('button', { name: 'Fərdi icazələr: Tural Quliyev' }).click();
    const d = page.getByRole('dialog', { name: 'Fərdi icazələr — Tural Quliyev' });
    await page.waitForTimeout(9000);
    const out = {
      text: (await d.innerText()).split('\n').filter(Boolean).slice(0, 12),
      save: await d.getByRole('button', { name: 'Yadda saxla', exact: true }).count(),
      retry: await d.getByRole('button', { name: /Yenidən/ }).count(),
      buttons: await d.getByRole('button').allInnerTexts(),
    };
    await page.screenshot({ path: join(OUT, `b-error-${width}.png`) });
    const retry = d.getByRole('button', { name: /Yenidən|cəhd/ });
    await page.evaluate(() => { window.__gate.rules.length = 0; });
    if (await retry.count()) {
      await retry.first().click();
      await page.waitForTimeout(1200);
      out.afterRetry = { group: await d.getByRole('group', { name: 'Maliyyə' }).count(), save: await d.getByRole('button', { name: 'Yadda saxla', exact: true }).count() };
    }
    // İmtina while a save runs (B13 «nothing else clickable»).
    R.B24pre = { ...out };
    if (out.afterRetry?.group) {
      const now = await pressed(d, 'Texnika');
      await level(d, 'Texnika', now === 'Tam' ? 'Baxır' : 'Tam').click();
      await addRule(page, { method: 'PUT', url: '/permissions', delay: 2000, once: true });
      await d.getByRole('button', { name: 'Yadda saxla', exact: true }).click();
      await page.waitForTimeout(200);
      await d.getByRole('button', { name: 'İmtina', exact: true }).click({ force: true });
      await page.waitForTimeout(200);
      out.imtinaWhileBusy = { open: await d.isVisible(), ask: await ask.count() };
      await page.waitForTimeout(2300);
      out.afterSave = { open: await d.count() };
    }
    if (await d.count()) await page.keyboard.press('Escape');
    return out;
  });
  R.allCalls = await calls(page);
  await context.close();
} finally {
  save(`b-dialog-${width}.json`, R);
  await browser.close();
}
