// UPR2 gate round 2 (R2-BRIEF item 2, G-6 readers): /field-work under «Bütün bağlar» and under one farm for every
// role sign-in, and the G-6 states (Aqronom: user row every module NONE on f2 / the role NONE on f2). Per run: crash,
// page errors, journal docNos shown vs the API's rows of the view's farms, the counter with a filter on, the attendance
// tab and every staff month dialog of the month that holds an entry of a farm outside /me.
// Usage: node c-fieldwork.mjs <width> <height> [roles|g6]
import { join } from 'node:path';
import { api, chromium, go, newPage, signIn } from '../r1/lib.mjs';
import { OUT, save } from './lib2.mjs';

const [width, height] = [Number(process.argv[2] ?? 1280), Number(process.argv[3] ?? 900)];
const part = process.argv[4] ?? 'roles';
const MODS = ['dashboard', 'orchards', 'plantings', 'fieldWork', 'materials', 'finance', 'agronomy', 'irrigation', 'machinery', 'registry', 'alerts', 'audit'];
const R = { width, part };
const DOC = /S[İI]-\d+/g;

async function switchUser(page, email) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole('button', { name: 'Çıxış' }).first().click();
  await page.waitForTimeout(800);
  if (await page.getByRole('dialog').count()) await page.getByRole('dialog').getByRole('button').last().click();
  await page.getByLabel('E-poçt').fill(email);
  await page.getByLabel('Parol').fill('demo1234');
  await page.getByRole('button', { name: 'Daxil ol' }).click();
  await page.waitForTimeout(2000);
  await page.setViewportSize({ width, height });
}

async function fieldWork(page, selection, errors, tag, deep) {
  const out = {};
  const me = (await api(page, 'GET', '/auth/me')).body?.data;
  out.meFarms = me?.farms?.map((f) => f.id);
  out.fieldWorkLevel = Object.fromEntries((me?.permissions ?? []).map((p) => [p.farmId, p.modules?.fieldWork]));
  const viewFarms = selection === 'all' ? out.meFarms : [selection];
  const apiRows = [];
  for (let p = 1; p < 20; p += 1) {
    const res = await api(page, 'GET', `/work-entries?farmId=${selection}&limit=100&page=${p}`);
    out.apiStatus = res.status;
    const data = res.body?.data ?? [];
    apiRows.push(...data);
    if (data.length < 100) break;
  }
  out.apiRows = apiRows.length;
  out.apiOutsideView = apiRows.filter((e) => e.farmId && !viewFarms.includes(e.farmId)).map((e) => e.docNo);
  const expected = new Set(apiRows.filter((e) => !e.farmId || viewFarms.includes(e.farmId)).map((e) => e.docNo));
  errors.length = 0;
  await go(page, '/field-work');
  await page.getByRole('heading', { name: 'Sahə işləri jurnalı' }).or(page.getByText('Gözlənilməz xəta')).first().waitFor({ timeout: 8000 }).catch(() => undefined);
  await page.waitForTimeout(1500);
  const clear0 = page.getByRole('button', { name: /Təmizlə/ });
  out.defaultFilter = (await clear0.count()) > 0;
  if (out.defaultFilter) {
    await clear0.first().click();
    await page.waitForTimeout(1200);
  }
  const main = async () => page.locator('main').innerText().catch(() => page.locator('body').innerText());
  let text = await main();
  out.crashed = text.includes('Gözlənilməz xəta');
  if (out.crashed) {
    out.errors = [...errors];
    await page.screenshot({ path: join(OUT, `c-${tag}-${width}.png`) });
    return out;
  }
  const shown = new Set(text.match(DOC) ?? []);
  out.shown = shown.size;
  out.missing = [...expected].filter((d) => !shown.has(d)).slice(0, 10);
  out.extra = [...shown].filter((d) => !expected.has(d)).slice(0, 10);
  out.outsideShown = out.apiOutsideView.filter((d) => shown.has(d));
  await page.screenshot({ path: join(OUT, `c-${tag}-${width}.png`) });
  // Counter: shown only with a filter; a search that every row matches is not available, so the status filter
  // «Gözləyir» is used when present, else the first select's second option.
  const status = page.getByRole('combobox').first();
  if (await status.count()) {
    const options = await status.locator('option').allInnerTexts();
    if (options.length > 1) {
      await status.selectOption({ index: 1 });
      await page.waitForTimeout(1200);
      text = await main();
      out.counter = { option: options[1], text: (text.match(/\d+ \/ [\d…]+ qeyd/) ?? [null])[0], rowsShown: new Set(text.match(DOC) ?? []).size };
      const clear = page.getByRole('button', { name: /Təmizlə/ });
      if (await clear.count()) await clear.first().click();
      await page.waitForTimeout(600);
    }
  }
  const tab = page.getByRole('button', { name: 'Davamiyyət tabeli', exact: true }).or(page.getByRole('tab', { name: 'Davamiyyət tabeli' }));
  if (await tab.count()) {
    await tab.first().click();
    await page.waitForTimeout(1500);
    text = await main();
    out.attendance = { crashed: text.includes('Gözlənilməz xəta') };
    if (deep && !out.attendance.crashed) {
      // The month of an entry outside the view, if the report holds one (read with the user's own token).
      const months = [...new Set(apiRows.filter((e) => e.farmId && !viewFarms.includes(e.farmId)).map((e) => e.businessDate?.slice(0, 7)))].filter(Boolean);
      out.attendance.outsideMonths = months;
      const checks = [];
      for (const month of months.slice(0, 3)) {
        const report = (await api(page, 'GET', `/work-entries/attendance?farmId=${selection}&month=${month}`)).body?.data;
        const staffOutside = (report?.staff ?? []).filter((s) => (s.lines ?? []).some((e) => e.farmId && !viewFarms.includes(e.farmId)));
        const input = page.locator('input[type="month"]').first();
        if (await input.count()) {
          await input.fill(month);
          await page.waitForTimeout(1200);
        }
        const buttons = page.getByTitle('İştirak etdiyi iş qeydləri');
        const n = await buttons.count();
        const opened = [];
        for (let i = 0; i < n; i += 1) {
          errors.length = 0;
          await buttons.nth(i).scrollIntoViewIfNeeded();
          await buttons.nth(i).click();
          await page.waitForTimeout(700);
          const t = await page.locator('body').innerText();
          const crashed = t.includes('Gözlənilməz xəta');
          opened.push({ i, crashed, errors: [...errors].slice(0, 2) });
          if (crashed) {
            await page.screenshot({ path: join(OUT, `c-${tag}-staff-crash-${width}.png`) });
            break;
          }
          await page.keyboard.press('Escape');
          await page.waitForTimeout(300);
        }
        checks.push({ month, staffInReport: report?.staff?.length ?? null, staffWithOutsideEntry: staffOutside.map((s) => s.employeeId), buttons: n, crashedAny: opened.some((o) => o.crashed), opened: opened.filter((o) => o.crashed || o.errors.length) });
        if (opened.some((o) => o.crashed)) break;
      }
      out.attendance.staffMonth = checks;
    }
  }
  out.errors = [...errors].slice(0, 4);
  return out;
}

const browser = await chromium.launch();
try {
  if (part === 'roles') {
    for (const email of ['sahib@', 'muhasib@', 'menecer@', 'aqronom@', 'operator@', 'baxis@']) {
      for (const selection of ['all', 'f1', 'f2']) {
        const { context, page } = await newPage(browser, width, height, selection);
        const errors = [];
        page.on('pageerror', (error) => errors.push(String(error).slice(0, 300)));
        await signIn(page, `${email}shoomla.az`, '/');
        R[`${email}${selection}`] = await fieldWork(page, selection, errors, `${email.slice(0, -1)}-${selection}`, selection === 'all').catch((e) => ({ failed: String(e).slice(0, 300) }));
        await context.close();
      }
    }
  } else {
    for (const variant of ['userNoneF2', 'roleNoneF2']) {
      const { context, page } = await newPage(browser, width, height, 'all');
      const errors = [];
      page.on('pageerror', (error) => errors.push(String(error).slice(0, 300)));
      await signIn(page, 'sahib@shoomla.az');
      const setup = [];
      if (variant === 'userNoneF2') {
        const row = (await api(page, 'GET', '/users/u-agr/permissions?farmId=f2')).body.data;
        setup.push((await api(page, 'PUT', '/users/u-agr/permissions', { farmId: 'f2', modules: Object.fromEntries(MODS.map((m) => [m, 'NONE'])), toggles: row.toggles.map(({ module, key }) => ({ module, key, on: false })), updatedAt: row.updatedAt })).status);
      } else {
        for (const module of MODS) {
          const roleRow = (await api(page, 'GET', '/roles?farmId=f2')).body.data.find((r) => r.role === 'AGRONOMIST');
          if (roleRow.modules[module] === 'NONE') continue;
          setup.push((await api(page, 'PUT', `/roles/AGRONOMIST/modules/${module}`, { farmId: 'f2', level: 'NONE', updatedAt: roleRow.updatedAt })).status);
        }
      }
      await switchUser(page, 'aqronom@shoomla.az');
      R[variant] = { setup, ...(await fieldWork(page, 'all', errors, `g6-${variant}`, true).catch((e) => ({ failed: String(e).slice(0, 300) }))) };
      await context.close();
    }
  }
} finally {
  save(`c-fieldwork-${part}-${width}.json`, R);
  await browser.close();
}
