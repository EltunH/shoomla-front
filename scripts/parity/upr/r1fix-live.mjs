// UPR2 gate round 1 fixes, own live run (scripts/parity/gates/upr/R1-FIX-BRIEF.md step 2) on the mock app (:5173):
// G-5 «İmtina» during a held save and a held reset; G-1 the journal row and its detail after a save, a reset and a
// scope cut; G-3 the scope cut's «new» side; G-6 field work under «Bütün bağlar» after a user row / a role that hides
// f2. Usage: node scripts/parity/upr/r1fix-live.mjs <width> <height>. Output: out/r1fix-live-<width>.json + png.
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { addRule, api, chromium, go, newPage, signIn } from '../gates/upr/r1/lib.mjs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'out');
const [width, height] = [Number(process.argv[2] ?? 1280), Number(process.argv[3] ?? 900)];
const ZAUR = 'Zaur Əliyev';
const MODS = ['dashboard', 'orchards', 'plantings', 'fieldWork', 'materials', 'finance', 'agronomy', 'irrigation', 'machinery', 'registry', 'alerts', 'audit'];
const R = {};
const shot = (page, name) => page.screenshot({ path: join(OUT, `r1fix-${name}-${width}.png`) });

async function switchUser(page, email) {
  // «Çıxış» sits in the drawer at 390: sign out at 1280, then back to the run's width (no reload: the mock is in-page).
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

const browser = await chromium.launch();
try {
  // G-5 and G-1 / G-3: one page (the mock lives in it), header «Bütün bağlar» so the journal shows f1 and f2 rows.
  {
    const { context, page } = await newPage(browser, width, height, 'all');
    await signIn(page, 'sahib@shoomla.az');
    const dialog = page.getByRole('dialog', { name: `Fərdi icazələr — ${ZAUR}` });
    const dismiss = dialog.getByRole('button', { name: 'İmtina', exact: true });
    const open = async () => {
      await page.getByRole('button', { name: `Fərdi icazələr: ${ZAUR}` }).click();
      await dialog.getByRole('group', { name: 'Maliyyə' }).waitFor();
    };
    await open();
    await dialog.getByRole('switch', { name: 'Maliyyə: Pul məbləğlərini görür' }).click();
    await dialog.getByRole('button', { name: 'Maliyyə: Baxır' }).click();
    await addRule(page, { method: 'PUT', url: '/users/u-agr/permissions', delay: 1500, once: true });
    const before = await dismiss.isDisabled();
    await dialog.getByRole('button', { name: 'Yadda saxla' }).click();
    await page.waitForTimeout(300);
    R.G5_save = { imtinaDisabledBefore: before, imtinaDisabledDuring: await dismiss.isDisabled() };
    await dialog.waitFor({ state: 'detached' });
    R.G5_save.closedAfter = true;
    await open();
    await addRule(page, { method: 'DELETE', url: '/users/u-agr/permissions', delay: 1500, once: true });
    await dialog.getByRole('button', { name: 'Rola qaytar' }).click();
    const confirm = page.getByRole('dialog', { name: `${ZAUR} rolun icazələrinə qaytarılsın?` });
    await confirm.getByRole('button', { name: 'Rola qaytar' }).click();
    await page.waitForTimeout(300);
    R.G5_reset = {
      // The confirm on top hides the dialog from the accessibility tree (aria-hidden): look it up with hidden ones.
      imtinaDisabledDuring: await page
        .getByRole('dialog', { name: `Fərdi icazələr — ${ZAUR}`, includeHidden: true })
        .getByRole('button', { name: 'İmtina', exact: true, includeHidden: true })
        .isDisabled(),
    };
    await dialog.waitFor({ state: 'detached' });
    R.G5_reset.closedAfter = true;
    // Save again so the journal also has a «dəyişdi» row that stays (the reset wrote «təmizləndi»).
    await open();
    await dialog.getByRole('switch', { name: 'Maliyyə: Pul məbləğlərini görür' }).click();
    await dialog.getByRole('button', { name: 'Maliyyə: Baxır' }).click();
    await dialog.getByRole('button', { name: 'Yadda saxla' }).click();
    await dialog.waitFor({ state: 'detached' });
    // G-3: Səbuhi (Menecer f1 + f2) → Aqronom; a row on f2; then Menecer again and f2 cut, in one change.
    const sebuhi = async () =>
      (await api(page, 'GET', '/users?limit=100')).body.data.find((user) => user.id === 'u-sebuhi');
    const setup = [];
    setup.push((await api(page, 'PATCH', '/users/u-sebuhi', { role: 'AGRONOMIST', updatedAt: (await sebuhi()).updatedAt })).status);
    const row = (await api(page, 'GET', '/users/u-sebuhi/permissions?farmId=f2')).body.data;
    const agronomistAudit = row.modules.audit;
    const own = agronomistAudit === 'NONE' ? 'VIEW' : 'NONE';
    setup.push((await api(page, 'PUT', '/users/u-sebuhi/permissions', { farmId: 'f2', modules: { ...row.modules, audit: own }, toggles: row.toggles.map(({ module, key, on }) => ({ module, key, on })), updatedAt: row.updatedAt })).status);
    setup.push((await api(page, 'PATCH', '/users/u-sebuhi', { role: 'MANAGER', scope: { allFarms: false, farmIds: ['f1'] }, updatedAt: (await sebuhi()).updatedAt })).status);
    R.G3_setup = { statuses: setup, agronomistAuditOnF2: agronomistAudit, ownAudit: own };
    // The journal: every per-user rights row's change cell, then the detail of the newest «dəyişdi» row.
    await go(page, '/audit');
    await page.getByRole('table').waitFor();
    await page.waitForTimeout(1200);
    const rows = page.getByRole('row').filter({ hasText: 'İstifadəçilər' });
    const cells = [];
    for (let at = 0; at < (await rows.count()); at += 1) {
      const text = await rows.nth(at).innerText();
      if (!/dəyişdi|təmizləndi/.test(text) || !/Ad: /.test(text)) continue;
      const cell = rows.nth(at).getByRole('cell').nth(4);
      cells.push({ operation: /təmizləndi/.test(text) ? 'təmizləndi' : 'dəyişdi', change: await cell.getAttribute('title') });
    }
    R.G1_list = cells;
    const sebuhiCleared = cells.find((cell) => cell.change?.startsWith('Ad: Səbuhi'));
    const WORD = { NONE: 'Görmür', VIEW: 'Baxır', FULL: 'Tam' };
    const expected = `Audit jurnalı: ${WORD[own]} → ${WORD[agronomistAudit]}`;
    R.G3_row = {
      change: sebuhiCleared?.change ?? null,
      expectedPart: expected,
      newIsTheAgronomistRow: sebuhiCleared?.change?.includes(expected) ?? false,
    };
    await shot(page, 'audit');
    const changedRow = rows.filter({ hasText: 'dəyişdi' }).filter({ hasText: `Ad: ${ZAUR}` }).first();
    await changedRow.getByRole('button', { name: 'Ətraflı bax' }).click();
    const detail = page.getByRole('dialog', { name: 'Audit qeydinin təfsilatı' });
    await detail.waitFor();
    R.G1_detail = await detail.evaluate((node) =>
      [...node.querySelectorAll('dt')].map((dt) => [dt.textContent, dt.nextElementSibling?.textContent]),
    );
    R.G1_detailInside = await detail.evaluate((node) => {
      const box = node.getBoundingClientRect();
      return box.left >= 0 && box.right <= innerWidth && box.top >= 0;
    });
    await shot(page, 'audit-detail');
    await context.close();
  }
  // G-6: «Bütün bağlar» field work, Aqronom, f2 hidden by a user row (all NONE) or by the role (all NONE on f2).
  for (const variant of ['userNoneF2', 'roleNoneF2']) {
    const { context, page } = await newPage(browser, width, height, 'all');
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error).slice(0, 200)));
    await signIn(page, 'sahib@shoomla.az');
    const docs = async (farm) => new Set(((await api(page, 'GET', `/work-entries?farmId=${farm}&limit=200`)).body?.data ?? []).map((e) => e.docNo));
    const [f1, f2] = [await docs('f1'), await docs('f2')];
    const f2Only = [...f2].filter((docNo) => !f1.has(docNo));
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
    const me = (await api(page, 'GET', '/auth/me')).body?.data;
    await go(page, '/field-work');
    await page.getByRole('heading', { name: 'Sahə işləri jurnalı' }).or(page.getByText('Gözlənilməz xəta')).first().waitFor({ timeout: 8000 }).catch(() => undefined);
    const clear = page.getByRole('button', { name: '× Təmizlə' }).or(page.getByRole('button', { name: 'Təmizlə' }));
    if (await clear.count()) await clear.first().click();
    await page.waitForTimeout(1500);
    const text = await page.locator('main').innerText().catch(async () => page.locator('body').innerText());
    const shown = [...text.matchAll(/S[İI]-\d+/g)].map((match) => match[0]);
    await shot(page, `fieldwork-${variant}`);
    await page.getByRole('button', { name: 'Davamiyyət tabeli', exact: true }).click();
    await page.waitForTimeout(1500);
    const attendance = await page.locator('body').innerText();
    R[`G6_${variant}`] = {
      setup,
      meFarms: me?.farms?.map((farm) => farm.id),
      crashed: text.includes('Gözlənilməz xəta'),
      rowsShown: new Set(shown).size,
      f2OnlyShown: f2Only.filter((docNo) => shown.includes(docNo)),
      attendanceCrashed: attendance.includes('Gözlənilməz xəta'),
      errors,
    };
    await context.close();
  }
} finally {
  writeFileSync(join(OUT, `r1fix-live-${width}.json`), JSON.stringify(R, null, 2));
  await browser.close();
}
