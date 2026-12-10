// UPR2 gate round 2: isolate the attendance staff month crash seen in c-fieldwork g6 (month 2026-08). Aqronom under
// «Bütün bağlar»; variants: baseline (no change), userNoneF2 (user row every module NONE on f2). Each staff button of
// the month is opened alone; the page text before the click, the staff name, crash, page and console errors are kept.
// Usage: node d-staff.mjs <width> <height>
import { join } from 'node:path';
import { api, chromium, go, newPage, signIn } from '../r1/lib.mjs';
import { OUT, save } from './lib2.mjs';

const [width, height] = [Number(process.argv[2] ?? 1280), Number(process.argv[3] ?? 900)];
const MODS = ['dashboard', 'orchards', 'plantings', 'fieldWork', 'materials', 'finance', 'agronomy', 'irrigation', 'machinery', 'registry', 'alerts', 'audit'];
const R = { width };
const browser = await chromium.launch();
try {
  for (const variant of ['baseline', 'userNoneF2']) {
    const { context, page } = await newPage(browser, width, height, 'all');
    const errors = [];
    page.on('pageerror', (error) => errors.push(`page: ${String(error).slice(0, 300)}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text().slice(0, 300)}`));
    await signIn(page, 'sahib@shoomla.az');
    if (variant === 'userNoneF2') {
      const row = (await api(page, 'GET', '/users/u-agr/permissions?farmId=f2')).body.data;
      await api(page, 'PUT', '/users/u-agr/permissions', { farmId: 'f2', modules: Object.fromEntries(MODS.map((m) => [m, 'NONE'])), toggles: row.toggles.map(({ module, key }) => ({ module, key, on: false })), updatedAt: row.updatedAt });
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByRole('button', { name: 'Çıxış' }).first().click();
    await page.waitForTimeout(800);
    if (await page.getByRole('dialog').count()) await page.getByRole('dialog').getByRole('button').last().click();
    await page.getByLabel('E-poçt').fill('aqronom@shoomla.az');
    await page.getByLabel('Parol').fill('demo1234');
    await page.getByRole('button', { name: 'Daxil ol' }).click();
    await page.waitForTimeout(2000);
    await page.setViewportSize({ width, height });
    const me = (await api(page, 'GET', '/auth/me')).body?.data;
    const report = (await api(page, 'GET', '/work-entries/attendance?farmId=all&month=2026-08')).body?.data;
    await go(page, '/field-work');
    await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Davamiyyət tabeli', exact: true }).click();
    await page.waitForTimeout(1200);
    await page.locator('input[type="month"]').first().fill('2026-08');
    await page.waitForTimeout(1500);
    const beforeClick = (await page.locator('body').innerText()).includes('Gözlənilməz xəta');
    const buttons = page.getByTitle('İştirak etdiyi iş qeydləri');
    const names = (await buttons.allInnerTexts()).map((t) => t.split('\n')[0]);
    const runs = [];
    for (let i = 0; i < names.length; i += 1) {
      errors.length = 0;
      await buttons.nth(i).scrollIntoViewIfNeeded();
      await buttons.nth(i).click();
      await page.waitForTimeout(800);
      const crashed = (await page.locator('body').innerText()).includes('Gözlənilməz xəta');
      const dialogText = crashed ? null : ((await page.getByRole('dialog').first().innerText().catch(() => '')) || '').split('\n').slice(0, 8);
      runs.push({ i, name: names[i], crashed, dialogText, errors: errors.filter((e) => !/favicon|DevTools/.test(e)).slice(0, 3) });
      if (crashed) {
        await page.screenshot({ path: join(OUT, `d-staff-${variant}-${width}.png`) });
        break;
      }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    }
    R[variant] = {
      meFarms: me?.farms?.map((f) => f.id),
      reportStaff: (report?.staff ?? []).map((s) => ({ id: s.employeeId, name: s.name ?? s.fullName ?? null, lineFarms: [...new Set((s.lines ?? []).map((l) => l.farmId))] })),
      beforeClick,
      names,
      runs,
    };
    await context.close();
  }
} finally {
  save(`d-staff-${width}.json`, R);
  await browser.close();
}
